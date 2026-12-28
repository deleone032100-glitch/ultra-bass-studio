import React, { useState } from 'react';
import {
  Activity,
  Image as ImageIcon,
  Music,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  CenterMode,
  CountdownFormat,
  ExportEnginePreference,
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
  hasLogo: boolean;
  audioTotalDuration: number;
  enginePreference: ExportEnginePreference;
  onUpdateConfig: <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => void;
  onSelectBackgroundFile: (file: File) => void;
  onSelectAudioFile: (file: File) => void;
  onSelectLogoFile: (file: File) => void;
  onClearLogo: () => void;
  onChangeEnginePreference: (pref: ExportEnginePreference) => void;
  onResetDefaults: () => void;
}

const DURATION_PRESETS = [15, 30, 45, 60];

const WAVE_STYLES: Array<{ value: WaveStyle; label: string; desc: string }> = [
  { value: 'dual_mirror', label: 'Dual Mirror', desc: 'Doble onda simétrica' },
  { value: 'split_center', label: 'Split Center', desc: 'Alas a los lados del logo' },
  { value: 'continuous', label: 'Continua', desc: 'Línea horizontal clásica' },
];

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  config,
  bgFileName,
  audioFileName,
  logoFileName,
  hasLogo,
  audioTotalDuration,
  enginePreference,
  onUpdateConfig,
  onSelectBackgroundFile,
  onSelectAudioFile,
  onSelectLogoFile,
  onClearLogo,
  onChangeEnginePreference,
  onResetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('media');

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
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-sky-400" />
              <h3 className="text-sm font-extrabold text-white">Onda de sonido y bajos</h3>
            </div>

            {/* Wave Style Selector */}
            <div className="space-y-2">
              <span className="text-sm font-semibold text-slate-200">Estilo de onda</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {WAVE_STYLES.map((st) => {
                  const selected = config.waveStyle === st.value;
                  return (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => onUpdateConfig('waveStyle', st.value)}
                      className={`min-h-[54px] rounded-xl border p-2.5 text-left transition active:scale-95 ${
                        selected
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{st.label}</div>
                      <div className="text-[11px] text-slate-400">{st.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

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
              hint="100% aísla sub-bajos (20–160 Hz); 0% responde a toda la mezcla."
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
              hint="Controla qué tan fuerte debe pegar el bajo para vibrar la cápsula."
              onChange={(v) => onUpdateConfig('bassThreshold', v)}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-3">
              <span className="text-sm font-semibold text-slate-200">
                Picos verticales en golpes fuertes
              </span>
              <input
                type="checkbox"
                checked={config.waveBassSpikes}
                onChange={(e) => onUpdateConfig('waveBassSpikes', e.target.checked)}
                className="h-6 w-6 accent-sky-400"
              />
            </div>
          </div>
        )}

        {activeTab === 'brand' && (
          <>
            {/* Top Capsule Controls */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Etiqueta superior (Cápsula)</h3>
                <input
                  type="checkbox"
                  checked={config.showTopPill}
                  onChange={(e) => onUpdateConfig('showTopPill', e.target.checked)}
                  className="h-6 w-6 accent-sky-400"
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
            {/* Particles */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Partículas flotantes</h3>
                <input
                  type="checkbox"
                  checked={config.showParticles}
                  onChange={(e) => onUpdateConfig('showParticles', e.target.checked)}
                  className="h-6 w-6 accent-sky-400"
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
                <input
                  type="checkbox"
                  checked={config.showCountdown}
                  onChange={(e) => onUpdateConfig('showCountdown', e.target.checked)}
                  className="h-6 w-6 accent-sky-400"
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
                <input
                  type="checkbox"
                  checked={config.showProgressBar}
                  onChange={(e) => onUpdateConfig('showProgressBar', e.target.checked)}
                  className="h-6 w-6 accent-sky-400"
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
