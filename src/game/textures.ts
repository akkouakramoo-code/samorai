import { ARENA_CORNER_RADIUS, ARENA_HEIGHT, ARENA_PONDS, ARENA_WIDTH, PALETTE } from './constants';

export interface ArenaCache {
  canvas: HTMLCanvasElement;
  padding: number;
}

// Seeded PRNG so the courtyard stonework is richly detailed and consistent across loads
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function buildArenaCache(): ArenaCache {
  const padding = 64;
  const cliffDepth = 36;
  const canvas = document.createElement('canvas');
  canvas.width = ARENA_WIDTH + padding * 2;
  canvas.height = ARENA_HEIGHT + padding * 2 + cliffDepth;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(4217);

  const ox = padding;
  const oy = padding;
  const halfW = ARENA_WIDTH / 2;
  const halfH = ARENA_HEIGHT / 2;
  const cx = ox + halfW;
  const cy = oy + halfH;

  // 1. Deep drop shadow cast into the misty valley below the floating courtyard
  ctx.save();
  ctx.filter = 'blur(22px)';
  ctx.fillStyle = 'rgba(18, 22, 24, 0.55)';
  drawRoundedRect(ctx, ox + 10, oy + cliffDepth + 14, ARENA_WIDTH - 20, ARENA_HEIGHT, ARENA_CORNER_RADIUS);
  ctx.fill();
  ctx.restore();

  // 2. Sculpted stone cliff pedestal skirt underneath the courtyard
  const cliffGrad = ctx.createLinearGradient(0, oy + ARENA_HEIGHT - 10, 0, oy + ARENA_HEIGHT + cliffDepth);
  cliffGrad.addColorStop(0, PALETTE.cliffTop);
  cliffGrad.addColorStop(0.45, '#5f5649');
  cliffGrad.addColorStop(1, PALETTE.cliffDeep);
  ctx.fillStyle = cliffGrad;
  drawRoundedRect(ctx, ox, oy + cliffDepth, ARENA_WIDTH, ARENA_HEIGHT, ARENA_CORNER_RADIUS);
  ctx.fill();

  // Vertical stone buttresses along the front cliff edge
  ctx.strokeStyle = 'rgba(30, 26, 22, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 16; i++) {
    const bx = ox + (ARENA_WIDTH / 16) * i + (rand() - 0.5) * 10;
    ctx.beginPath();
    ctx.moveTo(bx, oy + ARENA_HEIGHT - 2);
    ctx.lineTo(bx, oy + ARENA_HEIGHT + cliffDepth - 4);
    ctx.stroke();
  }

  // Moss hanging softly over the cliff lip
  for (let i = 0; i < 38; i++) {
    const mx = ox + 44 + rand() * (ARENA_WIDTH - 88);
    const mw = 14 + rand() * 26;
    const mh = 6 + rand() * 14;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.moss : PALETTE.mossLight;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(mx, oy + ARENA_HEIGHT + mh * 0.3, mw * 0.5, mh * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 3. Clip to the rounded courtyard top surface
  ctx.save();
  drawRoundedRect(ctx, ox, oy, ARENA_WIDTH, ARENA_HEIGHT, ARENA_CORNER_RADIUS);
  ctx.clip();

  // Warm sunlit golden-hour base wash (brighter top-left sun, cooler bottom-right)
  const baseGrad = ctx.createLinearGradient(ox, oy, ox + ARENA_WIDTH, oy + ARENA_HEIGHT);
  baseGrad.addColorStop(0, '#dfd4bd');
  baseGrad.addColorStop(0.52, PALETTE.stoneBase);
  baseGrad.addColorStop(1, '#b6a88f');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(ox, oy, ARENA_WIDTH, ARENA_HEIGHT);

  // Hand-laid travertine flagstone grid with organic per-stone tint variations
  const tileW = 70;
  const tileH = 60;
  for (let row = 0; row < Math.ceil(ARENA_HEIGHT / tileH); row++) {
    const offset = row % 2 === 0 ? 0 : tileW * 0.5;
    for (let col = -1; col < Math.ceil(ARENA_WIDTH / tileW) + 1; col++) {
      const tx = ox + col * tileW + offset;
      const ty = oy + row * tileH;
      const jitter = (rand() - 0.5) * 14;
      const r = Math.min(242, Math.max(155, 207 + jitter));
      const g = Math.min(232, Math.max(145, 195 + jitter * 0.92));
      const b = Math.min(212, Math.max(125, 170 + jitter * 0.85));

      ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
      ctx.globalAlpha = 0.42;
      ctx.fillRect(tx + 2, ty + 2, tileW - 4, tileH - 4);

      // Subtle bevel highlight on top/left edge of stone slab
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#f8f2e4';
      ctx.fillRect(tx + 2, ty + 2, tileW - 4, 2);
      ctx.fillRect(tx + 2, ty + 2, 2, tileH - 4);

      // Mortar seam
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = PALETTE.stoneMortar;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx + 0.75, ty + 0.75, tileW - 1.5, tileH - 1.5);

      // Occasional delicate hairline stone crack
      if (rand() < 0.14) {
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = '#625646';
        ctx.lineWidth = 1;
        const sx = tx + 10 + rand() * (tileW - 20);
        const sy = ty + 10 + rand() * (tileH - 20);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (rand() - 0.5) * 26, sy + (rand() - 0.5) * 22);
        ctx.lineTo(sx + (rand() - 0.5) * 34, sy + (rand() - 0.5) * 28);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Fine mineral speckle across stone surface for organic painterly grain
  for (let i = 0; i < 1600; i++) {
    const sx = ox + rand() * ARENA_WIDTH;
    const sy = oy + rand() * ARENA_HEIGHT;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,232,0.16)' : 'rgba(65,55,42,0.12)';
    const sz = 1 + rand() * 2;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Moss patches tucked organically around edges and pillar zones
  const mossSpots = [
    { x: cx - 490, y: cy - 300, r: 62 },
    { x: cx + 490, y: cy - 300, r: 58 },
    { x: cx - 490, y: cy + 300, r: 64 },
    { x: cx + 490, y: cy + 300, r: 56 },
    { x: cx - 270, y: cy - 155, r: 52 },
    { x: cx + 270, y: cy - 155, r: 50 },
    { x: cx - 270, y: cy + 155, r: 50 },
    { x: cx + 270, y: cy + 155, r: 54 },
  ];
  mossSpots.forEach((spot) => {
    for (let i = 0; i < 9; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = rand() * spot.r * 0.72;
      const mr = 10 + rand() * 22;
      ctx.fillStyle = i % 3 === 0 ? PALETTE.mossLight : PALETTE.moss;
      ctx.globalAlpha = 0.24 + rand() * 0.16;
      ctx.beginPath();
      ctx.ellipse(
        spot.x + Math.cos(ang) * dist,
        spot.y + Math.sin(ang) * dist,
        mr,
        mr * (0.65 + rand() * 0.35),
        rand() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;

  // Walkways leading from cardinal edges toward the central shrine seal
  ctx.fillStyle = 'rgba(242, 234, 214, 0.28)';
  ctx.fillRect(cx - 56, oy, 112, ARENA_HEIGHT);
  ctx.fillRect(ox, cy - 52, ARENA_WIDTH, 104);
  ctx.strokeStyle = 'rgba(110, 96, 76, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 56, oy, 112, ARENA_HEIGHT);
  ctx.strokeRect(ox, cy - 52, ARENA_WIDTH, 104);

  // Carved central stone medallion / sun-dial crest (subtle landmark anchoring gameplay)
  ctx.save();
  ctx.translate(cx, cy);
  const sealGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 128);
  sealGrad.addColorStop(0, '#c2b499');
  sealGrad.addColorStop(0.75, '#d9ceb7');
  sealGrad.addColorStop(1, 'rgba(217, 206, 183, 0)');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(92, 78, 60, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(166, 62, 46, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  // 8-ray carved sun emblem
  ctx.strokeStyle = 'rgba(112, 92, 66, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
    ctx.lineTo(Math.cos(a) * 70, Math.sin(a) * 70);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Recessed stone basins for the two corner koi ponds (water & koi animate live in engine)
  ARENA_PONDS.forEach((pond) => {
    const px = cx + pond.x;
    const py = cy + pond.y;
    ctx.save();
    // Outer stone lip
    ctx.fillStyle = '#9e9079';
    ctx.beginPath();
    ctx.ellipse(px, py, pond.rx + 12, pond.ry + 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(54, 46, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Recessed inner shadow rim
    ctx.fillStyle = '#1f494f';
    ctx.beginPath();
    ctx.ellipse(px, py, pond.rx + 2, pond.ry + 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Scattered fallen maple petals settled permanently on the warm flagstones
  for (let i = 0; i < 95; i++) {
    const lx = ox + 30 + rand() * (ARENA_WIDTH - 60);
    const ly = oy + 30 + rand() * (ARENA_HEIGHT - 60);
    // Avoid placing petals directly inside pond water
    let inPond = false;
    for (const p of ARENA_PONDS) {
      const dx = (lx - (cx + p.x)) / (p.rx + 16);
      const dy = (ly - (cy + p.y)) / (p.ry + 16);
      if (dx * dx + dy * dy < 1) {
        inPond = true;
        break;
      }
    }
    if (inPond) continue;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = PALETTE.leafColors[Math.floor(rand() * PALETTE.leafColors.length)];
    ctx.globalAlpha = 0.55 + rand() * 0.25;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4 + rand() * 4.5, 2.2 + rand() * 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Inner golden-hour edge vignette giving crisp courtyard framing
  const edgeShade = ctx.createRadialGradient(
    cx - 120,
    cy - 80,
    ARENA_WIDTH * 0.24,
    cx,
    cy,
    ARENA_WIDTH * 0.68
  );
  edgeShade.addColorStop(0, 'rgba(255, 242, 210, 0.08)');
  edgeShade.addColorStop(0.75, 'rgba(60, 48, 36, 0.04)');
  edgeShade.addColorStop(1, 'rgba(42, 34, 26, 0.28)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(ox, oy, ARENA_WIDTH, ARENA_HEIGHT);

  ctx.restore();

  // 4. Crisp weathered stone balustrade coping border around the courtyard rim
  ctx.save();
  drawRoundedRect(ctx, ox + 1, oy + 1, ARENA_WIDTH - 2, ARENA_HEIGHT - 2, ARENA_CORNER_RADIUS);
  ctx.strokeStyle = '#6f6454';
  ctx.lineWidth = 10;
  ctx.stroke();

  drawRoundedRect(ctx, ox + 2, oy + 2, ARENA_WIDTH - 4, ARENA_HEIGHT - 4, ARENA_CORNER_RADIUS - 1);
  ctx.strokeStyle = '#d4c8b2';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Corner brass rivets / shrine finials
  const cornerMarks = [
    [ox + 26, oy + 26],
    [ox + ARENA_WIDTH - 26, oy + 26],
    [ox + 26, oy + ARENA_HEIGHT - 26],
    [ox + ARENA_WIDTH - 26, oy + ARENA_HEIGHT - 26],
  ];
  cornerMarks.forEach(([fx, fy]) => {
    ctx.fillStyle = '#4e4438';
    ctx.beginPath();
    ctx.arc(fx, fy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassLight;
    ctx.beginPath();
    ctx.arc(fx - 1.5, fy - 1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  return { canvas, padding };
}
