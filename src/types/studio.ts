export type VideoAspectFormat = '9:16' | '16:9';

export type WaveStyle =
  | 'split_center'
  | 'dual_mirror'
  | 'continuous'
  | 'epicenter_pulse'
  | 'oscilloscope_split'
  | 'avee_arches'
  | 'reflected_bars'
  | 'trap_ring'
  | 'neon_border'
  | 'electric_bolts';

export type ParticleKind = 'sparks' | 'dust' | 'rain' | 'bokeh';
export type HeadlightColorPreset = 'white_cyan' | 'yellow' | 'blue' | 'red';
export type ColorGradePreset = 'normal' | 'night_blue' | 'warm_cinema';

export type SpeakerLayout = '1' | '2' | '3' | 'custom';
export type CenterMode = 'logo' | 'text' | 'both' | 'none';
export type CountdownFormat = 'mm:ss' | 'elapsed/remaining';
export type ExportEnginePreference = 'auto' | 'mediarecorder' | 'webcodecs';

export interface StudioConfig {
  // Format
  videoFormat: VideoAspectFormat;

  // Audio & timing
  audioStartOffsetSeconds: number;
  clipDurationSeconds: number;

  // Real Bass Boost (Epicenter 50-80 Hz DSP)
  bassBoostEnabled: boolean;
  bassBoostGainDb: number; // 0 .. 12 dB
  bassBoostSubPump: boolean;

  // Background framing & Colorimetry
  backgroundZoom: number;
  backgroundPositionX: number;
  backgroundPositionY: number;
  backgroundDarkness: number;
  backgroundBassPump: number;
  colorContrast: number; // 0.7 .. 1.5
  colorSaturation: number; // 0.4 .. 1.8
  colorTint: ColorGradePreset;

  // Sound wave & bass reaction
  showWaveform: boolean;
  waveStyle: WaveStyle;
  sensitivity: number;
  smoothing: number;
  bassFocus: number;
  bassThreshold: number;
  waveAmplitude: number;
  waveStrokeWidth: number;
  waveGlow: number;
  waveColor: string;
  waveDynamicGradient: boolean;
  waveVerticalPosition: number;
  waveBassSpikes: boolean;
  waveCenterGap: number; // px gap in center for split wave styles
  logoSyncGlow: boolean; // extra bass-synced glow/pulse on center logo

  // Reflected Bars settings
  barsHeight: number;
  barsThickness: number;
  barsReflectionOpacity: number;

  // Arcos + Reproductor Avee settings
  aveeShowArches: boolean;
  aveeArchSeparation: number; // % spread
  aveeArchSegments: number; // 10..24 blocks
  aveeShowPlayer: boolean;
  aveeShowBottomWave: boolean;

  // Faros Reactivos, Humo y Ambiente
  headlightsEnabled: boolean;
  headlightColor: HeadlightColorPreset;
  headlightIntensity: number; // 0.1 .. 1.5
  headlightLeftX: number; // 0..100 %
  headlightLeftY: number; // 0..100 %
  headlightRightX: number; // 0..100 %
  headlightRightY: number; // 0..100 %

  smokeEnabled: boolean;
  smokeDensity: number; // 0.1 .. 1.0

  // Efectos Avee Player Reactivos
  fxCircularSpectrum: boolean;
  fxCircularRadius: number;
  fxCircularBarHeight: number;

  fxCameraShake: boolean;
  fxCameraShakeIntensity: number;

  fxAveeParticles: boolean;
  fxAveeParticleCount: number;
  fxAveeParticleSpeed: number;

  fxScreenFlash: boolean;
  fxScreenFlashColor: string;
  fxScreenFlashOpacity: number;

  fxLogoPump: boolean;
  fxLogoPumpStrength: number;

  fxRgbGlitch: boolean;

  // LED Bass VU Meter (independent layer)
  showVuMeter: boolean;
  vuMeterSensitivity: number;
  vuMeterY: number;

  // Reactive PNG Speakers (Subwoofers)
  showSpeakers: boolean;
  speakerLayout: SpeakerLayout;
  speakerCustomCount: number;
  speakerSize: number;
  speakerY: number;
  speakerSeparationX: number;
  speakerTilt: number;
  speakerBounce: number;

  // Top brand capsule
  showTopPill: boolean;
  topPillText: string;
  topPillVibration: number;
  topPillY: number;
  accentColor: string;

  // Center logo PNG / text
  centerMode: CenterMode;
  logoScale: number;
  logoOffsetY: number;
  logoGlow: number;
  logoBassPulse: number;
  centerTitle: string;
  centerSubtitle: string;

  // Song & Artist Card
  showSongCard: boolean;
  songTitle: string;
  songArtist: string;

  // Particles
  showParticles: boolean;
  particleType: ParticleKind;
  particleCount: number;
  particleSpeed: number;
  particleBlur: number;
  particleOpacity: number;

  // Bottom countdown & progress bar
  showCountdown: boolean;
  showProgressBar: boolean;
  countdownFormat: CountdownFormat;
  countdownY: number;
}

export function getFormatDimensions(format: VideoAspectFormat): {
  width: number;
  height: number;
} {
  return format === '16:9'
    ? { width: 1920, height: 1080 }
    : { width: 1080, height: 1920 };
}

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  videoFormat: '9:16',

  audioStartOffsetSeconds: 25,
  clipDurationSeconds: 15,

  bassBoostEnabled: false,
  bassBoostGainDb: 6.5,
  bassBoostSubPump: true,

  backgroundZoom: 1.06,
  backgroundPositionX: 52,
  backgroundPositionY: 52,
  backgroundDarkness: 0.36,
  backgroundBassPump: 0.032,
  colorContrast: 1.05,
  colorSaturation: 1.05,
  colorTint: 'normal',

  showWaveform: true,
  waveStyle: 'split_center',
  sensitivity: 1.85,
  smoothing: 0.55,
  bassFocus: 0.85,
  bassThreshold: 0.36,
  waveAmplitude: 155,
  waveStrokeWidth: 4.5,
  waveGlow: 22,
  waveColor: '#FFFFFF',
  waveDynamicGradient: false,
  waveVerticalPosition: 53.5,
  waveBassSpikes: true,
  waveCenterGap: 320,
  logoSyncGlow: true,

  barsHeight: 150,
  barsThickness: 12,
  barsReflectionOpacity: 0.55,

  aveeShowArches: true,
  aveeArchSeparation: 65,
  aveeArchSegments: 16,
  aveeShowPlayer: true,
  aveeShowBottomWave: true,

  headlightsEnabled: false,
  headlightColor: 'white_cyan',
  headlightIntensity: 0.85,
  headlightLeftX: 34,
  headlightLeftY: 58,
  headlightRightX: 66,
  headlightRightY: 58,

  smokeEnabled: false,
  smokeDensity: 0.5,

  fxCircularSpectrum: false,
  fxCircularRadius: 195,
  fxCircularBarHeight: 85,

  fxCameraShake: false,
  fxCameraShakeIntensity: 0.8,

  fxAveeParticles: false,
  fxAveeParticleCount: 65,
  fxAveeParticleSpeed: 1.3,

  fxScreenFlash: false,
  fxScreenFlashColor: '#38BDF8',
  fxScreenFlashOpacity: 0.35,

  fxLogoPump: true,
  fxLogoPumpStrength: 0.75,

  fxRgbGlitch: false,

  showVuMeter: true,
  vuMeterSensitivity: 0.85,
  vuMeterY: 79,

  showSpeakers: true,
  speakerLayout: '2',
  speakerCustomCount: 4,
  speakerSize: 0.42,
  speakerY: 53.5,
  speakerSeparationX: 82,
  speakerTilt: 12,
  speakerBounce: 0.85,

  showTopPill: true,
  topPillText: 'ULTRA BASS • EL COMPA MX',
  topPillVibration: 1.25,
  topPillY: 6.5,
  accentColor: '#38BDF8',

  centerMode: 'logo',
  logoScale: 0.54,
  logoOffsetY: -10,
  logoGlow: 24,
  logoBassPulse: 0.055,
  centerTitle: 'ULTRA BASS',
  centerSubtitle: 'EL COMPA MX',

  showSongCard: false,
  songTitle: 'El Güero Pesado',
  songArtist: 'Epicenter Bass • El Compa MX',

  showParticles: true,
  particleType: 'bokeh',
  particleCount: 70,
  particleSpeed: 1.0,
  particleBlur: 2.5,
  particleOpacity: 0.72,

  showCountdown: true,
  showProgressBar: true,
  countdownFormat: 'mm:ss',
  countdownY: 91,
};
