import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { analyzeBassAtTime } from '../audio/bassAnalyzer';
import { BassBoostSettings, createBassBoostChain } from '../audio/bassBoostDsp';
import { renderUltraBassFrame } from '../renderer/canvasRenderer';
import { ExportEnginePreference, getFormatDimensions, StudioConfig } from '../types/studio';

const TARGET_SAMPLE_RATE = 48_000;
const TARGET_CHANNELS = 2;
const TARGET_AUDIO_BITRATE = 128_000;
const AAC_FRAME_SAMPLES = 1024;
// ISO 14496-3 AudioSpecificConfig for AAC-LC (objectType=2), 48000 Hz (index=3), 2ch stereo (config=2):
// bits: 00010 0011 0010 000 -> 0x11 0x90
const AAC_LC_48K_STEREO_ASC = new Uint8Array([0x11, 0x90]);

export interface ExportOptions {
  config: StudioConfig;
  audioBuffer: AudioBuffer;
  audioContext: AudioContext;
  backgroundImg: HTMLImageElement | null;
  backgroundVideo?: HTMLVideoElement | null;
  backgroundImages?: HTMLImageElement[];
  bassDrops?: number[];
  logoImg: HTMLImageElement | null;
  speakerImg: HTMLImageElement | null;
  fps?: number;
  enginePreference?: ExportEnginePreference;
  signal?: AbortSignal;
  onProgress?: (progress: number, statusText: string) => void;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  engineUsed: 'webcodecs' | 'mediarecorder';
  audioVerified: boolean;
  audioChunksCount?: number;
  notice?: string;
}

export interface ExportCapabilities {
  webCodecsMp4: boolean;
  aacWebCodecsSupported: boolean;
  safariNativeMp4: boolean;
  mediaRecorderMime: string | null;
  recommendedLabel: string;
  warningMessage: string | null;
}

const H264_CODECS = [
  'avc1.640032', // High Profile Level 5.0 (1080p@60 / 30 Mbps)
  'avc1.640028', // High Profile Level 4.0 (1080x1920@30)
  'avc1.4d0032', // Main Profile Level 5.0
  'avc1.4d002a', // Main Profile Level 4.2
  'avc1.42E028', // Baseline Level 4.0
];

type AacEncoderConfigWithFormat = AudioEncoderConfig & {
  aac?: { format: 'aac' | 'adts' };
};

function pickBestMediaRecorderMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Ignore Safari probing exceptions
    }
  }
  return null;
}

async function detectSupportedVideoCodec(
  fps: number,
  width = 1080,
  height = 1920,
  bitrateBps = 12_000_000
): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  for (const codec of H264_CODECS) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: bitrateBps,
        framerate: fps,
      });
      if (support.supported) return codec;
    } catch {
      // Try next codec profile
    }
  }
  return null;
}

/**
 * Probes strict 48kHz stereo AAC-LC (mp4a.40.2) support in WebCodecs AudioEncoder.
 * Prefers raw AAC format (`aac: { format: 'aac' }`) required by MP4 containers.
 */
async function detectSupportedAacConfig(): Promise<AacEncoderConfigWithFormat | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    return null;
  }

  const candidates: AacEncoderConfigWithFormat[] = [
    {
      codec: 'mp4a.40.2',
      sampleRate: TARGET_SAMPLE_RATE,
      numberOfChannels: TARGET_CHANNELS,
      bitrate: TARGET_AUDIO_BITRATE,
      aac: { format: 'aac' },
    },
    {
      codec: 'mp4a.40.2',
      sampleRate: TARGET_SAMPLE_RATE,
      numberOfChannels: TARGET_CHANNELS,
      bitrate: 192_000,
      aac: { format: 'aac' },
    },
    {
      codec: 'mp4a.40.2',
      sampleRate: TARGET_SAMPLE_RATE,
      numberOfChannels: TARGET_CHANNELS,
      bitrate: TARGET_AUDIO_BITRATE,
    },
    {
      codec: 'mp4a.40.2',
      sampleRate: TARGET_SAMPLE_RATE,
      numberOfChannels: TARGET_CHANNELS,
      bitrate: 192_000,
    },
  ];

  for (const cfg of candidates) {
    try {
      const support = await AudioEncoder.isConfigSupported(cfg);
      if (support.supported) {
        return cfg;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

/**
 * Resamples and trims the selected [offsetSec, offsetSec + durationSec] audio clip
 * strictly to 48000 Hz stereo (2 channels) via OfflineAudioContext, applying the exact
 * Epicenter 50-80 Hz Bass Boost BiquadFilterNode + DynamicsCompressorNode chain if enabled.
 */
async function resampleAndTrimTo48kStereo(
  sourceBuffer: AudioBuffer,
  offsetSec: number,
  durationSec: number,
  bassBoost: BassBoostSettings,
  playbackRate = 1.0,
  fadeInOut = false
): Promise<AudioBuffer> {
  const safeDuration = Math.max(0.5, durationSec);
  const safeRate = Math.max(0.5, Math.min(1.5, playbackRate));
  const totalFrames = Math.max(AAC_FRAME_SAMPLES, Math.ceil(safeDuration * TARGET_SAMPLE_RATE));

  const OfflineCtxCtor =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;

  if (!OfflineCtxCtor) {
    throw new Error('Este navegador no soporta OfflineAudioContext para normalizar audio a 48 kHz.');
  }

  const offlineCtx = new OfflineCtxCtor(TARGET_CHANNELS, totalFrames, TARGET_SAMPLE_RATE);
  const src = offlineCtx.createBufferSource();
  src.buffer = sourceBuffer;
  src.playbackRate.value = safeRate;
  // Guarantee mono sources upmix cleanly into both L and R channels
  src.channelCountMode = 'explicit';
  src.channelInterpretation = 'speakers';

  const fadeGain = offlineCtx.createGain();
  if (fadeInOut) {
    const fadeInDur = Math.min(0.65, safeDuration * 0.15);
    const fadeOutDur = Math.min(0.85, safeDuration * 0.2);
    const fadeOutStart = Math.max(fadeInDur, safeDuration - fadeOutDur);
    fadeGain.gain.setValueAtTime(0.0001, 0);
    fadeGain.gain.linearRampToValueAtTime(1.0, fadeInDur);
    fadeGain.gain.setValueAtTime(1.0, fadeOutStart);
    fadeGain.gain.linearRampToValueAtTime(0.0001, safeDuration);
  } else {
    fadeGain.gain.setValueAtTime(1.0, 0);
  }
  fadeGain.connect(offlineCtx.destination);

  if (bassBoost.enabled || bassBoost.reverbEnabled) {
    const dsp = createBassBoostChain(offlineCtx, bassBoost);
    src.connect(dsp.input);
    dsp.output.connect(fadeGain);
  } else {
    src.connect(fadeGain);
  }

  const safeOffset = Math.max(0, Math.min(sourceBuffer.duration, offsetSec));
  const available = Math.max(0, sourceBuffer.duration - safeOffset);
  if (available > 0.01) {
    src.start(0, safeOffset, Math.min(safeDuration * safeRate, available));
  }

  const rendered = await offlineCtx.startRendering();
  return rendered;
}

/**
 * Converts a WebCodecs BufferSource into a clean tightly-packed Uint8Array.
 */
function toUint8Array(src: AllowSharedBufferSource | undefined): Uint8Array | null {
  if (!src) return null;
  if (src instanceof Uint8Array) {
    return src.byteLength > 0 ? new Uint8Array(src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength)) : null;
  }
  if (ArrayBuffer.isView(src)) {
    return src.byteLength > 0 ? new Uint8Array(src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength)) : null;
  }
  if (src instanceof ArrayBuffer) {
    return src.byteLength > 0 ? new Uint8Array(src.slice(0)) : null;
  }
  return null;
}

/**
 * Ensures metadata passed to muxer.addAudioChunk always carries a valid 2-byte AAC-LC 48kHz stereo
 * AudioSpecificConfig (esds), preventing Safari WebKit from wiping mp4-muxer's decoderConfig
 * with `description: undefined` (which makes iPadOS Photos treat the video as silent).
 */
function sanitizeAacChunkMetadata(
  meta: EncodedAudioChunkMetadata | undefined,
  isFirstChunk: boolean
): EncodedAudioChunkMetadata | undefined {
  if (!meta && !isFirstChunk) return undefined;

  const rawDesc = toUint8Array(meta?.decoderConfig?.description);

  // Valid bare AudioSpecificConfig for AAC-LC is typically 2..5 bytes.
  // If Safari omitted `description` (undefined/empty) or wrapped a full esds atom (>16 bytes),
  // substitute the exact ISO 14496-3 ASC for AAC-LC 48kHz stereo [0x11, 0x90].
  let validDesc: Uint8Array;
  if (rawDesc && rawDesc.byteLength >= 2 && rawDesc.byteLength <= 16) {
    validDesc = rawDesc;
  } else {
    validDesc = AAC_LC_48K_STEREO_ASC;
  }

  if (meta?.decoderConfig || isFirstChunk) {
    return {
      ...(meta ?? {}),
      decoderConfig: {
        ...(meta?.decoderConfig ?? {}),
        codec: 'mp4a.40.2',
        sampleRate: TARGET_SAMPLE_RATE,
        numberOfChannels: TARGET_CHANNELS,
        description: validDesc,
      },
    };
  }

  return meta;
}

/**
 * Detects whether an EncodedAudioChunk unexpectedly contains a 7/9-byte ADTS header
 * (sync word 0xFFF) and strips it to raw AAC access unit bytes for MP4 muxing.
 */
function extractRawAacIfAdts(chunk: EncodedAudioChunk): Uint8Array | null {
  if (chunk.byteLength <= 7) return null;
  const bytes = new Uint8Array(chunk.byteLength);
  chunk.copyTo(bytes);
  // ADTS syncword is 12 bits of 1s (0xFF, top nibble 0xF) and layer bits (bits 1..2 of byte1) == 00
  const isAdtsSync = bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0;
  if (!isAdtsSync) return null;

  // Verify declared ADTS frame length matches chunk length to avoid false positives
  const frameLen =
    ((bytes[3] & 0x03) << 11) | (bytes[4] << 3) | ((bytes[5] & 0xe0) >> 5);
  if (frameLen !== bytes.byteLength) return null;

  const protectionAbsent = (bytes[1] & 0x01) === 1;
  const headerLen = protectionAbsent ? 7 : 9;
  if (bytes.byteLength <= headerLen) return null;
  return bytes.subarray(headerLen);
}

/**
 * Checks whether an exported MP4 buffer genuinely contains an audio track ('soun' + 'mp4a' atoms).
 */
async function verifyMp4HasAudioTrack(blob: Blob): Promise<boolean> {
  if (!blob.type.includes('mp4')) return true;
  try {
    // Check header & trailer regions where moov/trak/mdia/hdlr/stsd atoms live
    const size = blob.size;
    const headLen = Math.min(size, 256 * 1024);
    const tailStart = Math.max(0, size - 256 * 1024);
    const headBytes = new Uint8Array(await blob.slice(0, headLen).arrayBuffer());
    const tailBytes =
      tailStart > 0 ? new Uint8Array(await blob.slice(tailStart, size).arrayBuffer()) : null;

    const containsAscii = (buf: Uint8Array, needle: string): boolean => {
      const codes = Array.from(needle).map((c) => c.charCodeAt(0));
      outer: for (let i = 0; i <= buf.length - codes.length; i++) {
        for (let j = 0; j < codes.length; j++) {
          if (buf[i + j] !== codes[j]) continue outer;
        }
        return true;
      }
      return false;
    };

    const hasSoun =
      containsAscii(headBytes, 'soun') || (tailBytes ? containsAscii(tailBytes, 'soun') : false);
    const hasMp4a =
      containsAscii(headBytes, 'mp4a') || (tailBytes ? containsAscii(tailBytes, 'mp4a') : false);
    return hasSoun && hasMp4a;
  } catch {
    return true;
  }
}

export async function detectExportCapabilities(): Promise<ExportCapabilities> {
  const videoCodec = await detectSupportedVideoCodec(30);
  const aacCfg = await detectSupportedAacConfig();
  const aacWebCodecsSupported = Boolean(aacCfg);
  const webCodecsMp4 = Boolean(videoCodec && aacWebCodecsSupported);
  const mediaRecorderMime = pickBestMediaRecorderMime();
  const safariNativeMp4 = Boolean(mediaRecorderMime && mediaRecorderMime.startsWith('video/mp4'));

  let recommendedLabel = 'MP4 compatible';
  let warningMessage: string | null = null;

  if (webCodecsMp4) {
    recommendedLabel = 'Motor rápido MP4 (WebCodecs H.264 + AAC 48 kHz estéreo)';
  } else if (safariNativeMp4) {
    recommendedLabel = 'Motor nativo Safari MP4 (MediaRecorder H.264 + AAC)';
    warningMessage =
      'Aviso: Safari en este dispositivo no soporta AudioEncoder AAC en WebCodecs. Se usará automáticamente MediaRecorder nativo para incluir el audio real en tu MP4.';
  } else if (mediaRecorderMime) {
    recommendedLabel = `Grabación directa (${mediaRecorderMime.split(';')[0]})`;
    warningMessage =
      'Aviso: AudioEncoder AAC no está disponible en este navegador. Se usará MediaRecorder como respaldo con audio.';
  } else {
    warningMessage =
      'Aviso: Tu navegador no reporta soporte para WebCodecs AAC ni MediaRecorder MP4.';
  }

  return {
    webCodecsMp4,
    aacWebCodecsSupported,
    safariNativeMp4,
    mediaRecorderMime,
    recommendedLabel,
    warningMessage,
  };
}

/**
 * Exports a 1080x1920 vertical MP4 with verified 48kHz stereo AAC audio for iPadOS Photos / QuickTime.
 */
export async function exportUltraBassVideo(options: ExportOptions): Promise<ExportResult> {
  const {
    config,
    audioBuffer,
    audioContext,
    backgroundImg,
    backgroundVideo = null,
    backgroundImages = [],
    bassDrops = [],
    logoImg,
    speakerImg,
    fps = config.exportFps || 30,
    enginePreference = 'auto',
    signal,
    onProgress,
  } = options;

  const durationSec = Math.max(1, config.clipDurationSeconds);
  const offsetSec = Math.max(0, config.audioStartOffsetSeconds);
  const playbackRate = Math.max(0.5, Math.min(1.5, config.audioPlaybackRate || 1.0));
  const bitrateBps = Math.max(4_000_000, (config.exportBitrateMbps || 12) * 1_000_000);
  const { width: outW, height: outH } = getFormatDimensions(config.videoFormat);

  // Step 1: ALWAYS normalize & trim the audio segment to 48000 Hz stereo via OfflineAudioContext
  // applying Bass Boost DSP, Reverb, Slowed+Bass playbackRate, and Fade In/Out if enabled
  onProgress?.(
    0.02,
    config.bassBoostEnabled || config.reverbEnabled
      ? `Aplicando Audio Pro (+${config.bassBoostGainDb} dB) y normalizando a 48 kHz...`
      : 'Normalizando audio a 48 kHz estéreo (OfflineAudioContext)...'
  );
  const normalizedAudio48k = await resampleAndTrimTo48kStereo(
    audioBuffer,
    offsetSec,
    durationSec,
    {
      enabled: config.bassBoostEnabled,
      gainDb: config.bassBoostGainDb,
      subPump: config.bassBoostSubPump,
      reverbEnabled: config.reverbEnabled,
      reverbMix: config.reverbMix,
    },
    playbackRate,
    config.exportFadeInOut
  );

  const videoCodec =
    enginePreference !== 'mediarecorder'
      ? await detectSupportedVideoCodec(fps, outW, outH, bitrateBps)
      : null;
  const aacConfig = enginePreference !== 'mediarecorder' ? await detectSupportedAacConfig() : null;

  const useWebCodecs = Boolean(videoCodec && aacConfig);

  if (useWebCodecs && videoCodec && aacConfig) {
    try {
      const result = await exportWithWebCodecs({
        config,
        sourceAudioBuffer: audioBuffer,
        normalizedAudio48k,
        backgroundImg,
        backgroundVideo,
        backgroundImages,
        bassDrops,
        logoImg,
        speakerImg,
        fps,
        bitrateBps,
        playbackRate,
        videoCodec,
        aacConfig,
        signal,
        onProgress,
      });

      if (result.audioVerified) {
        return result;
      }

      // If WebCodecs produced a video without verified AAC audio, fall back immediately
      if (enginePreference === 'webcodecs') {
        throw new Error(
          'WebCodecs AudioEncoder no pudo generar una pista de audio AAC válida en este navegador. Cambia el motor a "Auto" o "Safari Nativo".'
        );
      }
      onProgress?.(
        0.04,
        'AudioEncoder no generó AAC compatible en Safari; cambiando a MediaRecorder con audio real...'
      );
    } catch (err) {
      if (signal?.aborted) throw err;
      if (enginePreference === 'webcodecs') throw err;
      onProgress?.(
        0.04,
        'AudioEncoder AAC no compatible en esta sesión; cambiando a MediaRecorder con audio real...'
      );
    }
  } else if (enginePreference === 'webcodecs') {
    throw new Error(
      'AudioEncoder no soporta AAC (mp4a.40.2) a 48 kHz estéreo en este navegador. Selecciona "Auto" o "Safari Nativo" para exportar con audio.'
    );
  }

  const fallbackNotice =
    enginePreference === 'auto' && !useWebCodecs
      ? 'AudioEncoder AAC no está disponible en esta versión de Safari; se exportó usando MediaRecorder nativo con audio real.'
      : enginePreference === 'auto' && useWebCodecs
        ? 'Se activó el respaldo MediaRecorder con audio real para garantizar compatibilidad en Fotos de iPadOS.'
        : undefined;

  return await exportWithMediaRecorder({
    config,
    sourceAudioBuffer: audioBuffer,
    normalizedAudio48k,
    audioContext,
    backgroundImg,
    backgroundVideo,
    backgroundImages,
    bassDrops,
    logoImg,
    speakerImg,
    fps,
    bitrateBps,
    playbackRate,
    notice: fallbackNotice,
    signal,
    onProgress,
  });
}

function seekVideoFrame(video: HTMLVideoElement, targetSec: number): Promise<void> {
  return new Promise((resolve) => {
    if (!Number.isFinite(targetSec) || Math.abs(video.currentTime - targetSec) < 0.008) {
      resolve();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', finish);
      clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, 140);
    video.addEventListener('seeked', finish, { once: true });
    video.currentTime = targetSec;
  });
}

async function exportWithWebCodecs(params: {
  config: StudioConfig;
  sourceAudioBuffer: AudioBuffer;
  normalizedAudio48k: AudioBuffer;
  backgroundImg: HTMLImageElement | null;
  backgroundVideo: HTMLVideoElement | null;
  backgroundImages: HTMLImageElement[];
  bassDrops: number[];
  logoImg: HTMLImageElement | null;
  speakerImg: HTMLImageElement | null;
  fps: number;
  bitrateBps: number;
  playbackRate: number;
  videoCodec: string;
  aacConfig: AacEncoderConfigWithFormat;
  signal?: AbortSignal;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<ExportResult> {
  const {
    config,
    sourceAudioBuffer,
    normalizedAudio48k,
    backgroundImg,
    backgroundVideo,
    backgroundImages,
    bassDrops,
    logoImg,
    speakerImg,
    fps,
    bitrateBps,
    playbackRate,
    videoCodec,
    aacConfig,
    signal,
    onProgress,
  } = params;

  const durationSec = Math.max(1, config.clipDurationSeconds);
  const offsetSec = Math.max(0, config.audioStartOffsetSeconds);
  const totalFrames = Math.round(durationSec * fps);
  const { width: outW, height: outH } = getFormatDimensions(config.videoFormat);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo crear el lienzo 2D para exportar.');

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: outW,
      height: outH,
      frameRate: fps,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: TARGET_CHANNELS,
      sampleRate: TARGET_SAMPLE_RATE,
    },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encoderError: Error | null = null;
  let audioChunksAdded = 0;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e));
    },
  });

  videoEncoder.configure({
    codec: videoCodec,
    width: outW,
    height: outH,
    bitrate: bitrateBps,
    framerate: fps,
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => {
      const isFirst = audioChunksAdded === 0;
      const safeMeta = sanitizeAacChunkMetadata(meta, isFirst);
      const strippedAdts = extractRawAacIfAdts(chunk);
      if (strippedAdts) {
        const defaultDurUs = Math.round((AAC_FRAME_SAMPLES / TARGET_SAMPLE_RATE) * 1_000_000);
        muxer.addAudioChunkRaw(
          strippedAdts,
          chunk.type,
          chunk.timestamp,
          chunk.duration ?? defaultDurUs,
          safeMeta
        );
      } else {
        // Pass BOTH chunk and meta so mp4-muxer writes QuickTime/iOS-compatible esds / AudioSpecificConfig
        muxer.addAudioChunk(chunk, safeMeta);
      }
      audioChunksAdded++;
    },
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e));
    },
  });

  audioEncoder.configure(aacConfig);

  try {
    // 1. Encode 48000 Hz stereo f32-planar audio packets (exact 1024-sample AAC frames)
    onProgress?.(0.05, 'Codificando audio AAC 48 kHz estéreo...');
    const leftChannel = normalizedAudio48k.getChannelData(0);
    const rightChannel =
      normalizedAudio48k.numberOfChannels > 1
        ? normalizedAudio48k.getChannelData(1)
        : leftChannel;
    const totalAudioFrames = normalizedAudio48k.length;

    for (let frameOffset = 0; frameOffset < totalAudioFrames; frameOffset += AAC_FRAME_SAMPLES) {
      if (signal?.aborted) throw new Error('Exportación cancelada.');
      if (encoderError) throw encoderError;

      const count = Math.min(AAC_FRAME_SAMPLES, totalAudioFrames - frameOffset);
      // Strictly non-interleaved planar layout: [all Left samples, all Right samples]
      const planar = new Float32Array(count * TARGET_CHANNELS);
      planar.set(leftChannel.subarray(frameOffset, frameOffset + count), 0);
      planar.set(rightChannel.subarray(frameOffset, frameOffset + count), count);

      const timestampUs = Math.round((frameOffset / TARGET_SAMPLE_RATE) * 1_000_000);
      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: TARGET_SAMPLE_RATE,
        numberOfFrames: count,
        numberOfChannels: TARGET_CHANNELS,
        timestamp: timestampUs,
        data: planar,
      });

      audioEncoder.encode(audioData);
      audioData.close();

      if (audioEncoder.encodeQueueSize > 24) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    // Flush audio encoder early to catch any Safari AAC error immediately
    await audioEncoder.flush();
    if (encoderError) throw encoderError;
    if (audioChunksAdded === 0) {
      throw new Error('AudioEncoder no produjo paquetes AAC válidos.');
    }

    // 2. Render & encode video frame-by-frame (deterministic 0 dropped frames)
    const frameDurationUs = Math.round(1_000_000 / fps);
    if (backgroundVideo) {
      backgroundVideo.pause();
    }
    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) throw new Error('Exportación cancelada.');
      if (encoderError) throw encoderError;

      const clipTime = frame / fps;
      const absAudioTime = offsetSec + clipTime * playbackRate;

      if (backgroundVideo && backgroundVideo.duration > 0) {
        const loopTarget =
          (clipTime * Math.max(0.25, config.bgVideoSpeed || 1.0)) % backgroundVideo.duration;
        await seekVideoFrame(backgroundVideo, loopTarget);
      }

      const metrics = analyzeBassAtTime(sourceAudioBuffer, absAudioTime, fps, {
        sensitivity: config.sensitivity,
        smoothing: config.smoothing,
        bassFocus: config.bassFocus,
        bassThreshold: config.bassThreshold,
      });

      renderUltraBassFrame({
        ctx,
        config,
        metrics,
        backgroundImg,
        backgroundVideo,
        backgroundImages,
        bassDrops,
        logoImg,
        speakerImg,
        clipTimeSec: clipTime,
        clipDurationSec: durationSec,
        fps,
      });

      const videoFrame = new VideoFrame(canvas, {
        timestamp: Math.round(clipTime * 1_000_000),
        duration: frameDurationUs,
      });

      videoEncoder.encode(videoFrame, { keyFrame: frame % (fps * 2) === 0 });
      videoFrame.close();

      if (videoEncoder.encodeQueueSize > 8 || frame % 4 === 0) {
        onProgress?.(
          0.12 + (frame / totalFrames) * 0.83,
          `Renderizando MP4 (${fps} FPS) cuadro ${frame + 1} de ${totalFrames}...`
        );
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    onProgress?.(0.96, 'Finalizando MP4 con audio AAC 48 kHz...');
    // Flush BOTH encoders explicitly before muxer.finalize()
    await audioEncoder.flush();
    await videoEncoder.flush();
    if (encoderError) throw encoderError;

    muxer.finalize();

    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const audioVerified = audioChunksAdded > 0 && (await verifyMp4HasAudioTrack(blob));
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const fmtTag = config.videoFormat === '16:9' ? '16x9' : '9x16';

    onProgress?.(1, '¡Video MP4 listo con audio AAC 48 kHz estéreo!');
    return {
      blob,
      filename: `ultra-bass-${fmtTag}-${stamp}.mp4`,
      mimeType: 'video/mp4',
      engineUsed: 'webcodecs',
      audioVerified,
      audioChunksCount: audioChunksAdded,
    };
  } finally {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // Ignore cleanup errors
    }
    try {
      if (audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {
      // Ignore cleanup errors
    }
  }
}

async function exportWithMediaRecorder(params: {
  config: StudioConfig;
  sourceAudioBuffer: AudioBuffer;
  normalizedAudio48k: AudioBuffer;
  audioContext: AudioContext;
  backgroundImg: HTMLImageElement | null;
  backgroundVideo: HTMLVideoElement | null;
  backgroundImages: HTMLImageElement[];
  bassDrops: number[];
  logoImg: HTMLImageElement | null;
  speakerImg: HTMLImageElement | null;
  fps: number;
  bitrateBps: number;
  playbackRate: number;
  notice?: string;
  signal?: AbortSignal;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<ExportResult> {
  const {
    config,
    sourceAudioBuffer,
    normalizedAudio48k,
    audioContext,
    backgroundImg,
    backgroundVideo,
    backgroundImages,
    bassDrops,
    logoImg,
    speakerImg,
    fps,
    bitrateBps,
    playbackRate,
    notice,
    signal,
    onProgress,
  } = params;

  const mimeType = pickBestMediaRecorderMime();
  if (!mimeType) {
    throw new Error('Este navegador no soporta grabación de video (MediaRecorder).');
  }

  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }

  const durationSec = Math.max(1, config.clipDurationSeconds);
  const offsetSec = Math.max(0, config.audioStartOffsetSeconds);
  const { width: outW, height: outH } = getFormatDimensions(config.videoFormat);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo crear el lienzo 2D para exportar.');

  if (backgroundVideo) {
    backgroundVideo.currentTime = 0;
    backgroundVideo.muted = true;
    backgroundVideo.loop = true;
    backgroundVideo.playbackRate = Math.max(0.25, config.bgVideoSpeed || 1.0);
    void backgroundVideo.play().catch(() => {});
  }

  // Paint frame 0 before capturing stream so first keyframe is never black on Safari
  const initialMetrics = analyzeBassAtTime(sourceAudioBuffer, offsetSec, fps, {
    sensitivity: config.sensitivity,
    smoothing: config.smoothing,
    bassFocus: config.bassFocus,
    bassThreshold: config.bassThreshold,
  });
  renderUltraBassFrame({
    ctx,
    config,
    metrics: initialMetrics,
    backgroundImg,
    backgroundVideo,
    backgroundImages,
    bassDrops,
    logoImg,
    speakerImg,
    clipTimeSec: 0,
    clipDurationSec: durationSec,
    fps,
  });

  const canvasStream = canvas.captureStream(fps);
  const audioDest = audioContext.createMediaStreamDestination();

  // Feed an imperceptible keep-alive oscillator into audioDest BEFORE recorder.start()
  // so Safari's AVAssetWriter always detects live audio frames on frame 0 and registers the AAC track.
  const keepAliveOsc = audioContext.createOscillator();
  const keepAliveGain = audioContext.createGain();
  keepAliveGain.gain.value = 0.00001;
  keepAliveOsc.connect(keepAliveGain);
  keepAliveGain.connect(audioDest);
  keepAliveOsc.start();

  // Keep hardware audio clock active on Safari iPadOS
  const silentMonitor = audioContext.createGain();
  silentMonitor.gain.value = 0.0001;
  silentMonitor.connect(audioContext.destination);

  // Use the already-trimmed 48kHz stereo buffer so audio starts cleanly at 0s
  const audioSource = audioContext.createBufferSource();
  audioSource.buffer = normalizedAudio48k;
  audioSource.connect(audioDest);
  audioSource.connect(silentMonitor);

  const combinedTracks: MediaStreamTrack[] = [
    ...canvasStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ];
  const combinedStream = new MediaStream(combinedTracks);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: bitrateBps,
    audioBitsPerSecond: 192_000,
  });

  return await new Promise<ExportResult>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      try {
        audioSource.stop();
        audioSource.disconnect();
      } catch {
        // Ignore
      }
      try {
        keepAliveOsc.stop();
        keepAliveOsc.disconnect();
        keepAliveGain.disconnect();
        silentMonitor.disconnect();
      } catch {
        // Ignore
      }
      combinedTracks.forEach((t) => t.stop());
    };

    const onAbort = () => {
      if (finished) return;
      finished = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // Ignore
      }
      cleanup();
      reject(new Error('Exportación cancelada.'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    recorder.onerror = (ev) => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error(`Error en MediaRecorder: ${String(ev)}`));
    };

    recorder.onstop = async () => {
      if (finished) return;
      finished = true;
      cleanup();
      const baseMime = mimeType.split(';')[0];
      const ext = baseMime === 'video/mp4' ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: baseMime });
      const audioVerified = await verifyMp4HasAudioTrack(blob);
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const fmtTag = config.videoFormat === '16:9' ? '16x9' : '9x16';
      onProgress?.(1, '¡Video listo!');
      resolve({
        blob,
        filename: `ultra-bass-${fmtTag}-${stamp}.${ext}`,
        mimeType: baseMime,
        engineUsed: 'mediarecorder',
        audioVerified,
        notice: !audioVerified
          ? 'Aviso: Safari generó el archivo sin pista de audio detectable. Verifica que el iPad no tenga el modo Silencio/restricción de audio activa y vuelve a intentar.'
          : notice,
      });
    };

    // Start trimmed 48kHz stereo audio immediately, then start recorder locked to audioContext clock
    const startAudioCtxTime = audioContext.currentTime + 0.04;
    audioSource.start(startAudioCtxTime, 0, durationSec);
    recorder.start(500);
    onProgress?.(0.02, 'Grabando MP4 con audio real en tiempo real (mantén Safari abierto)...');

    const tick = () => {
      if (finished) return;
      const elapsed = Math.max(0, audioContext.currentTime - startAudioCtxTime);
      const clampedElapsed = Math.min(durationSec, elapsed);

      const metrics = analyzeBassAtTime(
        sourceAudioBuffer,
        offsetSec + clampedElapsed * playbackRate,
        fps,
        {
          sensitivity: config.sensitivity,
          smoothing: config.smoothing,
          bassFocus: config.bassFocus,
          bassThreshold: config.bassThreshold,
        }
      );

      renderUltraBassFrame({
        ctx,
        config,
        metrics,
        backgroundImg,
        backgroundVideo,
        backgroundImages,
        bassDrops,
        logoImg,
        speakerImg,
        clipTimeSec: clampedElapsed,
        clipDurationSec: durationSec,
        fps,
      });

      const pct = Math.min(0.98, clampedElapsed / durationSec);
      onProgress?.(
        pct,
        `Grabando MP4 con audio (${clampedElapsed.toFixed(1)}s / ${durationSec}s)...`
      );

      if (elapsed >= durationSec + 0.08) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}

/**
 * Triggers native iPadOS Share Sheet ("Guardar video" directly to Photos) if supported,
 * otherwise falls back to standard browser file download to iPad Files.
 */
export async function shareOrSaveVideo(
  blob: Blob,
  filename: string,
  mimeType: string
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: mimeType });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Ultra Bass 9:16',
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  downloadVideoBlob(blob, filename);
  return 'downloaded';
}

export function downloadVideoBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

/**
 * Exports ONLY the processed audio clip (Bass Boost + Slowed+Bass + Reverb + Fade In/Out)
 * as a 48 kHz 16-bit stereo WAV file without rendering video.
 */
export async function exportAudioWav(
  config: StudioConfig,
  audioBuffer: AudioBuffer
): Promise<{ blob: Blob; filename: string }> {
  const durationSec = Math.max(1, config.clipDurationSeconds);
  const offsetSec = Math.max(0, config.audioStartOffsetSeconds);
  const playbackRate = Math.max(0.5, Math.min(1.5, config.audioPlaybackRate || 1.0));

  const rendered = await resampleAndTrimTo48kStereo(
    audioBuffer,
    offsetSec,
    durationSec,
    {
      enabled: config.bassBoostEnabled,
      gainDb: config.bassBoostGainDb,
      subPump: config.bassBoostSubPump,
      reverbEnabled: config.reverbEnabled,
      reverbMix: config.reverbMix,
    },
    playbackRate,
    config.exportFadeInOut
  );

  const blob = encodeWav16BitStereo(rendered);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return {
    blob,
    filename: `ultra-bass-audio-${stamp}.wav`,
  };
}

function encodeWav16BitStereo(buffer: AudioBuffer): Blob {
  const numChannels = 2;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = numFrames * blockAlign;
  const wav = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(wav);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([wav], { type: 'audio/wav' });
}
