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
  | 'electric_bolts'
  | 'auto_tachometer'
  | 'eq_3d_floor'
  | 'plasma_bolt';

export type ParticleKind = 'sparks' | 'dust' | 'rain' | 'bokeh';
export type HeadlightColorPreset = 'white_cyan' | 'yellow' | 'blue' | 'red';
export type ColorGradePreset = 'normal' | 'night_blue' | 'warm_cinema';
export type ClimateStyle =
  | 'normal'
  | 'golden_hour'
  | 'daylight_pro'
  | 'rain_storm'
  | 'desert_dust'
  | 'retro_vhs';
export type CarStereoLedColor = 'red' | 'cyan' | 'amber' | 'rgb';
export type LyricStyle = 'neon_glow' | 'clean_subtitle' | 'corrido_style';
export type CornerPosition = 'top_left' | 'top_right' | 'bottom_left' | 'bottom_right';
export type LogoIntroStyle = 'zoom_glow' | 'flash_pop';
export type WatermarkMode = 'corner_static' | 'slow_drift';

export interface LyricLine {
  timeSec: number;
  text: string;
}

export type SpeakerLayout = '1' | '2' | '3' | 'custom';
export type CenterMode = 'logo' | 'text' | 'both' | 'none';
export type CountdownFormat = 'mm:ss' | 'elapsed/remaining';
export type ExportEnginePreference = 'auto' | 'mediarecorder' | 'webcodecs';

export interface StudioConfig {
  // Format
  videoFormat: VideoAspectFormat;

  // Pro Export Settings
  exportFps: 30 | 60;
  exportBitrateMbps: 12 | 20 | 30;
  exportFadeInOut: boolean;

  // Audio & timing
  audioStartOffsetSeconds: number;
  clipDurationSeconds: number;
  audioPlaybackRate: number; // 0.85 .. 1.10 (Slowed + Bass)

  // Real Bass Boost (Epicenter 50-80 Hz DSP) & Reverb
  bassBoostEnabled: boolean;
  bassBoostGainDb: number; // 0 .. 12 dB
  bassBoostSubPump: boolean;
  reverbEnabled: boolean;
  reverbMix: number; // 0 .. 1

  // Background framing, Video Loop, Ken Burns, Carousel & Colorimetry
  backgroundZoom: number;
  backgroundPositionX: number;
  backgroundPositionY: number;
  backgroundDarkness: number;
  backgroundBassPump: number;
  bgVideoSpeed: number; // 0.25 .. 2.0
  bgVideoOpacity: number; // 0.1 .. 1.0
  bgVideoVolume: number; // 0 .. 1.0 (default 0)
  kenBurnsEnabled: boolean;
  kenBurnsIntensity: number; // 0.2 .. 1.5
  autoDropCarouselEnabled: boolean;
  colorContrast: number; // 0.7 .. 1.5
  colorSaturation: number; // 0.4 .. 1.8
  colorTint: ColorGradePreset;

  // Climate / Visual Environment Style
  climateStyle: ClimateStyle;
  climateIntensity: number; // 0.2 .. 1.5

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

  // Autoestéreo Car Audio (1-DIN)
  carStereoEnabled: boolean;
  carStereoScale: number; // 0.5 .. 1.4
  carStereoOpacity: number; // 0.3 .. 1.0
  carStereoY: number; // 15 .. 92 %
  carStereoLedColor: CarStereoLedColor;
  carStereoText: string;
  carStereoBrightness: number; // 0.4 .. 1.5

  // Letras Sincronizadas (Lyric Video)
  lyricsEnabled: boolean;
  lyricsRawText: string;
  lyricsLines: LyricLine[];
  lyricsY: number; // 12 .. 88 %
  lyricsFontSize: number; // 28 .. 78 px
  lyricsStyle: LyricStyle;
  lyricsTimeOffset: number; // -3.0 .. 3.0 s
  lyricsBassPulse: number; // 0 .. 1.0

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

  // Independent "Basshead" Layers (combinable with any wave)
  neonBorderEnabled: boolean;
  neonBorderColor: string;
  neonBorderThickness: number; // 4 .. 24 px
  neonBorderGlow: number; // 10 .. 50 px

  voltmeterEnabled: boolean;
  voltmeterColor: 'red' | 'blue';
  voltmeterCorner: CornerPosition;

  freqMeterEnabled: boolean;
  freqMeterCorner: CornerPosition;

  analogVuEnabled: boolean;
  analogVuCorner: CornerPosition;

  splMeterEnabled: boolean;
  splMeterCorner: CornerPosition;

  underglowEnabled: boolean;
  underglowY: number; // 40 .. 95 %
  underglowWidth: number; // 20 .. 90 %
  underglowColor: string;
  underglowIntensity: number; // 0.2 .. 1.5

  logoIntroEnabled: boolean;
  logoIntroStyle: LogoIntroStyle;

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

  // TikTok / Reels Safe Zone (preview-only) & Anti-theft Watermark
  safeZoneOverlay: boolean;
  watermarkEnabled: boolean;
  watermarkText: string;
  watermarkOpacity: number; // 0.1 .. 0.7
  watermarkMode: WatermarkMode;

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

  exportFps: 30,
  exportBitrateMbps: 12,
  exportFadeInOut: false,

  audioStartOffsetSeconds: 25,
  clipDurationSeconds: 15,
  audioPlaybackRate: 1.0,

  bassBoostEnabled: false,
  bassBoostGainDb: 6.5,
  bassBoostSubPump: true,
  reverbEnabled: false,
  reverbMix: 0.35,

  backgroundZoom: 1.06,
  backgroundPositionX: 52,
  backgroundPositionY: 52,
  backgroundDarkness: 0.36,
  backgroundBassPump: 0.032,
  bgVideoSpeed: 1.0,
  bgVideoOpacity: 1.0,
  bgVideoVolume: 0,
  kenBurnsEnabled: false,
  kenBurnsIntensity: 0.7,
  autoDropCarouselEnabled: false,
  colorContrast: 1.05,
  colorSaturation: 1.05,
  colorTint: 'normal',

  climateStyle: 'normal',
  climateIntensity: 0.85,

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

  carStereoEnabled: false,
  carStereoScale: 0.95,
  carStereoOpacity: 0.95,
  carStereoY: 76,
  carStereoLedColor: 'red',
  carStereoText: '',
  carStereoBrightness: 1.0,

  lyricsEnabled: false,
  lyricsRawText: '',
  lyricsLines: [],
  lyricsY: 22,
  lyricsFontSize: 44,
  lyricsStyle: 'neon_glow',
  lyricsTimeOffset: 0,
  lyricsBassPulse: 0.45,

  headlightsEnabled: false,
  headlightColor: 'white_cyan',
  headlightIntensity: 0.85,
  headlightLeftX: 34,
  headlightLeftY: 58,
  headlightRightX: 66,
  headlightRightY: 58,

  smokeEnabled: false,
  smokeDensity: 0.5,

  neonBorderEnabled: false,
  neonBorderColor: '#38BDF8',
  neonBorderThickness: 10,
  neonBorderGlow: 28,

  voltmeterEnabled: false,
  voltmeterColor: 'red',
  voltmeterCorner: 'top_left',

  freqMeterEnabled: false,
  freqMeterCorner: 'top_right',

  analogVuEnabled: false,
  analogVuCorner: 'bottom_left',

  splMeterEnabled: false,
  splMeterCorner: 'bottom_right',

  underglowEnabled: false,
  underglowY: 73,
  underglowWidth: 58,
  underglowColor: '#38BDF8',
  underglowIntensity: 0.95,

  logoIntroEnabled: false,
  logoIntroStyle: 'zoom_glow',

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

  safeZoneOverlay: false,
  watermarkEnabled: false,
  watermarkText: '@ELCOMPAMX',
  watermarkOpacity: 0.32,
  watermarkMode: 'slow_drift',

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
