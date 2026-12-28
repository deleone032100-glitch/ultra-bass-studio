import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { analyzeBassAtTime } from '../audio/bassAnalyzer';
import { renderUltraBassFrame, VIDEO_HEIGHT, VIDEO_WIDTH } from '../renderer/canvasRenderer';
import { ExportEnginePreference, StudioConfig } from '../types/studio';

export interface ExportOptions {
  config: StudioConfig;
  audioBuffer: AudioBuffer;
  audioContext: AudioContext;
  backgroundImg: HTMLImageElement | null;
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
}

export interface ExportCapabilities {
  webCodecsMp4: boolean;
  safariNativeMp4: boolean;
  mediaRecorderMime: string | null;
  recommendedLabel: string;
}

const H264_CODECS = [
  'avc1.640028', // High Profile Level 4.0 (1080x1920@30)
  'avc1.4d002a', // Main Profile Level 4.2
  'avc1.42E028', // Baseline Level 4.0
];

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

async function detectSupportedVideoCodec(fps: number): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  for (const codec of H264_CODECS) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        bitrate: 6_500_000,
        framerate: fps,
      });
      if (support.supported) return codec;
    } catch {
      // Try next codec profile
    }
  }
  return null;
}

async function detectSupportedAacCodec(sampleRate: number, numberOfChannels: number): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    return false;
  }
  try {
    const support = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate,
      numberOfChannels,
      bitrate: 192_000,
    });
    return Boolean(support.supported);
  } catch {
    return false;
  }
}

export async function detectExportCapabilities(): Promise<ExportCapabilities> {
  const videoCodec = await detectSupportedVideoCodec(30);
  const aacOk = await detectSupportedAacCodec(48000, 2);
  const webCodecsMp4 = Boolean(videoCodec && aacOk);
  const mediaRecorderMime = pickBestMediaRecorderMime();
  const safariNativeMp4 = Boolean(mediaRecorderMime && mediaRecorderMime.startsWith('video/mp4'));

  let recommendedLabel = 'MP4 compatible';
  if (webCodecsMp4) {
    recommendedLabel = 'Motor rápido MP4 (WebCodecs H.264 + AAC)';
  } else if (safariNativeMp4) {
    recommendedLabel = 'Motor nativo Safari MP4 (H.264 + AAC)';
  } else if (mediaRecorderMime) {
    recommendedLabel = `Grabación directa (${mediaRecorderMime.split(';')[0]})`;
  }

  return {
    webCodecsMp4,
    safariNativeMp4,
    mediaRecorderMime,
    recommendedLabel,
  };
}

/**
 * Exports a 1080x1920 vertical video with synchronized audio.
 * Automatically picks the fastest/most reliable MP4 engine for Safari on iPadOS.
 */
export async function exportUltraBassVideo(options: ExportOptions): Promise<ExportResult> {
  const {
    config,
    audioBuffer,
    audioContext,
    backgroundImg,
    logoImg,
    speakerImg,
    fps = 30,
    enginePreference = 'auto',
    signal,
    onProgress,
  } = options;

  const numChannels = Math.min(2, Math.max(1, audioBuffer.numberOfChannels));
  const sampleRate = audioBuffer.sampleRate;

  const videoCodec = enginePreference !== 'mediarecorder' ? await detectSupportedVideoCodec(fps) : null;
  const aacSupported =
    enginePreference !== 'mediarecorder'
      ? await detectSupportedAacCodec(sampleRate, numChannels)
      : false;

  const useWebCodecs = Boolean(videoCodec && aacSupported);

  if (useWebCodecs && videoCodec) {
    try {
      return await exportWithWebCodecs({
        config,
        audioBuffer,
        backgroundImg,
        logoImg,
        speakerImg,
        fps,
        videoCodec,
        numChannels,
        sampleRate,
        signal,
        onProgress,
      });
    } catch (err) {
      if (signal?.aborted) throw err;
      // If WebCodecs fails mid-flight on an edge iPadOS build, gracefully fall back to Safari MediaRecorder
      if (enginePreference === 'webcodecs') throw err;
      onProgress?.(0.02, 'Cambiando al motor nativo Safari MP4...');
    }
  }

  return await exportWithMediaRecorder({
    config,
    audioBuffer,
    audioContext,
    backgroundImg,
    logoImg,
    speakerImg,
    fps,
    signal,
    onProgress,
  });
}

async function exportWithWebCodecs(params: {
  config: StudioConfig;
  audioBuffer: AudioBuffer;
  backgroundImg: HTMLImageElement | null;
  logoImg: HTMLImageElement | null;
  speakerImg: HTMLImageElement | null;
  fps: number;
  videoCodec: string;
  numChannels: number;
  sampleRate: number;
  signal?: AbortSignal;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<ExportResult> {
  const {
    config,
    audioBuffer,
    backgroundImg,
    logoImg,
    speakerImg,
    fps,
    videoCodec,
    numChannels,
    sampleRate,
    signal,
    onProgress,
  } = params;

  const durationSec = Math.max(1, config.clipDurationSeconds);
  const offsetSec = Math.max(0, config.audioStartOffsetSeconds);
  const totalFrames = Math.round(durationSec * fps);

  const canvas = document.createElement('canvas');
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo crear el lienzo 2D para exportar.');

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
      frameRate: fps,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: numChannels,
      sampleRate,
    },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encoderError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e));
    },
  });

  videoEncoder.configure({
    codec: videoCodec,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    bitrate: 6_500_000,
    framerate: fps,
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e));
    },
  });

  audioEncoder.configure({
    codec: 'mp4a.40.2',
    numberOfChannels: numChannels,
    sampleRate,
    bitrate: 192_000,
  });

  try {
    // 1. Encode trimmed audio segment in clean 4096-frame planar packets
    onProgress?.(0.03, 'Codificando audio AAC sincronizado...');
    const startSample = Math.floor(offsetSec * sampleRate);
    const totalAudioSamples = Math.floor(durationSec * sampleRate);
    const chunkSamples = 4096;

    const channels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(audioBuffer.getChannelData(Math.min(c, audioBuffer.numberOfChannels - 1)));
    }

    for (let pos = 0; pos < totalAudioSamples; pos += chunkSamples) {
      if (signal?.aborted) throw new Error('Exportación cancelada.');
      if (encoderError) throw encoderError;

      const count = Math.min(chunkSamples, totalAudioSamples - pos);
      const planar = new Float32Array(count * numChannels);

      for (let c = 0; c < numChannels; c++) {
        const src = channels[c];
        const dstOffset = c * count;
        for (let i = 0; i < count; i++) {
          const srcIdx = startSample + pos + i;
          planar[dstOffset + i] = srcIdx < src.length ? src[srcIdx] : 0;
        }
      }

      const timestampUs = Math.round((pos / sampleRate) * 1_000_000);
      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate,
        numberOfFrames: count,
        numberOfChannels: numChannels,
        timestamp: timestampUs,
        data: planar,
      });

      audioEncoder.encode(audioData);
      audioData.close();

      if (audioEncoder.encodeQueueSize > 20) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    // 2. Render & encode video frame-by-frame (deterministic 0 dropped frames)
    const frameDurationUs = Math.round(1_000_000 / fps);
    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) throw new Error('Exportación cancelada.');
      if (encoderError) throw encoderError;

      const clipTime = frame / fps;
      const absAudioTime = offsetSec + clipTime;

      const metrics = analyzeBassAtTime(audioBuffer, absAudioTime, fps, {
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

      // Backpressure + UI yield so iPad Safari stays responsive and never runs out of memory
      if (videoEncoder.encodeQueueSize > 8 || frame % 4 === 0) {
        onProgress?.(
          0.08 + (frame / totalFrames) * 0.87,
          `Renderizando MP4 cuadro ${frame + 1} de ${totalFrames}...`
        );
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    onProgress?.(0.96, 'Finalizando archivo MP4...');
    await Promise.all([videoEncoder.flush(), audioEncoder.flush()]);
    muxer.finalize();

    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

    onProgress?.(1, '¡Video MP4 listo!');
    return {
      blob,
      filename: `ultra-bass-9x16-${stamp}.mp4`,
      mimeType: 'video/mp4',
      engineUsed: 'webcodecs',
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
  audioBuffer: AudioBuffer;
  audioContext: AudioContext;
  backgroundImg: HTMLImageElement | null;
  logoImg: HTMLImageElement | null;
  speakerImg: HTMLImageElement | null;
  fps: number;
  signal?: AbortSignal;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<ExportResult> {
  const {
    config,
    audioBuffer,
    audioContext,
    backgroundImg,
    logoImg,
    speakerImg,
    fps,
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

  const canvas = document.createElement('canvas');
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo crear el lienzo 2D para exportar.');

  // Paint frame 0 before capturing stream so first keyframe is never black on Safari
  const initialMetrics = analyzeBassAtTime(audioBuffer, offsetSec, fps, {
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
    logoImg,
    speakerImg,
    clipTimeSec: 0,
    clipDurationSec: durationSec,
    fps,
  });

  const canvasStream = canvas.captureStream(fps);
  const audioDest = audioContext.createMediaStreamDestination();

  // Keep hardware audio clock active on Safari iPadOS using an almost-silent monitor node
  const silentMonitor = audioContext.createGain();
  silentMonitor.gain.value = 0.0001;
  silentMonitor.connect(audioContext.destination);

  const audioSource = audioContext.createBufferSource();
  audioSource.buffer = audioBuffer;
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
    videoBitsPerSecond: 6_500_000,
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
        silentMonitor.disconnect();
      } catch {
        // Ignore stop errors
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

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      cleanup();
      const baseMime = mimeType.split(';')[0];
      const ext = baseMime === 'video/mp4' ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: baseMime });
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      onProgress?.(1, '¡Video listo!');
      resolve({
        blob,
        filename: `ultra-bass-9x16-${stamp}.${ext}`,
        mimeType: baseMime,
        engineUsed: 'mediarecorder',
      });
    };

    // Start audio + recorder locked to the exact same AudioContext timestamp
    const startAudioCtxTime = audioContext.currentTime + 0.05;
    const remainingFile = Math.max(0.05, audioBuffer.duration - offsetSec);
    audioSource.start(startAudioCtxTime, offsetSec, Math.min(durationSec, remainingFile));
    recorder.start(500);
    onProgress?.(0.02, 'Grabando MP4 con audio en tiempo real (mantén Safari abierto)...');

    const tick = () => {
      if (finished) return;
      const elapsed = Math.max(0, audioContext.currentTime - startAudioCtxTime);
      const clampedElapsed = Math.min(durationSec, elapsed);

      const metrics = analyzeBassAtTime(audioBuffer, offsetSec + clampedElapsed, fps, {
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

      if (elapsed >= durationSec + 0.06) {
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
export async function shareOrSaveVideo(blob: Blob, filename: string, mimeType: string): Promise<'shared' | 'downloaded'> {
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
      // If user dismissed share sheet, don't force duplicate download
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
