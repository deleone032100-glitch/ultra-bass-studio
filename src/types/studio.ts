export type WaveStyle =
  | 'split_center'
  | 'dual_mirror'
  | 'continuous'
  | 'epicenter_pulse'
  | 'oscilloscope_split'
  | 'avee_arches';
export type SpeakerLayout = '1' | '2' | '3' | 'custom';
export type CenterMode = 'logo' | 'text' | 'both' | 'none';
export type CountdownFormat = 'mm:ss' | 'elapsed/remaining';
export type ExportEnginePreference = 'auto' | 'mediarecorder' | 'webcodecs';

export interface StudioConfig {
  // Audio & timing
  audioStartOffsetSeconds: number;
  clipDurationSeconds: number;

  // Background framing
  backgroundZoom: number;
  backgroundPositionX: number;
  backgroundPositionY: number;
  backgroundDarkness: number;
  backgroundBassPump: number;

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
  waveVerticalPosition: number;
  waveBassSpikes: boolean;
  waveCenterGap: number; // px gap in center for split wave styles
  logoSyncGlow: boolean; // extra bass-synced glow/pulse on center logo

  // Arcos + Reproductor Avee settings
  aveeShowArches: boolean;
  aveeArchSeparation: number; // % spread
  aveeArchSegments: number; // 10..24 blocks
  aveeShowPlayer: boolean;
  aveeShowBottomWave: boolean;

  // Efectos Avee Player Reactivos (combinable with any wave style)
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
  speakerSize: number; // 0.15 .. 1.0
  speakerY: number; // % from top
  speakerSeparationX: number; // % horizontal spread
  speakerTilt: number; // degrees (-45 .. 45)
  speakerBounce: number; // 0 .. 1.5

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

  // Particles
  showParticles: boolean;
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

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  audioStartOffsetSeconds: 25,
  clipDurationSeconds: 15,

  backgroundZoom: 1.06,
  backgroundPositionX: 52,
  backgroundPositionY: 52,
  backgroundDarkness: 0.36,
  backgroundBassPump: 0.032,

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
  waveVerticalPosition: 53.5,
  waveBassSpikes: true,
  waveCenterGap: 320,
  logoSyncGlow: true,

  aveeShowArches: true,
  aveeArchSeparation: 65,
  aveeArchSegments: 16,
  aveeShowPlayer: true,
  aveeShowBottomWave: true,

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

  showParticles: true,
  particleCount: 70,
  particleSpeed: 1.0,
  particleBlur: 2.5,
  particleOpacity: 0.72,

  showCountdown: true,
  showProgressBar: true,
  countdownFormat: 'mm:ss',
  countdownY: 91,
};
