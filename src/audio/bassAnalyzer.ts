import { computeMagnitudeSpectrum } from './fft';

export interface BassFrameMetrics {
  bassEnergy: number;
  bassPunch: number;
  overallEnergy: number;
  /** 0..1.25 normalized stereo/dual-row LED VU meter levels */
  vuLeft: number;
  vuRight: number;
  /** 0..1.25 short-window peak hold for top & bottom LED rows */
  vuPeakLeft: number;
  vuPeakRight: number;
  /** 0..1.6 dedicated 20-120 Hz sub-bass energy (for Pulso Epicenter smooth bell crests) */
  subBass120: number;
  /** 3 sub-bass band weights for 1-3 fluid bell crests */
  subBassBands: [number, number, number];
  wavePoints: number[];
  envelopePoints: number[];
  /** Crisp time-domain PCM oscilloscope points in [-1, 1] (for Osciloscopio Split) */
  oscilloscopePoints: number[];
  /** Normalized 32-band bass-focused spectrum [0..1.3] for radial & arch meters */
  spectrumBins: number[];
  /** Live dominant sub-bass frequency in Hz (26..110 Hz, 0 when silent) */
  dominantBassHz: number;
}

export interface BassAnalysisConfig {
  sensitivity: number;
  smoothing: number;
  bassFocus: number;
  bassThreshold: number;
  pointCount?: number;
}

const FFT_SIZE = 1024;
const SPECTRUM_BINS = 64;
const trackGainCache = new WeakMap<AudioBuffer, number>();
const monoCache = new WeakMap<AudioBuffer, Float32Array>();

/**
 * Returns a cached mono mixdown of an AudioBuffer for fast frame analysis.
 */
function getMonoChannel(buffer: AudioBuffer): Float32Array {
  const cached = monoCache.get(buffer);
  if (cached) return cached;

  const left = buffer.getChannelData(0);
  if (buffer.numberOfChannels === 1) {
    monoCache.set(buffer, left);
    return left;
  }

  const right = buffer.getChannelData(1);
  const mono = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) {
    mono[i] = (left[i] + right[i]) * 0.5;
  }
  monoCache.set(buffer, mono);
  return mono;
}

/**
 * Computes track-level RMS auto-gain once per AudioBuffer so quiet MP3 rips (-22 dB)
 * and loud mastered tracks (-6 dB) produce equally punchy Ultra Bass visuals.
 */
function getAutoTrackGain(buffer: AudioBuffer): number {
  const cached = trackGainCache.get(buffer);
  if (cached !== undefined) return cached;

  const ch = getMonoChannel(buffer);
  if (ch.length === 0) return 1;

  const step = Math.max(1, Math.floor(ch.length / 4000));
  let sumSq = 0;
  let count = 0;
  for (let i = 0; i < ch.length; i += step) {
    const v = ch[i];
    sumSq += v * v;
    count++;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, count));
  const gain = rms > 0.004 ? Math.min(3.8, Math.max(0.8, 0.24 / rms)) : 1;
  trackGainCache.set(buffer, gain);
  return gain;
}

/**
 * Computes low-pass filtered bass RMS for a single channel at a given timestamp.
 */
function computeChannelBassRms(
  ch: Float32Array,
  sampleRate: number,
  timeSec: number,
  cutoffHz: number,
  autoGain: number
): number {
  if (ch.length === 0) return 0;
  const startSample = Math.max(0, Math.floor(timeSec * sampleRate));
  const len = Math.min(ch.length - startSample, Math.floor(0.04 * sampleRate));
  if (len <= 4) return 0;

  const preRoll = Math.min(startSample, 240);
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / sampleRate;
  const alpha = dt / (rc + dt);

  let lp1 = 0;
  let lp2 = 0;
  for (let i = startSample - preRoll; i < startSample; i++) {
    const s = (ch[i] ?? 0) * autoGain;
    lp1 += alpha * (s - lp1);
    lp2 += alpha * (lp1 - lp2);
  }

  let sumSq = 0;
  for (let i = 0; i < len; i++) {
    const s = (ch[startSample + i] ?? 0) * autoGain;
    lp1 += alpha * (s - lp1);
    lp2 += alpha * (lp1 - lp2);
    sumSq += lp2 * lp2;
  }

  return Math.sqrt(sumSq / len);
}

/**
 * Extracts a 2-pole low-pass filtered PCM waveform + 160 Hz sub-bass RMS for an exact timestamp.
 */
function extractBassWindow(
  mono: Float32Array,
  sampleRate: number,
  timeSec: number,
  fps: number,
  pointCount: number,
  bassFocus: number,
  autoGain: number
): { samples: number[]; bassRms: number; fullRms: number; fftInput: Float32Array } {
  const fftInput = new Float32Array(FFT_SIZE);
  if (mono.length === 0) {
    return {
      samples: new Array<number>(pointCount).fill(0),
      bassRms: 0,
      fullRms: 0,
      fftInput,
    };
  }

  const startSample = Math.max(0, Math.floor(timeSec * sampleRate));
  const windowSec = Math.max(0.045, 1.4 / fps);
  const windowSamples = Math.max(pointCount * 2, Math.floor(windowSec * sampleRate));
  const preRoll = Math.min(startSample, 600);
  const readStart = startSample - preRoll;
  const endSample = Math.min(mono.length, startSample + windowSamples);
  const actualLen = endSample - startSample;

  for (let i = 0; i < FFT_SIZE; i++) {
    const idx = startSample + i;
    fftInput[i] = idx < mono.length ? mono[idx] * autoGain : 0;
  }

  if (actualLen <= 1) {
    return {
      samples: new Array<number>(pointCount).fill(0),
      bassRms: 0,
      fullRms: 0,
      fftInput,
    };
  }

  const cutoffHz = 150 + Math.pow(1 - bassFocus, 2.2) * 4350;
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / sampleRate;
  const alpha = dt / (rc + dt);

  const subRc = 1 / (2 * Math.PI * 160);
  const subAlpha = dt / (subRc + dt);

  let lp1 = 0;
  let lp2 = 0;
  let sub1 = 0;
  let sub2 = 0;

  for (let i = readStart; i < startSample; i++) {
    const s = (mono[i] ?? 0) * autoGain;
    lp1 += alpha * (s - lp1);
    lp2 += alpha * (lp1 - lp2);
    sub1 += subAlpha * (s - sub1);
    sub2 += subAlpha * (sub1 - sub2);
  }

  const out = new Array<number>(pointCount).fill(0);
  const stride = actualLen / pointCount;
  let nextBucket = 0;
  let subSq = 0;
  let fullSq = 0;

  for (let i = 0; i < actualLen; i++) {
    const s = (mono[startSample + i] ?? 0) * autoGain;
    lp1 += alpha * (s - lp1);
    lp2 += alpha * (lp1 - lp2);
    sub1 += subAlpha * (s - sub1);
    sub2 += subAlpha * (sub1 - sub2);

    subSq += sub2 * sub2;
    fullSq += s * s;

    const bucket = Math.floor(i / stride);
    if (bucket >= nextBucket && bucket < pointCount) {
      out[bucket] = lp2;
      nextBucket = bucket + 1;
    }
  }

  return {
    samples: out,
    bassRms: Math.sqrt(subSq / actualLen),
    fullRms: Math.sqrt(fullSq / actualLen),
    fftInput,
  };
}

function perceptualBin(val: number): number {
  if (val <= 0.0003) return 0;
  const db = 20 * Math.log10(val);
  return Math.max(0, Math.min(1.3, (db + 46) / 42));
}

export const EMPTY_METRICS: BassFrameMetrics = {
  bassEnergy: 0,
  bassPunch: 0,
  overallEnergy: 0,
  vuLeft: 0,
  vuRight: 0,
  vuPeakLeft: 0,
  vuPeakRight: 0,
  subBass120: 0,
  subBassBands: [0, 0, 0],
  wavePoints: new Array(96).fill(0),
  envelopePoints: new Array(96).fill(0),
  oscilloscopePoints: new Array(96).fill(0),
  spectrumBins: new Array(32).fill(0),
  dominantBassHz: 0,
};

/**
 * Deterministic bass-focused audio analyzer for any timestamp in an AudioBuffer.
 * Produces identical visuals during live preview, scrubbing, and MP4 export.
 */
export function analyzeBassAtTime(
  audioBuffer: AudioBuffer | null,
  timeSec: number,
  fps: number,
  config: BassAnalysisConfig
): BassFrameMetrics {
  const { sensitivity, smoothing, bassFocus, bassThreshold, pointCount = 96 } = config;
  if (!audioBuffer || audioBuffer.length === 0) {
    return {
      bassEnergy: 0,
      bassPunch: 0,
      overallEnergy: 0,
      vuLeft: 0,
      vuRight: 0,
      vuPeakLeft: 0,
      vuPeakRight: 0,
      subBass120: 0,
      subBassBands: [0, 0, 0],
      wavePoints: new Array(pointCount).fill(0),
      envelopePoints: new Array(pointCount).fill(0),
      oscilloscopePoints: new Array(pointCount).fill(0),
      spectrumBins: new Array(32).fill(0),
      dominantBassHz: 0,
    };
  }

  const mono = getMonoChannel(audioBuffer);
  const leftCh = audioBuffer.getChannelData(0);
  const rightCh =
    audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : leftCh;
  const sampleRate = audioBuffer.sampleRate;
  const autoGain = getAutoTrackGain(audioBuffer);
  const clampedTime = Math.max(0, Math.min(audioBuffer.duration, timeSec));

  // Temporal smoothing across recent frames
  const historyFrames = smoothing <= 0.05 ? 1 : Math.min(6, Math.max(2, Math.round(smoothing * 6)));
  const accumSpectrum = new Float32Array(SPECTRUM_BINS);
  let accumBassRms = 0;
  let accumFullRms = 0;
  let totalWeight = 0;
  let currentSamples: number[] = new Array<number>(pointCount).fill(0);
  let prevSamples: number[] = new Array<number>(pointCount).fill(0);

  for (let offset = 0; offset < historyFrames; offset++) {
    const sampleTime = Math.max(0, clampedTime - offset / fps);
    const weight = offset === 0 ? 1 : Math.pow(Math.max(0.2, smoothing), offset);

    const win = extractBassWindow(
      mono,
      sampleRate,
      sampleTime,
      fps,
      pointCount,
      bassFocus,
      autoGain
    );

    const rawSpec = computeMagnitudeSpectrum(win.fftInput, SPECTRUM_BINS);
    for (let i = 0; i < SPECTRUM_BINS; i++) {
      accumSpectrum[i] += rawSpec[i] * weight;
    }

    if (offset === 0) currentSamples = win.samples;
    if (offset === 1) prevSamples = win.samples;
    accumBassRms += win.bassRms * weight;
    accumFullRms += win.fullRms * weight;
    totalWeight += weight;
  }

  const spectrum = new Array<number>(SPECTRUM_BINS);
  for (let i = 0; i < SPECTRUM_BINS; i++) {
    spectrum[i] = perceptualBin(accumSpectrum[i] / totalWeight);
  }

  const smoothedBassRms = accumBassRms / totalWeight;
  const smoothedFullRms = accumFullRms / totalWeight;

  const avgSlice = (start: number, end: number) => {
    let sum = 0;
    for (let i = start; i < end; i++) sum += spectrum[i];
    return sum / Math.max(1, end - start);
  };

  const fftSub = avgSlice(0, 4);
  const fftMidBass = avgSlice(4, 10);
  const fftFull = avgSlice(0, 28);

  const pcmBassNorm = Math.min(1.5, smoothedBassRms * 3.4);
  const pcmFullNorm = Math.min(1.5, smoothedFullRms * 2.7);

  const combinedBass =
    (pcmBassNorm * 0.64 + (fftSub * 0.65 + fftMidBass * 0.35) * 0.36) * (sensitivity / 1.4);
  const combinedFull = (pcmFullNorm * 0.5 + fftFull * 0.5) * (sensitivity / 1.4);

  const effectiveEnergy = combinedBass * bassFocus + combinedFull * (1 - bassFocus);
  const bassEnergy = Math.min(1.75, Math.max(0, effectiveEnergy));
  const overallEnergy = Math.min(1.75, Math.max(0, combinedFull));

  // Dual-row stereo LED VU meter levels + short peak hold (0.3s lookback)
  const vuCutoff = 160 + (1 - bassFocus) * 1400;
  const rawLeft = computeChannelBassRms(leftCh, sampleRate, clampedTime, vuCutoff, autoGain);
  const rawRight = computeChannelBassRms(
    rightCh,
    sampleRate,
    clampedTime,
    // Slightly warmer band on second row when track is mono so both LED bars feel alive
    audioBuffer.numberOfChannels > 1 ? vuCutoff : vuCutoff * 1.35,
    autoGain
  );

  const vuLeft = Math.min(1.25, Math.pow(Math.max(0, rawLeft * 3.1), 0.85) * 0.72 + bassEnergy * 0.32);
  const vuRight = Math.min(1.25, Math.pow(Math.max(0, rawRight * 3.1), 0.85) * 0.72 + bassEnergy * 0.28);

  // Peak hold over recent 0.32s so top LED dot lingers like real audio gear
  let vuPeakLeft = vuLeft;
  let vuPeakRight = vuRight;
  for (let p = 1; p <= 4; p++) {
    const pt = Math.max(0, clampedTime - p * 0.08);
    const decay = 1 - p * 0.08;
    const pl =
      Math.min(1.25, Math.pow(Math.max(0, computeChannelBassRms(leftCh, sampleRate, pt, vuCutoff, autoGain) * 3.1), 0.85)) *
      decay;
    const pr =
      Math.min(1.25, Math.pow(Math.max(0, computeChannelBassRms(rightCh, sampleRate, pt, vuCutoff, autoGain) * 3.1), 0.85)) *
      decay;
    if (pl > vuPeakLeft) vuPeakLeft = pl;
    if (pr > vuPeakRight) vuPeakRight = pr;
  }

  const clampedBass = Math.min(1, bassEnergy);
  const bassPunch =
    clampedBass > bassThreshold
      ? Math.min(1, (clampedBass - bassThreshold) / Math.max(0.12, 1 - bassThreshold))
      : 0;

  const wavePoints: number[] = new Array(pointCount);
  const envelopePoints: number[] = new Array(pointCount);
  const maxBinIndex = Math.max(6, Math.round(SPECTRUM_BINS * (1 - bassFocus * 0.8)));

  for (let i = 0; i < pointCount; i++) {
    const t = i / (pointCount - 1);
    const edgeTaper = Math.pow(Math.sin(t * Math.PI), 0.72);

    const wingCoord = t < 0.5 ? t * 2 : (1 - t) * 2;
    const wingPeak = Math.pow(Math.sin(wingCoord * Math.PI), 0.7);
    const binFloat = Math.abs(wingCoord - 0.5) * 2 * (maxBinIndex - 1);
    const binLow = Math.floor(binFloat);
    const binHigh = Math.min(SPECTRUM_BINS - 1, binLow + 1);
    const frac = binFloat - binLow;
    const freqVal = spectrum[binLow] * (1 - frac) + spectrum[binHigh] * frac;

    const rawPcm =
      historyFrames > 1
        ? currentSamples[i] * (1 - smoothing * 0.35) + prevSamples[i] * (smoothing * 0.35)
        : currentSamples[i];

    const lobeProfile =
      0.38 +
      0.62 * wingPeak * (0.72 + 0.28 * Math.sin(t * Math.PI * 10 + clampedTime * 5.2)) +
      0.22 * Math.abs(Math.sin(t * Math.PI * 6 - clampedTime * 7.5));

    const harmonicOsc =
      Math.sin(t * Math.PI * 8 + clampedTime * 13.5) * 0.5 +
      Math.sin(t * Math.PI * 14 - clampedTime * 9.0) * 0.3 +
      Math.cos(t * Math.PI * 4 + clampedTime * 6.0) * 0.2;

    const bassWave =
      harmonicOsc * (bassEnergy * 0.82 + freqVal * (sensitivity / 2.0) * 0.45) * lobeProfile;
    const directWave = rawPcm * sensitivity * 1.75;

    const combinedWave =
      (bassWave * (0.48 + bassFocus * 0.36) + directWave * (0.72 - bassFocus * 0.22)) * edgeTaper;

    wavePoints[i] = Math.tanh(combinedWave * 1.35);

    const envEnergy =
      (bassEnergy * 0.84 + freqVal * (sensitivity / 1.75) * 0.46 + Math.abs(rawPcm) * sensitivity * 0.5) *
      lobeProfile *
      edgeTaper;
    envelopePoints[i] = Math.min(1.45, Math.max(0, envEnergy));
  }

  // Spatial smoothing pass
  const smoothPasses = smoothing > 0.25 ? 2 : 1;
  let smoothedWave = wavePoints;
  let smoothedEnv = envelopePoints;
  for (let p = 0; p < smoothPasses; p++) {
    const nextW = new Array<number>(pointCount);
    const nextE = new Array<number>(pointCount);
    for (let i = 0; i < pointCount; i++) {
      const prev = Math.max(0, i - 1);
      const next = Math.min(pointCount - 1, i + 1);
      nextW[i] = smoothedWave[prev] * 0.22 + smoothedWave[i] * 0.56 + smoothedWave[next] * 0.22;
      nextE[i] = smoothedEnv[prev] * 0.22 + smoothedEnv[i] * 0.56 + smoothedEnv[next] * 0.22;
    }
    smoothedWave = nextW;
    smoothedEnv = nextE;
  }

  // Dedicated 20-120 Hz sub-bass energy (silently gated in quiet moments, swells smoothly on sub-bass hits)
  let accumSub120 = 0;
  let sub120Weight = 0;
  const subHistory = Math.max(2, Math.min(8, Math.round(2 + smoothing * 6)));
  for (let o = 0; o < subHistory; o++) {
    const tSub = Math.max(0, clampedTime - o / fps);
    const w = o === 0 ? 1 : Math.pow(Math.max(0.35, smoothing), o);
    accumSub120 += computeChannelBassRms(mono, sampleRate, tSub, 120, autoGain) * w;
    sub120Weight += w;
  }
  const sub120Rms = accumSub120 / Math.max(1e-6, sub120Weight);
  const sub120Raw =
    (sub120Rms * 3.8 * (0.55 + bassFocus * 0.45) + fftSub * 0.25) * (sensitivity / 1.55);
  // Clean silence gate so Pulso Epicenter rests flat when no sub-bass is hitting
  const subBass120 =
    sub120Raw <= 0.08 ? 0 : Math.min(1.6, Math.pow((sub120Raw - 0.08) / 0.92, 1.05));

  const subBassBands: [number, number, number] = [
    Math.min(1.5, subBass120 * 0.72 + spectrum[0] * (sensitivity / 2.2) * 0.35),
    Math.min(1.5, subBass120 * 0.8 + spectrum[1] * (sensitivity / 2.2) * 0.35),
    Math.min(1.5, subBass120 * 0.72 + ((spectrum[2] + spectrum[3]) * 0.5) * (sensitivity / 2.2) * 0.35),
  ];

  // Crisp time-domain PCM oscilloscope points for Osciloscopio Split
  const oscStart = Math.max(0, Math.floor(clampedTime * sampleRate));
  const oscWindowSamples = Math.max(pointCount, Math.floor(0.022 * sampleRate));
  const oscStride = oscWindowSamples / pointCount;
  const bassBoostGain =
    (0.75 + bassEnergy * (0.65 + bassFocus * 0.55) + bassPunch * 0.45) * (sensitivity / 1.35);

  const rawOsc = new Array<number>(pointCount).fill(0);
  for (let i = 0; i < pointCount; i++) {
    const sIdx = oscStart + Math.floor(i * oscStride);
    // Pick local signed peak inside each mini-bucket so rapid electric transients stay crisp
    const bucketEnd = Math.min(mono.length, oscStart + Math.floor((i + 1) * oscStride));
    let peak = sIdx < mono.length ? mono[sIdx] : 0;
    for (let k = sIdx + 1; k < bucketEnd; k += 2) {
      const v = mono[k];
      if (Math.abs(v) > Math.abs(peak)) peak = v;
    }
    rawOsc[i] = Math.tanh(peak * autoGain * bassBoostGain * 1.65);
  }

  // Blend lightly with temporal smoothing only when smoothing slider is high (keeps sharp electric spikes!)
  let oscilloscopePoints = rawOsc;
  if (smoothing > 0.45) {
    const blend = (smoothing - 0.45) * 0.55;
    const nextOsc = new Array<number>(pointCount);
    for (let i = 0; i < pointCount; i++) {
      const prev = rawOsc[Math.max(0, i - 1)];
      const next = rawOsc[Math.min(pointCount - 1, i + 1)];
      nextOsc[i] = rawOsc[i] * (1 - blend) + (prev + next) * 0.5 * blend;
    }
    oscilloscopePoints = nextOsc;
  }

  const spectrumBins = new Array<number>(32);
  for (let i = 0; i < 32; i++) {
    // Emphasize low bins when bassFocus is high
    const srcIdx = Math.min(
      SPECTRUM_BINS - 1,
      Math.floor((i / 31) * (SPECTRUM_BINS * (1 - bassFocus * 0.55)))
    );
    spectrumBins[i] = Math.min(1.4, spectrum[srcIdx] * (sensitivity / 1.55));
  }

  const dominantBassHz =
    bassEnergy > 0.08
      ? estimateDominantBassHz(mono, sampleRate, clampedTime, autoGain)
      : 0;

  return {
    bassEnergy,
    bassPunch,
    overallEnergy,
    vuLeft,
    vuRight,
    vuPeakLeft,
    vuPeakRight,
    subBass120,
    subBassBands,
    wavePoints: smoothedWave,
    envelopePoints: smoothedEnv,
    oscilloscopePoints,
    spectrumBins,
    dominantBassHz,
  };
}

const BASS_CANDIDATE_FREQS = [28, 32, 34, 38, 42, 46, 50, 55, 60, 66, 72, 80, 90, 100];

/**
 * Uses a fast 14-bin Goertzel bank over 2048 samples (~42ms) to find the exact
 * dominant sub-bass frequency (e.g. 34 Hz, 42 Hz, 55 Hz).
 */
function estimateDominantBassHz(
  mono: Float32Array,
  sampleRate: number,
  timeSec: number,
  autoGain: number
): number {
  const N = 2048;
  const start = Math.max(0, Math.min(mono.length - N, Math.floor(timeSec * sampleRate)));
  if (mono.length < 256) return 0;
  const len = Math.min(N, mono.length - start);

  let bestFreq = 42;
  let bestPower = 0;

  for (let f = 0; f < BASS_CANDIDATE_FREQS.length; f++) {
    const freq = BASS_CANDIDATE_FREQS[f];
    const omega = (2 * Math.PI * freq) / sampleRate;
    const coeff = 2 * Math.cos(omega);
    let q1 = 0;
    let q2 = 0;

    // Step by 2 samples for 2x speed on iPad Safari (still ~24 kHz Nyquist, zero aliasing < 120 Hz)
    for (let i = 0; i < len; i += 2) {
      const hann = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (len - 1)));
      const sample = mono[start + i] * autoGain * hann;
      const q0 = coeff * q1 - q2 + sample;
      q2 = q1;
      q1 = q0;
    }

    const power = q1 * q1 + q2 * q2 - q1 * q2 * coeff;
    if (power > bestPower) {
      bestPower = power;
      bestFreq = freq;
    }
  }

  return bestPower > 0.001 ? bestFreq : 0;
}

/**
 * Scans the entire AudioBuffer in 0.25s steps to find the strongest sub-bass drops,
 * spaced at least 5 seconds apart, returning timestamps in seconds.
 */
export function detectBassDrops(audioBuffer: AudioBuffer, maxDrops = 10): number[] {
  const mono = getMonoChannel(audioBuffer);
  const sampleRate = audioBuffer.sampleRate;
  const duration = audioBuffer.duration;
  if (duration < 2 || mono.length === 0) return [];

  const autoGain = getAutoTrackGain(audioBuffer);
  const stepSec = 0.25;
  const candidates: Array<{ time: number; energy: number }> = [];

  let prevEnergy = 0;
  for (let t = 0.5; t < duration - 1.5; t += stepSec) {
    const rms = computeChannelBassRms(mono, sampleRate, t, 120, autoGain);
    // Favor sudden sub-bass impact (transient jump + strong sustained bass)
    const impact = Math.max(0, rms - prevEnergy * 0.72) * 0.65 + rms * 0.55;
    candidates.push({ time: Number(t.toFixed(1)), energy: impact });
    prevEnergy = rms;
  }

  candidates.sort((a, b) => b.energy - a.energy);
  const picked: number[] = [];
  for (const c of candidates) {
    if (picked.length >= maxDrops) break;
    const tooClose = picked.some((p) => Math.abs(p - c.time) < 5.0);
    if (!tooClose && c.energy > 0.08) {
      picked.push(c.time);
    }
  }

  return picked.sort((a, b) => a - b);
}
