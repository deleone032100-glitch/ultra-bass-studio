import { BassFrameMetrics } from '../audio/bassAnalyzer';
import { StudioConfig } from '../types/studio';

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
      x0: r1 * VIDEO_WIDTH,
      y0: r2 * VIDEO_HEIGHT,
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
  logoImg: HTMLImageElement | null;
  speakerImg: HTMLImageElement | null;
  clipTimeSec: number;
  clipDurationSec: number;
  fps: number;
}

/**
 * Renders a complete 1080x1920 Ultra Bass frame identically for live preview and MP4 export.
 */
export function renderUltraBassFrame(params: RenderFrameParams): void {
  const {
    ctx,
    config,
    metrics,
    backgroundImg,
    logoImg,
    speakerImg,
    clipTimeSec,
    clipDurationSec,
    fps,
  } = params;

  const W = VIDEO_WIDTH;
  const H = VIDEO_HEIGHT;
  const frameIndex = Math.round(clipTimeSec * fps);

  ctx.save();
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);

  // =========================================================================
  // 1. BACKGROUND LAYER (9:16 object-cover + bass pump + optional Camera Shake & RGB Glitch)
  // =========================================================================
  if (backgroundImg && backgroundImg.naturalWidth > 0 && backgroundImg.naturalHeight > 0) {
    const imgW = backgroundImg.naturalWidth;
    const imgH = backgroundImg.naturalHeight;
    const scaleBase = Math.max(W / imgW, H / imgH);

    // Bass Shake & Zoom: triggers ONLY when bass exceeds bassThreshold (metrics.bassPunch > 0)
    const shakeFactor = config.fxCameraShake ? metrics.bassPunch * config.fxCameraShakeIntensity : 0;
    const shakeZoom = shakeFactor * 0.055;
    const shakeX = Math.sin(frameIndex * 3.7) * shakeFactor * 16;
    const shakeY = Math.cos(frameIndex * 4.3) * shakeFactor * 12;
    const shakeRot = Math.sin(frameIndex * 2.9) * shakeFactor * 0.014;

    const dynamicScale =
      config.backgroundZoom +
      metrics.bassPunch * config.backgroundBassPump +
      Math.min(0.015, metrics.bassEnergy * config.backgroundBassPump * 0.25) +
      shakeZoom;

    const drawW = imgW * scaleBase * dynamicScale;
    const drawH = imgH * scaleBase * dynamicScale;
    const drawX = (W - drawW) * (config.backgroundPositionX / 100);
    const drawY = (H - drawH) * (config.backgroundPositionY / 100);

    ctx.save();
    ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
    if (shakeRot !== 0) ctx.rotate(shakeRot);
    ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(backgroundImg, drawX, drawY, drawW, drawH);

    // Optional RGB Split / Glitch on hardest bass hits (zero getImageData overhead)
    if (config.fxRgbGlitch && metrics.bassPunch > 0.35) {
      const glitchMag = ((metrics.bassPunch - 0.35) / 0.65) * 18;
      const shiftX = Math.sin(frameIndex * 5.1) * glitchMag + (glitchMag > 4 ? 7 : 0);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.28;
      ctx.drawImage(backgroundImg, drawX + shiftX, drawY, drawW, drawH);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(backgroundImg, drawX - shiftX, drawY, drawW, drawH);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    ctx.restore();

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
  const rGrad = ctx.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, H * 0.65);
  rGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rGrad.addColorStop(1, `rgba(0, 0, 0, ${Math.min(0.65, d * 0.95).toFixed(3)})`);
  ctx.fillStyle = rGrad;
  ctx.fillRect(0, 0, W, H);

  // =========================================================================
  // 2. FLOATING BLURRED WHITE PARTICLES + AVEE TURBULENCE SPARKS
  // =========================================================================
  if (config.showParticles && config.particleCount > 0) {
    const particles = getParticles(config.particleCount);
    const softSprite = getBokehSprite(false);
    const deepSprite = getBokehSprite(true);
    const bassBoost = 1 + metrics.bassPunch * 0.35 + Math.min(0.25, metrics.bassEnergy * 0.14);
    const margin = 40;
    const wrapH = H + margin * 2;
    const wrapW = W + margin * 2;
    const blurScale = 1 + config.particleBlur * 0.42;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const rawY = p.y0 - clipTimeSec * p.vy * config.particleSpeed * p.depth;
      const y = ((((rawY + margin) % wrapH) + wrapH) % wrapH) - margin;

      const rawX =
        p.x0 +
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
    ctx.globalAlpha = 1;
  }

  if (config.fxAveeParticles && config.fxAveeParticleCount > 0) {
    drawAveeTurbulenceParticles(ctx, config, metrics, clipTimeSec, W, H);
  }

  // =========================================================================
  // 3. GLOWING HORIZONTAL BASS WAVEFORM / ARCOS AVEE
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
  // 5. CIRCULAR LOGO SPECTRUM + TOP CAPSULE + CENTER LOGO / TEXT
  // =========================================================================
  if (config.fxCircularSpectrum) {
    drawCircularLogoSpectrum(ctx, config, metrics, W, H);
  }

  drawBrandOverlayLayer(ctx, config, metrics, logoImg, frameIndex, W, H);

  // =========================================================================
  // 5b. AVEE FLOATING PLAYER & BOTTOM WAVE (drawn above logo so always crisp & visible)
  // =========================================================================
  if (config.showWaveform && config.waveStyle === 'avee_arches') {
    drawAveePlayerAndBottomWave(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  // =========================================================================
  // 6. INDEPENDENT LED BASS VU METER (Dual horizontal segmented LED rows + dB)
  // =========================================================================
  if (config.showVuMeter) {
    drawLedVuMeterLayer(ctx, config, metrics, W, H);
  }

  // =========================================================================
  // 7. BOTTOM PROGRESS BAR & DIGITAL COUNTDOWN CLOCK
  // =========================================================================
  if (config.showCountdown) {
    drawCountdownLayer(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  // =========================================================================
  // 8. SCREEN FLASH / NEON EDGE VIGNETTE (Beat-synced glow)
  // =========================================================================
  if (config.fxScreenFlash && (metrics.bassPunch > 0.05 || metrics.bassEnergy > 0.15)) {
    drawScreenFlashVignette(ctx, config, metrics, W, H);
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
    const rawY = p.y0 - effectiveTime * (p.vy * 1.55) * p.depth;
    const y = ((((rawY + margin) % wrapH) + wrapH) % wrapH) - margin;

    const swirl = Math.sin(clipTimeSec * p.swayFreq * 2.2 + p.phase) * p.swayAmp * turb;
    const rawX = p.x0 + effectiveTime * p.vx * 1.6 + swirl;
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
  const color = config.waveColor || '#FFFFFF';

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
    const dynamicScale =
      1 +
      bassPunch * config.logoBassPulse +
      Math.min(0.025, bassEnergy * config.logoBassPulse * 0.25) +
      syncExtraPulse +
      fxPumpScale;
    const syncGlowBoost = config.logoSyncGlow ? 12 + bassPunch * 28 + Math.min(14, bassEnergy * 10) : 0;
    const fxPumpGlow = pumpMult * (bassPunch * 26 + Math.min(14, bassEnergy * 10));
    const dynamicGlow = config.logoGlow * (0.85 + bassPunch * 0.65) + syncGlowBoost + fxPumpGlow;

    ctx.save();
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
