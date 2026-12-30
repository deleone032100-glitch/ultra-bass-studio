import { DEFAULT_STUDIO_CONFIG, StudioConfig } from '../types/studio';

export interface StudioPreset {
  id: string;
  name: string;
  builtIn?: boolean;
  config: StudioConfig;
}

const STORAGE_KEY = 'ultra_bass_studio_presets_v1';

export const BUILT_IN_PRESETS: StudioPreset[] = [
  {
    id: 'builtin_troca_noche',
    name: 'Troca Noche',
    builtIn: true,
    config: {
      ...DEFAULT_STUDIO_CONFIG,
      waveStyle: 'reflected_bars',
      waveDynamicGradient: true,
      headlightsEnabled: true,
      headlightColor: 'white_cyan',
      headlightIntensity: 0.9,
      smokeEnabled: true,
      smokeDensity: 0.52,
      colorTint: 'night_blue',
      colorContrast: 1.12,
      particleType: 'sparks',
      showSpeakers: false,
      showVuMeter: false,
      showSongCard: true,
      bassBoostEnabled: true,
      bassBoostGainDb: 7.5,
    },
  },
  {
    id: 'builtin_corrido_clasico',
    name: 'Corrido Clásico',
    builtIn: true,
    config: {
      ...DEFAULT_STUDIO_CONFIG,
      waveStyle: 'split_center',
      showSpeakers: true,
      speakerLayout: '2',
      showVuMeter: true,
      colorTint: 'warm_cinema',
      particleType: 'bokeh',
      showSongCard: true,
    },
  },
  {
    id: 'builtin_trap_neon',
    name: 'Anillo Neón Pro',
    builtIn: true,
    config: {
      ...DEFAULT_STUDIO_CONFIG,
      waveStyle: 'trap_ring',
      waveDynamicGradient: true,
      fxScreenFlash: true,
      fxScreenFlashOpacity: 0.35,
      fxCameraShake: true,
      fxCameraShakeIntensity: 0.75,
      showSpeakers: false,
      showVuMeter: true,
      particleType: 'dust',
      bassBoostEnabled: true,
      bassBoostGainDb: 8.5,
    },
  },
];

export function loadAllPresets(): StudioPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...BUILT_IN_PRESETS];
    const parsed = JSON.parse(raw) as StudioPreset[];
    if (!Array.isArray(parsed)) return [...BUILT_IN_PRESETS];
    const custom = parsed.map((p) => {
      const rawCfg = p.config as Partial<StudioConfig> & { waveStyle?: string };
      const migratedNeon = (rawCfg.waveStyle as string | undefined) === 'neon_border';
      return {
        ...p,
        builtIn: false,
        // Merge with DEFAULT_STUDIO_CONFIG so older saved presets gain new fields cleanly
        config: {
          ...DEFAULT_STUDIO_CONFIG,
          ...rawCfg,
          waveStyle: migratedNeon
            ? 'split_center'
            : ((rawCfg.waveStyle as StudioConfig['waveStyle']) || DEFAULT_STUDIO_CONFIG.waveStyle),
          neonBorderEnabled: migratedNeon ? true : Boolean(rawCfg.neonBorderEnabled),
        },
      };
    });
    return [...BUILT_IN_PRESETS, ...custom];
  } catch {
    return [...BUILT_IN_PRESETS];
  }
}

export function saveCustomPreset(name: string, config: StudioConfig): StudioPreset[] {
  const trimmed = name.trim();
  if (!trimmed) return loadAllPresets();

  const existingCustom = loadAllPresets().filter((p) => !p.builtIn);
  const newPreset: StudioPreset = {
    id: `custom_${Date.now()}`,
    name: trimmed,
    builtIn: false,
    config: { ...config },
  };
  const updated = [...existingCustom, newPreset];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore Safari Private Browsing quota errors
  }
  return [...BUILT_IN_PRESETS, ...updated];
}

export function deleteCustomPreset(id: string): StudioPreset[] {
  const remaining = loadAllPresets().filter((p) => !p.builtIn && p.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  } catch {
    // Ignore
  }
  return [...BUILT_IN_PRESETS, ...remaining];
}
