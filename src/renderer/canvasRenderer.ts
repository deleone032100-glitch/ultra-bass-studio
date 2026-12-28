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

// Pre-rendered radial bokeh sprite for silky 60fps blurred particles on iPad Safari (no ctx.filter overhead)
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
  // 1. BACKGROUND LAYER (9:16 object-cover + bass pump + cinematic vignette)
  // =========================================================================
  if (backgroundImg && backgroundImg.naturalWidth > 0 && backgroundImg.naturalHeight > 0) {
    const imgW = backgroundImg.naturalWidth;
    const imgH = backgroundImg.naturalHeight;
    const scaleBase = Math.max(W / imgW, H / imgH);
    const dynamicScale =
      config.backgroundZoom +
      metrics.bassPunch * config.backgroundBassPump +
      Math.min(0.015, metrics.bassEnergy * config.backgroundBassPump * 0.25);

    const drawW = imgW * scaleBase * dynamicScale;
    const drawH = imgH * scaleBase * dynamicScale;
    const drawX = (W - drawW) * (config.backgroundPositionX / 100);
    const drawY = (H - drawH) * (config.backgroundPositionY / 100);

    ctx.drawImage(backgroundImg, drawX, drawY, drawW, drawH);

    // Subtle flash highlight on strong bass hits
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
  // 2. FLOATING BLURRED WHITE PARTICLES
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

  // =========================================================================
  // 3. GLOWING HORIZONTAL BASS WAVEFORM
  // =========================================================================
  drawWaveformLayer(ctx, config, metrics, W, H);

  // =========================================================================
  // 4. TOP VIBRATING CAPSULE + CENTER TRANSPARENT PNG LOGO / EDITABLE TEXT
  // =========================================================================
  drawBrandOverlayLayer(ctx, config, metrics, logoImg, frameIndex, W, H);

  // =========================================================================
  // 5. BOTTOM PROGRESS BAR & DIGITAL COUNTDOWN CLOCK
  // =========================================================================
  if (config.showCountdown) {
    drawCountdownLayer(ctx, config, metrics, clipTimeSec, clipDurationSec, W, H);
  }

  ctx.restore();
}

function drawWaveformLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const centerY = (H * config.waveVerticalPosition) / 100;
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
    const wingGap = 150;
    const leftStart = horizontalMargin;
    const leftEnd = W / 2 - wingGap;
    const rightStart = W / 2 + wingGap;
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
    const shakeRot = (Math.sin(frameIndex * 2.3) * (bassPunch * config.topPillVibration * 0.9) * Math.PI) / 180;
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

    // Pill background + glowing cyan border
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

    // Pill crisp text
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

    const dynamicScale =
      1 +
      bassPunch * config.logoBassPulse +
      Math.min(0.025, bassEnergy * config.logoBassPulse * 0.25);
    const dynamicGlow = config.logoGlow * (0.85 + bassPunch * 0.65);

    ctx.save();
    ctx.translate(W / 2, H / 2 + config.logoOffsetY);
    ctx.scale(dynamicScale, dynamicScale);

    let textTopY = 0;

    if (showLogo && logoImg) {
      const targetW = Math.min(W * 0.88, 880 * config.logoScale);
      const aspect = logoImg.naturalHeight / logoImg.naturalWidth;
      const targetH = targetW * aspect;

      // Dark separation shadow + white outer glow
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(logoImg, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();

      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.72)';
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

  // Optional sleek progress bar above the digital clock
  if (config.showProgressBar) {
    const barW = 820;
    const barH = 8;
    const barX = (W - barW) / 2;
    const barY = anchorY - 56;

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

    // Glowing head dot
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

  // Digital countdown pill & monospaced digits
  ctx.font = "800 44px 'JetBrains Mono', ui-monospace, 'Courier New', monospace";
  const spacing = 5.5;
  const textW = measureSpacedText(ctx, displayText, spacing);
  const boxW = textW + 56;
  const boxH = 66;
  const boxY = config.showProgressBar ? anchorY + 12 : anchorY;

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
