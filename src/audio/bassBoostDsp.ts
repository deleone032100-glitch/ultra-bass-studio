export interface BassBoostSettings {
  enabled: boolean;
  gainDb: number; // 0 .. 12 dB
  subPump: boolean;
  reverbEnabled?: boolean;
  reverbMix?: number; // 0 .. 1
  bypassAll?: boolean; // "Comparar Original / Epicenter"
}

export interface BassBoostNodes {
  input: AudioNode;
  output: AudioNode;
  update: (settings: BassBoostSettings) => void;
  dispose: () => void;
}

/**
 * Generates a deterministic stereo impulse response for ConvolverNode
 * (zero external audio files, identical in live AudioContext and OfflineAudioContext).
 */
function createSyntheticReverbImpulse(
  ctx: BaseAudioContext,
  durationSec = 2.2,
  decay = 2.7
): AudioBuffer {
  const rate = ctx.sampleRate || 48000;
  const length = Math.max(1024, Math.floor(rate * durationSec));
  const impulse = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    let seed = ch === 0 ? 1337 : 7331;
    for (let i = 0; i < length; i++) {
      // Deterministic LCG pseudo-random noise
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      const env = Math.pow(1 - i / length, decay);
      // Gentle warm low-pass damping on reverb tail so it wraps smoothly without harshness
      lp += 0.28 * (white - lp);
      data[i] = lp * env * 0.65;
    }
  }
  return impulse;
}

/**
 * Builds the Epicenter 50-80 Hz Bass Boost + Synthetic Reverb DSP chain on any
 * AudioContext or OfflineAudioContext:
 *   input -> Peaking (62 Hz) -> LowShelf (52 Hz) -> [Dry + Convolver Reverb Wet] -> Soft Limiter -> output
 */
export function createBassBoostChain(
  ctx: BaseAudioContext,
  initial: BassBoostSettings
): BassBoostNodes {
  const peakFilter = ctx.createBiquadFilter();
  peakFilter.type = 'peaking';
  peakFilter.frequency.value = 62;
  peakFilter.Q.value = 1.15;

  const subShelf = ctx.createBiquadFilter();
  subShelf.type = 'lowshelf';
  subShelf.frequency.value = 52;

  const dryGain = ctx.createGain();
  const wetGain = ctx.createGain();
  const convolver = ctx.createConvolver();
  convolver.buffer = createSyntheticReverbImpulse(ctx, 2.2, 2.7);

  // High-pass the reverb send slightly (110 Hz) so sub-bass stays tight & punchy instead of muddy
  const reverbHp = ctx.createBiquadFilter();
  reverbHp.type = 'highpass';
  reverbHp.frequency.value = 110;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -13;
  compressor.knee.value = 14;
  compressor.ratio.value = 3.5;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.14;

  const makeupGain = ctx.createGain();
  makeupGain.gain.value = 1.0;

  peakFilter.connect(subShelf);
  subShelf.connect(dryGain);
  subShelf.connect(reverbHp);
  reverbHp.connect(convolver);
  convolver.connect(wetGain);

  dryGain.connect(compressor);
  wetGain.connect(compressor);
  compressor.connect(makeupGain);

  const apply = (s: BassBoostSettings) => {
    const t = ctx.currentTime;
    const bypassed = Boolean(s.bypassAll);

    if (bypassed || !s.enabled) {
      peakFilter.gain.setValueAtTime(0, t);
      subShelf.gain.setValueAtTime(0, t);
      makeupGain.gain.setValueAtTime(1.0, t);
    } else {
      const clampedDb = Math.max(0, Math.min(12, s.gainDb));
      peakFilter.gain.setValueAtTime(clampedDb, t);
      subShelf.gain.setValueAtTime(s.subPump ? Math.min(5.5, 2.5 + clampedDb * 0.25) : 0, t);
      makeupGain.gain.setValueAtTime(1.05, t);
    }

    if (bypassed || !s.reverbEnabled) {
      dryGain.gain.setValueAtTime(1.0, t);
      wetGain.gain.setValueAtTime(0.0, t);
    } else {
      const mix = Math.max(0, Math.min(1, s.reverbMix ?? 0.35));
      dryGain.gain.setValueAtTime(1 - mix * 0.42, t);
      wetGain.gain.setValueAtTime(mix * 0.95, t);
    }
  };

  apply(initial);

  return {
    input: peakFilter,
    output: makeupGain,
    update: apply,
    dispose: () => {
      try {
        peakFilter.disconnect();
        subShelf.disconnect();
        reverbHp.disconnect();
        convolver.disconnect();
        dryGain.disconnect();
        wetGain.disconnect();
        compressor.disconnect();
        makeupGain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    },
  };
}
