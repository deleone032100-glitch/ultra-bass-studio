import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Disc3 } from 'lucide-react';
import { StudioAudioEngine } from './audio/audioEngine';
import { analyzeBassAtTime, detectBassDrops, EMPTY_METRICS } from './audio/bassAnalyzer';
import { ControlsPanel } from './components/ControlsPanel';
import { PreviewPanel } from './components/PreviewPanel';
import {
  detectExportCapabilities,
  downloadVideoBlob,
  ExportCapabilities,
  ExportResult,
  exportUltraBassVideo,
  shareOrSaveVideo,
} from './exporter/mp4Exporter';
import { renderUltraBassFrame } from './renderer/canvasRenderer';
import {
  DEFAULT_STUDIO_CONFIG,
  ExportEnginePreference,
  StudioConfig,
} from './types/studio';
import {
  deleteCustomPreset,
  loadAllPresets,
  saveCustomPreset,
  StudioPreset,
} from './utils/presets';

const PREVIEW_FPS = 30;

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
}

function loadVideoFromUrl(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onloadeddata = () => resolve(video);
    video.onerror = (e) => reject(e);
    video.src = url;
    video.load();
  });
}

export default function App() {
  const [config, setConfig] = useState<StudioConfig>(DEFAULT_STUDIO_CONFIG);
  const configRef = useRef<StudioConfig>(config);
  configRef.current = config;

  const [presets, setPresets] = useState<StudioPreset[]>(() => loadAllPresets());
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioEngineRef = useRef<StudioAudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new StudioAudioEngine();
  }

  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const speakerImgRef = useRef<HTMLImageElement | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const bgObjectUrlRef = useRef<string | null>(null);
  const logoObjectUrlRef = useRef<string | null>(null);
  const speakerObjectUrlRef = useRef<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const [bgFileName, setBgFileName] = useState('troka.jpg (muestra)');
  const [hasBgVideo, setHasBgVideo] = useState(false);
  const [logoFileName, setLogoFileName] = useState('marca_personal.png (muestra)');
  const [speakerFileName, setSpeakerFileName] = useState('Bocina de muestra');
  const [speakerPreviewUrl, setSpeakerPreviewUrl] = useState<string | null>(null);
  const [hasCustomSpeaker, setHasCustomSpeaker] = useState(false);
  const [audioFileName, setAudioFileName] = useState('audio1.mp3 (muestra)');
  const [hasLogo, setHasLogo] = useState(true);
  const [hasAudio, setHasAudio] = useState(false);
  const [audioLoading, setAudioLoading] = useState(true);
  const [audioTotalDuration, setAudioTotalDuration] = useState(60);
  const [bassDrops, setBassDrops] = useState<number[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [clipTime, setClipTime] = useState(0);
  const [bassLevel, setBassLevel] = useState(0);
  const [assetVersion, setAssetVersion] = useState(0);

  const [capabilities, setCapabilities] = useState<ExportCapabilities | null>(null);
  const [enginePreference, setEnginePreference] = useState<ExportEnginePreference>('auto');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);

  useEffect(() => {
    void detectExportCapabilities().then(setCapabilities);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadDefaults = async () => {
      try {
        const [bg, logo] = await Promise.all([
          loadImageFromUrl('/assets/troka.jpg').catch(() => null),
          loadImageFromUrl('/assets/marca_personal.png').catch(() => null),
        ]);
        if (cancelled) return;
        bgImgRef.current = bg;
        logoImgRef.current = logo;
        setHasLogo(Boolean(logo));
        setAssetVersion((v) => v + 1);
      } catch {
        // Ignore missing optional demo images
      }

      try {
        setAudioLoading(true);
        const resp = await fetch('/assets/audio1.mp3');
        if (!resp.ok) throw new Error('Audio de muestra no disponible');
        const arrBuf = await resp.arrayBuffer();
        if (cancelled) return;
        const decoded = await audioEngineRef.current!.decodeArrayBuffer(arrBuf);
        if (cancelled) return;
        audioBufferRef.current = decoded;
        setAudioTotalDuration(decoded.duration);
        setHasAudio(true);
        setAssetVersion((v) => v + 1);
      } catch {
        if (!cancelled) {
          setAudioFileName('Sube tu canción MP3/WAV');
          setHasAudio(false);
        }
      } finally {
        if (!cancelled) setAudioLoading(false);
      }
    };

    void loadDefaults();

    return () => {
      cancelled = true;
      audioEngineRef.current?.dispose();
      if (bgObjectUrlRef.current) URL.revokeObjectURL(bgObjectUrlRef.current);
      if (logoObjectUrlRef.current) URL.revokeObjectURL(logoObjectUrlRef.current);
      if (speakerObjectUrlRef.current) URL.revokeObjectURL(speakerObjectUrlRef.current);
    };
  }, []);

  // Keep AudioEngine clip window & real Bass Boost DSP synced with config
  useEffect(() => {
    audioEngineRef.current?.setClipWindow(
      config.audioStartOffsetSeconds,
      config.clipDurationSeconds
    );
  }, [config.audioStartOffsetSeconds, config.clipDurationSeconds]);

  useEffect(() => {
    audioEngineRef.current?.setBassBoost({
      enabled: config.bassBoostEnabled,
      gainDb: config.bassBoostGainDb,
      subPump: config.bassBoostSubPump,
    });
  }, [config.bassBoostEnabled, config.bassBoostGainDb, config.bassBoostSubPump]);

  useEffect(() => {
    audioEngineRef.current?.setPlaybackRate(config.audioPlaybackRate);
  }, [config.audioPlaybackRate]);

  useEffect(() => {
    const vid = bgVideoRef.current;
    if (!vid) return;
    vid.playbackRate = Math.max(0.25, config.bgVideoSpeed || 1.0);
    vid.volume = Math.max(0, Math.min(1, config.bgVideoVolume));
    vid.muted = config.bgVideoVolume <= 0.01;
  }, [config.bgVideoSpeed, config.bgVideoVolume, hasBgVideo]);

  useEffect(() => {
    const vid = bgVideoRef.current;
    if (!vid || isExporting) return;
    if (isPlaying) {
      vid.playbackRate = Math.max(0.25, config.bgVideoSpeed || 1.0);
      vid.loop = true;
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, isExporting, config.bgVideoSpeed, hasBgVideo]);

  const drawFrameAt = useCallback((currentClipSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = configRef.current;
    const buf = audioBufferRef.current;
    const rate = Math.max(0.5, Math.min(1.5, cfg.audioPlaybackRate || 1.0));
    const absTime = cfg.audioStartOffsetSeconds + currentClipSec * rate;

    const metrics = buf
      ? analyzeBassAtTime(buf, absTime, PREVIEW_FPS, {
          sensitivity: cfg.sensitivity,
          smoothing: cfg.smoothing,
          bassFocus: cfg.bassFocus,
          bassThreshold: cfg.bassThreshold,
        })
      : EMPTY_METRICS;

    renderUltraBassFrame({
      ctx,
      config: cfg,
      metrics,
      backgroundImg: bgImgRef.current,
      backgroundVideo: bgVideoRef.current,
      logoImg: logoImgRef.current,
      speakerImg: speakerImgRef.current,
      clipTimeSec: currentClipSec,
      clipDurationSec: cfg.clipDurationSeconds,
      fps: PREVIEW_FPS,
    });

    setBassLevel(Math.min(1, metrics.bassEnergy));
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      drawFrameAt(clipTime);
      return;
    }

    let rafId = 0;
    const tick = () => {
      const engine = audioEngineRef.current;
      if (!engine || !engine.getIsPlaying()) {
        setIsPlaying(false);
        return;
      }
      const t = engine.getCurrentClipTime();
      setClipTime(t);
      drawFrameAt(t);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, drawFrameAt, clipTime]);

  useEffect(() => {
    if (!isPlaying) {
      drawFrameAt(clipTime);
    }
  }, [config, assetVersion, clipTime, isPlaying, drawFrameAt]);

  useEffect(() => {
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        drawFrameAt(audioEngineRef.current?.getCurrentClipTime() ?? 0);
      });
    }
  }, [drawFrameAt]);

  const handleUpdateConfig = useCallback(
    <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => {
      setConfig((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleMoveHeadlight = useCallback(
    (side: 'left' | 'right', xPct: number, yPct: number) => {
      setConfig((prev) =>
        side === 'left'
          ? { ...prev, headlightLeftX: xPct, headlightLeftY: yPct }
          : { ...prev, headlightRightX: xPct, headlightRightY: yPct }
      );
    },
    []
  );

  const handleSelectPreset = useCallback(
    (id: string) => {
      setSelectedPresetId(id);
      if (!id) return;
      const found = presets.find((p) => p.id === id);
      if (found) {
        setConfig({ ...DEFAULT_STUDIO_CONFIG, ...found.config });
      }
    },
    [presets]
  );

  const handleSavePreset = useCallback(
    (name: string) => {
      const updated = saveCustomPreset(name, configRef.current);
      setPresets(updated);
      const newest = updated[updated.length - 1];
      if (newest) setSelectedPresetId(newest.id);
    },
    []
  );

  const handleDeletePreset = useCallback((id: string) => {
    const updated = deleteCustomPreset(id);
    setPresets(updated);
    setSelectedPresetId('');
  }, []);

  const handleTogglePlay = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine || !audioBufferRef.current || isExporting) return;

    engine.getOrCreateContext();

    if (engine.getIsPlaying()) {
      const pausedAt = engine.pause();
      setClipTime(pausedAt);
      setIsPlaying(false);
    } else {
      const cfg = configRef.current;
      engine.play(cfg.audioStartOffsetSeconds, cfg.clipDurationSeconds, undefined, () => {
        setIsPlaying(false);
        setClipTime(0);
      });
      setIsPlaying(true);
    }
  }, [isExporting]);

  const handleRestart = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    engine.seek(0);
    setClipTime(0);
    if (!engine.getIsPlaying()) {
      drawFrameAt(0);
    }
  }, [drawFrameAt]);

  const handleSeek = useCallback(
    (sec: number) => {
      const engine = audioEngineRef.current;
      if (!engine) return;
      engine.seek(sec);
      setClipTime(sec);
      if (!engine.getIsPlaying()) {
        drawFrameAt(sec);
      }
    },
    [drawFrameAt]
  );

  const handleSelectBackgroundFile = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    const isVideo =
      file.type.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(file.name);
    try {
      if (isVideo) {
        const vid = await loadVideoFromUrl(url);
        if (bgObjectUrlRef.current) URL.revokeObjectURL(bgObjectUrlRef.current);
        bgVideoRef.current?.pause();
        bgObjectUrlRef.current = url;
        bgVideoRef.current = vid;
        bgImgRef.current = null;
        setHasBgVideo(true);
        setBgFileName(file.name);
        setAssetVersion((v) => v + 1);
      } else {
        const img = await loadImageFromUrl(url);
        if (bgObjectUrlRef.current) URL.revokeObjectURL(bgObjectUrlRef.current);
        bgVideoRef.current?.pause();
        bgVideoRef.current = null;
        bgObjectUrlRef.current = url;
        bgImgRef.current = img;
        setHasBgVideo(false);
        setBgFileName(file.name);
        setAssetVersion((v) => v + 1);
      }
    } catch {
      URL.revokeObjectURL(url);
    }
  }, []);

  const handleSelectLogoFile = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImageFromUrl(url);
      if (logoObjectUrlRef.current) URL.revokeObjectURL(logoObjectUrlRef.current);
      logoObjectUrlRef.current = url;
      logoImgRef.current = img;
      setLogoFileName(file.name);
      setHasLogo(true);
      setConfig((prev) =>
        prev.centerMode === 'none' || prev.centerMode === 'text'
          ? { ...prev, centerMode: 'logo' }
          : prev
      );
      setAssetVersion((v) => v + 1);
    } catch {
      URL.revokeObjectURL(url);
    }
  }, []);

  const handleClearLogo = useCallback(() => {
    if (logoObjectUrlRef.current) {
      URL.revokeObjectURL(logoObjectUrlRef.current);
      logoObjectUrlRef.current = null;
    }
    logoImgRef.current = null;
    setHasLogo(false);
    setLogoFileName('Sin logo');
    setAssetVersion((v) => v + 1);
  }, []);

  const handleSelectSpeakerFile = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImageFromUrl(url);
      if (speakerObjectUrlRef.current) URL.revokeObjectURL(speakerObjectUrlRef.current);
      speakerObjectUrlRef.current = url;
      speakerImgRef.current = img;
      setSpeakerPreviewUrl(url);
      setSpeakerFileName(file.name);
      setHasCustomSpeaker(true);
      setConfig((prev) => (prev.showSpeakers ? prev : { ...prev, showSpeakers: true }));
      setAssetVersion((v) => v + 1);
    } catch {
      URL.revokeObjectURL(url);
    }
  }, []);

  const handleClearSpeaker = useCallback(() => {
    if (speakerObjectUrlRef.current) {
      URL.revokeObjectURL(speakerObjectUrlRef.current);
      speakerObjectUrlRef.current = null;
    }
    speakerImgRef.current = null;
    setSpeakerPreviewUrl(null);
    setHasCustomSpeaker(false);
    setSpeakerFileName('Bocina de muestra');
    setAssetVersion((v) => v + 1);
  }, []);

  const handleSelectAudioFile = useCallback(async (file: File) => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    engine.getOrCreateContext();
    setAudioLoading(true);
    setIsPlaying(false);
    setExportResult(null);
    setExportError(null);
    setBassDrops([]);
    try {
      const arrBuf = await file.arrayBuffer();
      const decoded = await engine.decodeArrayBuffer(arrBuf);
      audioBufferRef.current = decoded;
      setAudioFileName(file.name);
      setAudioTotalDuration(decoded.duration);
      setHasAudio(true);
      setClipTime(0);
      setConfig((prev) => ({
        ...prev,
        audioStartOffsetSeconds:
          prev.audioStartOffsetSeconds >= decoded.duration - 2
            ? 0
            : prev.audioStartOffsetSeconds,
      }));
      setAssetVersion((v) => v + 1);
    } catch {
      setExportError('No se pudo leer este archivo de audio. Usa un MP3, WAV o M4A válido.');
    } finally {
      setAudioLoading(false);
    }
  }, []);

  const handleDetectBassDrops = useCallback(() => {
    const buf = audioBufferRef.current;
    if (!buf) return;
    const drops = detectBassDrops(buf, 10);
    setBassDrops(drops);
    if (drops.length > 0) {
      setConfig((prev) => ({ ...prev, audioStartOffsetSeconds: drops[0] }));
    }
  }, []);

  const handleDownloadCoverPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const fmtTag = configRef.current.videoFormat === '16:9' ? '16x9' : '9x16';
        downloadVideoBlob(blob, `ultra-bass-portada-${fmtTag}.png`);
      },
      'image/png',
      1.0
    );
  }, []);

  const handleStartExport = useCallback(async () => {
    const engine = audioEngineRef.current;
    const buffer = audioBufferRef.current;
    if (!engine || !buffer) return;

    const audioCtx = engine.getOrCreateContext();
    engine.pause();
    bgVideoRef.current?.pause();
    setIsPlaying(false);
    setExportError(null);
    setExportResult(null);
    setIsExporting(true);
    setExportProgress(0.01);
    setExportStatus('Preparando exportación MP4...');

    const abortController = new AbortController();
    exportAbortRef.current = abortController;

    try {
      const result = await exportUltraBassVideo({
        config: configRef.current,
        audioBuffer: buffer,
        audioContext: audioCtx,
        backgroundImg: bgImgRef.current,
        backgroundVideo: bgVideoRef.current,
        logoImg: logoImgRef.current,
        speakerImg: speakerImgRef.current,
        fps: configRef.current.exportFps,
        enginePreference,
        signal: abortController.signal,
        onProgress: (p, text) => {
          setExportProgress(p);
          setExportStatus(text);
        },
      });
      setExportResult(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error inesperado al exportar el video.';
      if (!abortController.signal.aborted) {
        setExportError(msg);
      }
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  }, [enginePreference]);

  const handleCancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
  }, []);

  const handleShareResult = useCallback(async () => {
    if (!exportResult) return;
    await shareOrSaveVideo(exportResult.blob, exportResult.filename, exportResult.mimeType);
  }, [exportResult]);

  const handleDownloadResult = useCallback(() => {
    if (!exportResult) return;
    downloadVideoBlob(exportResult.blob, exportResult.filename);
  }, [exportResult]);

  const handleResetDefaults = useCallback(() => {
    setConfig(DEFAULT_STUDIO_CONFIG);
    setSelectedPresetId('');
  }, []);

  return (
    <div className="safe-pb flex min-h-screen flex-col bg-[#070a12] text-slate-100 lg:h-screen lg:overflow-hidden">
      {/* Compact Header */}
      <header className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/40">
            <Disc3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-black tracking-wide text-white sm:text-base">
              ULTRA BASS STUDIO
            </h1>
            <p className="text-[11px] text-slate-400">
              Editor {config.videoFormat} • 100% en tu iPad (Canvas + Web Audio)
            </p>
          </div>
        </div>
        <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300 sm:inline-flex">
          Listo para Safari iPadOS
        </span>
      </header>

      {/* Main Responsive Layout: 2 columns in iPad landscape (lg+), stacked in portrait */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-3 sm:p-4 lg:grid-cols-12 lg:overflow-hidden">
        <div className="lg:col-span-5 lg:h-full lg:overflow-hidden">
          <PreviewPanel
            canvasRef={canvasRef}
            config={config}
            isPlaying={isPlaying}
            hasAudio={hasAudio}
            audioLoading={audioLoading}
            clipTime={clipTime}
            clipDuration={config.clipDurationSeconds}
            bassLevel={bassLevel}
            isExporting={isExporting}
            exportProgress={exportProgress}
            exportStatus={exportStatus}
            exportError={exportError}
            exportResult={exportResult}
            capabilities={capabilities}
            onUpdateConfig={handleUpdateConfig}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onSeek={handleSeek}
            onMoveHeadlight={handleMoveHeadlight}
            onDownloadCoverPng={handleDownloadCoverPng}
            onStartExport={handleStartExport}
            onCancelExport={handleCancelExport}
            onShareResult={handleShareResult}
            onDownloadResult={handleDownloadResult}
          />
        </div>

        <div className="lg:col-span-7 lg:h-full lg:overflow-hidden">
          <ControlsPanel
            config={config}
            presets={presets}
            selectedPresetId={selectedPresetId}
            bgFileName={bgFileName}
            hasBgVideo={hasBgVideo}
            audioFileName={audioFileName}
            logoFileName={logoFileName}
            speakerFileName={speakerFileName}
            speakerPreviewUrl={speakerPreviewUrl}
            hasLogo={hasLogo}
            hasCustomSpeaker={hasCustomSpeaker}
            hasAudio={hasAudio}
            audioTotalDuration={audioTotalDuration}
            bassDrops={bassDrops}
            enginePreference={enginePreference}
            onUpdateConfig={handleUpdateConfig}
            onSelectPreset={handleSelectPreset}
            onSavePreset={handleSavePreset}
            onDeletePreset={handleDeletePreset}
            onSelectBackgroundFile={handleSelectBackgroundFile}
            onSelectAudioFile={handleSelectAudioFile}
            onDetectBassDrops={handleDetectBassDrops}
            onSelectLogoFile={handleSelectLogoFile}
            onClearLogo={handleClearLogo}
            onSelectSpeakerFile={handleSelectSpeakerFile}
            onClearSpeaker={handleClearSpeaker}
            onChangeEnginePreference={setEnginePreference}
            onResetDefaults={handleResetDefaults}
          />
        </div>
      </main>
    </div>
  );
}
