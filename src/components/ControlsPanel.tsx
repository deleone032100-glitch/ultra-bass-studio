import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Music,
  Sliders,
  Sparkles,
  Speaker,
  Trash2,
  Type,
  Upload,
  Zap,
} from 'lucide-react';
import {
  CenterMode,
  CountdownFormat,
  ExportEnginePreference,
  SpeakerLayout,
  StudioConfig,
  WaveStyle,
} from '../types/studio';
import { TouchSlider } from './ui/TouchSlider';

type TabKey = 'media' | 'wave' | 'brand' | 'effects';

interface ControlsPanelProps {
  config: StudioConfig;
  bgFileName: string;
  audioFileName: string;
  logoFileName: string;
  speakerFileName: string;
  speakerPreviewUrl: string | null;
  hasLogo: boolean;
  hasCustomSpeaker: boolean;
  audioTotalDuration: number;
  enginePreference: ExportEnginePreference;
  onUpdateConfig: <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => void;
  onSelectBackgroundFile: (file: File) => void;
  onSelectAudioFile: (file: File) => void;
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
  { value: 'epicenter_pulse', label: 'Pulso Epicenter', desc: 'Curva suave sub-bajos' },
  { value: 'oscilloscope_split', label: 'Osciloscopio Split', desc: 'Alas eléctricas + hueco' },
  { value: 'avee_arches', label: 'Arcos + Reproductor Avee', desc: 'Arcos ( ) + controles' },
];

const SPEAKER_LAYOUTS: Array<{ value: SpeakerLayout; label: string }> = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: 'custom', label: 'Personalizado' },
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
  bgFileName,
  audioFileName,
  logoFileName,
  speakerFileName,
  speakerPreviewUrl,
  hasLogo,
  hasCustomSpeaker,
  audioTotalDuration,
  enginePreference,
  onUpdateConfig,
  onSelectBackgroundFile,
  onSelectAudioFile,
  onSelectLogoFile,
  onClearLogo,
  onSelectSpeakerFile,
  onClearSpeaker,
  onChangeEnginePreference,
  onResetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('wave');
  const [aveePanelOpen, setAveePanelOpen] = useState(true);

  const maxOffset = Math.max(0, Math.floor(audioTotalDuration > 5 ? audioTotalDuration - 5 : 180));

  const tabs: Array<{ id: TabKey; label: string; icon: React.ReactNode }> = [
    { id: 'media', label: 'Medios', icon: <Music className="h-4 w-4" /> },
    { id: 'wave', label: 'Onda y Bajos', icon: <Activity className="h-4 w-4" /> },
    { id: 'brand', label: 'Marca', icon: <Type className="h-4 w-4" /> },
    { id: 'effects', label: 'Efectos', icon: <Sparkles className="h-4 w-4" /> },
  ];

  return (
    <section className="flex flex-col rounded-3xl border border-slate-800/90 bg-slate-900/60 shadow-2xl backdrop-blur-md lg:h-full lg:overflow-hidden">
      {/* Touch Tab Bar */}
      <div className="grid grid-cols-4 gap-1.5 border-b border-slate-800 p-2.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-bold transition sm:flex-row sm:gap-1.5 ${
                active
                  ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/25'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Controls Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
        {activeTab === 'media' && (
          <>
            {/* 1. Background Image Upload */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5 text-sky-400" />
                  <h3 className="text-sm font-extrabold text-white">1. Imagen de fondo (Troka / Carro)</h3>
                </div>
                <span className="max-w-[150px] truncate text-xs text-slate-400">{bgFileName}</span>
              </div>

              <label className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 px-4 py-3 text-sm font-bold text-sky-200 transition active:scale-[0.98]">
                <Upload className="h-4 w-4" />
                Elegir foto desde Fotos o Archivos
                <input
                  type="file"
                  accept="image/*,.jpg,.jpeg,.png,.webp,.heic"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectBackgroundFile(f);
                    e.currentTarget.value = '';
                  }}
                />
              </label>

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

            {/* 2. Audio File Upload + Offset & Duration */}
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

              {/* Wave Style Selector */}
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
                      }}
                      className={`min-h-[54px] rounded-xl border p-2.5 text-left transition active:scale-95 ${
                        selected && config.showWaveform
                          ? 'border-sky-400 bg-sky-500/20 text-white shadow-sm shadow-sky-500/20'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{st.label}</div>
                      <div className="text-[11px] text-slate-400">{st.desc}</div>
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
                        Brillo / pulso sincronizado en logo central
                      </span>
                      <TouchToggle
                        checked={config.logoSyncGlow}
                        label="Brillo y pulso sincronizado en logo central"
                        onChange={(v) => onUpdateConfig('logoSyncGlow', v)}
                      />
                    </div>

                    {config.waveStyle !== 'epicenter_pulse' &&
                      config.waveStyle !== 'oscilloscope_split' &&
                      config.waveStyle !== 'avee_arches' && (
                        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
                          <span className="text-sm font-semibold text-slate-200">
                            Picos verticales en golpes fuertes
                          </span>
                          <TouchToggle
                            checked={config.waveBassSpikes}
                            label="Picos verticales en golpes fuertes"
                            onChange={(v) => onUpdateConfig('waveBassSpikes', v)}
                          />
                        </div>
                      )}
                  </div>
                </>
              )}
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
                  {/* Quantity / Layout Selector */}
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

                  {/* Upload Transparent PNG Button + Thumbnail */}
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

                  {/* Subwoofer Sliders */}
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

              {/* Center Mode Selector */}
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
            {/* Efectos Avee Player Reactivos (combinable with any wave style) */}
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

              {/* 1. Espectro circular en logo */}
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

              {/* 2. Golpe de cámara (Bass Shake & Zoom) */}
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

              {/* 3. Partículas Avee (Chispas / Turbulencia) */}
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

              {/* 4. Destello / Viñeta de pantalla */}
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

              {/* 5. Pulso de logo (Bass Scale Pump) */}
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

              {/* 6. RGB Split / Glitch en golpes fuertes */}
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

            {/* Particles */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Partículas flotantes</h3>
                <TouchToggle
                  checked={config.showParticles}
                  label="Mostrar partículas"
                  onChange={(v) => onUpdateConfig('showParticles', v)}
                />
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
      </div>
    </section>
  );
};
