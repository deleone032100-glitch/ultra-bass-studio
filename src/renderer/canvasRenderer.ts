import { BassFrameMetrics } from '../audio/bassAnalyzer';
import { StudioConfig } from '../types/studio';
import {
  applyClimateLayer,
  drawAnalogVuLayer,
  drawAutoTachometerWave,
  drawCarStereoLayer,
  drawEq3dFloorWave,
  drawLyricsLayer,
  drawPlasmaBoltWave,
  drawSplMeterLayer,
} from './proV2Layers';

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;

interface Point {
  x: number;
  y: number;
}

interface ParticleSeed {
  x0: number;
  y0: number;
  radius: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  twinkleFreq: number;
  depth: number;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const particleCache = new Map<number, ParticleSeed[]>();

function getParticles(count: number): ParticleSeed[] {
  const cached = particleCache.get(count);
  if (cached) return cached;
  const list: ParticleSeed[] = [];
  for (let i = 0; i < count; i++) {
    const r1 = seededRandom(i * 11 + 1);
    const r2 = seededRandom(i * 17 + 2);
    const r3 = seededRandom(i * 23 + 3);
    const r4 = seededRandom(i * 29 + 4);
    const r5 = seededRandom(i * 31 + 5);
    const r6 = seededRandom(i * 37 + 6);
    const depth = 0.35 + r3 * 0.65;

    list.push({
      x0: r1, // normalized 0..1
      y0: r2, // normalized 0..1
      radius: 2.4 + r3 * 6.4,
      vy: 18 + r4 * 46,
      vx: (r5 - 0.5) * 16,
      swayAmp: 12 + r6 * 32,
      swayFreq: 0.35 + r4 * 0.85,
      phase: r5 * Math.PI * 2,
      twinkleFreq: 0.7 + r6 * 1.9,
      depth,
    });
  }
  particleCache.set(count, list);
  return list;
}

// Pre-rendered radial bokeh sprite for silky 60fps blurred particles on iPad Safari
let bokehSpriteSoft: HTMLCanvasElement | null = null;
let bokehSpriteDeep: HTMLCanvasElement | null = null;
let smokeSprite: HTMLCanvasElement | null = null;

function getBokehSprite(deep: boolean): HTMLCanvasElement {
  if (deep && bokehSpriteDeep) return bokehSpriteDeep;
  if (!deep && bokehSpriteSoft) return bokehSpriteSoft;

  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  if (deep) {
    grad.addColorStop(0, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.42)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.08)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.42, 'rgba(255,255,255,0.68)');
    grad.addColorStop(0.75, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  if (deep) bokehSpriteDeep = c;
  else bokehSpriteSoft = c;
  return c;
}

function getSmokeSprite(): HTMLCanvasElement {
  if (smokeSprite) return smokeSprite;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const blobs = [
    { x: 128, y: 128, r: 120, a: 0.24 },
    { x: 96, y: 112, r: 85, a: 0.16 },
    { x: 162, y: 136, r: 88, a: 0.16 },
    { x: 130, y: 158, r: 78, a: 0.14 },
  ];
  for (const b of blobs) {
    const grad = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    grad.addColorStop(0, `rgba(226, 232, 240, ${b.a})`);
    grad.addColorStop(0.55, `rgba(203, 213, 225, ${b.a * 0.45})`);
    grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  smokeSprite = c;
  return c;
}

// Pre-rendered transparent procedural subwoofer sprite used as default preview until user uploads their own PNG
let defaultSubwooferSprite: HTMLCanvasElement | null = null;

function getDefaultSubwooferSprite(): HTMLCanvasElement {
  if (defaultSubwooferSprite) return defaultSubwooferSprite;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Rear golden/metallic basket accents visible slightly behind left/back rim (gives 3D speaker depth)
  g.save();
  const basketGrad = g.createLinearGradient(cx - 210, cy - 210, cx + 210, cy + 210);
  basketGrad.addColorStop(0, '#facc15');
  basketGrad.addColorStop(0.45, '#ca8a04');
  basketGrad.addColorStop(1, '#713f12');
  g.beginPath();
  g.arc(cx + 16, cy, 224, 0, Math.PI * 2);
  g.fillStyle = basketGrad;
  g.fill();
  g.restore();

  // Outer dark metallic mounting gasket
  g.save();
  const rimGrad = g.createLinearGradient(cx - 220, cy - 220, cx + 220, cy + 220);
  rimGrad.addColorStop(0, '#f8fafc');
  rimGrad.addColorStop(0.22, '#64748b');
  rimGrad.addColorStop(0.5, '#0f172a');
  rimGrad.addColorStop(0.8, '#cbd5e1');
  rimGrad.addColorStop(1, '#1e293b');
  g.beginPath();
  g.arc(cx, cy, 224, 0, Math.PI * 2);
  g.fillStyle = rimGrad;
  g.fill();
  g.restore();

  // Dark brushed inner flange + 8 mounting bolts
  g.beginPath();
  g.arc(cx, cy, 206, 0, Math.PI * 2);
  g.fillStyle = '#0b0f19';
  g.fill();

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const bx = cx + Math.cos(a) * 213;
    const by = cy + Math.sin(a) * 213;
    g.beginPath();
    g.arc(bx, by, 6.5, 0, Math.PI * 2);
    g.fillStyle = '#cbd5e1';
    g.fill();
    g.beginPath();
    g.arc(bx, by, 3, 0, Math.PI * 2);
    g.fillStyle = '#1e293b';
    g.fill();
  }

  // Thick high-roll rubber surround
  const surGrad = g.createRadialGradient(cx - 24, cy - 24, 130, cx, cy, 198);
  surGrad.addColorStop(0, '#1e293b');
  surGrad.addColorStop(0.45, '#475569');
  surGrad.addColorStop(0.75, '#0f172a');
  surGrad.addColorStop(1, '#020617');
  g.beginPath();
  g.arc(cx, cy, 196, 0, Math.PI * 2);
  g.fillStyle = surGrad;
  g.fill();

  // Deep subwoofer cone (metallic silver-white like pro car audio sub)
  const coneGrad = g.createRadialGradient(cx - 32, cy - 36, 18, cx, cy, 162);
  coneGrad.addColorStop(0, '#ffffff');
  coneGrad.addColorStop(0.42, '#e2e8f0');
  coneGrad.addColorStop(0.78, '#94a3b8');
  coneGrad.addColorStop(1, '#334155');
  g.beginPath();
  g.arc(cx, cy, 162, 0, Math.PI * 2);
  g.fillStyle = coneGrad;
  g.fill();

  // Subtle concentric acoustic ribs on cone
  g.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  g.lineWidth = 3;
  for (const r of [102, 128, 148]) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Center glossy black dust cap
  const capGrad = g.createRadialGradient(cx - 18, cy - 20, 6, cx, cy, 74);
  capGrad.addColorStop(0, '#475569');
  capGrad.addColorStop(0.35, '#0f172a');
  capGrad.addColorStop(1, '#020617');
  g.beginPath();
  g.arc(cx, cy, 72, 0, Math.PI * 2);
  g.fillStyle = capGrad;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.stroke();

  // Specular arc highlight on dust cap
  g.beginPath();
  g.arc(cx, cy, 56, -Math.PI * 0.85, -Math.PI * 0.25);
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.stroke();

  defaultSubwooferSprite = c;
  return c;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function traceSmoothCurve(ctx: CanvasRenderingContext2D, points: Point[]): void {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
}

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  letterSpacing: number
): void {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * letterSpacing;
  let x = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, centerY);
    x += widths[i] + letterSpacing;
  }
}

function measureSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacing: number
): number {
  const chars = Array.from(text);
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width;
  }
  return total + Math.max(0, chars.length - 1) * letterSpacing;
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  config: StudioConfig;
  metrics: BassFrameMetrics;
  backgroundImg: HTMLImageElement | null;
  backgroundVideo?: HTMLVideoElement | null;
  backgroundImages?: HTMLImageElement[];
  bassDrops?: number[];
  logoImg: HTMLImageElement | null;
  speakerImg: HTMLImageElement | null;
  clipTimeSec: number;
  clipDurationSec: number;
  fps: number;
}

/**
 * Renders a complete 1080x1920 or 1920x1080 Ultra Bass frame identically for live preview and MP4 export.
 */
export function renderUltraBassFrame(params: RenderFrameParams): void {
  const {
    ctx,
    config,
    metrics,
    backgroundImg,
    backgroundVideo,
    backgroundImages = [],
    bassDrops = [],
    logoImg,
    speakerImg,
    clipTimeSec,
    clipDurationSec,
    fps,
  } = params;

  const W = ctx.canvas.width || VIDEO_WIDTH;
  const H = ctx.canvas.height || VIDEO_HEIGHT;
  const frameIndex = Math.round(clipTimeSec * fps);

  ctx.save();
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);

  // =========================================================================
  // 1. BACKGROUND LAYER (Photo / Auto-Drop Carousel / Video Loop + Ken Burns + Colorimetry)
  // =========================================================================
  const hasVideoBg = Boolean(
    backgroundVideo &&
      backgroundVideo.readyState >= 2 &&
      backgroundVideo.videoWidth > 0 &&
      backgroundVideo.videoHeight > 0
  );

  let activePhoto: HTMLImageElement | null = backgroundImg;
  if (!hasVideoBg && config.autoDropCarouselEnabled && backgroundImages.length > 1) {
    const absSongTime =
      config.audioStartOffsetSeconds + clipTimeSec * Math.max(0.5, config.audioPlaybackRate || 1);
    let dropIndex = 0;
    if (bassDrops.length > 0) {
      for (let d = 0; d < bassDrops.length; d++) {
        if (absSongTime >= bassDrops[d]) dropIndex = d + 1;
      }
    } else {
      // Fallback: cycle smoothly every 4 seconds if Auto-Beat wasn't scanned yet
      dropIndex = Math.floor(clipTimeSec / 4);
    }
    activePhoto = backgroundImages[dropIndex % backgroundImages.length] || backgroundImg;
  }

  const bgSource: CanvasImageSource | null = hasVideoBg
    ? backgroundVideo!
    : activePhoto && activePhoto.naturalWidth > 0 && activePhoto.naturalHeight > 0
      ? activePhoto
      : null;
  const bgW = hasVideoBg
    ? backgroundVideo!.videoWidth
    : activePhoto?.naturalWidth ?? 0;
  const bgH = hasVideoBg
    ? backgroundVideo!.videoHeight
    : activePhoto?.naturalHeight ?? 0;

  if (bgSource && bgW > 0 && bgH > 0) {
    const scaleBase = Math.max(W / bgW, H / bgH);

    // Bass Shake & Zoom: triggers ONLY when bass exceeds bassThreshold (metrics.bassPunch > 0)
    const shakeFactor = config.fxCameraShake ? metrics.bassPunch * config.fxCameraShakeIntensity : 0;
    const shakeZoom = shakeFactor * 0.055;
    const shakeX = Math.sin(frameIndex * 3.7) * shakeFactor * 16;
    const shakeY = Math.cos(frameIndex * 4.3) * shakeFactor * 12;
    const shakeRot = Math.sin(frameIndex * 2.9) * shakeFactor * 0.014;

    // Ken Burns slow pan/zoom on still photos
    const progress = Math.min(1, Math.max(0, clipTimeSec / Math.max(1, clipDurationSec)));
    const kbZoom =
      !hasVideoBg && config.kenBurnsEnabled
        ? progress * 0.14 * (config.kenBurnsIntensity || 0.7)
        : 0;
    const kbPanX =
      !hasVideoBg && config.kenBurnsEnabled
        ? Math.sin(progress * Math.PI) * 28 * (config.kenBurnsIntensity || 0.7)
        : 0;

    const dynamicScale =
      config.backgroundZoom +
      kbZoom +
      metrics.bassPunch * config.backgroundBassPump +
      Math.min(0.015, metrics.bassEnergy * config.backgroundBassPump * 0.25) +
      shakeZoom;

    const drawW = bgW * scaleBase * dynamicScale;
    const drawH = bgH * scaleBase * dynamicScale;
    const drawX = (W - drawW) * (config.backgroundPositionX / 100) + kbPanX;
    const drawY = (H - drawH) * (config.backgroundPositionY / 100);

    ctx.save();
    if (hasVideoBg) {
      ctx.globalAlpha = Math.max(0.1, Math.min(1, config.bgVideoOpacity));
    }
    ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
    if (shakeRot !== 0) ctx.rotate(shakeRot);
    ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(bgSource, drawX, drawY, drawW, drawH);

    // Optional RGB Split / Glitch on hardest bass hits (zero getImageData overhead)
    if (config.fxRgbGlitch && metrics.bassPunch > 0.35) {
      const glitchMag = ((metrics.bassPunch - 0.35) / 0.65) * 18;
      const shiftX = Math.sin(frameIndex * 5.1) * glitchMag + (glitchMag > 4 ? 7 : 0);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.28;
      ctx.drawImage(bgSource, drawX + shiftX, drawY, drawW, drawH);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(bgSource, drawX - shiftX, drawY, drawW, drawH);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    ctx.restore();

    // Fast Safari-safe Colorimetry (Contrast, Saturation, Tint)
    applyColorimetryOverlay(ctx, config, W, H);

    // Climate & Weather Visual Environment
    applyClimateLayer(ctx, config, metrics, clipTimeSec, W, H);

    if (metrics.bassPunch > 0.15) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(metrics.bassPunch * 0.045).toFixed(4)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Top & bottom cinematic gradient vignette
  const d = config.backgroundDarkness;
  const vGrad = ctx.createLinearGradient(0, 0, 0, H);
  vGrad.addColorStop(0, `rgba(3, 6, 14, ${Math.min(0.85, d + 0.26).toFixed(3)})`);
  vGrad.addColorStop(0.26, `rgba(3, 6, 14, ${(d * 0.45).toFixed(3)})`);
  vGrad.addColorStop(0.52, `rgba(3, 6, 14, ${(d * 0.55).toFixed(3)})`);
  vGrad.addColorStop(0.74, `rgba(3, 6, 14, ${(d * 0.52).toFixed(3)})`);
  vGrad.addColorStop(1, `rgba(3, 6, 14, ${Math.min(0.9, d + 0.34).toFixed(3)})`);
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, W, H);

  // Radial edge vignette
  const rGrad = ctx.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, Math.max(W, H) * 0.65);
  rGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rGrad.addColorStop(1, `rgba(0, 0, 0, ${Math.min(0.65, d * 0.95).toFixed(3)})`);
  ctx.fillStyle = rGrad;
  ctx.fillRect(0, 0, W, H);

  // =========================================================================
  // 1b. TRUCK UNDERGLOW, HEADLIGHT FLARES & LOW SMOKE / FOG
  // =========================================================================
  if (config.underglowEnabled) {
    drawUnderglowLayer(ctx, config, metrics, W, H);
  }

  if (config.smokeEnabled && config.smokeDensity > 0.02) {
    drawLowSmokeLayer(ctx, config, metrics, clipTimeSec, W, H);
  }

  if (config.headlightsEnabled) {
    drawHeadlightFlares(ctx, config, metrics, W, H);
  }

  // =========================================================================
  // 2. PARTICLES (Sparks, Dust, Rain, Bokeh) + AVEE TURBULENCE SPARKS
  // =========================================================================
  if (config.showParticles && config.particleCount > 0) {
    drawTypedParticlesLayer(ctx, config, metrics, clipTimeSec, W, H);
  }

  if (config.fxAveeParticles && config.fxAveeParticleCount > 0) {
    drawAveeTurbulenceParticles(ctx, config, metrics, clipTimeSec, W, H);
  }

  // =========================================================================
  // 3. GLOWING HORIZONTAL BASS WAVEFORM / ARCOS AVEE / BARS / TACHOMETER / 3D EQ / PLASMA
  // =========================================================================
  if (config.showWaveform) {
    drawWaveformLayer(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  // =========================================================================
  // 4. REACTIVE PNG SUBWOOFERS (Transparent PNG, auto-mirror right, bass bounce)
  // =========================================================================
  if (config.showSpeakers) {
    drawSubwoofersLayer(ctx, config, metrics, speakerImg, frameIndex, W, H);
  }

  // =========================================================================
  // 5. CIRCULAR LOGO SPECTRUM + TOP CAPSULE + CENTER LOGO / TEXT + LYRICS
  // =========================================================================
  if (config.fxCircularSpectrum) {
    drawCircularLogoSpectrum(ctx, config, metrics, W, H);
  }

  drawBrandOverlayLayer(ctx, config, metrics, logoImg, frameIndex, clipTimeSec, W, H);

  if (config.lyricsEnabled) {
    drawLyricsLayer(ctx, config, metrics, clipTimeSec, W, H);
  }

  // =========================================================================
  // 5b. AVEE FLOATING PLAYER & BOTTOM WAVE (drawn above logo so always crisp & visible)
  // =========================================================================
  if (config.showWaveform && config.waveStyle === 'avee_arches') {
    drawAveePlayerAndBottomWave(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  // =========================================================================
  // 6. INDEPENDENT LED BASS VU METER + 1-DIN CAR STEREO
  // =========================================================================
  if (config.showVuMeter) {
    drawLedVuMeterLayer(ctx, config, metrics, W, H);
  }

  if (config.carStereoEnabled) {
    drawCarStereoLayer(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  // =========================================================================
  // 7. SONG & ARTIST CARD + BOTTOM PROGRESS BAR & DIGITAL COUNTDOWN CLOCK
  // =========================================================================
  if (config.showSongCard) {
    drawSongCardLayer(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  if (config.showCountdown) {
    drawCountdownLayer(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  // =========================================================================
  // 8. INDEPENDENT BASSHEAD & CREATOR LAYERS (Neon Border, 14.4V, Hz, Analog VU, SPL, Watermark)
  // =========================================================================
  if (config.neonBorderEnabled) {
    drawNeonBorderLayer(ctx, config, metrics, W, H);
  }

  if (config.voltmeterEnabled) {
    drawDigitalVoltmeterLayer(ctx, config, metrics, W, H);
  }

  if (config.freqMeterEnabled) {
    drawFreqMeterLayer(ctx, config, metrics, W, H);
  }

  if (config.analogVuEnabled) {
    drawAnalogVuLayer(ctx, config, metrics, W, H);
  }

  if (config.splMeterEnabled) {
    drawSplMeterLayer(ctx, config, metrics, W, H);
  }

  if (config.watermarkEnabled && config.watermarkText.trim().length > 0) {
    drawAntiTheftWatermark(ctx, config, clipTimeSec, W, H);
  }

  // =========================================================================
  // 9. SCREEN FLASH / NEON EDGE VIGNETTE & PRO FADE IN / FADE OUT
  // =========================================================================
  if (config.fxScreenFlash && (metrics.bassPunch > 0.05 || metrics.bassEnergy > 0.15)) {
    drawScreenFlashVignette(ctx, config, metrics, W, H);
  }

  if (config.exportFadeInOut) {
    const fadeInDur = Math.min(0.65, clipDurationSec * 0.15);
    const fadeOutDur = Math.min(0.85, clipDurationSec * 0.2);
    let blackAlpha = 0;
    if (clipTimeSec < fadeInDur) {
      blackAlpha = 1 - clipTimeSec / fadeInDur;
    } else if (clipTimeSec > clipDurationSec - fadeOutDur) {
      blackAlpha = (clipTimeSec - (clipDurationSec - fadeOutDur)) / fadeOutDur;
    }
    if (blackAlpha > 0.005) {
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, Math.max(0, blackAlpha)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  ctx.restore();
}

/**
 * Helper to create a horizontal alpha fade-out gradient from transparent -> color -> transparent.
 */
function createHorizontalFadeGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  color: string,
  fadeStop = 0.16
): CanvasGradient {
  const grad = ctx.createLinearGradient(x0, 0, x1, 0);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(fadeStop, color);
  grad.addColorStop(1 - fadeStop, color);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  return grad;
}

/**
 * Style: "Pulso Epicenter" — Single thick glowing white/ice-blue curve with 1 to 3 smooth
 * Gaussian bell crests lifted exclusively by 20-120 Hz sub-bass hits, fading smoothly at both ends.
 */
function drawPulsoEpicenter(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  centerY: number
): void {
  const margin = 24;
  const x0 = margin;
  const x1 = W - margin;
  const usableWidth = x1 - x0;
  const color = config.waveColor || '#FFFFFF';
  const amp = config.waveAmplitude * 1.15;
  const sub = metrics.subBass120;
  const [b0, b1, b2] = metrics.subBassBands;

  // Smoothly drifting bell centers (1 to 3 sweeping arches like classic Epicenter curve)
  const drift = Math.sin(clipTimeSec * 1.6) * 0.025;
  const cLeft = 0.25 + drift;
  const cMid = 0.50 - drift * 0.6;
  const cRight = 0.75 + drift;
  const sigma = 0.095 + config.smoothing * 0.032; // smoother slider widens the bell arches
  const inv2Sig2 = 1 / (2 * sigma * sigma);

  // Modulate outer vs center crest balance subtly so 1..3 fluid crests rise dynamically with sub-bass
  const pulsePhase = Math.sin(clipTimeSec * 2.4) * 0.14;
  const leftCrest = Math.min(1.35, b0 * (0.95 + pulsePhase)) * (sub > 0 ? 1 : 0);
  const midTrough = Math.min(1.4, b1 * (1.05 - pulsePhase * 0.7)) * (sub > 0 ? 1 : 0);
  const rightCrest = Math.min(1.35, b2 * (0.95 - pulsePhase)) * (sub > 0 ? 1 : 0);

  const sampleCount = 72;
  const pts: Point[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const t = i / (sampleCount - 1);
    const x = x0 + t * usableWidth;

    // Flat rest outside central energy window using smooth cosine envelope
    const edgeEnv = Math.pow(Math.sin(t * Math.PI), 1.4);

    // 3 overlapping smooth Gaussian bells: left up, center down, right up (fluid sweeping M/W pulse)
    const gLeft = Math.exp(-Math.pow(t - cLeft, 2) * inv2Sig2);
    const gMid = Math.exp(-Math.pow(t - cMid, 2) * inv2Sig2);
    const gRight = Math.exp(-Math.pow(t - cRight, 2) * inv2Sig2);

    const displacement = (-gLeft * leftCrest + gMid * midTrough - gRight * rightCrest) * edgeEnv;
    const y = centerY + Math.tanh(displacement * 1.15) * amp;
    pts.push({ x, y });
  }

  const dynamicGlow =
    config.waveGlow * (0.85 + metrics.bassPunch * 0.65 + Math.min(0.4, sub * 0.3));
  const thickCore = Math.max(3, config.waveStrokeWidth * 1.25);

  const blueGlowGrad = createHorizontalFadeGradient(ctx, x0, x1, '#7dd3fc', 0.17);
  const whiteFadeGrad = createHorizontalFadeGradient(ctx, x0, x1, color, 0.15);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: Soft bluish-white outer aura
  if (config.waveGlow > 0) {
    ctx.save();
    traceSmoothCurve(ctx, pts);
    ctx.strokeStyle = blueGlowGrad;
    ctx.lineWidth = thickCore * 2.5;
    ctx.globalAlpha = 0.34 + metrics.bassPunch * 0.24;
    ctx.shadowColor = '#7dd3fc';
    ctx.shadowBlur = dynamicGlow * 1.45;
    ctx.stroke();
    ctx.restore();

    // Pass 2: Bright pure-white mid glow
    ctx.save();
    traceSmoothCurve(ctx, pts);
    ctx.strokeStyle = whiteFadeGrad;
    ctx.lineWidth = thickCore * 1.6;
    ctx.globalAlpha = 0.62 + metrics.bassPunch * 0.2;
    ctx.shadowColor = color;
    ctx.shadowBlur = dynamicGlow * 0.85;
    ctx.stroke();
    ctx.restore();
  }

  // Pass 3: Thick crisp luminous white core
  ctx.save();
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = whiteFadeGrad;
  ctx.lineWidth = thickCore;
  ctx.globalAlpha = 0.98;
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.max(2, dynamicGlow * 0.3);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Style: "Osciloscopio Split" — Crisp electric time-domain oscilloscope wings on left & right
 * leaving a clean open center gap for the logo, with smooth alpha fade-out on outer & inner tips.
 */
function drawOsciloscopioSplit(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  centerY: number
): void {
  const margin = 20;
  const halfGap = Math.max(60, Math.min(W * 0.36, config.waveCenterGap / 2));
  const leftStart = margin;
  const leftEnd = Math.max(leftStart + 40, W / 2 - halfGap);
  const rightStart = Math.min(W - margin - 40, W / 2 + halfGap);
  const rightEnd = W - margin;

  const osc = metrics.oscilloscopePoints;
  const n = osc.length;
  const wingCount = Math.max(24, Math.floor(n / 2));
  const amp = config.waveAmplitude * 0.95;
  const color = config.waveColor || '#FFFFFF';

  const buildElectricWing = (xStart: number, xEnd: number, offsetIdx: number, reverse: boolean): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i < wingCount; i++) {
      const u = i / (wingCount - 1); // 0..1 across wing
      const x = xStart + u * (xEnd - xStart);
      // Smooth bell taper at outer & inner tips so rapid spikes taper cleanly into glowing fades
      const tipTaper = Math.pow(Math.sin(u * Math.PI), 0.65);
      const rawIdx = reverse
        ? offsetIdx + (wingCount - 1 - i)
        : offsetIdx + i;
      const sample = osc[Math.max(0, Math.min(n - 1, rawIdx))] ?? 0;
      const y = centerY + sample * amp * tipTaper;
      pts.push({ x, y });
    }
    return pts;
  };

  const leftPts = buildElectricWing(leftStart, leftEnd, 0, false);
  const rightPts = buildElectricWing(rightStart, rightEnd, Math.max(0, n - wingCount), true);

  const traceElectric = (points: Point[]) => {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
  };

  const dynamicGlow =
    config.waveGlow * (0.85 + metrics.bassPunch * 0.7 + Math.min(0.35, metrics.bassEnergy * 0.25));

  const renderWing = (points: Point[], xStart: number, xEnd: number) => {
    const outerFade = createHorizontalFadeGradient(ctx, xStart, xEnd, '#bae6fd', 0.22);
    const coreFade = createHorizontalFadeGradient(ctx, xStart, xEnd, color, 0.2);

    // Outer electric halo
    if (config.waveGlow > 0) {
      ctx.save();
      traceElectric(points);
      ctx.strokeStyle = outerFade;
      ctx.lineWidth = config.waveStrokeWidth * 2.15;
      ctx.globalAlpha = 0.42 + metrics.bassPunch * 0.28;
      ctx.shadowColor = '#7dd3fc';
      ctx.shadowBlur = dynamicGlow * 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // Razor-sharp pure-white electric signal core
    ctx.save();
    traceElectric(points);
    ctx.strokeStyle = coreFade;
    ctx.lineWidth = config.waveStrokeWidth;
    ctx.globalAlpha = 0.98;
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.max(2, dynamicGlow * 0.35);
    ctx.stroke();
    ctx.restore();
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  renderWing(leftPts, leftStart, leftEnd);
  renderWing(rightPts, rightStart, rightEnd);
  ctx.restore();
}

/**
 * Fast Safari-safe Colorimetry: Contrast, Saturation, and Tint presets.
 */
function applyColorimetryOverlay(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  W: number,
  H: number
): void {
  // Contrast adjustment via soft-light/overlay
  if (Math.abs(config.colorContrast - 1) > 0.03) {
    ctx.save();
    if (config.colorContrast > 1) {
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = Math.min(0.45, (config.colorContrast - 1) * 0.75);
      ctx.fillStyle = '#808080';
      // Push blacks & whites subtly
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#000000');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.globalAlpha = Math.min(0.35, (1 - config.colorContrast) * 0.8);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // Saturation adjustment
  if (config.colorSaturation < 0.96) {
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = Math.min(0.85, (1 - config.colorSaturation) * 1.1);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  } else if (config.colorSaturation > 1.06) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = Math.min(0.28, (config.colorSaturation - 1) * 0.32);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Tint presets
  if (config.colorTint === 'night_blue') {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  } else if (config.colorTint === 'warm_cinema') {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/**
 * Animated low smoke / fog drifting across the bottom tires & pavement.
 */
function drawLowSmokeLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const sprite = getSmokeSprite();
  const count = Math.max(8, Math.round(8 + config.smokeDensity * 14));
  const bassBillow = 1 + metrics.bassPunch * 0.14 + Math.min(0.08, metrics.bassEnergy * 0.05);

  ctx.save();
  for (let i = 0; i < count; i++) {
    const r1 = seededRandom(i * 41 + 7);
    const r2 = seededRandom(i * 43 + 11);
    const r3 = seededRandom(i * 47 + 13);

    const speed = (18 + r2 * 28) * (i % 2 === 0 ? 1 : -0.75);
    const cloudSize = (340 + r3 * 340) * bassBillow;
    const wrapW = W + cloudSize * 2;
    const rawX = r1 * wrapW + clipTimeSec * speed;
    const x = (((rawX % wrapW) + wrapW) % wrapW) - cloudSize;
    const y = H * (0.72 + r2 * 0.26) - cloudSize * 0.45;

    ctx.globalAlpha = Math.min(0.55, (0.14 + config.smokeDensity * 0.34) * (0.65 + r3 * 0.35));
    ctx.drawImage(sprite, x, y, cloudSize, cloudSize * 0.72);
  }
  ctx.restore();
}

/**
 * Reactive Headlight Flares (Left & Right) that flash & pulse with bass hits.
 */
function drawHeadlightFlares(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const palette = {
    white_cyan: { core: '#ffffff', mid: '#bae6fd', halo: '#0284c7' },
    yellow: { core: '#fef9c3', mid: '#fde047', halo: '#ca8a04' },
    blue: { core: '#e0f2fe', mid: '#60a5fa', halo: '#2563eb' },
    red: { core: '#fee2e2', mid: '#f87171', halo: '#dc2626' },
  }[config.headlightColor];

  const bassReact = 0.45 + metrics.bassEnergy * 0.45 + metrics.bassPunch * 0.9;
  const power = Math.min(1.6, config.headlightIntensity * bassReact);
  const baseRadius = Math.min(W, H) * 0.21 * (0.8 + power * 0.35);

  const flares = [
    { x: (W * config.headlightLeftX) / 100, y: (H * config.headlightLeftY) / 100 },
    { x: (W * config.headlightRightX) / 100, y: (H * config.headlightRightY) / 100 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  for (const f of flares) {
    // Radial bloom
    const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, baseRadius);
    grad.addColorStop(0, palette.core);
    grad.addColorStop(0.18, palette.mid);
    grad.addColorStop(0.48, `${palette.halo}66`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.globalAlpha = Math.min(1, 0.55 + power * 0.4);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(f.x, f.y, baseRadius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp horizontal anamorphic lens flare streak
    const streakW = baseRadius * (1.8 + metrics.bassPunch * 0.9);
    const streakH = Math.max(4, 10 * power);
    const sGrad = ctx.createLinearGradient(f.x - streakW, f.y, f.x + streakW, f.y);
    sGrad.addColorStop(0, 'rgba(0,0,0,0)');
    sGrad.addColorStop(0.42, palette.mid);
    sGrad.addColorStop(0.5, palette.core);
    sGrad.addColorStop(0.58, palette.mid);
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.globalAlpha = Math.min(0.95, 0.42 + metrics.bassPunch * 0.55);
    ctx.fillStyle = sGrad;
    ctx.fillRect(f.x - streakW, f.y - streakH / 2, streakW * 2, streakH);
  }

  ctx.restore();
}

/**
 * Renders 4 selectable particle styles: Sparks, Luminous Dust, Rain, or Bokeh.
 */
function drawTypedParticlesLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const particles = getParticles(config.particleCount);
  const softSprite = getBokehSprite(false);
  const deepSprite = getBokehSprite(true);
  const bassBoost = 1 + metrics.bassPunch * 0.45 + Math.min(0.28, metrics.bassEnergy * 0.16);
  const margin = 40;
  const wrapH = H + margin * 2;
  const wrapW = W + margin * 2;

  ctx.save();
  if (config.particleType === 'rain') {
    ctx.strokeStyle = '#bae6fd';
    ctx.lineCap = 'round';
    const speedBoost = 1 + metrics.bassPunch * 0.65;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const fallY = p.y0 * H + clipTimeSec * (p.vy * 14) * config.particleSpeed * speedBoost * p.depth;
      const y = ((((fallY + margin) % wrapH) + wrapH) % wrapH) - margin;
      const driftX = p.x0 * W - clipTimeSec * 90 * config.particleSpeed * p.depth;
      const x = ((((driftX + margin) % wrapW) + wrapW) % wrapW) - margin;
      const len = (18 + p.radius * 4.5) * p.depth;
      ctx.globalAlpha = Math.min(0.9, config.particleOpacity * 0.72 * p.depth);
      ctx.lineWidth = Math.max(1.2, p.radius * 0.35);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.22, y + len);
      ctx.stroke();
    }
  } else if (config.particleType === 'sparks') {
    const accel = 1 + metrics.bassEnergy * 0.75 + metrics.bassPunch * 1.3;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const rawY = p.y0 * H - clipTimeSec * (p.vy * 2.2) * config.particleSpeed * accel * p.depth;
      const y = ((((rawY + margin) % wrapH) + wrapH) % wrapH) - margin;
      const rawX =
        p.x0 * W +
        clipTimeSec * p.vx * 1.8 * config.particleSpeed +
        Math.sin(clipTimeSec * p.swayFreq * 2 + p.phase) * p.swayAmp * (1 + metrics.bassPunch);
      const x = ((((rawX + margin) % wrapW) + wrapW) % wrapW) - margin;
      const alpha = Math.min(1, config.particleOpacity * p.depth * bassBoost);
      const r = p.radius * (0.65 + metrics.bassPunch * 0.45);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#fb923c' : '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (config.particleType === 'dust') {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const rawY = p.y0 * H - clipTimeSec * (p.vy * 0.55) * config.particleSpeed * p.depth;
      const y = ((((rawY + margin) % wrapH) + wrapH) % wrapH) - margin;
      const rawX =
        p.x0 * W +
        Math.sin(clipTimeSec * p.swayFreq * 0.8 + p.phase) * (p.swayAmp * 1.3);
      const x = ((((rawX + margin) % wrapW) + wrapW) % wrapW) - margin;
      const twinkle = 0.35 + 0.65 * Math.sin(clipTimeSec * p.twinkleFreq + p.phase);
      ctx.globalAlpha = Math.min(1, config.particleOpacity * p.depth * twinkle * bassBoost);
      const r = Math.max(1.5, p.radius * 0.55);
      ctx.drawImage(softSprite, x - r, y - r, r * 2, r * 2);
    }
  } else {
    // Bokeh (default)
    const blurScale = 1 + config.particleBlur * 0.42;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const rawY = p.y0 * H - clipTimeSec * p.vy * config.particleSpeed * p.depth;
      const y = ((((rawY + margin) % wrapH) + wrapH) % wrapH) - margin;
      const rawX =
        p.x0 * W +
        clipTimeSec * p.vx * config.particleSpeed +
        Math.sin(clipTimeSec * p.swayFreq + p.phase) * p.swayAmp;
      const x = ((((rawX + margin) % wrapW) + wrapW) % wrapW) - margin;
      const twinkle = 0.45 + 0.55 * Math.sin(clipTimeSec * p.twinkleFreq + p.phase);
      const alpha = Math.min(1, config.particleOpacity * p.depth * twinkle * bassBoost);
      const r = p.radius * (0.9 + metrics.bassPunch * 0.25) * blurScale;
      const sprite = p.depth < 0.62 ? deepSprite : softSprite;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.restore();
}

/**
 * Song & Artist frosted translucent card at the bottom.
 */
function drawSongCardLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  clipDurationSec: number,
  W: number,
  H: number
): void {
  const title = config.songTitle.trim() || 'Ultra Bass Track';
  const artist = config.songArtist.trim() || 'El Compa MX';
  const elapsed = formatMMSS(Math.min(clipDurationSec, Math.max(0, clipTimeSec)));
  const total = formatMMSS(clipDurationSec);

  const cardW = Math.min(W - 88, 720);
  const cardH = 98;
  const cardX = (W - cardW) / 2;
  const cardY = config.showCountdown ? (H * config.countdownY) / 100 - 175 : H - 155;

  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.fillStyle = 'rgba(8, 13, 24, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.shadowColor = config.accentColor;
  ctx.shadowBlur = 10 + metrics.bassPunch * 12;
  ctx.stroke();

  // Music note badge
  const badgeSize = 62;
  const badgeX = cardX + 18;
  const badgeY = cardY + (cardH - badgeSize) / 2;
  ctx.save();
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeSize, badgeSize, 14);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.fill();
  ctx.strokeStyle = config.accentColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.font = "900 32px 'Montserrat', sans-serif";
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♫', badgeX + badgeSize / 2, badgeY + badgeSize / 2 + 2);
  ctx.restore();

  // Title & Artist
  const textX = badgeX + badgeSize + 18;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = "800 28px 'Montserrat', -apple-system, sans-serif";
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(title, textX, cardY + 36, cardW - 220);

  ctx.font = "600 21px 'Montserrat', -apple-system, sans-serif";
  ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
  ctx.fillText(artist, textX, cardY + 67, cardW - 220);

  // Elapsed / total
  ctx.textAlign = 'right';
  ctx.font = "700 22px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = config.accentColor;
  ctx.fillText(`${elapsed}/${total}`, cardX + cardW - 22, cardY + cardH / 2);
  ctx.restore();
}

/**
 * Effect: "Partículas Avee (Chispas / Turbulencia)" — Luminous spark particles that surge upward
 * and outward with turbulence accelerated by sub-bass beats.
 */
function drawAveeTurbulenceParticles(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const count = Math.min(180, Math.max(0, Math.round(config.fxAveeParticleCount)));
  const particles = getParticles(count);
  const sprite = getBokehSprite(false);
  const speed = config.fxAveeParticleSpeed;

  // Non-linear beat surge: particles jump forward when sub-bass hits
  const surge = metrics.bassEnergy * 1.45 + metrics.bassPunch * 2.2;
  const effectiveTime = clipTimeSec * speed * (1 + surge * 0.45);
  const turb = 1 + metrics.bassPunch * 1.65;
  const margin = 45;
  const wrapH = H + margin * 2;
  const wrapW = W + margin * 2;

  ctx.save();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const rawY = p.y0 * H - effectiveTime * (p.vy * 1.55) * p.depth;
    const y = ((((rawY + margin) % wrapH) + wrapH) % wrapH) - margin;

    const swirl = Math.sin(clipTimeSec * p.swayFreq * 2.2 + p.phase) * p.swayAmp * turb;
    const rawX = p.x0 * W + effectiveTime * p.vx * 1.6 + swirl;
    const x = ((((rawX + margin) % wrapW) + wrapW) % wrapW) - margin;

    const alpha = Math.min(1, (0.35 + metrics.bassPunch * 0.65) * p.depth);
    const r = p.radius * (1.2 + metrics.bassPunch * 0.75);

    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

/**
 * Effect: "Espectro circular en logo" — Ring of radial spectrum bars around the center logo
 * jumping outward with bass frequency bands.
 */
function drawCircularLogoSpectrum(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const cx = W / 2;
  const cy = H / 2 + config.logoOffsetY;
  const radius = config.fxCircularRadius;
  const maxBarH = config.fxCircularBarHeight;
  const barCount = 56;
  const bins = metrics.spectrumBins;
  const color = config.waveColor || '#FFFFFF';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.shadowColor = config.accentColor || '#38BDF8';
  ctx.shadowBlur = 14 + metrics.bassPunch * 18;

  for (let i = 0; i < barCount; i++) {
    const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;
    // Mirror spectrum symmetrically around left & right halves
    const symIdx = i < barCount / 2 ? i : barCount - 1 - i;
    const binIdx = Math.min(bins.length - 1, Math.floor((symIdx / (barCount / 2)) * bins.length));
    const energy = Math.min(1.25, bins[binIdx] ?? 0);
    const barLen = 6 + energy * maxBarH;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x1 = cos * radius;
    const y1 = sin * radius;
    const x2 = cos * (radius + barLen);
    const y2 = sin * (radius + barLen);

    ctx.strokeStyle = i % 2 === 0 ? color : config.accentColor || '#7dd3fc';
    ctx.globalAlpha = 0.45 + Math.min(0.55, energy * 0.55);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Effect: "Destello / Viñeta de pantalla" — Neon edge glow & subtle flash blinking to the bass beat.
 */
function drawScreenFlashVignette(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const intensity = Math.min(1, metrics.bassPunch * 0.85 + metrics.bassEnergy * 0.25);
  const alpha = Math.min(0.85, config.fxScreenFlashOpacity * intensity);
  if (alpha <= 0.01) return;

  const flashColor = config.fxScreenFlashColor || '#38BDF8';
  ctx.save();
  // Subtle full-screen flash
  ctx.globalAlpha = alpha * 0.24;
  ctx.fillStyle = flashColor;
  ctx.fillRect(0, 0, W, H);

  // Strong neon edge vignette glow
  const edgeGrad = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, H * 0.62);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(0.7, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, flashColor);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * Style: "Arcos + Reproductor Avee" — Part 1: Side segmented parenthesis arcs ( )
 */
function drawAveeArches(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  if (!config.aveeShowArches) return;

  const centerY = (H * config.waveVerticalPosition) / 100;
  const color = config.waveColor || '#FFFFFF';
  const glowColor = config.accentColor || '#38BDF8';
  const dynamicGlow = config.waveGlow * (0.85 + metrics.bassPunch * 0.65);

  const segCount = Math.max(10, Math.min(24, Math.round(config.aveeArchSegments)));
  const archSpread = W * 0.43 * (config.aveeArchSeparation / 100);
  const archRadius = 310;
  const archSpanRad = Math.PI * 0.62; // ~112 deg parenthesis curve
  const gapRad = 0.022;
  const segRad = (archSpanRad - gapRad * (segCount - 1)) / segCount;

  // Bass level drives how many segments light up from bottom to top
  const level = Math.min(1, metrics.bassEnergy * 0.68 + metrics.bassPunch * 0.45);
  const litSegments = Math.max(1, Math.round(level * segCount));

  const drawArch = (isRight: boolean) => {
    const pivotX = isRight
      ? W / 2 + archSpread - archRadius * 0.45
      : W / 2 - archSpread + archRadius * 0.45;
    const pivotY = centerY - 25;

    for (let i = 0; i < segCount; i++) {
      // i=0 at bottom, i=segCount-1 at top so bars rise from bottom to top
      const u = i / (segCount - 1);
      const startA = isRight
        ? archSpanRad / 2 - i * (segRad + gapRad) - segRad
        : Math.PI - archSpanRad / 2 + i * (segRad + gapRad);
      const endA = startA + segRad;

      const isLit = i < litSegments;
      const binVal = metrics.spectrumBins[Math.min(31, i)] ?? 0;
      const segThickness = isLit ? 22 + binVal * 10 : 18;

      ctx.save();
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, archRadius + segThickness / 2, startA, endA);
      ctx.arc(pivotX, pivotY, archRadius - segThickness / 2, endA, startA, true);
      ctx.closePath();

      if (isLit) {
        ctx.fillStyle = u > 0.72 ? '#e0f2fe' : color;
        ctx.shadowColor = u > 0.6 ? glowColor : color;
        ctx.shadowBlur = Math.max(8, dynamicGlow * 0.9);
        ctx.globalAlpha = 0.95;
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.globalAlpha = 0.65;
      }
      ctx.fill();

      if (isLit) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  drawArch(false);
  drawArch(true);
}

/**
 * Style: "Arcos + Reproductor Avee" — Part 2: Floating center player (4 buttons, progress bar, timer)
 * + active bottom horizontal waveform between both arcs.
 */
function drawAveePlayerAndBottomWave(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  clipDurationSec: number,
  W: number,
  H: number
): void {
  const centerY = (H * config.waveVerticalPosition) / 100;
  const color = config.waveColor || '#FFFFFF';
  const glowColor = config.accentColor || '#38BDF8';
  const dynamicGlow = config.waveGlow * (0.85 + metrics.bassPunch * 0.65);

  // 2. FLOATING CENTRAL AVEE PLAYER (4 mini buttons + progress bar + digital timer)
  if (config.aveeShowPlayer) {
    const playerY = centerY + 35;
    const btnSize = 56;
    const btnGap = 14;
    const totalBtnsW = btnSize * 4 + btnGap * 3;
    const startBtnX = W / 2 - totalBtnsW / 2;
    const btnY = playerY - 64;

    const drawMiniBtn = (idx: number, drawIcon: (bx: number, by: number) => void) => {
      const bx = startBtnX + idx * (btnSize + btnGap);
      ctx.save();
      drawRoundedRectPath(ctx, bx, btnY, btnSize, btnSize, 13);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.82)';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 12 + metrics.bassPunch * 12;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFFFFF';
      drawIcon(bx + btnSize / 2, btnY + btnSize / 2);
      ctx.restore();
    };

    // [🔁] Loop / Repeat icon
    drawMiniBtn(0, (cx, cy) => {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 11, -Math.PI * 0.8, Math.PI * 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 9, cy - 11);
      ctx.lineTo(cx + 15, cy - 7);
      ctx.lineTo(cx + 8, cy - 3);
      ctx.fill();
    });

    // [◀◀] Rewind icon
    drawMiniBtn(1, (cx, cy) => {
      for (const ox of [-6, 4]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox - 7, cy);
        ctx.lineTo(cx + ox + 4, cy - 8);
        ctx.lineTo(cx + ox + 4, cy + 8);
        ctx.closePath();
        ctx.fill();
      }
    });

    // [⏸] Pause icon
    drawMiniBtn(2, (cx, cy) => {
      ctx.fillRect(cx - 8, cy - 10, 5.5, 20);
      ctx.fillRect(cx + 2.5, cy - 10, 5.5, 20);
    });

    // [▶▶] Fast-forward icon
    drawMiniBtn(3, (cx, cy) => {
      for (const ox of [-4, 6]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox + 7, cy);
        ctx.lineTo(cx + ox - 4, cy - 8);
        ctx.lineTo(cx + ox - 4, cy + 8);
        ctx.closePath();
        ctx.fill();
      }
    });

    // Progress bar + scrubber dot
    const safeDur = Math.max(1, clipDurationSec);
    const elapsed = Math.min(safeDur, Math.max(0, clipTimeSec));
    const progress = elapsed / safeDur;
    const barW = 480;
    const barH = 8;
    const barX = (W - barW) / 2;
    const barY = playerY + 12;

    ctx.save();
    drawRoundedRectPath(ctx, barX, barY, barW, barH, barH / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fill();

    const fillW = Math.max(barH, barW * progress);
    drawRoundedRectPath(ctx, barX, barY, fillW, barH, barH / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 12;
    ctx.fill();

    const dotX = barX + barW * progress;
    const dotY = barY + barH / 2;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 11 + metrics.bassPunch * 3, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.restore();

    // Digital elapsed time counter (e.g. 00:21) synced in preview & export
    const timeText = formatMMSS(elapsed);
    ctx.save();
    ctx.font = "800 32px 'JetBrains Mono', ui-monospace, 'Courier New', monospace";
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 14;
    ctx.fillText(timeText, W / 2, barY + 42);
    ctx.restore();
  }

  // 3. BOTTOM ACTIVE WAVEFORM BETWEEN ARCHES
  if (config.aveeShowBottomWave) {
    const waveY = centerY + 195;
    const halfSpan = Math.min(W * 0.36, W * 0.43 * (config.aveeArchSeparation / 100) - 55);
    const x0 = Math.max(70, W / 2 - halfSpan);
    const x1 = Math.min(W - 70, W / 2 + halfSpan);
    const osc = metrics.oscilloscopePoints;
    const n = osc.length;
    const pts: Point[] = [];
    const amp = config.waveAmplitude * 0.72;

    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = x0 + t * (x1 - x0);
      const taper = Math.pow(Math.sin(t * Math.PI), 0.65);
      const y = waveY + osc[i] * amp * taper;
      pts.push({ x, y });
    }

    const fadeGrad = createHorizontalFadeGradient(ctx, x0, x1, color, 0.16);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = fadeGrad;
    ctx.lineWidth = config.waveStrokeWidth;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = Math.max(4, dynamicGlow);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Computes dynamic bass-reactive color when waveDynamicGradient is enabled.
 */
function getDynamicWaveColor(config: StudioConfig, metrics: BassFrameMetrics): string {
  if (!config.waveDynamicGradient) {
    return config.waveColor || '#FFFFFF';
  }
  const intensity = Math.min(1, metrics.bassEnergy * 0.55 + metrics.bassPunch * 0.6);
  // Smoothly shift hue from Cyan (195) -> Electric Violet (275) -> Hot Coral/Red (355)
  const hue = Math.round(195 + intensity * 155);
  const light = Math.round(78 - intensity * 18);
  return `hsl(${hue}, 95%, ${light}%)`;
}

/**
 * Style: "Barras con Reflejo" — Car Audio spectrum bars at the bottom with a wet-pavement mirror reflection.
 */
function drawReflectedBars(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const barCount = 40;
  const bins = metrics.spectrumBins;
  const marginX = W > H ? 140 : 54;
  const totalW = W - marginX * 2;
  const step = totalW / barCount;
  const barW = Math.max(4, Math.min(step * 0.82, config.barsThickness));
  const maxH = config.barsHeight;
  const baseLineY = Math.min(H - 130, (H * Math.max(58, config.waveVerticalPosition)) / 100);
  const baseColor = getDynamicWaveColor(config, metrics);
  const accent = config.accentColor || '#38BDF8';
  const dynamicGlow = config.waveGlow * (0.85 + metrics.bassPunch * 0.65);

  ctx.save();
  for (let i = 0; i < barCount; i++) {
    // Symmetric center-peaking Car Audio EQ layout
    const sym = Math.abs(i - (barCount - 1) / 2) / ((barCount - 1) / 2);
    const binIdx = Math.min(bins.length - 1, Math.floor(sym * (bins.length - 1)));
    const energy = Math.min(1.25, bins[binIdx] ?? 0);
    const h = Math.max(6, energy * maxH);
    const x = marginX + i * step + (step - barW) / 2;

    // Upper glowing bar
    const barGrad = ctx.createLinearGradient(x, baseLineY - h, x, baseLineY);
    barGrad.addColorStop(0, baseColor);
    barGrad.addColorStop(1, accent);

    ctx.save();
    drawRoundedRectPath(ctx, x, baseLineY - h, barW, h, Math.min(6, barW / 2));
    ctx.fillStyle = barGrad;
    ctx.shadowColor = accent;
    ctx.shadowBlur = dynamicGlow * 0.85;
    ctx.fill();
    ctx.restore();

    // Wet-pavement mirror reflection downward
    if (config.barsReflectionOpacity > 0.02) {
      const refH = h * 0.72;
      const refGrad = ctx.createLinearGradient(x, baseLineY + 4, x, baseLineY + 4 + refH);
      refGrad.addColorStop(0, accent);
      refGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.globalAlpha = config.barsReflectionOpacity * 0.58;
      drawRoundedRectPath(ctx, x, baseLineY + 4, barW, refH, Math.min(5, barW / 2));
      ctx.fillStyle = refGrad;
      ctx.fill();
      ctx.restore();
    }
  }

  // Horizon floor glow line
  ctx.beginPath();
  ctx.moveTo(marginX, baseLineY + 2);
  ctx.lineTo(W - marginX, baseLineY + 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Style: "Anillo Trap Nation" — Smooth closed liquid Bézier ring around center logo expanding with sub-bass.
 */
function drawTrapNationRing(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const cx = W / 2;
  const cy = H / 2 + config.logoOffsetY;
  const baseRadius = Math.min(W, H) * 0.21 + metrics.bassEnergy * 24 + metrics.bassPunch * 36;
  const amp = config.waveAmplitude * 0.55;
  const bins = metrics.spectrumBins;
  const ptCount = 48;
  const pts: Point[] = [];

  for (let i = 0; i < ptCount; i++) {
    const angle = (i / ptCount) * Math.PI * 2 - Math.PI / 2;
    const sym = i < ptCount / 2 ? i : ptCount - i;
    const binIdx = Math.min(bins.length - 1, Math.floor((sym / (ptCount / 2)) * bins.length));
    const energy = bins[binIdx] ?? 0;
    const liquid = Math.sin(angle * 4 + clipTimeSec * 4.5) * (6 + metrics.bassEnergy * 10);
    const r = baseRadius + energy * amp + liquid;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }

  const color = getDynamicWaveColor(config, metrics);
  const dynamicGlow = config.waveGlow * (0.9 + metrics.bassPunch * 0.7);

  // Trace closed smooth quadratic/Catmull-Rom curve
  const traceClosedRing = () => {
    ctx.beginPath();
    const firstMidX = (pts[ptCount - 1].x + pts[0].x) / 2;
    const firstMidY = (pts[ptCount - 1].y + pts[0].y) / 2;
    ctx.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < ptCount; i++) {
      const next = pts[(i + 1) % ptCount];
      const midX = (pts[i].x + next.x) / 2;
      const midY = (pts[i].y + next.y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    ctx.closePath();
  };

  ctx.save();
  // Outer neon aura
  if (config.waveGlow > 0) {
    traceClosedRing();
    ctx.strokeStyle = config.accentColor || '#38BDF8';
    ctx.lineWidth = config.waveStrokeWidth * 2.4;
    ctx.globalAlpha = 0.45 + metrics.bassPunch * 0.3;
    ctx.shadowColor = config.accentColor || '#38BDF8';
    ctx.shadowBlur = dynamicGlow * 1.3;
    ctx.stroke();
  }

  // Crisp bright ring core
  traceClosedRing();
  ctx.strokeStyle = color;
  ctx.lineWidth = config.waveStrokeWidth;
  ctx.globalAlpha = 0.98;
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.max(4, dynamicGlow * 0.45);
  ctx.stroke();
  ctx.restore();
}

/**
 * Style: "Borde Neón" — Luminous perimeter frame around the entire video pulsing inward with bass.
 */
function drawNeonBorder(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const color = getDynamicWaveColor(config, metrics);
  const pulse = metrics.bassEnergy * 0.5 + metrics.bassPunch * 0.85;
  const inset = 16;
  const radius = 34;
  const strokeW = Math.max(3, config.waveStrokeWidth * (1.2 + pulse * 0.9));
  const glow = Math.max(14, config.waveGlow * (1.2 + pulse * 1.1));

  ctx.save();
  // Inward neon edge wash
  const edgeGrad = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.32,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.68
  );
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(0.75, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, color);
  ctx.globalAlpha = Math.min(0.45, 0.1 + pulse * 0.28);
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer glow frame
  drawRoundedRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, radius);
  ctx.strokeStyle = config.accentColor || color;
  ctx.lineWidth = strokeW * 2.1;
  ctx.globalAlpha = Math.min(0.85, 0.35 + pulse * 0.45);
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.stroke();

  // Crisp inner white core frame
  drawRoundedRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, radius);
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeW * 0.75;
  ctx.globalAlpha = 0.96;
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = glow * 0.35;
  ctx.stroke();
  ctx.restore();
}

/**
 * Style: "Rayos Eléctricos" — Crisp branching lightning bolts shooting from center/sides
 * ONLY when bass exceeds bassThreshold (metrics.bassPunch > 0).
 */
function drawElectricBolts(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  if (metrics.bassPunch <= 0.04) return;

  const cx = W / 2;
  const cy = (H * config.waveVerticalPosition) / 100;
  const boltCount = Math.min(10, Math.max(4, Math.round(4 + metrics.bassPunch * 6)));
  const color = getDynamicWaveColor(config, metrics);
  const glow = Math.max(12, config.waveGlow * (1 + metrics.bassPunch));
  const seedBase = Math.floor(clipTimeSec * 24);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let b = 0; b < boltCount; b++) {
    const angleBase = (b / boltCount) * Math.PI * 2 + seededRandom(seedBase + b * 7) * 0.45;
    const maxLen = Math.min(W, H) * (0.28 + metrics.bassPunch * 0.32);
    const segments = 9;
    const pts: Point[] = [];
    const startR = 65;

    for (let s = 0; s <= segments; s++) {
      const u = s / segments;
      const r = startR + u * maxLen;
      const jitter =
        s === 0 ? 0 : (seededRandom(seedBase * 31 + b * 17 + s * 13) - 0.5) * 62 * (0.4 + u);
      const perpAngle = angleBase + Math.PI / 2;
      pts.push({
        x: cx + Math.cos(angleBase) * r + Math.cos(perpAngle) * jitter,
        y: cy + Math.sin(angleBase) * r + Math.sin(perpAngle) * jitter,
      });
    }

    // Outer electric aura
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x, pts[s].y);
    ctx.strokeStyle = config.accentColor || '#38BDF8';
    ctx.lineWidth = config.waveStrokeWidth * 2.1;
    ctx.globalAlpha = Math.min(0.85, 0.35 + metrics.bassPunch * 0.5);
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = glow;
    ctx.stroke();

    // Bright white lightning core
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.8, config.waveStrokeWidth * 0.72);
    ctx.globalAlpha = Math.min(1, 0.65 + metrics.bassPunch * 0.35);
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = glow * 0.35;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawWaveformLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  _clipDurationSec: number,
  W: number,
  H: number
): void {
  const centerY = (H * config.waveVerticalPosition) / 100;

  // Dispatch specialized styles first
  if (config.waveStyle === 'reflected_bars') {
    drawReflectedBars(ctx, config, metrics, W, H);
    return;
  }
  if (config.waveStyle === 'trap_ring') {
    drawTrapNationRing(ctx, config, metrics, clipTimeSec, W, H);
    return;
  }
  if (config.waveStyle === 'electric_bolts') {
    drawElectricBolts(ctx, config, metrics, clipTimeSec, W, H);
    return;
  }
  if (config.waveStyle === 'auto_tachometer') {
    drawAutoTachometerWave(ctx, config, metrics, W, H);
    return;
  }
  if (config.waveStyle === 'eq_3d_floor') {
    drawEq3dFloorWave(ctx, config, metrics, W, H);
    return;
  }
  if (config.waveStyle === 'plasma_bolt') {
    drawPlasmaBoltWave(ctx, config, metrics, clipTimeSec, W, H);
    return;
  }
  if (config.waveStyle === 'avee_arches') {
    drawAveeArches(ctx, config, metrics, W, H);
    return;
  }
  if (config.waveStyle === 'epicenter_pulse') {
    drawPulsoEpicenter(ctx, config, metrics, clipTimeSec, W, centerY);
    return;
  }
  if (config.waveStyle === 'oscilloscope_split') {
    drawOsciloscopioSplit(ctx, config, metrics, W, centerY);
    return;
  }

  const horizontalMargin = 38;
  const usableWidth = W - horizontalMargin * 2;
  const { wavePoints, envelopePoints, bassEnergy, bassPunch } = metrics;
  const n = wavePoints.length;
  const amp = config.waveAmplitude;
  const color = getDynamicWaveColor(config, metrics);

  const curves: Point[][] = [];

  if (config.waveStyle === 'continuous') {
    const pts: Point[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      pts.push({
        x: horizontalMargin + t * usableWidth,
        y: centerY + wavePoints[i] * amp,
      });
    }
    curves.push(pts);
  } else if (config.waveStyle === 'dual_mirror') {
    const upperPts: Point[] = [];
    const lowerPts: Point[] = [];
    const innerPts: Point[] = [];

    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = horizontalMargin + t * usableWidth;
      const env = envelopePoints[i];
      const osc = wavePoints[i];

      const centerDist = Math.abs(t - 0.5) * 2;
      const centerWaist = 0.28 + 0.72 * Math.min(1, Math.pow(centerDist / 0.42, 1.4));

      const upperOffset = Math.max(2, (env * amp * 0.85 + Math.abs(osc) * amp * 0.26) * centerWaist);
      const lowerOffset = Math.max(2, (env * amp * 0.85 + Math.abs(osc) * amp * 0.22) * centerWaist);
      const ripple = osc * amp * 0.14 * centerWaist;

      upperPts.push({ x, y: centerY - upperOffset + ripple });
      lowerPts.push({ x, y: centerY + lowerOffset + ripple });
      innerPts.push({ x, y: centerY + osc * amp * 0.36 * centerWaist });
    }

    curves.push(upperPts, lowerPts, innerPts);
  } else {
    // split_center: symmetric twin bass wings flanking the central logo
    const wingGap = Math.max(60, Math.min(W * 0.35, config.waveCenterGap / 2));
    const leftStart = horizontalMargin;
    const leftEnd = Math.max(leftStart + 40, W / 2 - wingGap);
    const rightStart = Math.min(W - horizontalMargin - 40, W / 2 + wingGap);
    const rightEnd = W - horizontalMargin;
    const wingPtsCount = Math.floor(n / 2);

    const buildWing = (xStart: number, xEnd: number, flip: boolean) => {
      const topPts: Point[] = [];
      const botPts: Point[] = [];
      for (let i = 0; i < wingPtsCount; i++) {
        const u = i / (wingPtsCount - 1);
        const x = xStart + u * (xEnd - xStart);
        const taper = Math.sin(u * Math.PI);
        const sampleIdx = flip
          ? Math.min(n - 1, Math.floor((1 - u) * (n - 1)))
          : Math.min(n - 1, Math.floor(u * (n - 1)));
        const env = envelopePoints[sampleIdx] * taper;
        const osc = wavePoints[sampleIdx] * taper;
        const offset = Math.max(1.5, env * amp * 0.92 + Math.abs(osc) * amp * 0.25);

        topPts.push({ x, y: centerY - offset + osc * 14 });
        botPts.push({ x, y: centerY + offset + osc * 14 });
      }
      curves.push(topPts, botPts);
    };

    buildWing(leftStart, leftEnd, false);
    buildWing(rightStart, rightEnd, true);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle baseline energy horizon line
  ctx.beginPath();
  ctx.moveTo(horizontalMargin, centerY);
  ctx.lineTo(W - horizontalMargin, centerY);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.18 + bassPunch * 0.22;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const dynamicGlow =
    config.waveGlow * (0.8 + bassPunch * 0.6 + Math.min(0.35, bassEnergy * 0.25));

  // Optional vertical bass impulse spikes
  if (config.waveBassSpikes && bassEnergy > 0.22) {
    const spikePositions =
      config.waveStyle === 'split_center'
        ? [0.16, 0.24, 0.76, 0.84]
        : [0.14, 0.22, 0.78, 0.86];

    for (let idx = 0; idx < spikePositions.length; idx++) {
      const pos = spikePositions[idx];
      const sampleIdx = Math.min(n - 1, Math.floor(pos * (n - 1)));
      const localEnergy = envelopePoints[sampleIdx] * 0.75 + bassPunch * 0.65;
      const spikeHalf = Math.min(amp * 1.45, 28 + localEnergy * amp * 1.05);
      if (spikeHalf > 26) {
        const x = horizontalMargin + pos * usableWidth;
        const y1 = centerY - spikeHalf;
        const y2 = centerY + spikeHalf;
        const sGrad = ctx.createLinearGradient(x, y1, x, y2);
        sGrad.addColorStop(0, 'rgba(255,255,255,0)');
        sGrad.addColorStop(0.5, color);
        sGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.globalAlpha = Math.min(0.85, 0.25 + bassPunch * 0.6);
        ctx.strokeStyle = sGrad;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = color;
        ctx.shadowBlur = dynamicGlow * 0.65;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Luminous outer halo pass
  if (config.waveGlow > 0) {
    for (let idx = 0; idx < curves.length; idx++) {
      const isInner = config.waveStyle === 'dual_mirror' && idx === 2;
      ctx.save();
      traceSmoothCurve(ctx, curves[idx]);
      ctx.strokeStyle = color;
      ctx.lineWidth = config.waveStrokeWidth * (isInner ? 1.35 : 2.1);
      ctx.globalAlpha = isInner ? 0.22 : 0.4 + bassPunch * 0.24;
      ctx.shadowColor = color;
      ctx.shadowBlur = dynamicGlow * 1.15;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Crisp pure-white core pass
  for (let idx = 0; idx < curves.length; idx++) {
    const isInner = config.waveStyle === 'dual_mirror' && idx === 2;
    ctx.save();
    traceSmoothCurve(ctx, curves[idx]);
    ctx.strokeStyle = color;
    ctx.lineWidth = isInner
      ? Math.max(1.5, config.waveStrokeWidth * 0.55)
      : config.waveStrokeWidth;
    ctx.globalAlpha = isInner ? 0.55 : 0.97;
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.max(2, dynamicGlow * 0.3);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

interface SpeakerSlot {
  x: number;
  y: number;
  mirror: boolean;
  tiltDeg: number;
  sizeMult: number;
}

/**
 * Draws reactive transparent PNG subwoofers (or built-in transparent demo subwoofer)
 * that thump (scale) and vibrate synchronized with bassFocus & bassThreshold hits.
 */
function drawSubwoofersLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  speakerImg: HTMLImageElement | null,
  frameIndex: number,
  W: number,
  H: number
): void {
  const source: CanvasImageSource =
    speakerImg && speakerImg.naturalWidth > 0 && speakerImg.naturalHeight > 0
      ? speakerImg
      : getDefaultSubwooferSprite();

  const srcW =
    speakerImg && speakerImg.naturalWidth > 0 ? speakerImg.naturalWidth : 512;
  const srcH =
    speakerImg && speakerImg.naturalHeight > 0 ? speakerImg.naturalHeight : 512;

  const baseSize = 540 * config.speakerSize;
  const aspect = srcH / srcW;
  const baseW = aspect >= 1 ? baseSize / aspect : baseSize;
  const baseH = aspect >= 1 ? baseSize : baseSize * aspect;

  const anchorY = (H * config.speakerY) / 100;
  const halfSpread = W * 0.44 * (config.speakerSeparationX / 100);
  const tilt = config.speakerTilt;

  const slots: SpeakerSlot[] = [];

  if (config.speakerLayout === '1') {
    slots.push({
      x: W / 2,
      y: anchorY,
      mirror: false,
      tiltDeg: tilt,
      sizeMult: 1.15,
    });
  } else if (config.speakerLayout === '2') {
    slots.push(
      {
        x: W / 2 - halfSpread,
        y: anchorY,
        mirror: false,
        tiltDeg: -tilt,
        sizeMult: 1,
      },
      {
        x: W / 2 + halfSpread,
        y: anchorY,
        mirror: true,
        tiltDeg: tilt,
        sizeMult: 1,
      }
    );
  } else if (config.speakerLayout === '3') {
    // Balanced triangle: 1 centered on top, 2 mirrored on left & right below
    const triY = Math.max(115, baseH * 0.56);
    slots.push(
      {
        x: W / 2,
        y: anchorY - triY,
        mirror: false,
        tiltDeg: 0,
        sizeMult: 0.94,
      },
      {
        x: W / 2 - halfSpread,
        y: anchorY + triY * 0.78,
        mirror: false,
        tiltDeg: -tilt,
        sizeMult: 0.96,
      },
      {
        x: W / 2 + halfSpread,
        y: anchorY + triY * 0.78,
        mirror: true,
        tiltDeg: tilt,
        sizeMult: 0.96,
      }
    );
  } else {
    // Custom count (1..6): symmetric side columns with automatic right-side mirroring
    const count = Math.max(1, Math.min(6, Math.round(config.speakerCustomCount)));
    if (count === 1) {
      slots.push({ x: W / 2, y: anchorY, mirror: false, tiltDeg: tilt, sizeMult: 1.1 });
    } else {
      const pairs = Math.floor(count / 2);
      const hasCenterTop = count % 2 === 1;
      const rowSpacing = Math.max(120, baseH * 0.95);
      const startRowY = anchorY - ((pairs - 1) * rowSpacing) / 2 + (hasCenterTop ? rowSpacing * 0.25 : 0);

      if (hasCenterTop) {
        slots.push({
          x: W / 2,
          y: startRowY - rowSpacing * 0.85,
          mirror: false,
          tiltDeg: 0,
          sizeMult: 0.88,
        });
      }

      for (let r = 0; r < pairs; r++) {
        const y = startRowY + r * rowSpacing;
        slots.push(
          {
            x: W / 2 - halfSpread,
            y,
            mirror: false,
            tiltDeg: -tilt,
            sizeMult: pairs >= 3 ? 0.8 : 0.9,
          },
          {
            x: W / 2 + halfSpread,
            y,
            mirror: true,
            tiltDeg: tilt,
            sizeMult: pairs >= 3 ? 0.8 : 0.9,
          }
        );
      }
    }
  }

  // Sub-bass reactive bounce (grow/contract) + punch vibration synchronized with bassFocus & bassThreshold
  const bounceStrength = config.speakerBounce;
  const bounceScale =
    1 + (metrics.bassEnergy * 0.08 + metrics.bassPunch * 0.24) * bounceStrength;
  const vibAmp = metrics.bassPunch * bounceStrength * 11;

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const vibX = Math.sin(frameIndex * 3.4 + i * 1.7) * vibAmp;
    const vibY = Math.cos(frameIndex * 4.1 + i * 2.3) * (vibAmp * 0.7);
    const vibRot = Math.sin(frameIndex * 2.7 + i * 1.1) * metrics.bassPunch * bounceStrength * 2.5;
    const rad = ((s.tiltDeg + vibRot) * Math.PI) / 180;

    const drawW = baseW * s.sizeMult;
    const drawH = baseH * s.sizeMult;

    ctx.save();
    ctx.translate(s.x + vibX, s.y + vibY);
    ctx.rotate(rad);
    ctx.scale((s.mirror ? -1 : 1) * bounceScale, bounceScale);

    // Preserve 100% PNG alpha transparency (no background box, only subtle natural drop shadow)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 22 + metrics.bassPunch * 16;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);

    ctx.restore();
  }
}

const VU_DB_LABELS = ['-20', '-15', '-10', '-7', '-5', '-3', '-2', '-1', '0'];
const VU_SEGMENTS = 18;

/**
 * Returns LED segment color & neon glow from Yellow (-20..-10) -> Orange (-7..-3) -> Red (-2..0).
 */
function getVuSegmentColors(index: number, total: number): {
  lit: string;
  glow: string;
  unlit: string;
} {
  const ratio = index / (total - 1);
  if (ratio < 0.42) {
    return {
      lit: '#fde047', // vibrant yellow
      glow: '#facc15',
      unlit: 'rgba(250, 204, 21, 0.14)',
    };
  }
  if (ratio < 0.74) {
    return {
      lit: '#fb923c', // vivid orange
      glow: '#f97316',
      unlit: 'rgba(249, 115, 22, 0.14)',
    };
  }
  return {
    lit: '#ef4444', // intense red peak
    glow: '#dc2626',
    unlit: 'rgba(239, 68, 68, 0.16)',
  };
}

/**
 * Draws a dual-row horizontal segmented LED Bass VU Meter with centered dB scale
 * (-20, -15, -10, -7, -5, -3, -2, -1, 0) and neon glow.
 */
function drawLedVuMeterLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const centerY = (H * config.vuMeterY) / 100;
  const totalWidth = 760;
  const startX = (W - totalWidth) / 2;
  const gap = 8;
  const segW = (totalWidth - gap * (VU_SEGMENTS - 1)) / VU_SEGMENTS;
  const segH = 22;
  const rowOffsetY = 30;

  const sens = config.vuMeterSensitivity;
  const leftLevel = Math.min(1, Math.max(0, metrics.vuLeft * sens));
  const rightLevel = Math.min(1, Math.max(0, metrics.vuRight * sens));
  const peakLeftLevel = Math.min(1, Math.max(0, metrics.vuPeakLeft * sens));
  const peakRightLevel = Math.min(1, Math.max(0, metrics.vuPeakRight * sens));

  const drawRow = (rowCenterY: number, level: number, peakLevel: number) => {
    const litCount = Math.round(level * VU_SEGMENTS);
    const peakIndex = Math.min(VU_SEGMENTS - 1, Math.round(peakLevel * VU_SEGMENTS) - 1);

    for (let i = 0; i < VU_SEGMENTS; i++) {
      const x = startX + i * (segW + gap);
      const y = rowCenterY - segH / 2;
      const colors = getVuSegmentColors(i, VU_SEGMENTS);
      const isLit = i < litCount;
      const isPeak = i === peakIndex && peakIndex >= litCount && peakLevel > 0.08;

      ctx.save();
      drawRoundedRectPath(ctx, x, y, segW, segH, 5);

      if (isLit || isPeak) {
        ctx.fillStyle = colors.lit;
        ctx.shadowColor = colors.glow;
        ctx.shadowBlur = isPeak ? 20 : 14 + metrics.bassPunch * 10;
        ctx.fill();

        // Crisp inner LED diode specular highlight
        ctx.shadowBlur = 0;
        drawRoundedRectPath(ctx, x + 2, y + 2, segW - 4, segH * 0.36, 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.fill();
      } else {
        ctx.fillStyle = colors.unlit;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  ctx.save();

  // Top horizontal LED row (Left / Sub-Bass channel)
  drawRow(centerY - rowOffsetY, leftLevel, peakLeftLevel);

  // Bottom horizontal LED row (Right / Bass channel)
  drawRow(centerY + rowOffsetY, rightLevel, peakRightLevel);

  // Centered numeric dB scale (-20, -15, -10, -7, -5, -3, -2, -1, 0)
  ctx.font = "800 22px 'JetBrains Mono', ui-monospace, 'Courier New', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const activeMax = Math.max(leftLevel, rightLevel);
  for (let i = 0; i < VU_DB_LABELS.length; i++) {
    const segPairCenter = startX + (i * 2 + 0.5) * (segW + gap) + segW * 0.5;
    const ratio = i / (VU_DB_LABELS.length - 1);
    const isHot = ratio <= activeMax + 0.04;
    const segColors = getVuSegmentColors(i * 2, VU_SEGMENTS);

    ctx.save();
    ctx.fillStyle = isHot ? '#FFFFFF' : 'rgba(226, 232, 240, 0.55)';
    ctx.shadowColor = isHot ? segColors.glow : 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = isHot ? 10 : 6;
    ctx.fillText(VU_DB_LABELS[i], segPairCenter, centerY + 1);
    ctx.restore();
  }

  ctx.restore();
}

function drawBrandOverlayLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  logoImg: HTMLImageElement | null,
  frameIndex: number,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const { bassPunch, bassEnergy } = metrics;

  // 1. TOP VIBRATING CAPSULE (PILL)
  const pillText = config.topPillText.trim().toUpperCase();
  if (config.showTopPill && pillText.length > 0) {
    const shakeMag = bassPunch * config.topPillVibration * 7.5;
    const shakeX = Math.sin(frameIndex * 2.9) * shakeMag;
    const shakeY = Math.cos(frameIndex * 3.7) * (shakeMag * 0.6);
    const shakeRot =
      (Math.sin(frameIndex * 2.3) * (bassPunch * config.topPillVibration * 0.9) * Math.PI) / 180;
    const pillScale = 1 + bassPunch * 0.032 * Math.min(1.5, config.topPillVibration);

    const pillCenterY = (H * config.topPillY) / 100 + 36;

    ctx.save();
    ctx.translate(W / 2 + shakeX, pillCenterY + shakeY);
    ctx.rotate(shakeRot);
    ctx.scale(pillScale, pillScale);

    ctx.font = "800 30px 'Montserrat', 'Inter', -apple-system, sans-serif";
    const letterSpacing = 3.8;
    const textW = measureSpacedText(ctx, pillText, letterSpacing);
    const padX = 44;
    const pillW = Math.min(W - 80, textW + padX * 2);
    const pillH = 68;

    ctx.save();
    drawRoundedRectPath(ctx, -pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(8, 13, 24, 0.78)';
    ctx.shadowColor = config.accentColor;
    ctx.shadowBlur = 18 + bassPunch * 24;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = config.accentColor;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.45)';
    ctx.shadowBlur = 12;
    drawSpacedText(ctx, pillText, 0, 1, letterSpacing);
    ctx.restore();

    ctx.restore();
  }

  // 2. CENTER BRAND (TRANSPARENT PNG LOGO AND/OR EDITABLE TEXT)
  if (config.centerMode !== 'none') {
    const hasLogo = Boolean(logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0);
    const showLogo = (config.centerMode === 'logo' || config.centerMode === 'both') && hasLogo;
    const showText =
      config.centerMode === 'text' ||
      config.centerMode === 'both' ||
      (config.centerMode === 'logo' && !hasLogo);

    const pumpMult = config.fxLogoPump ? config.fxLogoPumpStrength : 0;
    const syncExtraPulse = config.logoSyncGlow ? bassPunch * 0.045 + Math.min(0.02, bassEnergy * 0.015) : 0;
    const fxPumpScale = pumpMult * (bassPunch * 0.14 + Math.min(0.04, bassEnergy * 0.03));

    // 1.5s Logo Intro Animation
    let introScale = 1;
    let introAlpha = 1;
    let introGlowBonus = 0;
    if (config.logoIntroEnabled && clipTimeSec < 1.5) {
      const p = Math.max(0, Math.min(1, clipTimeSec / 1.5));
      // Smooth cubic ease-out
      const easeOut = 1 - Math.pow(1 - p, 3);
      if (config.logoIntroStyle === 'flash_pop') {
        const overshoot = p < 0.7 ? 0.55 + (p / 0.7) * 0.57 : 1.12 - ((p - 0.7) / 0.3) * 0.12;
        introScale = overshoot;
        introAlpha = Math.min(1, p * 2.2);
        introGlowBonus = Math.sin(p * Math.PI) * 42;
      } else {
        // zoom_glow
        introScale = 0.65 + 0.35 * easeOut;
        introAlpha = Math.min(1, p * 1.6);
        introGlowBonus = (1 - easeOut) * 38;
      }
    }

    const dynamicScale =
      (1 +
        bassPunch * config.logoBassPulse +
        Math.min(0.025, bassEnergy * config.logoBassPulse * 0.25) +
        syncExtraPulse +
        fxPumpScale) *
      introScale;
    const syncGlowBoost = config.logoSyncGlow ? 12 + bassPunch * 28 + Math.min(14, bassEnergy * 10) : 0;
    const fxPumpGlow = pumpMult * (bassPunch * 26 + Math.min(14, bassEnergy * 10));
    const dynamicGlow =
      config.logoGlow * (0.85 + bassPunch * 0.65) + syncGlowBoost + fxPumpGlow + introGlowBonus;

    ctx.save();
    ctx.globalAlpha = introAlpha;
    ctx.translate(W / 2, H / 2 + config.logoOffsetY);
    ctx.scale(dynamicScale, dynamicScale);

    let textTopY = 0;

    if (showLogo && logoImg) {
      const targetW = Math.min(W * 0.88, 880 * config.logoScale);
      const aspect = logoImg.naturalHeight / logoImg.naturalWidth;
      const targetH = targetW * aspect;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(logoImg, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();

      if (config.logoSyncGlow && (bassPunch > 0.1 || bassEnergy > 0.2)) {
        ctx.save();
        ctx.shadowColor = 'rgba(125, 211, 252, 0.78)';
        ctx.shadowBlur = dynamicGlow * 1.15;
        ctx.drawImage(logoImg, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();
      }

      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
      ctx.shadowBlur = dynamicGlow;
      ctx.drawImage(logoImg, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();

      textTopY = targetH / 2 + 48;
    }

    if (showText) {
      const title = config.centerTitle.trim().toUpperCase();
      const subtitle = config.centerSubtitle.trim().toUpperCase();
      const titleSize = showLogo ? 54 : 108;
      const subSize = showLogo ? 28 : 40;

      if (title.length > 0) {
        ctx.save();
        ctx.font = `900 ${titleSize}px 'Montserrat', 'Arial Black', sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.shadowBlur = dynamicGlow;
        drawSpacedText(ctx, title, 0, showLogo ? textTopY : -24, titleSize * 0.1);
        ctx.restore();
      }

      if (subtitle.length > 0) {
        ctx.save();
        ctx.font = `700 ${subSize}px 'Montserrat', -apple-system, sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 16;
        drawSpacedText(ctx, subtitle, 0, showLogo ? textTopY + 54 : 56, subSize * 0.24);
        ctx.restore();
      }
    }

    ctx.restore();
  }
}

function drawCountdownLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  clipDurationSec: number,
  W: number,
  H: number
): void {
  const safeDuration = Math.max(1, clipDurationSec);
  const elapsed = Math.min(safeDuration, Math.max(0, clipTimeSec));
  const remaining = Math.max(0, Math.ceil(safeDuration - elapsed));
  const progress = Math.min(1, Math.max(0, elapsed / safeDuration));

  const displayText =
    config.countdownFormat === 'mm:ss'
      ? formatMMSS(remaining)
      : `${formatMMSS(elapsed)} / ${formatMMSS(remaining)}`;

  const anchorY = (H * config.countdownY) / 100;

  ctx.save();

  if (config.showProgressBar) {
    const barW = 820;
    const barH = 8;
    const barX = (W - barW) / 2;
    const barY = anchorY - 52;

    ctx.save();
    drawRoundedRectPath(ctx, barX, barY, barW, barH, barH / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fill();

    const fillW = Math.max(barH, barW * progress);
    const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    barGrad.addColorStop(0, config.accentColor);
    barGrad.addColorStop(1, '#FFFFFF');
    drawRoundedRectPath(ctx, barX, barY, fillW, barH, barH / 2);
    ctx.fillStyle = barGrad;
    ctx.shadowColor = config.accentColor;
    ctx.shadowBlur = 14;
    ctx.fill();

    const dotX = barX + barW * progress;
    const dotY = barY + barH / 2;
    const dotR = 11 * (1 + metrics.bassPunch * 0.28);
    ctx.beginPath();
    ctx.arc(dotX, dotY, dotR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = 16 + metrics.bassPunch * 12;
    ctx.fill();
    ctx.restore();
  }

  ctx.font = "800 44px 'JetBrains Mono', ui-monospace, 'Courier New', monospace";
  const spacing = 5.5;
  const textW = measureSpacedText(ctx, displayText, spacing);
  const boxW = textW + 56;
  const boxH = 66;
  const boxY = config.showProgressBar ? anchorY + 14 : anchorY;

  ctx.save();
  drawRoundedRectPath(ctx, W / 2 - boxW / 2, boxY - boxH / 2, boxW, boxH, 14);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
  ctx.shadowBlur = 12 + metrics.bassPunch * 12;
  drawSpacedText(ctx, displayText, W / 2, boxY + 1, spacing);
  ctx.restore();

  ctx.restore();
}

/**
 * Independent Basshead Layer: Neon Border Reactive frame.
 */
function drawNeonBorderLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const color = config.neonBorderColor || config.accentColor || '#38BDF8';
  const pulse = metrics.bassEnergy * 0.45 + metrics.bassPunch * 0.85;
  const inset = 16;
  const radius = 34;
  const strokeW = Math.max(3, config.neonBorderThickness * (0.85 + pulse * 0.55));
  const glow = Math.max(10, config.neonBorderGlow * (0.85 + pulse * 0.9));

  ctx.save();
  // Subtle inward neon wash
  const edgeGrad = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.34,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.68
  );
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(0.76, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, color);
  ctx.globalAlpha = Math.min(0.42, 0.08 + pulse * 0.25);
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer glow frame
  drawRoundedRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, radius);
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeW * 1.9;
  ctx.globalAlpha = Math.min(0.88, 0.35 + pulse * 0.45);
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.stroke();

  // Crisp inner white core frame
  drawRoundedRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, radius);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, strokeW * 0.42);
  ctx.globalAlpha = 0.92;
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = glow * 0.3;
  ctx.stroke();
  ctx.restore();
}

/**
 * Independent Basshead Layer: Truck Underglow (Luz Neón debajo de la troca).
 */
function drawUnderglowLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const cx = W / 2;
  const cy = (H * config.underglowY) / 100;
  const widthPx = (W * config.underglowWidth) / 100;
  const intensity = config.underglowIntensity;
  const pulse = 0.45 + metrics.bassEnergy * 0.45 + metrics.bassPunch * 0.65;
  const color = config.underglowColor || '#38BDF8';

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(cx, cy);
  ctx.scale(1, 0.22); // Elliptical ground-reflection pool

  const radius = widthPx * 0.62;
  const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, radius);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.22, color);
  grad.addColorStop(0.6, color);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.globalAlpha = Math.min(0.95, 0.35 * intensity * pulse);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Sharp neon tube core
  ctx.scale(1, 1 / 0.22);
  ctx.beginPath();
  ctx.moveTo(-widthPx * 0.38, 0);
  ctx.lineTo(widthPx * 0.38, 0);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6 * Math.min(1.6, intensity);
  ctx.lineCap = 'round';
  ctx.globalAlpha = Math.min(0.85, 0.28 * intensity * pulse);
  ctx.shadowColor = color;
  ctx.shadowBlur = 28 * intensity;
  ctx.stroke();

  ctx.restore();
}

function getCornerBoxPosition(
  corner: StudioConfig['voltmeterCorner'],
  W: number,
  H: number,
  boxW: number,
  boxH: number
): { x: number; y: number } {
  const padX = 36;
  const padY = 44;
  switch (corner) {
    case 'top_right':
      return { x: W - padX - boxW, y: padY };
    case 'bottom_left':
      return { x: padX, y: H - padY - boxH };
    case 'bottom_right':
      return { x: W - padX - boxW, y: H - padY - boxH };
    case 'top_left':
    default:
      return { x: padX, y: padY };
  }
}

/**
 * Independent Basshead Layer: Digital 14.4V Voltmeter that sags dynamically to ~12.8V on bass hits.
 */
function drawDigitalVoltmeterLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const drop = Math.min(1.6, metrics.bassEnergy * 0.65 + metrics.bassPunch * 0.95);
  const voltage = Math.max(12.6, 14.4 - drop);
  const label = `${voltage.toFixed(1)}V`;
  const isRed = config.voltmeterColor === 'red';
  const ledColor = isRed ? '#ef4444' : '#38bdf8';
  const ledText = isRed ? '#fca5a5' : '#bae6fd';
  const isDropping = voltage <= 13.4;

  const boxW = 196;
  const boxH = 84;
  const { x, y } = getCornerBoxPosition(config.voltmeterCorner, W, H, boxW, boxH);

  ctx.save();
  drawRoundedRectPath(ctx, x, y, boxW, boxH, 16);
  ctx.fillStyle = 'rgba(5, 9, 18, 0.84)';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = isDropping ? '#f59e0b' : ledColor;
  ctx.shadowColor = ledColor;
  ctx.shadowBlur = 14 + metrics.bassPunch * 14;
  ctx.stroke();

  // Tiny "BATT" header
  ctx.shadowBlur = 0;
  ctx.font = "700 15px 'Montserrat', sans-serif";
  ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('VOLTÍMETRO', x + 16, y + 12);

  // Digital 14.4V readout
  ctx.font = "900 36px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = isDropping ? '#fde047' : ledText;
  ctx.shadowColor = ledColor;
  ctx.shadowBlur = 16;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, x + 16, y + boxH - 10);
  ctx.restore();
}

/**
 * Independent Basshead Layer: Live Dominant Bass Frequency Meter (Hz).
 */
function drawFreqMeterLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const hz = metrics.dominantBassHz;
  const label = hz > 0 ? `${hz} Hz` : '-- Hz';
  const boxW = 188;
  const boxH = 84;
  let { x, y } = getCornerBoxPosition(config.freqMeterCorner, W, H, boxW, boxH);

  // Auto-offset vertically if placed in the exact same corner as the Voltmeter
  if (config.voltmeterEnabled && config.voltmeterCorner === config.freqMeterCorner) {
    const isBottom =
      config.freqMeterCorner === 'bottom_left' || config.freqMeterCorner === 'bottom_right';
    y += isBottom ? -(boxH + 14) : boxH + 14;
  }

  const accent = config.accentColor || '#38BDF8';
  ctx.save();
  drawRoundedRectPath(ctx, x, y, boxW, boxH, 16);
  ctx.fillStyle = 'rgba(5, 9, 18, 0.84)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.fill();
  ctx.stroke();

  ctx.font = "700 15px 'Montserrat', sans-serif";
  ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SUB-BASS', x + 16, y + 12);

  ctx.font = "900 34px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = hz > 0 ? '#FFFFFF' : 'rgba(148, 163, 184, 0.6)';
  ctx.shadowColor = accent;
  ctx.shadowBlur = hz > 0 ? 14 + metrics.bassPunch * 12 : 0;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, x + 16, y + boxH - 10);
  ctx.restore();
}

/**
 * Creator Layer: Anti-theft Watermark (static corner or slow drift).
 */
function drawAntiTheftWatermark(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const text = config.watermarkText.trim();
  if (!text) return;

  ctx.save();
  ctx.font = "800 32px 'Montserrat', sans-serif";
  ctx.globalAlpha = Math.max(0.08, Math.min(0.75, config.watermarkOpacity));
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;

  if (config.watermarkMode === 'slow_drift') {
    const x = W * (0.5 + 0.28 * Math.sin(clipTimeSec * 0.38));
    const y = H * (0.36 + 0.22 * Math.cos(clipTimeSec * 0.27));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  } else {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(text, W - 36, H - 36);
  }

  ctx.restore();
}
