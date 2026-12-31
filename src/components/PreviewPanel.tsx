import React, { useRef } from 'react';
import {
  AlertTriangle,
  Camera,
  Download,
  Eye,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Share,
  Sliders,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ExportCapabilities, ExportResult } from '../exporter/mp4Exporter';
import { getFormatDimensions, StudioConfig } from '../types/studio';

interface PreviewPanelProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  config: StudioConfig;
  isPlaying: boolean;
  hasAudio: boolean;
  audioLoading: boolean;
  clipTime: number;
  clipDuration: number;
  bassLevel: number;
  isExporting: boolean;
  wavExporting?: boolean;
  exportProgress: number;
  exportStatus: string;
  exportError: string | null;
  exportResult: ExportResult | null;
  capabilities: ExportCapabilities | null;
  onUpdateConfig: <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (sec: number) => void;
  onMoveHeadlight: (side: 'left' | 'right', xPct: number, yPct: number) => void;
  onDownloadCoverPng: () => void;
  onExportAudioWav: () => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onShareResult: () => void;
  onDownloadResult: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({
  canvasRef,
  config,
  isPlaying,
  hasAudio,
  audioLoading,
  clipTime,
  clipDuration,
  bassLevel,
  isExporting,
  wavExporting = false,
  exportProgress,
  exportStatus,
  exportError,
  exportResult,
  capabilities,
  onUpdateConfig,
  onTogglePlay,
  onRestart,
  onSeek,
  onMoveHeadlight,
  onDownloadCoverPng,
  onExportAudioWav,
  onStartExport,
  onCancelExport,
  onShareResult,
  onDownloadResult,
}) => {
  const { width, height } = getFormatDimensions(config.videoFormat);
  const isLandscape = config.videoFormat === '16:9';
  const draggingHeadlightRef = useRef<'left' | 'right' | null>(null);

  const getPointerPct = (clientX: number, clientY: number) => {
    const el = canvasRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const xPct = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(5, Math.min(95, ((clientY - rect.top) / rect.height) * 100));
    return { xPct, yPct };
  };

  const handlePointerDown = (side: 'left' | 'right', e: React.PointerEvent) => {
    e.stopPropagation();
    draggingHeadlightRef.current = side;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingHeadlightRef.current) return;
    e.stopPropagation();
    const pos = getPointerPct(e.clientX, e.clientY);
    if (pos) {
      onMoveHeadlight(draggingHeadlightRef.current, Math.round(pos.xPct), Math.round(pos.yPct));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggingHeadlightRef.current) {
      e.stopPropagation();
      draggingHeadlightRef.current = null;
    }
  };

  return (
    <section className="flex flex-col items-center justify-between gap-3 rounded-3xl border border-slate-800/90 bg-slate-900/60 p-4 shadow-2xl backdrop-blur-md lg:h-full">
      {/* Top status bar */}
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-bold tracking-wider text-sky-300">
            {config.videoFormat} • {width}×{height}
          </span>
          <button
            type="button"
            onClick={() => onUpdateConfig('safeZoneOverlay', !config.safeZoneOverlay)}
            title="Mostrar guía de Zona Segura TikTok / Reels (solo en vista previa)"
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
              config.safeZoneOverlay
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Zona Segura
          </button>
          {audioLoading ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
              Cargando audio...
            </span>
          ) : null}
        </div>

        {/* Live Sub-Bass Meter */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Bajos
          </span>
          <div className="h-2.5 w-16 overflow-hidden rounded-full bg-slate-800 sm:w-20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-white transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.round(bassLevel * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live Preview Canvas Container (adapts cleanly to 9:16 or 16:9) */}
      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center py-0.5">
        <div
          className={`relative overflow-hidden rounded-[22px] border-2 border-slate-700/80 bg-black shadow-[0_0_40px_rgba(0,0,0,0.75)] ${
            isLandscape
              ? 'aspect-video w-full max-w-full max-h-full'
              : 'aspect-[9/16] h-[52vh] max-h-full max-w-full lg:h-full'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={width}
            height={height}
            onClick={onTogglePlay}
            className="h-full w-full cursor-pointer object-contain"
          />

          {/* TikTok / Reels Safe Zone Guide (PREVIEW-ONLY: never drawn on canvas or exported) */}
          {config.safeZoneOverlay && !isExporting && (
            <div className="pointer-events-none absolute inset-0 z-10 select-none">
              {/* Top header safe margin */}
              <div className="absolute inset-x-0 top-0 h-[10%] border-b border-dashed border-amber-400/60 bg-amber-500/10 flex items-end justify-center pb-1">
                <span className="rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  Zona Superior (Evitar)
                </span>
              </div>
              {/* Right side TikTok Like / Comment / Share icons */}
              <div className="absolute bottom-[18%] right-1.5 flex w-[15%] flex-col items-center gap-2 rounded-xl border border-dashed border-amber-400/70 bg-amber-500/15 py-2">
                <div className="h-4 w-4 rounded-full border border-amber-300/80 bg-amber-300/30" />
                <div className="h-4 w-4 rounded-full border border-amber-300/80 bg-amber-300/30" />
                <div className="h-4 w-4 rounded-full border border-amber-300/80 bg-amber-300/30" />
                <span className="text-[8px] font-extrabold text-amber-200">UI</span>
              </div>
              {/* Bottom caption & audio bar safe margin */}
              <div className="absolute inset-x-0 bottom-0 h-[18%] border-t border-dashed border-amber-400/60 bg-amber-500/10 flex items-start justify-start p-2">
                <span className="rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  Descripción / Botones TikTok
                </span>
              </div>
            </div>
          )}

          {!isPlaying && !isExporting && (
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!hasAudio || audioLoading}
              aria-label="Reproducir vista previa"
              className="absolute inset-0 flex items-center justify-center bg-black/15 transition hover:bg-black/25 active:scale-95 disabled:opacity-40"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/40 bg-slate-950/75 text-white shadow-[0_0_25px_rgba(56,189,248,0.5)] backdrop-blur-md">
                <Play className="ml-1 h-8 w-8 fill-white" />
              </span>
            </button>
          )}

          {/* Direct iPad Touch Drag Handles for Left & Right Headlight Flares */}
          {config.headlightsEnabled && !isExporting && (
            <>
              <div
                onPointerDown={(e) => handlePointerDown('left', e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                title="Arrastra el Faro Izquierdo"
                style={{
                  left: `${config.headlightLeftX}%`,
                  top: `${config.headlightLeftY}%`,
                  touchAction: 'none',
                }}
                className="absolute z-20 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 border-cyan-300 bg-slate-950/75 text-[10px] font-black text-cyan-200 shadow-lg active:cursor-grabbing active:scale-110"
              >
                L
              </div>
              <div
                onPointerDown={(e) => handlePointerDown('right', e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                title="Arrastra el Faro Derecho"
                style={{
                  left: `${config.headlightRightX}%`,
                  top: `${config.headlightRightY}%`,
                  touchAction: 'none',
                }}
                className="absolute z-20 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 border-cyan-300 bg-slate-950/75 text-[10px] font-black text-cyan-200 shadow-lg active:cursor-grabbing active:scale-110"
              >
                R
              </div>
            </>
          )}
        </div>
      </div>

      {/* Playback Controls & Scrubber */}
      <div className="w-full space-y-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!hasAudio || audioLoading || isExporting}
            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-sky-500 px-4 py-2 text-sm font-extrabold text-slate-950 shadow-lg shadow-sky-500/25 transition active:scale-[0.98] disabled:opacity-40"
          >
            {isPlaying ? (
              <>
                <Pause className="h-5 w-5 fill-slate-950" />
                Pausar
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-slate-950" />
                Reproducir
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            disabled={!hasAudio || isExporting}
            aria-label="Reiniciar al inicio del clip"
            className="flex min-h-[46px] min-w-[46px] items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 text-slate-200 transition active:scale-95 disabled:opacity-40"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>

        {/* Timeline scrubber */}
        <div className="space-y-1">
          <input
            type="range"
            className="studio-slider"
            min={0}
            max={Math.max(1, clipDuration)}
            step={0.05}
            value={Math.min(clipDuration, clipTime)}
            disabled={!hasAudio || isExporting}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
          />
          <div className="flex justify-between font-mono text-xs font-bold text-slate-400">
            <span>{formatClock(clipTime)}</span>
            <span className="text-sky-300">
              Restante: {formatClock(Math.ceil(Math.max(0, clipDuration - clipTime)))}
            </span>
            <span>{formatClock(clipDuration)}</span>
          </div>
        </div>

        {/* Pro Export Settings Card */}
        <div className="space-y-2 rounded-2xl border border-slate-800/90 bg-slate-950/75 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
              <Sliders className="h-3.5 w-3.5" />
              Ajustes de Exportación Pro
            </span>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-300">
              <input
                type="checkbox"
                checked={config.exportFadeInOut}
                onChange={(e) => onUpdateConfig('exportFadeInOut', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-600 accent-sky-400"
              />
              Fade In/Out
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
              {([30, 60] as const).map((fpsVal) => (
                <button
                  key={fpsVal}
                  type="button"
                  onClick={() => onUpdateConfig('exportFps', fpsVal)}
                  className={`flex-1 rounded-lg py-1 text-[11px] font-extrabold transition ${
                    config.exportFps === fpsVal
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {fpsVal} FPS
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
              {([12, 20, 30] as const).map((mbps) => (
                <button
                  key={mbps}
                  type="button"
                  onClick={() => onUpdateConfig('exportBitrateMbps', mbps)}
                  className={`flex-1 rounded-lg py-1 text-[11px] font-extrabold transition ${
                    config.exportBitrateMbps === mbps
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mbps}M
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Export Section */}
        <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-950/75 p-3">
          {!isExporting ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={onStartExport}
                disabled={!hasAudio || audioLoading}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 px-3 py-2.5 text-xs font-black uppercase tracking-wide text-slate-950 shadow-lg shadow-sky-500/20 transition active:scale-[0.98] disabled:opacity-40 sm:text-sm"
              >
                <Film className="h-5 w-5 shrink-0" />
                Exportar MP4 ({config.exportFps}fps • {config.exportBitrateMbps}M)
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onDownloadCoverPng}
                  disabled={isExporting}
                  title="Descargar frame actual en alta resolución PNG (sin guías)"
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-extrabold text-slate-200 transition hover:border-sky-400/60 hover:text-white active:scale-95"
                >
                  <Camera className="h-4 w-4 text-sky-400" />
                  <span>Portada PNG</span>
                </button>
                <button
                  type="button"
                  onClick={onExportAudioWav}
                  disabled={!hasAudio || audioLoading || wavExporting}
                  title="Descargar únicamente el audio procesado (Bass Boost + Slowed + Reverb) en WAV 48 kHz"
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-3 py-2 text-xs font-extrabold text-emerald-200 transition hover:border-emerald-400 active:scale-95 disabled:opacity-40"
                >
                  {wavExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-300" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  )}
                  <span>{wavExporting ? 'Generando WAV...' : 'Solo Audio (WAV)'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-sky-300">
                <span className="flex items-center gap-1.5 truncate">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  {exportStatus}
                </span>
                <span className="font-mono font-bold">{Math.round(exportProgress * 100)}%</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-white transition-[width] duration-150"
                  style={{ width: `${Math.max(3, Math.round(exportProgress * 100))}%` }}
                />
              </div>
              <button
                type="button"
                onClick={onCancelExport}
                className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-bold text-rose-300 active:scale-95"
              >
                <XCircle className="h-4 w-4" />
                Cancelar exportación
              </button>
            </div>
          )}

          {exportError ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
              {exportError}
            </div>
          ) : null}

          {exportResult && !isExporting ? (
            <div
              className={`space-y-2 rounded-xl border p-2.5 ${
                exportResult.audioVerified
                  ? 'border-emerald-500/40 bg-emerald-950/35'
                  : 'border-amber-500/50 bg-amber-950/35'
              }`}
            >
              <div
                className={`flex items-center justify-between gap-2 text-xs font-bold ${
                  exportResult.audioVerified ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {exportResult.audioVerified ? (
                    <Volume2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                  )}
                  {exportResult.audioVerified
                    ? exportResult.engineUsed === 'webcodecs'
                      ? 'MP4 listo • Audio AAC 48 kHz estéreo verificado'
                      : 'MP4 listo • Audio verificado (MediaRecorder)'
                    : 'Video listo (pista de audio no verificada)'}
                </span>
                <span className="shrink-0 font-mono">
                  {(exportResult.blob.size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </div>

              {exportResult.notice ? (
                <p className="text-[11px] leading-snug text-amber-200/90">
                  {exportResult.notice}
                </p>
              ) : null}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onShareResult}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-black text-slate-950 active:scale-95"
                >
                  <Share className="h-4 w-4" />
                  Guardar en Fotos / Compartir
                </button>
                <button
                  type="button"
                  onClick={onDownloadResult}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-slate-900 px-3 py-2 text-xs font-bold text-emerald-200 active:scale-95"
                >
                  <Download className="h-4 w-4" />
                  Descargar a Archivos
                </button>
              </div>
            </div>
          ) : null}

          {capabilities?.warningMessage ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-950/35 px-3 py-2 text-[11px] leading-snug text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{capabilities.warningMessage}</span>
            </div>
          ) : null}

          {capabilities ? (
            <p className="text-center text-[11px] text-slate-400">
              {capabilities.recommendedLabel}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
};
