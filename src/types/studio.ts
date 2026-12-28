export type WaveStyle = 'dual_mirror' | 'split_center' | 'continuous';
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

  waveStyle: 'dual_mirror',
  sensitivity: 1.75,
  smoothing: 0.55,
  bassFocus: 0.82,
  bassThreshold: 0.36,
  waveAmplitude: 155,
  waveStrokeWidth: 4.5,
  waveGlow: 22,
  waveColor: '#FFFFFF',
  waveVerticalPosition: 53.5,
  waveBassSpikes: true,

  showTopPill: true,
  topPillText: 'ULTRA BASS • EL COMPA MX',
  topPillVibration: 1.25,
  topPillY: 6.5,
  accentColor: '#38BDF8',

  centerMode: 'logo',
  logoScale: 0.56,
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
  countdownY: 90,
};
