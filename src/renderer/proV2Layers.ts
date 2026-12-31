import { BassFrameMetrics } from '../audio/bassAnalyzer';
import { CornerPosition, StudioConfig } from '../types/studio';

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawRoundedRect(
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

function getCornerPos(
  corner: CornerPosition,
  W: number,
  H: number,
  boxW: number,
  boxH: number,
  yOffset = 0
): { x: number; y: number } {
  const padX = 36;
  const padY = 44;
  switch (corner) {
    case 'top_right':
      return { x: W - padX - boxW, y: padY + yOffset };
    case 'bottom_left':
      return { x: padX, y: H - padY - boxH - yOffset };
    case 'bottom_right':
      return { x: W - padX - boxW, y: H - padY - boxH - yOffset };
    case 'top_left':
    default:
      return { x: padX, y: padY + yOffset };
  }
}

/**
 * 1. ESTILOS DE AMBIENTE Y CLIMA
 */
export function applyClimateLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const style = config.climateStyle;
  if (!style || style === 'normal') return;
  const intensity = Math.max(0.15, Math.min(1.5, config.climateIntensity));

  if (style === 'golden_hour') {
    // Warm amber sun wash
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const sunX = W * 0.78;
    const sunY = H * 0.2;
    const sunR = Math.max(W, H) * (0.42 + metrics.bassPunch * 0.14);
    const flare = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, sunR);
    flare.addColorStop(0, `rgba(255, 245, 200, ${(0.55 * intensity).toFixed(3)})`);
    flare.addColorStop(0.25, `rgba(251, 191, 36, ${(0.34 * intensity).toFixed(3)})`);
    flare.addColorStop(0.65, `rgba(234, 88, 12, ${(0.14 * intensity).toFixed(3)})`);
    flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = flare;
    ctx.fillRect(0, 0, W, H);

    // Golden dust motes
    for (let i = 0; i < 28; i++) {
      const rx = seededRand(i * 19 + 3);
      const ry = seededRand(i * 23 + 7);
      const x = ((rx + clipTimeSec * 0.025 * (0.5 + rx)) % 1) * W;
      const y = ((ry - clipTimeSec * 0.018 + 10) % 1) * H;
      const rad = (2.2 + seededRand(i * 7) * 4.5) * (1 + metrics.bassPunch * 0.35);
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.32 * intensity).toFixed(3)})`;
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (style === 'daylight_pro') {
    // Crisp daylight clarity boost
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = `rgba(224, 242, 254, ${(0.14 * intensity).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }

  if (style === 'rain_storm') {
    // Stormy cool tint + animated diagonal rain streaks + bass-triggered lightning
    ctx.save();
    ctx.fillStyle = `rgba(15, 23, 42, ${(0.22 * intensity).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = `rgba(186, 230, 253, ${(0.34 * intensity).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const dropCount = 75;
    for (let i = 0; i < dropCount; i++) {
      const sx = seededRand(i * 13 + 5);
      const sy = seededRand(i * 17 + 11);
      const speed = 0.75 + seededRand(i * 31) * 0.75;
      const x = ((sx * W + clipTimeSec * 160 * speed) % (W + 80)) - 40;
      const y = ((sy * H + clipTimeSec * 980 * speed) % (H + 120)) - 60;
      const len = 26 + seededRand(i * 29) * 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * 0.22, y + len);
      ctx.stroke();
    }

    // Brief upper-sky lightning on strong sub-bass peaks
    if (metrics.bassPunch > 0.48) {
      const flashAlpha = Math.min(0.42, (metrics.bassPunch - 0.48) * 0.75 * intensity);
      const lGrad = ctx.createLinearGradient(0, 0, 0, H * 0.55);
      lGrad.addColorStop(0, `rgba(224, 242, 254, ${flashAlpha.toFixed(3)})`);
      lGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = lGrad;
      ctx.fillRect(0, 0, W, H * 0.55);
    }
    ctx.restore();
    return;
  }

  if (style === 'desert_dust') {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = `rgba(217, 119, 6, ${(0.28 * intensity).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';

    // Low swirling desert dust haze agitated by bass
    const dustH = H * 0.36;
    const dGrad = ctx.createLinearGradient(0, H - dustH, 0, H);
    dGrad.addColorStop(0, 'rgba(180, 130, 80, 0)');
    dGrad.addColorStop(
      1,
      `rgba(217, 160, 102, ${Math.min(0.5, (0.2 + metrics.bassEnergy * 0.22) * intensity).toFixed(3)})`
    );
    ctx.fillStyle = dGrad;
    ctx.fillRect(0, H - dustH, W, dustH);
    ctx.restore();
    return;
  }

  if (style === 'retro_vhs') {
    ctx.save();
    // Subtle scanlines
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.18 * intensity).toFixed(3)})`;
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }
    // Slight VHS chromatic edge tint on bass hits
    if (metrics.bassPunch > 0.12) {
      const shift = Math.round(metrics.bassPunch * 14 * intensity);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.08 * intensity).toFixed(3)})`;
      ctx.fillRect(shift, 0, W, H);
      ctx.fillStyle = `rgba(34, 211, 238, ${(0.08 * intensity).toFixed(3)})`;
      ctx.fillRect(-shift, 0, W, H);
    }
    // Subtle tracking bar
    const trackY = ((clipTimeSec * 140) % (H + 80)) - 40;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.045 * intensity).toFixed(3)})`;
    ctx.fillRect(0, trackY, W, 14);
    ctx.restore();
  }
}

/**
 * 2A. WAVE STYLE: "Velocímetro Auto" (Sport tachometer arc + redline + needle)
 */
export function drawAutoTachometerWave(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const cx = W / 2;
  const cy = (H * config.waveVerticalPosition) / 100 + 30;
  const radius = Math.min(W, H) * 0.31;
  const startAng = Math.PI * 0.82;
  const endAng = Math.PI * 2.18;
  const totalSpan = endAng - startAng;

  const level = Math.min(1, Math.max(0.04, metrics.bassEnergy * 0.65 + metrics.bassPunch * 0.45));
  const activeAng = startAng + totalSpan * level;
  const accent = config.accentColor || '#38BDF8';

  ctx.save();
  // Dark gauge backing arc
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAng, endAng);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Active glowing RPM bar (Cyan -> Amber -> Redline)
  const rpmGrad = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
  rpmGrad.addColorStop(0, accent);
  rpmGrad.addColorStop(0.65, '#38bdf8');
  rpmGrad.addColorStop(0.82, '#f59e0b');
  rpmGrad.addColorStop(1, '#ef4444');

  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAng, activeAng);
  ctx.strokeStyle = rpmGrad;
  ctx.lineWidth = Math.max(12, config.waveStrokeWidth * 3.8);
  ctx.lineCap = 'round';
  ctx.shadowColor = level > 0.75 ? '#ef4444' : accent;
  ctx.shadowBlur = Math.max(14, config.waveGlow * (1 + metrics.bassPunch * 0.6));
  ctx.stroke();

  // RPM tick marks & numbers 0..8
  ctx.shadowBlur = 0;
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const ang = startAng + totalSpan * u;
    const isMajor = i % 2 === 0;
    const isRed = u >= 0.75;
    const rIn = radius - (isMajor ? 28 : 18);
    const rOut = radius + 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
    ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
    ctx.strokeStyle = isRed ? '#ef4444' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = isMajor ? 3.5 : 1.8;
    ctx.stroke();

    if (isMajor) {
      const labelR = radius - 48;
      ctx.font = "800 22px 'JetBrains Mono', monospace";
      ctx.fillStyle = isRed ? '#fca5a5' : '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i / 2), cx + Math.cos(ang) * labelR, cy + Math.sin(ang) * labelR);
    }
  }

  // Sport Needle
  const needleLen = radius - 14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(activeAng);
  ctx.beginPath();
  ctx.moveTo(-22, -5);
  ctx.lineTo(needleLen, 0);
  ctx.lineTo(-22, 5);
  ctx.closePath();
  ctx.fillStyle = level > 0.75 ? '#ef4444' : '#ffffff';
  ctx.shadowColor = level > 0.75 ? '#ef4444' : '#38bdf8';
  ctx.shadowBlur = 18;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * 2B. WAVE STYLE: "Ecualizador 3D (Piso)" (Perspective floor frequency bars)
 */
export function drawEq3dFloorWave(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const bins = metrics.spectrumBins;
  const barCount = 24;
  const baseY = Math.min(H - 90, (H * Math.max(58, config.waveVerticalPosition)) / 100 + 230);
  const horizonY = baseY - 190;
  const bottomW = W * 0.92;
  const topW = W * 0.56;
  const maxBarH = Math.max(90, config.waveAmplitude * 1.45);
  const accent = config.accentColor || '#38BDF8';
  const color = config.waveColor || '#FFFFFF';

  ctx.save();
  // Subtle glowing perspective grid on asphalt
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row <= 4; row++) {
    const u = row / 4;
    const y = horizonY + (baseY - horizonY) * u;
    const rw = topW + (bottomW - topW) * u;
    ctx.beginPath();
    ctx.moveTo(W / 2 - rw / 2, y);
    ctx.lineTo(W / 2 + rw / 2, y);
    ctx.stroke();
  }

  for (let i = 0; i < barCount; i++) {
    const binIdx = Math.min(bins.length - 1, Math.floor((i / barCount) * bins.length));
    const val = Math.min(1.25, bins[binIdx] * (config.sensitivity / 1.6));
    const h = Math.max(10, val * maxBarH);

    const u0 = i / barCount;
    const u1 = (i + 0.72) / barCount;
    const xBottom0 = W / 2 - bottomW / 2 + u0 * bottomW;
    const xBottom1 = W / 2 - bottomW / 2 + u1 * bottomW;
    const xTop0 = W / 2 - topW / 2 + u0 * topW;
    const xTop1 = W / 2 - topW / 2 + u1 * topW;

    const midX = (xBottom0 + xBottom1 + xTop0 + xTop1) / 4;
    const barW = Math.max(8, (xBottom1 - xBottom0) * 0.78);
    const barY = baseY - 26;

    // Ground reflection
    const refGrad = ctx.createLinearGradient(midX, barY, midX, barY + h * 0.45);
    refGrad.addColorStop(0, accent);
    refGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = refGrad;
    drawRoundedRect(ctx, midX - barW / 2, barY + 4, barW, h * 0.42, 4);
    ctx.fill();

    // 3D upright glowing bar
    const barGrad = ctx.createLinearGradient(midX, barY - h, midX, barY);
    barGrad.addColorStop(0, '#FFFFFF');
    barGrad.addColorStop(0.35, color);
    barGrad.addColorStop(1, accent);
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = barGrad;
    ctx.shadowColor = accent;
    ctx.shadowBlur = Math.max(10, config.waveGlow * 0.8);
    drawRoundedRect(ctx, midX - barW / 2, barY - h, barW, h, 5);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 2C. WAVE STYLE: "Rayo / Plasma" (Continuous high-voltage plasma wave)
 */
export function drawPlasmaBoltWave(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  const centerY = (H * config.waveVerticalPosition) / 100;
  const margin = 36;
  const usableW = W - margin * 2;
  const osc = metrics.oscilloscopePoints;
  const n = osc.length;
  const amp = config.waveAmplitude * (0.9 + metrics.bassPunch * 0.65);
  const accent = config.accentColor || '#38BDF8';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const buildPlasmaPath = (phaseOffset: number, jitterScale: number) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = margin + t * usableW;
      const envelope = Math.sin(t * Math.PI);
      const plasmaNoise =
        (seededRand(Math.floor(clipTimeSec * 30) * 19 + i * 7 + phaseOffset) - 0.5) *
        jitterScale *
        (0.2 + metrics.bassPunch * 1.1);
      const y = centerY + (osc[i] * amp + plasmaNoise) * envelope;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };

  // Secondary electric filament
  buildPlasmaPath(11, 46);
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(2, config.waveStrokeWidth * 1.7);
  ctx.globalAlpha = 0.55 + metrics.bassPunch * 0.35;
  ctx.shadowColor = accent;
  ctx.shadowBlur = Math.max(16, config.waveGlow * 1.3);
  ctx.stroke();

  // Bright white plasma core
  buildPlasmaPath(3, 22);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, config.waveStrokeWidth * 0.8);
  ctx.globalAlpha = 0.98;
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = 12;
  ctx.stroke();

  ctx.restore();
}

/**
 * 3. AUTOESTÉREO CAR AUDIO INTERACTIVO (1-DIN)
 */
export function drawCarStereoLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  clipDurationSec: number,
  W: number,
  H: number
): void {
  const scale = Math.max(0.45, Math.min(1.45, config.carStereoScale));
  const unitW = Math.min(W * 0.9, 820) * scale;
  const unitH = 220 * scale;
  const cx = W / 2;
  const cy = (H * config.carStereoY) / 100;
  const x0 = cx - unitW / 2;
  const y0 = cy - unitH / 2;

  const ledColorMap: Record<StudioConfig['carStereoLedColor'], { main: string; glow: string }> = {
    red: { main: '#f87171', glow: '#ef4444' },
    cyan: { main: '#67e8f9', glow: '#06b6d4' },
    amber: { main: '#fcd34d', glow: '#f59e0b' },
    rgb: {
      main: `hsl(${Math.round((clipTimeSec * 90 + metrics.bassPunch * 80) % 360)}, 92%, 68%)`,
      glow: `hsl(${Math.round((clipTimeSec * 90 + metrics.bassPunch * 80) % 360)}, 95%, 55%)`,
    },
  };
  const led = ledColorMap[config.carStereoLedColor] || ledColorMap.red;
  const bright = Math.max(0.4, Math.min(1.5, config.carStereoBrightness));

  ctx.save();
  ctx.globalAlpha = Math.max(0.25, Math.min(1, config.carStereoOpacity));

  // Brushed black 1-DIN chassis
  drawRoundedRect(ctx, x0, y0, unitW, unitH, 18 * scale);
  const bodyGrad = ctx.createLinearGradient(x0, y0, x0, y0 + unitH);
  bodyGrad.addColorStop(0, '#1e293b');
  bodyGrad.addColorStop(0.15, '#090d16');
  bodyGrad.addColorStop(0.85, '#05070c');
  bodyGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bodyGrad;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 24;
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.stroke();

  // Left Rotary Volume Knob
  const knobR = unitH * 0.31;
  const knobX = x0 + unitH * 0.5;
  const knobY = cy;
  ctx.save();
  ctx.beginPath();
  ctx.arc(knobX, knobY, knobR + 5 * scale, 0, Math.PI * 2);
  ctx.strokeStyle = led.glow;
  ctx.lineWidth = (3 + metrics.bassPunch * 2.5) * scale;
  ctx.shadowColor = led.glow;
  ctx.shadowBlur = (14 + metrics.bassPunch * 14) * bright;
  ctx.stroke();

  const knobGrad = ctx.createRadialGradient(
    knobX - knobR * 0.25,
    knobY - knobR * 0.25,
    4,
    knobX,
    knobY,
    knobR
  );
  knobGrad.addColorStop(0, '#475569');
  knobGrad.addColorStop(0.6, '#0f172a');
  knobGrad.addColorStop(1, '#020617');
  ctx.beginPath();
  ctx.arc(knobX, knobY, knobR, 0, Math.PI * 2);
  ctx.fillStyle = knobGrad;
  ctx.shadowBlur = 0;
  ctx.fill();
  ctx.restore();

  // Center Dot-Matrix LED Screen
  const scrX = x0 + unitH * 0.98;
  const scrW = unitW - unitH * 1.9;
  const scrY = y0 + unitH * 0.16;
  const scrH = unitH * 0.68;

  ctx.save();
  drawRoundedRect(ctx, scrX, scrY, scrW, scrH, 10 * scale);
  ctx.fillStyle = '#03050a';
  ctx.fill();
  ctx.lineWidth = 1.5 * scale;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.stroke();

  // Clip inside LED screen for smooth marquee text
  ctx.beginPath();
  ctx.rect(scrX + 8 * scale, scrY + 4 * scale, scrW - 16 * scale, scrH - 8 * scale);
  ctx.clip();

  // Top small status bar inside stereo LCD: "EPIC BASS" + real-time clock
  ctx.font = `800 ${Math.round(16 * scale)}px 'JetBrains Mono', monospace`;
  ctx.fillStyle = led.main;
  ctx.shadowColor = led.glow;
  ctx.shadowBlur = 10 * bright;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('EPIC BASS', scrX + 14 * scale, scrY + 10 * scale);

  const curSec = Math.max(0, Math.floor(clipTimeSec));
  const totSec = Math.max(1, Math.floor(clipDurationSec));
  const clockStr = `${String(Math.floor(curSec / 60)).padStart(2, '0')}:${String(curSec % 60).padStart(2, '0')} / ${String(Math.floor(totSec / 60)).padStart(2, '0')}:${String(totSec % 60).padStart(2, '0')}`;
  ctx.textAlign = 'right';
  ctx.fillText(clockStr, scrX + scrW - 14 * scale, scrY + 10 * scale);

  // Scrolling Marquee Text
  const displayTxt = (
    config.carStereoText.trim() ||
    config.songTitle.trim() ||
    'ULTRA BASS • EL COMPA MX'
  ).toUpperCase();
  ctx.font = `900 ${Math.round(30 * scale)}px 'JetBrains Mono', monospace`;
  const txtW = ctx.measureText(displayTxt).width;
  const travel = scrW + txtW + 40 * scale;
  const marqX = scrX + scrW - ((clipTimeSec * 95 * scale) % travel);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = led.glow;
  ctx.shadowBlur = (14 + metrics.bassPunch * 14) * bright;
  ctx.fillText(displayTxt, marqX, scrY + scrH * 0.6);

  // Mini 10-bar LED equalizer strip at bottom of screen
  const eqCount = 12;
  const eqPad = 14 * scale;
  const eqW = (scrW - eqPad * 2) / eqCount;
  for (let b = 0; b < eqCount; b++) {
    const val = Math.min(1, (metrics.spectrumBins[b * 2] ?? metrics.bassEnergy) * 0.9);
    const bh = Math.max(3, val * 18 * scale);
    ctx.fillStyle = led.main;
    ctx.fillRect(
      scrX + eqPad + b * eqW + 2 * scale,
      scrY + scrH - 6 * scale - bh,
      Math.max(3, eqW - 4 * scale),
      bh
    );
  }
  ctx.restore();

  // Right "EXTRA BASS" pulsing button
  const btnW = unitH * 0.68;
  const btnH = unitH * 0.36;
  const btnX = x0 + unitW - btnW - 18 * scale;
  const btnY = cy - btnH / 2;
  const bassPulse = metrics.bassPunch;

  ctx.save();
  drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 10 * scale);
  ctx.fillStyle = bassPulse > 0.15 ? led.glow : '#111827';
  ctx.globalAlpha = 0.25 + bassPulse * 0.7;
  ctx.fill();
  ctx.globalAlpha = Math.max(0.25, Math.min(1, config.carStereoOpacity));
  ctx.lineWidth = 2 * scale;
  ctx.strokeStyle = led.main;
  ctx.shadowColor = led.glow;
  ctx.shadowBlur = (8 + bassPulse * 20) * bright;
  ctx.stroke();

  ctx.font = `900 ${Math.round(14 * scale)}px 'Montserrat', sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXTRA', btnX + btnW / 2, btnY + btnH * 0.34);
  ctx.fillText('BASS', btnX + btnW / 2, btnY + btnH * 0.68);
  ctx.restore();

  ctx.restore();
}

/**
 * 4. LETRAS SINCRONIZADAS (MODO LYRIC VIDEO)
 */
export function drawLyricsLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  clipTimeSec: number,
  W: number,
  H: number
): void {
  if (!config.lyricsEnabled || config.lyricsLines.length === 0) return;

  const lookupTime = clipTimeSec + (config.lyricsTimeOffset || 0);
  // Find active line (last line whose timeSec <= lookupTime), or first line if before start
  let activeIdx = -1;
  for (let i = 0; i < config.lyricsLines.length; i++) {
    if (config.lyricsLines[i].timeSec <= lookupTime) {
      activeIdx = i;
    } else {
      break;
    }
  }
  if (activeIdx < 0) return;
  const line = config.lyricsLines[activeIdx]?.text?.trim();
  if (!line) return;

  const y = (H * config.lyricsY) / 100;
  const fontSize = Math.max(24, Math.min(84, config.lyricsFontSize));
  const scale = 1 + metrics.bassPunch * 0.08 * config.lyricsBassPulse;
  const isDaylight = config.climateStyle === 'daylight_pro';
  const accent = config.accentColor || '#38BDF8';

  ctx.save();
  ctx.translate(W / 2, y);
  ctx.scale(scale, scale);

  const fontFamily =
    config.lyricsStyle === 'corrido_style'
      ? "900 " + fontSize + "px 'Montserrat', 'Arial Black', sans-serif"
      : "800 " + fontSize + "px 'Montserrat', -apple-system, sans-serif";
  ctx.font = fontFamily;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Word-wrap up to 2 lines cleanly
  const maxW = W * 0.86;
  const words = line.split(/\s+/);
  const rows: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxW && current) {
      rows.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) rows.push(current);

  const lineHeight = fontSize * 1.24;
  const startY = -((rows.length - 1) * lineHeight) / 2;

  for (let r = 0; r < rows.length; r++) {
    const ry = startY + r * lineHeight;
    const text = config.lyricsStyle === 'corrido_style' ? rows[r].toUpperCase() : rows[r];

    if (config.lyricsStyle === 'clean_subtitle' || isDaylight) {
      ctx.save();
      ctx.lineWidth = Math.max(5, fontSize * 0.16);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
      ctx.lineJoin = 'round';
      ctx.strokeText(text, 0, ry);
      ctx.restore();
    }

    if (config.lyricsStyle === 'neon_glow') {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18 + metrics.bassPunch * 18;
    } else if (config.lyricsStyle === 'corrido_style') {
      ctx.shadowColor = 'rgba(245, 158, 11, 0.75)';
      ctx.shadowBlur = 14 + metrics.bassPunch * 12;
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 10;
    }

    ctx.fillStyle = config.lyricsStyle === 'corrido_style' ? '#FEF08A' : '#FFFFFF';
    ctx.fillText(text, 0, ry);
  }

  ctx.restore();
}

/**
 * 6A. AGUJA VU ANALÓGICA RETRO
 */
export function drawAnalogVuLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const boxW = 240;
  const boxH = 128;
  const { x, y } = getCornerPos(config.analogVuCorner, W, H, boxW, boxH);
  const cx = x + boxW / 2;
  const pivotY = y + boxH - 18;
  const level = Math.min(1, Math.max(0, metrics.bassEnergy * 0.65 + metrics.bassPunch * 0.45));
  const minAng = -Math.PI * 0.78;
  const maxAng = -Math.PI * 0.22;
  const needleAng = minAng + (maxAng - minAng) * level;

  ctx.save();
  drawRoundedRect(ctx, x, y, boxW, boxH, 16);
  // Warm vintage amber backlit face
  const faceGrad = ctx.createLinearGradient(x, y, x, y + boxH);
  faceGrad.addColorStop(0, '#451a03');
  faceGrad.addColorStop(0.5, '#78350f');
  faceGrad.addColorStop(1, '#291505');
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 14 + metrics.bassPunch * 10;
  ctx.stroke();

  // Arc scale (-20..0 black/cream, 0..+3 red)
  const arcR = 76;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(cx, pivotY, arcR, minAng, -Math.PI * 0.36);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, pivotY, arcR, -Math.PI * 0.36, maxAng);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // "VU" label
  ctx.font = "900 18px 'Montserrat', sans-serif";
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VU', cx, y + boxH * 0.55);

  // Needle
  ctx.beginPath();
  ctx.moveTo(cx, pivotY);
  ctx.lineTo(cx + Math.cos(needleAng) * (arcR + 10), pivotY + Math.sin(needleAng) * (arcR + 10));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, pivotY, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.restore();
}

/**
 * 6B. CONTADOR DIGITAL dB SPL (ej. 146.4 dB SPL)
 */
export function drawSplMeterLayer(
  ctx: CanvasRenderingContext2D,
  config: StudioConfig,
  metrics: BassFrameMetrics,
  W: number,
  H: number
): void {
  const spl = 128.0 + Math.min(22.5, metrics.bassEnergy * 11.5 + metrics.bassPunch * 11.0);
  const label = `${spl.toFixed(1)} dB`;
  const boxW = 210;
  const boxH = 84;
  let yOff = 0;
  if (config.analogVuEnabled && config.analogVuCorner === config.splMeterCorner) {
    yOff = 142;
  }
  const { x, y } = getCornerPos(config.splMeterCorner, W, H, boxW, boxH, yOff);
  const isPeak = spl >= 143;

  ctx.save();
  drawRoundedRect(ctx, x, y, boxW, boxH, 16);
  ctx.fillStyle = 'rgba(5, 9, 18, 0.84)';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = isPeak ? '#ef4444' : '#38bdf8';
  ctx.shadowColor = isPeak ? '#ef4444' : '#38bdf8';
  ctx.shadowBlur = 14 + metrics.bassPunch * 14;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.font = "700 14px 'Montserrat', sans-serif";
  ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('PRESIÓN dB SPL', x + 14, y + 11);

  ctx.font = "900 34px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = isPeak ? '#fca5a5' : '#FFFFFF';
  ctx.shadowColor = isPeak ? '#ef4444' : '#38bdf8';
  ctx.shadowBlur = 14;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, x + 14, y + boxH - 10);
  ctx.restore();
}
