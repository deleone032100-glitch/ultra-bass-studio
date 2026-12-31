import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BookmarkPlus,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Disc3,
  FolderOpen,
  Gauge,
  Image as ImageIcon,
  Lightbulb,
  Music,
  Palette,
  Radio,
  ShieldCheck,
  Sliders,
  Sparkles,
  Speaker,
  Trash2,
  Type,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  CarStereoLedColor,
  CenterMode,
  ClimateStyle,
  ColorGradePreset,
  CornerPosition,
  CountdownFormat,
  ExportEnginePreference,
  HeadlightColorPreset,
  LogoIntroStyle,
  LyricStyle,
  ParticleKind,
  SpeakerLayout,
  StudioConfig,
  WatermarkMode,
  WaveStyle,
} from '../types/studio';
import { ProTemplate } from '../utils/templatesDb';
import { TouchSlider } from './ui/TouchSlider';

type TabKey = 'media' | 'wave' | 'brand' | 'effects' | 'audio';

interface ControlsPanelProps {
  config: StudioConfig;
  templates: ProTemplate[];
  selectedTemplateId: string;
  defaultTemplateId: string | null;
  bgFileName: string;
  hasBgVideo: boolean;
  carouselPreviews: string[];
  audioFileName: string;
  logoFileName: string;
  speakerFileName: string;
  speakerPreviewUrl: string | null;
  hasLogo: boolean;
  hasCustomSpeaker: boolean;
  hasAudio: boolean;
  audioTotalDuration: number;
  clipTime: number;
  bassDrops: number[];
  compareBypass: boolean;
  enginePreference: ExportEnginePreference;
  onUpdateConfig: <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => void;
  onSelectTemplate: (id: string) => void;
  onSaveTemplateQuick: (name: string) => void;
  onOpenTemplateManager: () => void;
  onDeleteTemplate: (id: string) => void;
  onSelectBackgroundFile: (file: File) => void;
  onSelectCarouselFiles: (files: FileList) => void;
  onClearCarousel: () => void;
  onSelectAudioFile: (file: File) => void;
  onDetectBassDrops: () => void;
  onToggleCompareBypass: () => void;
  onExportAudioWav: () => void;
  onSelectLogoFile: (file: File) => void;
  onClearLogo: () => void;
  onSelectSpeakerFile: (file: File) => void;
  onClearSpeaker: () => void;
  onChangeEnginePreference: (pref: ExportEnginePreference) => void;
  onResetDefaults: () => void;
}

const DURATION_PRESETS = [15, 30, 45, 60];

const WAVE_STYLES: Array<{ value: WaveStyle; label: string; desc: string }> = [
  { value: 'split_center', label: 'Split Center', desc: 'Alas a los lados del logo' },
  { value: 'dual_mirror', label: 'Dual Mirror', desc: 'Doble onda simétrica' },
  { value: 'continuous', label: 'Continua', desc: 'Línea horizontal clásica' },
  { value: 'reflected_bars', label: 'Barras con Reflejo', desc: 'Barras + reflejo espejo' },
  { value: 'trap_ring', label: 'Anillo Trap Nation', desc: 'Círculo líquido en logo' },
  { value: 'electric_bolts', label: 'Rayos Eléctricos', desc: 'Relámpagos en golpes' },
  { value: 'epicenter_pulse', label: 'Pulso Epicenter', desc: 'Curva suave sub-bajos' },
  { value: 'oscilloscope_split', label: 'Osciloscopio Split', desc: 'Alas eléctricas + hueco' },
  { value: 'avee_arches', label: 'Arcos + Reproductor Avee', desc: 'Arcos ( ) + controles' },
  { value: 'auto_tachometer', label: 'Velocímetro Auto', desc: 'Tacómetro RPM zona roja' },
  { value: 'eq_3d_floor', label: 'Ecualizador 3D (Piso)', desc: 'Barras 3D en el asfalto' },
  { value: 'plasma_bolt', label: 'Rayo / Plasma', desc: 'Descarga eléctrica viva' },
];

const CLIMATE_STYLES: Array<{ value: ClimateStyle; label: string }> = [
  { value: 'normal', label: 'Normal / Noche' },
  { value: 'golden_hour', label: 'Atardecer Dorado' },
  { value: 'daylight_pro', label: 'Día Limpio' },
  { value: 'rain_storm', label: 'Lluvia y Tormenta' },
  { value: 'desert_dust', label: 'Desierto / Terracería' },
  { value: 'retro_vhs', label: 'Retro 90s / VHS' },
];

const CORNER_POSITIONS: Array<{ value: CornerPosition; label: string }> = [
  { value: 'top_left', label: 'Arr. Izq' },
  { value: 'top_right', label: 'Arr. Der' },
  { value: 'bottom_left', label: 'Abj. Izq' },
  { value: 'bottom_right', label: 'Abj. Der' },
];

const SPEAKER_LAYOUTS: Array<{ value: SpeakerLayout; label: string }> = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: 'custom', label: 'Personalizado' },
];

const HEADLIGHT_COLORS: Array<{ value: HeadlightColorPreset; label: string }> = [
  { value: 'white_cyan', label: 'Blanco / Cyan' },
  { value: 'yellow', label: 'Amarillo' },
  { value: 'blue', label: 'Azul' },
  { value: 'red', label: 'Rojo' },
];

const PARTICLE_TYPES: Array<{ value: ParticleKind; label: string }> = [
  { value: 'sparks', label: 'Chispas' },
  { value: 'dust', label: 'Polvo luminoso' },
  { value: 'rain', label: 'Lluvia' },
  { value: 'bokeh', label: 'Bokeh' },
];

const COLOR_TINTS: Array<{ value: ColorGradePreset; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'night_blue', label: 'Noche Azul' },
  { value: 'warm_cinema', label: 'Cine Cálido' },
];

const TouchToggle: React.FC<{
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}> = ({ checked, label, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
      checked
        ? 'border-sky-300/60 bg-sky-500 shadow-[0_0_12px_rgba(56,189,248,0.45)]'
        : 'border-slate-700 bg-slate-800'
    }`}
  >
    <span
      className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-7' : 'translate-x-1'
      }`}
    />
  </button>
);

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  config,
  templates,
  selectedTemplateId,
  defaultTemplateId,
  bgFileName,
  hasBgVideo,
  carouselPreviews,
  audioFileName,
  logoFileName,
  speakerFileName,
  speakerPreviewUrl,
  hasLogo,
  hasCustomSpeaker,
  hasAudio,
  audioTotalDuration,
  clipTime,
  bassDrops,
  compareBypass,
  enginePreference,
  onUpdateConfig,
  onSelectTemplate,
  onSaveTemplateQuick,
  onOpenTemplateManager,
  onDeleteTemplate,
  onSelectBackgroundFile,
  onSelectCarouselFiles,
  onClearCarousel,
  onSelectAudioFile,
  onDetectBassDrops,
  onToggleCompareBypass,
  onExportAudioWav,
  onSelectLogoFile,
  onClearLogo,
  onSelectSpeakerFile,
  onClearSpeaker,
  onChangeEnginePreference,
  onResetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('wave');
  const [aveePanelOpen, setAveePanelOpen] = useState(false);
  const [lyricSyncCursor, setLyricSyncCursor] = useState(0);

  const selectedTemplate = templates.find((p) => p.id === selectedTemplateId);
  const canDeleteSelected = Boolean(selectedTemplate && !selectedTemplate.builtIn);

  const maxOffset = Math.max(0, Math.floor(audioTotalDuration > 5 ? audioTotalDuration - 5 : 180));

  const tabs: Array<{ id: TabKey; label: string; icon: React.ReactNode }> = [
    { id: 'media', label: 'Medios', icon: <Music className="h-4 w-4" /> },
    { id: 'wave', label: 'Onda y Bajos', icon: <Activity className="h-4 w-4" /> },
    { id: 'brand', label: 'Letras y Marca', icon: <Type className="h-4 w-4" /> },
    { id: 'effects', label: 'Efectos', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'audio', label: 'Audio', icon: <Volume2 className="h-4 w-4" /> },
  ];

  const handlePromptSavePreset = () => {
    const name = window.prompt('Nombre para guardar esta plantilla:', 'Mi Troca Pro');
    if (name && name.trim()) {
      onSaveTemplateQuick(name.trim());
    }
  };

  return (
    <section className="flex flex-col rounded-3xl border border-slate-800/90 bg-slate-900/60 shadow-2xl backdrop-blur-md lg:h-full lg:overflow-hidden">
      {/* 1. QUICK-FLOW TOP BAR (9:16 / 16:9 + Gestor de Plantillas Pro) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/60 px-3 py-2.5">
        {/* Format Selector */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Formato:
          </span>
          <div className="inline-flex rounded-xl border border-slate-700/80 bg-slate-900 p-0.5">
            {(['9:16', '16:9'] as const).map((fmt) => {
              const active = config.videoFormat === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onUpdateConfig('videoFormat', fmt)}
                  className={`min-h-[34px] rounded-lg px-2.5 font-mono text-xs font-extrabold transition ${
                    active ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-300'
                  }`}
                >
                  {fmt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Plantillas Pro (IndexedDB) */}
        <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5">
          <select
            aria-label="Plantillas Pro"
            value={selectedTemplateId}
            onChange={(e) => onSelectTemplate(e.target.value)}
            className="min-h-[36px] max-w-[165px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-xs font-bold text-slate-100 outline-none focus:border-sky-400"
          >
            <option value="">Plantillas Pro...</option>
            {templates.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id === defaultTemplateId ? '★ ' : p.builtIn ? '◆ ' : ''}
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenTemplateManager}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-2.5 text-xs font-extrabold text-cyan-200 active:scale-95"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Plantillas</span>
          </button>

          <button
            type="button"
            onClick={handlePromptSavePreset}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-2.5 text-xs font-extrabold text-sky-200 active:scale-95"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>+ Guardar</span>
          </button>

          {canDeleteSelected && (
            <button
              type="button"
              onClick={() => onDeleteTemplate(selectedTemplateId)}
              aria-label="Borrar plantilla seleccionada"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-300 active:scale-95"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Touch Tab Bar (5 tabs) */}
      <div className="grid grid-cols-5 gap-1 border-b border-slate-800 p-2">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-1.5 text-[11px] font-bold transition sm:flex-row sm:gap-1.5 sm:text-xs ${
                active
                  ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/25'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Controls Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
        {activeTab === 'media' && (
          <>
            {/* 1. Background Photo OR Video Loop Upload */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5 text-sky-400" />
                  <h3 className="text-sm font-extrabold text-white">
                    1. Fondo (Foto o Video en bucle)
                  </h3>
                </div>
                <span className="max-w-[150px] truncate text-xs text-slate-400">{bgFileName}</span>
              </div>

              <label className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 px-4 py-3 text-sm font-bold text-sky-200 transition active:scale-[0.98]">
                <Upload className="h-4 w-4" />
                Elegir foto o video (.mp4 / .mov)
                <input
                  type="file"
                  accept="image/*,video/mp4,video/quicktime,video/webm,.jpg,.jpeg,.png,.webp,.heic,.mp4,.mov"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectBackgroundFile(f);
                    e.currentTarget.value = '';
                  }}
                />
              </label>

              {hasBgVideo && (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-sky-500/30 bg-sky-950/20 p-3 sm:grid-cols-3">
                  <TouchSlider
                    label="Velocidad video"
                    value={config.bgVideoSpeed}
                    min={0.25}
                    max={2.0}
                    step={0.05}
                    unit="x"
                    onChange={(v) => onUpdateConfig('bgVideoSpeed', v)}
                  />
                  <TouchSlider
                    label="Opacidad video"
                    value={config.bgVideoOpacity}
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('bgVideoOpacity', v)}
                  />
                  <TouchSlider
                    label="Volumen video"
                    value={config.bgVideoVolume}
                    min={0}
                    max={1}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('bgVideoVolume', v)}
                  />
                </div>
              )}

              {/* Carrusel Auto-Drop (2 a 6 fotos) */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-white">
                      Carrusel Auto-Drop (2 a 6 fotos)
                    </span>
                    <p className="text-[10px] text-slate-400">
                      Cambia de foto automáticamente en cada golpe fuerte de Auto-Beat
                    </p>
                  </div>
                  <TouchToggle
                    checked={config.autoDropCarouselEnabled}
                    label="Activar Carrusel Auto-Drop"
                    onChange={(v) => onUpdateConfig('autoDropCarouselEnabled', v)}
                  />
                </div>

                {config.autoDropCarouselEnabled && (
                  <div className="space-y-2 pt-1">
                    <div className="flex gap-2">
                      <label className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-400/50 bg-amber-500/10 px-3 text-xs font-bold text-amber-200 active:scale-[0.98]">
                        <Upload className="h-3.5 w-3.5" />
                        Subir 2-6 fotos ({carouselPreviews.length}/6)
                        <input
                          type="file"
                          multiple
                          accept="image/*,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              onSelectCarouselFiles(e.target.files);
                            }
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                      {carouselPreviews.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearCarousel}
                          aria-label="Limpiar carrusel"
                          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {carouselPreviews.length > 0 && (
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        {carouselPreviews.map((url, idx) => (
                          <img
                            key={`${url}-${idx}`}
                            src={url}
                            alt={`Foto ${idx + 1}`}
                            className="h-12 w-12 shrink-0 rounded-lg border border-slate-700 object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <TouchSlider
                  label="Zoom"
                  value={config.backgroundZoom}
                  min={1}
                  max={2}
                  step={0.02}
                  unit="x"
                  onChange={(v) => onUpdateConfig('backgroundZoom', v)}
                />
                <TouchSlider
                  label="Oscurecimiento"
                  value={config.backgroundDarkness}
                  min={0}
                  max={0.8}
                  step={0.02}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('backgroundDarkness', v)}
                />
                <TouchSlider
                  label="Encuadre horizontal (X)"
                  value={config.backgroundPositionX}
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(v) => onUpdateConfig('backgroundPositionX', v)}
                />
                <TouchSlider
                  label="Encuadre vertical (Y)"
                  value={config.backgroundPositionY}
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(v) => onUpdateConfig('backgroundPositionY', v)}
                />
              </div>
            </div>

            {/* 2. Audio File Upload + Auto-Beat Drops + Offset & Slowed+Bass */}
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Music className="h-5 w-5 text-sky-400" />
                  <h3 className="text-sm font-extrabold text-white">2. Música (MP3 / WAV / M4A)</h3>
                </div>
                <span className="max-w-[160px] truncate text-xs text-slate-400">{audioFileName}</span>
              </div>

              <label className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 px-4 py-3 text-sm font-bold text-sky-200 transition active:scale-[0.98]">
                <Upload className="h-4 w-4" />
                Subir canción desde Archivos del iPad
                <input
                  type="file"
                  accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/*,.mp3,.wav,.m4a"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectAudioFile(f);
                    e.currentTarget.value = '';
                  }}
                />
              </label>

              {/* Auto-Beat: Buscar drops de bajo */}
              <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-950/15 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-amber-200">
                    Detección Auto-Beat (Drops de bajo)
                  </span>
                  <button
                    type="button"
                    onClick={onDetectBassDrops}
                    disabled={!hasAudio}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 transition active:scale-95 disabled:opacity-40"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Buscar drops de bajo
                  </button>
                </div>

                {bassDrops.length > 0 && audioTotalDuration > 0 && (
                  <div className="space-y-2 pt-1">
                    {/* Visual timeline with golden drop markers */}
                    <div className="relative h-5 w-full rounded-full bg-slate-900 px-1">
                      <div
                        className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-sky-500/40"
                        style={{
                          left: `${Math.min(95, (config.audioStartOffsetSeconds / audioTotalDuration) * 100)}%`,
                          width: `${Math.min(
                            100 - (config.audioStartOffsetSeconds / audioTotalDuration) * 100,
                            (config.clipDurationSeconds / audioTotalDuration) * 100
                          )}%`,
                        }}
                      />
                      {bassDrops.map((dropSec) => {
                        const pct = Math.min(98, Math.max(2, (dropSec / audioTotalDuration) * 100));
                        const isSelected = Math.abs(config.audioStartOffsetSeconds - dropSec) < 0.6;
                        return (
                          <button
                            key={dropSec}
                            type="button"
                            onClick={() => onUpdateConfig('audioStartOffsetSeconds', Math.round(dropSec))}
                            title={`Ir al drop en ${dropSec.toFixed(1)}s`}
                            style={{ left: `${pct}%` }}
                            className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition ${
                              isSelected
                                ? 'scale-125 border-white bg-amber-300 shadow-[0_0_10px_#fbbf24]'
                                : 'border-amber-200 bg-amber-400/90 hover:scale-125'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {bassDrops.map((dropSec) => (
                        <button
                          key={`chip-${dropSec}`}
                          type="button"
                          onClick={() => onUpdateConfig('audioStartOffsetSeconds', Math.round(dropSec))}
                          className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold transition ${
                            Math.abs(config.audioStartOffsetSeconds - dropSec) < 0.6
                              ? 'border-amber-300 bg-amber-400 text-slate-950'
                              : 'border-amber-500/40 bg-slate-900 text-amber-200 hover:border-amber-300'
                          }`}
                        >
                          ★ {Math.round(dropSec)}s
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <TouchSlider
                label="Empezar en el segundo (Offset)"
                value={Math.min(config.audioStartOffsetSeconds, maxOffset)}
                min={0}
                max={maxOffset}
                step={1}
                unit="s"
                hint={
                  audioTotalDuration > 0
                    ? `Duración total de la pista: ${Math.floor(audioTotalDuration)}s`
                    : undefined
                }
                onChange={(v) => onUpdateConfig('audioStartOffsetSeconds', v)}
              />

              <TouchSlider
                label="Modo Slowed + Bass (Velocidad / Pitch)"
                value={config.audioPlaybackRate}
                min={0.85}
                max={1.1}
                step={0.01}
                formatValue={(v) =>
                  v < 0.99 ? `${v.toFixed(2)}x (Slowed)` : v > 1.01 ? `${v.toFixed(2)}x (Fast)` : '1.00x (Normal)'
                }
                onChange={(v) => onUpdateConfig('audioPlaybackRate', v)}
              />

              <div className="space-y-2">
                <span className="text-sm font-semibold text-slate-200">
                  Duración del clip (actualiza el reloj regresivo)
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {DURATION_PRESETS.map((sec) => {
                    const selected = config.clipDurationSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onUpdateConfig('clipDurationSeconds', sec)}
                        className={`min-h-[44px] rounded-xl font-mono text-sm font-extrabold transition active:scale-95 ${
                          selected
                            ? 'bg-sky-400 text-slate-950 shadow-md shadow-sky-500/25'
                            : 'border border-slate-700 bg-slate-800/80 text-slate-200'
                        }`}
                      >
                        {sec}s
                      </button>
                    );
                  })}
                </div>
                <TouchSlider
                  label="Duración personalizada"
                  value={config.clipDurationSeconds}
                  min={5}
                  max={120}
                  step={1}
                  unit="s"
                  onChange={(v) => onUpdateConfig('clipDurationSeconds', v)}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'wave' && (
          <>
            {/* SECTION A: Estilo de onda + Bass Reactivity */}
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-sky-400" />
                  <h3 className="text-sm font-extrabold text-white">Estilo de onda</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400">Mostrar onda</span>
                  <TouchToggle
                    checked={config.showWaveform}
                    label="Mostrar onda de sonido"
                    onChange={(v) => onUpdateConfig('showWaveform', v)}
                  />
                </div>
              </div>

              {/* 10 Wave Style Selector */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {WAVE_STYLES.map((st) => {
                  const selected = config.waveStyle === st.value;
                  return (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => {
                        onUpdateConfig('waveStyle', st.value);
                        if (!config.showWaveform) onUpdateConfig('showWaveform', true);
                        if (st.value === 'avee_arches') setAveePanelOpen(true);
                      }}
                      className={`min-h-[52px] rounded-xl border p-2 text-left transition active:scale-95 ${
                        selected && config.showWaveform
                          ? 'border-sky-400 bg-sky-500/20 text-white shadow-sm shadow-sky-500/20'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{st.label}</div>
                      <div className="text-[10px] text-slate-400">{st.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TouchSlider
                  label="Sensibilidad (Sensitivity)"
                  value={config.sensitivity}
                  min={0.3}
                  max={4}
                  step={0.05}
                  unit="x"
                  onChange={(v) => onUpdateConfig('sensitivity', v)}
                />
                <TouchSlider
                  label="Foco en bajos (Bass Focus)"
                  value={config.bassFocus}
                  min={0}
                  max={1}
                  step={0.05}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('bassFocus', v)}
                />
                <TouchSlider
                  label="Suavizado (Smoothing)"
                  value={config.smoothing}
                  min={0}
                  max={0.95}
                  step={0.05}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('smoothing', v)}
                />
                <TouchSlider
                  label="Umbral de golpe de bajo"
                  value={config.bassThreshold}
                  min={0.1}
                  max={0.85}
                  step={0.02}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('bassThreshold', v)}
                />
              </div>

              {config.showWaveform && (
                <>
                  {config.waveStyle === 'reflected_bars' ? (
                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                      <TouchSlider
                        label="Altura de barras"
                        value={config.barsHeight}
                        min={50}
                        max={320}
                        step={5}
                        unit="px"
                        onChange={(v) => onUpdateConfig('barsHeight', v)}
                      />
                      <TouchSlider
                        label="Grosor de barra"
                        value={config.barsThickness}
                        min={4}
                        max={24}
                        step={0.5}
                        unit="px"
                        onChange={(v) => onUpdateConfig('barsThickness', v)}
                      />
                      <TouchSlider
                        label="Brillo (Glow)"
                        value={config.waveGlow}
                        min={0}
                        max={50}
                        step={1}
                        onChange={(v) => onUpdateConfig('waveGlow', v)}
                      />
                      <TouchSlider
                        label="Opacidad del reflejo"
                        value={config.barsReflectionOpacity}
                        min={0}
                        max={1}
                        step={0.05}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        onChange={(v) => onUpdateConfig('barsReflectionOpacity', v)}
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                      <TouchSlider
                        label="Amplitud máxima"
                        value={config.waveAmplitude}
                        min={50}
                        max={340}
                        step={5}
                        unit="px"
                        onChange={(v) => onUpdateConfig('waveAmplitude', v)}
                      />
                      <TouchSlider
                        label="Grosor de línea"
                        value={config.waveStrokeWidth}
                        min={1.5}
                        max={12}
                        step={0.5}
                        unit="px"
                        onChange={(v) => onUpdateConfig('waveStrokeWidth', v)}
                      />
                      <TouchSlider
                        label="Brillo (Glow)"
                        value={config.waveGlow}
                        min={0}
                        max={50}
                        step={1}
                        onChange={(v) => onUpdateConfig('waveGlow', v)}
                      />
                      <TouchSlider
                        label="Altura de la onda (Y)"
                        value={config.waveVerticalPosition}
                        min={25}
                        max={80}
                        step={0.5}
                        unit="%"
                        onChange={(v) => onUpdateConfig('waveVerticalPosition', v)}
                      />
                    </div>
                  )}

                  {(config.waveStyle === 'oscilloscope_split' ||
                    config.waveStyle === 'split_center') && (
                    <TouchSlider
                      label="Ancho del hueco central (logo)"
                      value={config.waveCenterGap}
                      min={120}
                      max={540}
                      step={10}
                      unit="px"
                      hint="Ajusta el espacio libre en el centro para enmarcar tu logo PNG."
                      onChange={(v) => onUpdateConfig('waveCenterGap', v)}
                    />
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                      <span className="text-sm font-semibold text-slate-200">
                        Degradado dinámico por bajo
                      </span>
                      <TouchToggle
                        checked={config.waveDynamicGradient}
                        label="Degradado dinámico por bajo"
                        onChange={(v) => onUpdateConfig('waveDynamicGradient', v)}
                      />
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                      <span className="text-sm font-semibold text-slate-200">
                        Brillo / pulso sincronizado en logo central
                      </span>
                      <TouchToggle
                        checked={config.logoSyncGlow}
                        label="Brillo y pulso sincronizado en logo central"
                        onChange={(v) => onUpdateConfig('logoSyncGlow', v)}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Faros Reactivos, Humo y Ambiente (Special Truck Effects) */}
            <div className="space-y-4 rounded-2xl border border-sky-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-sky-400" />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Faros Reactivos, Humo y Ambiente
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Arrastra los puntos L / R sobre la vista previa o ajusta abajo
                    </p>
                  </div>
                </div>
              </div>

              {/* Headlight Flares */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">
                    Destello de faros (Headlight Flares)
                  </span>
                  <TouchToggle
                    checked={config.headlightsEnabled}
                    label="Destello de faros"
                    onChange={(v) => onUpdateConfig('headlightsEnabled', v)}
                  />
                </div>

                {config.headlightsEnabled && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <TouchSlider
                        label="Intensidad de destello"
                        value={config.headlightIntensity}
                        min={0.15}
                        max={1.5}
                        step={0.05}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        onChange={(v) => onUpdateConfig('headlightIntensity', v)}
                      />
                      <div className="space-y-1">
                        <span className="text-sm font-semibold text-slate-200">Color de faros</span>
                        <select
                          value={config.headlightColor}
                          onChange={(e) =>
                            onUpdateConfig(
                              'headlightColor',
                              e.target.value as HeadlightColorPreset
                            )
                          }
                          className="min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-bold text-white outline-none focus:border-sky-400"
                        >
                          {HEADLIGHT_COLORS.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <TouchSlider
                        label="Faro Izq X"
                        value={config.headlightLeftX}
                        min={5}
                        max={95}
                        step={1}
                        unit="%"
                        onChange={(v) => onUpdateConfig('headlightLeftX', v)}
                      />
                      <TouchSlider
                        label="Faro Izq Y"
                        value={config.headlightLeftY}
                        min={10}
                        max={92}
                        step={1}
                        unit="%"
                        onChange={(v) => onUpdateConfig('headlightLeftY', v)}
                      />
                      <TouchSlider
                        label="Faro Der X"
                        value={config.headlightRightX}
                        min={5}
                        max={95}
                        step={1}
                        unit="%"
                        onChange={(v) => onUpdateConfig('headlightRightX', v)}
                      />
                      <TouchSlider
                        label="Faro Der Y"
                        value={config.headlightRightY}
                        min={10}
                        max={92}
                        step={1}
                        unit="%"
                        onChange={(v) => onUpdateConfig('headlightRightY', v)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Low Smoke / Fog */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">
                    Humo / Niebla baja en llantas
                  </span>
                  <TouchToggle
                    checked={config.smokeEnabled}
                    label="Humo / Niebla baja"
                    onChange={(v) => onUpdateConfig('smokeEnabled', v)}
                  />
                </div>
                {config.smokeEnabled && (
                  <TouchSlider
                    label="Densidad de humo"
                    value={config.smokeDensity}
                    min={0.1}
                    max={1}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('smokeDensity', v)}
                  />
                )}
              </div>
            </div>

            {/* Bass Boost Real (Epicenter 50-80 Hz) */}
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="h-5 w-5 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Bass Boost Real (Epicenter 50-80 Hz)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Filtro real BiquadFilter + Compresor (incluido al exportar MP4)
                    </p>
                  </div>
                </div>
                <TouchToggle
                  checked={config.bassBoostEnabled}
                  label="Activar Bass Boost Real"
                  onChange={(v) => onUpdateConfig('bassBoostEnabled', v)}
                />
              </div>

              {config.bassBoostEnabled && (
                <div className="space-y-3 pt-1">
                  <TouchSlider
                    label="Ganancia de bajo (+dB)"
                    value={config.bassBoostGainDb}
                    min={0}
                    max={12}
                    step={0.5}
                    formatValue={(v) => `+${v.toFixed(1)} dB`}
                    onChange={(v) => onUpdateConfig('bassBoostGainDb', v)}
                  />
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                    <span className="text-sm font-semibold text-slate-200">
                      Sub-bass Subwoofer Pump
                    </span>
                    <TouchToggle
                      checked={config.bassBoostSubPump}
                      label="Sub-bass Subwoofer Pump"
                      onChange={(v) => onUpdateConfig('bassBoostSubPump', v)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Herramientas "Basshead" Independientes */}
            <div className="space-y-3 rounded-2xl border border-cyan-500/35 bg-slate-950/65 p-4">
              <div className="flex items-center gap-2">
                <Gauge className="h-5 w-5 text-cyan-400" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Herramientas Basshead Independientes
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Combina Borde Neón, Voltímetro 14.4V, Hz en vivo, Underglow e Intro con cualquier onda
                  </p>
                </div>
              </div>

              {/* 1. Borde Neón Reactivo independiente */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    Borde Neón Reactivo
                  </span>
                  <TouchToggle
                    checked={config.neonBorderEnabled}
                    label="Activar Borde Neón Reactivo"
                    onChange={(v) => onUpdateConfig('neonBorderEnabled', v)}
                  />
                </div>
                {config.neonBorderEnabled && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-300">Color del borde</span>
                      <input
                        type="color"
                        value={config.neonBorderColor}
                        onChange={(e) => onUpdateConfig('neonBorderColor', e.target.value)}
                        className="h-9 w-16 cursor-pointer rounded-lg border border-slate-700 bg-slate-900 p-1"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <TouchSlider
                        label="Grosor del borde"
                        value={config.neonBorderThickness}
                        min={4}
                        max={24}
                        step={1}
                        unit="px"
                        onChange={(v) => onUpdateConfig('neonBorderThickness', v)}
                      />
                      <TouchSlider
                        label="Brillo neón"
                        value={config.neonBorderGlow}
                        min={10}
                        max={50}
                        step={1}
                        onChange={(v) => onUpdateConfig('neonBorderGlow', v)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Voltímetro Digital Reactivo (14.4V) */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-white">
                      Voltímetro Digital Reactivo (14.4V)
                    </span>
                    <p className="text-[10px] text-slate-400">
                      Cae dinámicamente hasta ~12.8V en los golpes de sub-bajo
                    </p>
                  </div>
                  <TouchToggle
                    checked={config.voltmeterEnabled}
                    label="Activar Voltímetro 14.4V"
                    onChange={(v) => onUpdateConfig('voltmeterEnabled', v)}
                  />
                </div>
                {config.voltmeterEnabled && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-2 gap-2">
                      {(['red', 'blue'] as const).map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => onUpdateConfig('voltmeterColor', col)}
                          className={`min-h-[36px] rounded-lg border text-xs font-extrabold transition ${
                            config.voltmeterColor === col
                              ? col === 'red'
                                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                                : 'border-sky-400 bg-sky-500/20 text-sky-200'
                              : 'border-slate-700 bg-slate-950 text-slate-400'
                          }`}
                        >
                          {col === 'red' ? 'LED Rojo' : 'LED Azul'}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {CORNER_POSITIONS.map((cp) => (
                        <button
                          key={cp.value}
                          type="button"
                          onClick={() => onUpdateConfig('voltmeterCorner', cp.value)}
                          className={`min-h-[34px] rounded-lg border text-[11px] font-bold transition ${
                            config.voltmeterCorner === cp.value
                              ? 'border-sky-400 bg-sky-500/20 text-white'
                              : 'border-slate-700 bg-slate-950 text-slate-400'
                          }`}
                        >
                          {cp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Medidor de Frecuencia en vivo (Hz) */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Radio className="h-4 w-4 text-sky-400" />
                    <span className="text-xs font-extrabold text-white">
                      Medidor de Frecuencia en vivo (Hz)
                    </span>
                  </div>
                  <TouchToggle
                    checked={config.freqMeterEnabled}
                    label="Activar Medidor de Frecuencia Hz"
                    onChange={(v) => onUpdateConfig('freqMeterEnabled', v)}
                  />
                </div>
                {config.freqMeterEnabled && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {CORNER_POSITIONS.map((cp) => (
                      <button
                        key={cp.value}
                        type="button"
                        onClick={() => onUpdateConfig('freqMeterCorner', cp.value)}
                        className={`min-h-[34px] rounded-lg border text-[11px] font-bold transition ${
                          config.freqMeterCorner === cp.value
                            ? 'border-sky-400 bg-sky-500/20 text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {cp.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Luz Neón debajo de la troca (Underglow) */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    Luz Neón debajo de la troca (Underglow)
                  </span>
                  <TouchToggle
                    checked={config.underglowEnabled}
                    label="Activar Underglow"
                    onChange={(v) => onUpdateConfig('underglowEnabled', v)}
                  />
                </div>
                {config.underglowEnabled && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-300">Color neón</span>
                      <input
                        type="color"
                        value={config.underglowColor}
                        onChange={(e) => onUpdateConfig('underglowColor', e.target.value)}
                        className="h-9 w-16 cursor-pointer rounded-lg border border-slate-700 bg-slate-900 p-1"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <TouchSlider
                        label="Posición (Y)"
                        value={config.underglowY}
                        min={40}
                        max={95}
                        step={1}
                        unit="%"
                        onChange={(v) => onUpdateConfig('underglowY', v)}
                      />
                      <TouchSlider
                        label="Ancho"
                        value={config.underglowWidth}
                        min={20}
                        max={90}
                        step={1}
                        unit="%"
                        onChange={(v) => onUpdateConfig('underglowWidth', v)}
                      />
                      <TouchSlider
                        label="Intensidad"
                        value={config.underglowIntensity}
                        min={0.2}
                        max={1.5}
                        step={0.05}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        onChange={(v) => onUpdateConfig('underglowIntensity', v)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Animación de entrada de Logo (1.5s) */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    Animación de entrada de Logo (1.5s)
                  </span>
                  <TouchToggle
                    checked={config.logoIntroEnabled}
                    label="Activar animación de entrada de logo"
                    onChange={(v) => onUpdateConfig('logoIntroEnabled', v)}
                  />
                </div>
                {config.logoIntroEnabled && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {(
                      [
                        { id: 'zoom_glow', label: 'Zoom + Destello suave' },
                        { id: 'flash_pop', label: 'Flash Pop + Rebote' },
                      ] as Array<{ id: LogoIntroStyle; label: string }>
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onUpdateConfig('logoIntroStyle', st.id)}
                        className={`min-h-[38px] rounded-lg border px-2 text-xs font-bold transition ${
                          config.logoIntroStyle === st.id
                            ? 'border-sky-400 bg-sky-500/20 text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 6. Aguja VU Analógica retro */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-white">
                      Aguja VU Analógica retro
                    </span>
                    <p className="text-[10px] text-slate-400">
                      Medidor vintage iluminado con aguja que rebota con el bajo
                    </p>
                  </div>
                  <TouchToggle
                    checked={config.analogVuEnabled}
                    label="Activar Aguja VU Analógica"
                    onChange={(v) => onUpdateConfig('analogVuEnabled', v)}
                  />
                </div>
                {config.analogVuEnabled && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {CORNER_POSITIONS.map((cp) => (
                      <button
                        key={cp.value}
                        type="button"
                        onClick={() => onUpdateConfig('analogVuCorner', cp.value)}
                        className={`min-h-[34px] rounded-lg border text-[11px] font-bold transition ${
                          config.analogVuCorner === cp.value
                            ? 'border-amber-400 bg-amber-500/20 text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {cp.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 7. Contador digital dB SPL */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-white">
                      Contador digital dB SPL (ej. 146.4 dB)
                    </span>
                    <p className="text-[10px] text-slate-400">
                      Medidor de presión sonora en tiempo real
                    </p>
                  </div>
                  <TouchToggle
                    checked={config.splMeterEnabled}
                    label="Activar Contador dB SPL"
                    onChange={(v) => onUpdateConfig('splMeterEnabled', v)}
                  />
                </div>
                {config.splMeterEnabled && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {CORNER_POSITIONS.map((cp) => (
                      <button
                        key={cp.value}
                        type="button"
                        onClick={() => onUpdateConfig('splMeterCorner', cp.value)}
                        className={`min-h-[34px] rounded-lg border text-[11px] font-bold transition ${
                          config.splMeterCorner === cp.value
                            ? 'border-sky-400 bg-sky-500/20 text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {cp.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Collapsible Card: Ajustes de Arcos y Reproductor Avee */}
            <div className="rounded-2xl border border-cyan-500/35 bg-slate-950/65 p-4">
              <button
                type="button"
                onClick={() => setAveePanelOpen((o) => !o)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Ajustes de Arcos y Reproductor Avee
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Arcos laterales ( ), reproductor flotante y onda inferior
                  </p>
                </div>
                {aveePanelOpen ? (
                  <ChevronUp className="h-5 w-5 text-cyan-300" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-400" />
                )}
              </button>

              {aveePanelOpen && (
                <div className="mt-4 space-y-3 border-t border-slate-800/80 pt-3">
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                    <span className="text-sm font-semibold text-slate-200">
                      Mostrar arcos laterales ( )
                    </span>
                    <TouchToggle
                      checked={config.aveeShowArches}
                      label="Mostrar arcos laterales"
                      onChange={(v) => onUpdateConfig('aveeShowArches', v)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TouchSlider
                      label="Separación de arcos"
                      value={config.aveeArchSeparation}
                      min={30}
                      max={98}
                      step={1}
                      unit="%"
                      onChange={(v) => onUpdateConfig('aveeArchSeparation', v)}
                    />
                    <TouchSlider
                      label="Número de segmentos"
                      value={config.aveeArchSegments}
                      min={10}
                      max={24}
                      step={1}
                      unit=" bloques"
                      onChange={(v) => onUpdateConfig('aveeArchSegments', v)}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                    <span className="text-sm font-semibold text-slate-200">
                      Mostrar reproductor central
                    </span>
                    <TouchToggle
                      checked={config.aveeShowPlayer}
                      label="Mostrar reproductor central"
                      onChange={(v) => onUpdateConfig('aveeShowPlayer', v)}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                    <span className="text-sm font-semibold text-slate-200">
                      Mostrar onda inferior
                    </span>
                    <TouchToggle
                      checked={config.aveeShowBottomWave}
                      label="Mostrar onda inferior"
                      onChange={(v) => onUpdateConfig('aveeShowBottomWave', v)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SECTION B: Medidor LED de Bajos (VU Meter) — Independent Layer */}
            <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-amber-400" />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Medidor LED de bajos (VU Meter)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Capa independiente • Amarillo → Naranja → Rojo (-20 a 0 dB)
                    </p>
                  </div>
                </div>
                <TouchToggle
                  checked={config.showVuMeter}
                  label="Mostrar VU Meter LED"
                  onChange={(v) => onUpdateConfig('showVuMeter', v)}
                />
              </div>

              {config.showVuMeter && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TouchSlider
                    label="Sensibilidad LED"
                    value={config.vuMeterSensitivity}
                    min={0.25}
                    max={2.2}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('vuMeterSensitivity', v)}
                  />
                  <TouchSlider
                    label="Posición vertical (Y)"
                    value={config.vuMeterY}
                    min={15}
                    max={86}
                    step={0.5}
                    unit="%"
                    onChange={(v) => onUpdateConfig('vuMeterY', v)}
                  />
                </div>
              )}
            </div>

            {/* SECTION C: Bocinas PNG (Subwoofers) */}
            <div className="space-y-4 rounded-2xl border border-sky-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Speaker className="h-5 w-5 text-sky-400" />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Bocinas PNG (Subwoofers)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {hasCustomSpeaker
                        ? `PNG: ${speakerFileName}`
                        : 'Bocina de muestra • Sube tu PNG transparente'}
                    </p>
                  </div>
                </div>
                <TouchToggle
                  checked={config.showSpeakers}
                  label="Activar Bocinas"
                  onChange={(v) => onUpdateConfig('showSpeakers', v)}
                />
              </div>

              {config.showSpeakers && (
                <>
                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Cantidad y acomodo automático
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {SPEAKER_LAYOUTS.map((opt) => {
                        const selected = config.speakerLayout === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => onUpdateConfig('speakerLayout', opt.value)}
                            className={`min-h-[44px] rounded-xl text-xs font-extrabold transition active:scale-95 ${
                              selected
                                ? 'bg-sky-400 text-slate-950 shadow-md shadow-sky-500/25'
                                : 'border border-slate-700 bg-slate-900 text-slate-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {config.speakerLayout === 'custom' && (
                      <TouchSlider
                        label="Cantidad personalizada"
                        value={config.speakerCustomCount}
                        min={1}
                        max={6}
                        step={1}
                        unit=" bocinas"
                        onChange={(v) => onUpdateConfig('speakerCustomCount', v)}
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 px-3 py-2.5 text-sm font-bold text-sky-200 transition active:scale-[0.98]">
                      <Upload className="h-4 w-4 shrink-0" />
                      <span className="truncate">Elegir bocina PNG desde Fotos o Archivos</span>
                      <input
                        type="file"
                        accept="image/png,image/webp,image/*,.png"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onSelectSpeakerFile(f);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>

                    {speakerPreviewUrl ? (
                      <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 p-1">
                        <img
                          src={speakerPreviewUrl}
                          alt="Bocina PNG"
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : null}

                    {hasCustomSpeaker ? (
                      <button
                        type="button"
                        onClick={onClearSpeaker}
                        aria-label="Restaurar bocina de muestra"
                        className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 active:scale-95"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TouchSlider
                      label="Tamaño de bocinas"
                      value={config.speakerSize}
                      min={0.15}
                      max={1}
                      step={0.02}
                      formatValue={(v) => `${Math.round(v * 100)}%`}
                      onChange={(v) => onUpdateConfig('speakerSize', v)}
                    />
                    <TouchSlider
                      label="Posición vertical (Y)"
                      value={config.speakerY}
                      min={15}
                      max={88}
                      step={0.5}
                      unit="%"
                      onChange={(v) => onUpdateConfig('speakerY', v)}
                    />
                    <TouchSlider
                      label="Separación horizontal (X)"
                      value={config.speakerSeparationX}
                      min={10}
                      max={95}
                      step={1}
                      unit="%"
                      onChange={(v) => onUpdateConfig('speakerSeparationX', v)}
                    />
                    <TouchSlider
                      label="Inclinación (ángulo)"
                      value={config.speakerTilt}
                      min={-45}
                      max={45}
                      step={1}
                      formatValue={(v) =>
                        config.speakerLayout === '1' ? `${v}°` : `${-v}° / ${v}°`
                      }
                      onChange={(v) => onUpdateConfig('speakerTilt', v)}
                    />
                  </div>

                  <TouchSlider
                    label="Fuerza de rebote"
                    value={config.speakerBounce}
                    min={0}
                    max={1.5}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    hint="Rebota y vibra sincronizado con Foco en bajos y Umbral de golpe de bajo."
                    onChange={(v) => onUpdateConfig('speakerBounce', v)}
                  />
                </>
              )}
            </div>
          </>
        )}

        {activeTab === 'brand' && (
          <>
            {/* Letras Sincronizadas (Modo Lyric Video) */}
            <div className="space-y-3 rounded-2xl border border-amber-500/35 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Letras Sincronizadas (Lyric Video)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Pega líneas, importa .lrc o marca tiempos en vivo con el botón
                  </p>
                </div>
                <TouchToggle
                  checked={config.lyricsEnabled}
                  label="Activar letras en pantalla"
                  onChange={(v) => onUpdateConfig('lyricsEnabled', v)}
                />
              </div>

              <textarea
                rows={4}
                value={config.lyricsRawText}
                onChange={(e) => {
                  const raw = e.target.value;
                  onUpdateConfig('lyricsRawText', raw);
                  const lines = raw
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .filter(Boolean);
                  const parsed = lines.map((line, i) => {
                    const lrcMatch = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
                    if (lrcMatch) {
                      const mins = parseInt(lrcMatch[1], 10);
                      const secs = parseFloat(lrcMatch[2]);
                      return { timeSec: mins * 60 + secs, text: lrcMatch[3] };
                    }
                    const existing = config.lyricsLines[i];
                    return {
                      timeSec: existing ? existing.timeSec : i * 3.0,
                      text: line,
                    };
                  });
                  onUpdateConfig('lyricsLines', parsed);
                }}
                placeholder={'Pega la letra línea por línea o en formato [00:05.0]...\nEmpecé desde cero,\nsin hacer tanto ruido...'}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs font-medium text-white outline-none focus:border-amber-400"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={config.lyricsLines.length === 0}
                  onClick={() => {
                    const idx = Math.min(config.lyricsLines.length - 1, lyricSyncCursor);
                    const nextLines = config.lyricsLines.map((ln, i) =>
                      i === idx ? { ...ln, timeSec: Number(clipTime.toFixed(2)) } : ln
                    );
                    onUpdateConfig('lyricsLines', nextLines);
                    if (!config.lyricsEnabled) onUpdateConfig('lyricsEnabled', true);
                    setLyricSyncCursor((c) => (c + 1 >= config.lyricsLines.length ? 0 : c + 1));
                  }}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-black text-slate-950 transition active:scale-95 disabled:opacity-40"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Marcar siguiente línea ({Math.min(lyricSyncCursor + 1, Math.max(1, config.lyricsLines.length))}/{Math.max(1, config.lyricsLines.length)}) @ {clipTime.toFixed(1)}s
                </button>

                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-200">
                  <Upload className="h-3.5 w-3.5 text-amber-300" />
                  Importar .lrc
                  <input
                    type="file"
                    accept=".lrc,.txt,text/plain"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const txt = await f.text();
                      onUpdateConfig('lyricsRawText', txt);
                      const parsed = txt
                        .split(/\r?\n/)
                        .map((l) => l.trim())
                        .filter(Boolean)
                        .map((line, i) => {
                          const m = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
                          if (m) {
                            return {
                              timeSec: parseInt(m[1], 10) * 60 + parseFloat(m[2]),
                              text: m[3],
                            };
                          }
                          return { timeSec: i * 3, text: line };
                        });
                      onUpdateConfig('lyricsLines', parsed);
                      onUpdateConfig('lyricsEnabled', true);
                      setLyricSyncCursor(0);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'neon_glow', label: 'Neon Glow' },
                    { id: 'clean_subtitle', label: 'Subtítulo Limpio' },
                    { id: 'corrido_style', label: 'Estilo Corrido' },
                  ] as Array<{ id: LyricStyle; label: string }>
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onUpdateConfig('lyricsStyle', st.id)}
                    className={`min-h-[38px] rounded-xl border px-2 text-xs font-bold transition ${
                      config.lyricsStyle === st.id
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TouchSlider
                  label="Posición vertical (Y)"
                  value={config.lyricsY}
                  min={12}
                  max={88}
                  step={1}
                  unit="%"
                  onChange={(v) => onUpdateConfig('lyricsY', v)}
                />
                <TouchSlider
                  label="Tamaño de fuente"
                  value={config.lyricsFontSize}
                  min={28}
                  max={78}
                  step={1}
                  unit="px"
                  onChange={(v) => onUpdateConfig('lyricsFontSize', v)}
                />
                <TouchSlider
                  label="Retardo / Ajuste tiempo"
                  value={config.lyricsTimeOffset}
                  min={-3}
                  max={3}
                  step={0.1}
                  formatValue={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}s`}
                  onChange={(v) => onUpdateConfig('lyricsTimeOffset', v)}
                />
                <TouchSlider
                  label="Pulso reactivo al bajo"
                  value={config.lyricsBassPulse}
                  min={0}
                  max={1}
                  step={0.05}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('lyricsBassPulse', v)}
                />
              </div>
            </div>

            {/* Top Capsule Controls */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Etiqueta superior (Cápsula)</h3>
                <TouchToggle
                  checked={config.showTopPill}
                  label="Mostrar etiqueta superior"
                  onChange={(v) => onUpdateConfig('showTopPill', v)}
                />
              </div>

              <input
                type="text"
                value={config.topPillText}
                onChange={(e) => onUpdateConfig('topPillText', e.target.value)}
                placeholder="ULTRA BASS • EL COMPA MX"
                className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm font-bold text-white outline-none focus:border-sky-400"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TouchSlider
                  label="Vibración en bajos"
                  value={config.topPillVibration}
                  min={0}
                  max={2.5}
                  step={0.1}
                  unit="x"
                  onChange={(v) => onUpdateConfig('topPillVibration', v)}
                />
                <TouchSlider
                  label="Altura superior (Y)"
                  value={config.topPillY}
                  min={3}
                  max={24}
                  step={0.5}
                  unit="%"
                  onChange={(v) => onUpdateConfig('topPillY', v)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                <span className="text-sm font-semibold text-slate-200">Color de acento / borde</span>
                <input
                  type="color"
                  value={config.accentColor}
                  onChange={(e) => onUpdateConfig('accentColor', e.target.value)}
                  className="h-9 w-14 cursor-pointer rounded-lg border border-slate-700 bg-transparent"
                />
              </div>
            </div>

            {/* Tarjeta de Canción y Artista */}
            <div className="space-y-3 rounded-2xl border border-sky-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Tarjeta de Canción y Artista
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Tarjeta translúcida inferior con ícono musical y tiempo
                  </p>
                </div>
                <TouchToggle
                  checked={config.showSongCard}
                  label="Mostrar tarjeta de canción"
                  onChange={(v) => onUpdateConfig('showSongCard', v)}
                />
              </div>

              {config.showSongCard && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={config.songTitle}
                    onChange={(e) => onUpdateConfig('songTitle', e.target.value)}
                    placeholder="Título de la canción"
                    className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-bold text-white outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={config.songArtist}
                    onChange={(e) => onUpdateConfig('songArtist', e.target.value)}
                    placeholder="Nombre del artista"
                    className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-bold text-white outline-none focus:border-sky-400"
                  />
                </div>
              )}
            </div>

            {/* Marca de agua anti-robo */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-sky-400" />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Marca de agua anti-robo
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Texto discreto fijo en esquina o con movimiento lento
                    </p>
                  </div>
                </div>
                <TouchToggle
                  checked={config.watermarkEnabled}
                  label="Activar marca de agua anti-robo"
                  onChange={(v) => onUpdateConfig('watermarkEnabled', v)}
                />
              </div>

              {config.watermarkEnabled && (
                <div className="space-y-3 pt-1">
                  <input
                    type="text"
                    value={config.watermarkText}
                    onChange={(e) => onUpdateConfig('watermarkText', e.target.value)}
                    placeholder="@TU_CANAL_O_PAGINA"
                    className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-bold text-white outline-none focus:border-sky-400"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'slow_drift', label: 'Movimiento lento' },
                        { id: 'corner_static', label: 'Esquina fija' },
                      ] as Array<{ id: WatermarkMode; label: string }>
                    ).map((wm) => (
                      <button
                        key={wm.id}
                        type="button"
                        onClick={() => onUpdateConfig('watermarkMode', wm.id)}
                        className={`min-h-[38px] rounded-xl border text-xs font-bold transition ${
                          config.watermarkMode === wm.id
                            ? 'border-sky-400 bg-sky-500/20 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {wm.label}
                      </button>
                    ))}
                  </div>
                  <TouchSlider
                    label="Opacidad de marca de agua"
                    value={config.watermarkOpacity}
                    min={0.1}
                    max={0.7}
                    step={0.02}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('watermarkOpacity', v)}
                  />
                </div>
              )}
            </div>

            {/* Center Transparent PNG Logo / Editable Text */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white">Logo PNG / Texto central</h3>
                <span className="max-w-[150px] truncate text-xs text-slate-400">
                  {hasLogo ? logoFileName : 'Sin logo'}
                </span>
              </div>

              <div className="flex gap-2">
                <label className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 px-3 py-2.5 text-sm font-bold text-sky-200 active:scale-[0.98]">
                  <Upload className="h-4 w-4" />
                  Subir PNG transparente
                  <input
                    type="file"
                    accept="image/png,image/webp,image/*,.png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSelectLogoFile(f);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                {hasLogo ? (
                  <button
                    type="button"
                    onClick={onClearLogo}
                    aria-label="Quitar logo"
                    className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 active:scale-95"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'logo', label: 'Logo' },
                    { id: 'text', label: 'Texto' },
                    { id: 'both', label: 'Ambos' },
                    { id: 'none', label: 'Oculto' },
                  ] as Array<{ id: CenterMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdateConfig('centerMode', m.id)}
                    className={`min-h-[42px] rounded-xl text-xs font-bold transition ${
                      config.centerMode === m.id
                        ? 'bg-sky-400 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {(config.centerMode === 'text' || config.centerMode === 'both') && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={config.centerTitle}
                    onChange={(e) => onUpdateConfig('centerTitle', e.target.value)}
                    placeholder="Título central"
                    className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-bold text-white outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={config.centerSubtitle}
                    onChange={(e) => onUpdateConfig('centerSubtitle', e.target.value)}
                    placeholder="Subtítulo central"
                    className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-bold text-white outline-none focus:border-sky-400"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TouchSlider
                  label="Tamaño del logo"
                  value={config.logoScale}
                  min={0.2}
                  max={1.2}
                  step={0.02}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('logoScale', v)}
                />
                <TouchSlider
                  label="Posición vertical"
                  value={config.logoOffsetY}
                  min={-480}
                  max={300}
                  step={5}
                  unit="px"
                  onChange={(v) => onUpdateConfig('logoOffsetY', v)}
                />
                <TouchSlider
                  label="Brillo del logo"
                  value={config.logoGlow}
                  min={0}
                  max={50}
                  step={1}
                  onChange={(v) => onUpdateConfig('logoGlow', v)}
                />
                <TouchSlider
                  label="Pulso con bajos"
                  value={config.logoBassPulse}
                  min={0}
                  max={0.2}
                  step={0.005}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('logoBassPulse', v)}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'effects' && (
          <>
            {/* Ambiente / Estilo Visual */}
            <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center gap-2">
                <CloudRain className="h-5 w-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">Ambiente / Estilo Visual</h3>
                  <p className="text-[11px] text-slate-400">
                    Clima y atmósfera reactiva al bajo (Golden Hour, Día Limpio, Tormenta, VHS)
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {CLIMATE_STYLES.map((cs) => (
                  <button
                    key={cs.value}
                    type="button"
                    onClick={() => onUpdateConfig('climateStyle', cs.value)}
                    className={`min-h-[40px] rounded-xl border px-2 text-xs font-bold transition ${
                      config.climateStyle === cs.value
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {cs.label}
                  </button>
                ))}
              </div>
              {config.climateStyle !== 'normal' && (
                <TouchSlider
                  label="Intensidad de ambiente"
                  value={config.climateIntensity}
                  min={0.2}
                  max={1.5}
                  step={0.05}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('climateIntensity', v)}
                />
              )}
            </div>

            {/* Autoestéreo Car Audio Interactivo (1-DIN) */}
            <div className="space-y-3 rounded-2xl border border-rose-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Disc3 className="h-5 w-5 text-rose-400" />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Autoestéreo Car Audio (1-DIN)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Estéreo 1-DIN interactivo con pantalla LED marquee y botón EXTRA BASS
                    </p>
                  </div>
                </div>
                <TouchToggle
                  checked={config.carStereoEnabled}
                  label="Activar Autoestéreo 1-DIN"
                  onChange={(v) => onUpdateConfig('carStereoEnabled', v)}
                />
              </div>

              {config.carStereoEnabled && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'red', label: 'Rojo' },
                        { id: 'cyan', label: 'Cyan' },
                        { id: 'amber', label: 'Ámbar' },
                        { id: 'rgb', label: 'RGB' },
                      ] as Array<{ id: CarStereoLedColor; label: string }>
                    ).map((lc) => (
                      <button
                        key={lc.id}
                        type="button"
                        onClick={() => onUpdateConfig('carStereoLedColor', lc.id)}
                        className={`min-h-[38px] rounded-xl border text-xs font-extrabold transition ${
                          config.carStereoLedColor === lc.id
                            ? 'border-rose-400 bg-rose-500/20 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {lc.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={config.carStereoText}
                    onChange={(e) => onUpdateConfig('carStereoText', e.target.value)}
                    placeholder={config.songTitle || 'Texto Pantalla (ej. EPIC BASS • EL COMPA MX)'}
                    className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-white outline-none focus:border-rose-400"
                  />

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <TouchSlider
                      label="Escala estéreo"
                      value={config.carStereoScale}
                      min={0.5}
                      max={1.4}
                      step={0.02}
                      formatValue={(v) => `${Math.round(v * 100)}%`}
                      onChange={(v) => onUpdateConfig('carStereoScale', v)}
                    />
                    <TouchSlider
                      label="Posición vertical (Y)"
                      value={config.carStereoY}
                      min={15}
                      max={92}
                      step={0.5}
                      unit="%"
                      onChange={(v) => onUpdateConfig('carStereoY', v)}
                    />
                    <TouchSlider
                      label="Opacidad"
                      value={config.carStereoOpacity}
                      min={0.3}
                      max={1}
                      step={0.05}
                      formatValue={(v) => `${Math.round(v * 100)}%`}
                      onChange={(v) => onUpdateConfig('carStereoOpacity', v)}
                    />
                    <TouchSlider
                      label="Brillo display LED"
                      value={config.carStereoBrightness}
                      min={0.4}
                      max={1.5}
                      step={0.05}
                      formatValue={(v) => `${Math.round(v * 100)}%`}
                      onChange={(v) => onUpdateConfig('carStereoBrightness', v)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Cámara: Ken Burns & Bass Shake */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/65 p-4">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-sky-400" />
                <h3 className="text-sm font-extrabold text-white">Cámara (Ken Burns y Temblor)</h3>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    Movimiento Ken Burns (paneo/zoom lento)
                  </span>
                  <TouchToggle
                    checked={config.kenBurnsEnabled}
                    label="Activar movimiento Ken Burns"
                    onChange={(v) => onUpdateConfig('kenBurnsEnabled', v)}
                  />
                </div>
                {config.kenBurnsEnabled && (
                  <TouchSlider
                    label="Intensidad Ken Burns"
                    value={config.kenBurnsIntensity}
                    min={0.2}
                    max={1.5}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('kenBurnsIntensity', v)}
                  />
                )}
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    Temblor de cámara (Bass Shake)
                  </span>
                  <TouchToggle
                    checked={config.fxCameraShake}
                    label="Activar temblor de cámara"
                    onChange={(v) => onUpdateConfig('fxCameraShake', v)}
                  />
                </div>
                {config.fxCameraShake && (
                  <TouchSlider
                    label="Fuerza de temblor"
                    value={config.fxCameraShakeIntensity}
                    min={0.1}
                    max={1.5}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('fxCameraShakeIntensity', v)}
                  />
                )}
              </div>
            </div>

            {/* Colorimetría Rápida */}
            <div className="space-y-3 rounded-2xl border border-sky-500/30 bg-slate-950/65 p-4">
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-sky-400" />
                <h3 className="text-sm font-extrabold text-white">Colorimetría rápida</h3>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {COLOR_TINTS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => onUpdateConfig('colorTint', t.value)}
                    className={`min-h-[42px] rounded-xl text-xs font-bold transition ${
                      config.colorTint === t.value
                        ? 'bg-sky-400 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TouchSlider
                  label="Contraste"
                  value={config.colorContrast}
                  min={0.7}
                  max={1.45}
                  step={0.02}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('colorContrast', v)}
                />
                <TouchSlider
                  label="Saturación"
                  value={config.colorSaturation}
                  min={0.4}
                  max={1.6}
                  step={0.02}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('colorSaturation', v)}
                />
              </div>
            </div>

            {/* Efectos Avee Player Reactivos */}
            <div className="space-y-4 rounded-2xl border border-cyan-500/35 bg-slate-950/70 p-4">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-cyan-400" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Efectos Avee Player Reactivos
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Combínalos con cualquier estilo de onda (usa Foco en bajos, Sensibilidad y Umbral)
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">
                    1. Espectro circular en logo
                  </span>
                  <TouchToggle
                    checked={config.fxCircularSpectrum}
                    label="Espectro circular en logo"
                    onChange={(v) => onUpdateConfig('fxCircularSpectrum', v)}
                  />
                </div>
                {config.fxCircularSpectrum && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <TouchSlider
                      label="Radio"
                      value={config.fxCircularRadius}
                      min={110}
                      max={360}
                      step={5}
                      unit="px"
                      onChange={(v) => onUpdateConfig('fxCircularRadius', v)}
                    />
                    <TouchSlider
                      label="Altura de barras"
                      value={config.fxCircularBarHeight}
                      min={25}
                      max={200}
                      step={5}
                      unit="px"
                      onChange={(v) => onUpdateConfig('fxCircularBarHeight', v)}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">
                    2. Golpe de cámara (Bass Shake & Zoom)
                  </span>
                  <TouchToggle
                    checked={config.fxCameraShake}
                    label="Golpe de cámara"
                    onChange={(v) => onUpdateConfig('fxCameraShake', v)}
                  />
                </div>
                {config.fxCameraShake && (
                  <TouchSlider
                    label="Intensidad"
                    value={config.fxCameraShakeIntensity}
                    min={0.1}
                    max={2}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('fxCameraShakeIntensity', v)}
                  />
                )}
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">
                    3. Partículas Avee (Chispas / Turbulencia)
                  </span>
                  <TouchToggle
                    checked={config.fxAveeParticles}
                    label="Partículas Avee"
                    onChange={(v) => onUpdateConfig('fxAveeParticles', v)}
                  />
                </div>
                {config.fxAveeParticles && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <TouchSlider
                      label="Cantidad"
                      value={config.fxAveeParticleCount}
                      min={15}
                      max={160}
                      step={5}
                      onChange={(v) => onUpdateConfig('fxAveeParticleCount', v)}
                    />
                    <TouchSlider
                      label="Velocidad"
                      value={config.fxAveeParticleSpeed}
                      min={0.3}
                      max={3}
                      step={0.1}
                      unit="x"
                      onChange={(v) => onUpdateConfig('fxAveeParticleSpeed', v)}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">
                    4. Destello / Viñeta de pantalla
                  </span>
                  <TouchToggle
                    checked={config.fxScreenFlash}
                    label="Destello / Viñeta de pantalla"
                    onChange={(v) => onUpdateConfig('fxScreenFlash', v)}
                  />
                </div>
                {config.fxScreenFlash && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2">
                      <span className="text-xs font-semibold text-slate-200">Color del destello</span>
                      <input
                        type="color"
                        value={config.fxScreenFlashColor}
                        onChange={(e) => onUpdateConfig('fxScreenFlashColor', e.target.value)}
                        className="h-8 w-12 cursor-pointer rounded border border-slate-700 bg-transparent"
                      />
                    </div>
                    <TouchSlider
                      label="Opacidad flash"
                      value={config.fxScreenFlashOpacity}
                      min={0.05}
                      max={0.85}
                      step={0.05}
                      formatValue={(v) => `${Math.round(v * 100)}%`}
                      onChange={(v) => onUpdateConfig('fxScreenFlashOpacity', v)}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">
                    5. Pulso de logo (Bass Scale Pump)
                  </span>
                  <TouchToggle
                    checked={config.fxLogoPump}
                    label="Pulso de logo"
                    onChange={(v) => onUpdateConfig('fxLogoPump', v)}
                  />
                </div>
                {config.fxLogoPump && (
                  <TouchSlider
                    label="Fuerza"
                    value={config.fxLogoPumpStrength}
                    min={0.1}
                    max={2}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('fxLogoPumpStrength', v)}
                  />
                )}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div>
                  <span className="text-sm font-bold text-slate-100">
                    6. RGB Split / Glitch en golpes fuertes
                  </span>
                  <p className="text-[11px] text-slate-400">
                    Separación rojo/cyan en los golpes más duros de bajo
                  </p>
                </div>
                <TouchToggle
                  checked={config.fxRgbGlitch}
                  label="RGB Split / Glitch"
                  onChange={(v) => onUpdateConfig('fxRgbGlitch', v)}
                />
              </div>
            </div>

            {/* Particles with 4 Type Selector */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Partículas ambientales</h3>
                <TouchToggle
                  checked={config.showParticles}
                  label="Mostrar partículas"
                  onChange={(v) => onUpdateConfig('showParticles', v)}
                />
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {PARTICLE_TYPES.map((pt) => (
                  <button
                    key={pt.value}
                    type="button"
                    onClick={() => onUpdateConfig('particleType', pt.value)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold transition ${
                      config.particleType === pt.value
                        ? 'bg-sky-400 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TouchSlider
                  label="Cantidad"
                  value={config.particleCount}
                  min={0}
                  max={140}
                  step={5}
                  onChange={(v) => onUpdateConfig('particleCount', v)}
                />
                <TouchSlider
                  label="Velocidad"
                  value={config.particleSpeed}
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  unit="x"
                  onChange={(v) => onUpdateConfig('particleSpeed', v)}
                />
                <TouchSlider
                  label="Difuminado"
                  value={config.particleBlur}
                  min={0.5}
                  max={8}
                  step={0.5}
                  onChange={(v) => onUpdateConfig('particleBlur', v)}
                />
                <TouchSlider
                  label="Opacidad"
                  value={config.particleOpacity}
                  min={0.15}
                  max={1}
                  step={0.05}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(v) => onUpdateConfig('particleOpacity', v)}
                />
              </div>
            </div>

            {/* Countdown Timer & Background Pump */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Contador regresivo y pulso</h3>
                <TouchToggle
                  checked={config.showCountdown}
                  label="Mostrar contador regresivo"
                  onChange={(v) => onUpdateConfig('showCountdown', v)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'mm:ss', label: 'Regresivo (00:15)' },
                    { id: 'elapsed/remaining', label: '00:05 / 00:10' },
                  ] as Array<{ id: CountdownFormat; label: string }>
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => onUpdateConfig('countdownFormat', fmt.id)}
                    className={`min-h-[42px] rounded-xl font-mono text-xs font-bold transition ${
                      config.countdownFormat === fmt.id
                        ? 'bg-sky-400 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                <span className="text-sm font-semibold text-slate-200">Mostrar barra de progreso</span>
                <TouchToggle
                  checked={config.showProgressBar}
                  label="Mostrar barra de progreso"
                  onChange={(v) => onUpdateConfig('showProgressBar', v)}
                />
              </div>

              <TouchSlider
                label="Micro-pulso del fondo en bajos"
                value={config.backgroundBassPump}
                min={0}
                max={0.1}
                step={0.005}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => onUpdateConfig('backgroundBassPump', v)}
              />
            </div>

            {/* Safari Export Engine Preference & Reset */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-sky-400" />
                <h3 className="text-sm font-extrabold text-white">Motor de exportación (iPad Safari)</h3>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'mediarecorder', label: 'Safari Nativo' },
                    { id: 'webcodecs', label: 'WebCodecs' },
                  ] as Array<{ id: ExportEnginePreference; label: string }>
                ).map((eng) => (
                  <button
                    key={eng.id}
                    type="button"
                    onClick={() => onChangeEnginePreference(eng.id)}
                    className={`min-h-[42px] rounded-xl text-xs font-bold transition ${
                      enginePreference === eng.id
                        ? 'bg-sky-400 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {eng.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onResetDefaults}
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-300 active:scale-95"
              >
                Restablecer ajustes de fábrica
              </button>
            </div>
          </>
        )}

        {activeTab === 'audio' && (
          <>
            {/* Audio Pro: Bass Boost + Reverb + Slowed+Bass + Comparar */}
            <div className="space-y-4 rounded-2xl border border-emerald-500/35 bg-slate-950/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="h-5 w-5 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Audio Pro: Bass Boost + Reverb + Slowed
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Se aplica en vivo, al exportar MP4 y en Solo Audio (WAV)
                    </p>
                  </div>
                </div>
                <TouchToggle
                  checked={config.bassBoostEnabled}
                  label="Activar Bass Boost Real"
                  onChange={(v) => onUpdateConfig('bassBoostEnabled', v)}
                />
              </div>

              {config.bassBoostEnabled && (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <TouchSlider
                    label="Ganancia de bajo Epicenter (+dB)"
                    value={config.bassBoostGainDb}
                    min={0}
                    max={12}
                    step={0.5}
                    formatValue={(v) => `+${v.toFixed(1)} dB`}
                    onChange={(v) => onUpdateConfig('bassBoostGainDb', v)}
                  />
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                    <span className="text-xs font-semibold text-slate-200">
                      Sub-bass Subwoofer Pump
                    </span>
                    <TouchToggle
                      checked={config.bassBoostSubPump}
                      label="Sub-bass Subwoofer Pump"
                      onChange={(v) => onUpdateConfig('bassBoostSubPump', v)}
                    />
                  </div>
                </div>
              )}

              {/* Reverb Envolvente */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-white">
                      Reverb Envolvente (Slowed + Reverb + Bass)
                    </span>
                    <p className="text-[10px] text-slate-400">
                      ConvolverNode sintético estéreo sin archivos externos
                    </p>
                  </div>
                  <TouchToggle
                    checked={config.reverbEnabled}
                    label="Activar Reverb Envolvente"
                    onChange={(v) => onUpdateConfig('reverbEnabled', v)}
                  />
                </div>
                {config.reverbEnabled && (
                  <TouchSlider
                    label="Mezcla de Reverb"
                    value={config.reverbMix}
                    min={0}
                    max={1}
                    step={0.02}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateConfig('reverbMix', v)}
                  />
                )}
              </div>

              {/* Slowed + Bass */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <TouchSlider
                  label="Modo Slowed + Bass (Velocidad / Pitch)"
                  value={config.audioPlaybackRate}
                  min={0.85}
                  max={1.1}
                  step={0.01}
                  formatValue={(v) =>
                    v < 0.99
                      ? `${v.toFixed(2)}x (Slowed)`
                      : v > 1.01
                        ? `${v.toFixed(2)}x (Fast)`
                        : '1.00x (Normal)'
                  }
                  onChange={(v) => onUpdateConfig('audioPlaybackRate', v)}
                />
              </div>

              {/* Comparar (Original / Epicenter) + Exportar solo Audio WAV */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onToggleCompareBypass}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-extrabold transition active:scale-95 ${
                    compareBypass
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400/50'
                  }`}
                >
                  <Sliders className="h-4 w-4" />
                  {compareBypass ? 'Escuchando: ORIGINAL (Bypass)' : 'Comparar (Original / Epicenter)'}
                </button>

                <button
                  type="button"
                  onClick={onExportAudioWav}
                  disabled={!hasAudio}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 text-xs font-extrabold text-emerald-200 transition active:scale-95 disabled:opacity-40"
                >
                  <Volume2 className="h-4 w-4" />
                  Exportar solo Audio (WAV)
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
