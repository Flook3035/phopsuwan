import Phaser from 'phaser';
import { PIXEL_OUTLINE } from './ChibiSpriteRenderer';

/**
 * High-craft organic PixelBuffer engine for hand-pixeled 16-bit Thai fantasy art.
 * Supports smooth ellipses, directional gradient shading, tapered lines, Bézier curves,
 * filled polygons, subtle crescent scales, bamboo crosshatch weave, crisp selective
 * outer outlines, and soft translucent aura glows.
 */
class PixelBuffer {
  public readonly w: number;
  public readonly h: number;
  private data: Array<string | null>;
  private underGlow: Array<string | null>;
  private overGlow: Array<string | null>;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Array(w * h).fill(null);
    this.underGlow = new Array(w * h).fill(null);
    this.overGlow = new Array(w * h).fill(null);
  }

  public set(x: number, y: number, col: string) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    this.data[yi * this.w + xi] = col;
  }

  public get(x: number, y: number): string | null {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return null;
    return this.data[yi * this.w + xi];
  }

  public setUnder(x: number, y: number, col: string) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    this.underGlow[yi * this.w + xi] = col;
  }

  public setOver(x: number, y: number, col: string) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    this.overGlow[yi * this.w + xi] = col;
  }

  public rect(x: number, y: number, w: number, h: number, col: string) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = Math.round(x + w);
    const y1 = Math.round(y + h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) this.set(px, py, col);
    }
  }

  public ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    col: string,
    target: 'solid' | 'under' | 'over' = 'solid'
  ) {
    if (rx <= 0 || ry <= 0) return;
    const minX = Math.floor(cx - rx - 1);
    const maxX = Math.ceil(cx + rx + 1);
    const minY = Math.floor(cy - ry - 1);
    const maxY = Math.ceil(cy + ry + 1);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          if (target === 'solid') this.set(x, y, col);
          else if (target === 'under') this.setUnder(x, y, col);
          else this.setOver(x, y, col);
        }
      }
    }
  }

  /** Soft feathered aura with subtle concentric rings (no harsh sticker circle!) */
  public softGlow(cx: number, cy: number, rx: number, ry: number, rgb: string, alpha = 0.22, target: 'under' | 'over' = 'under') {
    this.ellipse(cx, cy, rx, ry, `rgba(${rgb},${(alpha * 0.35).toFixed(2)})`, target);
    this.ellipse(cx, cy, rx * 0.72, ry * 0.72, `rgba(${rgb},${(alpha * 0.5).toFixed(2)})`, target);
    this.ellipse(cx, cy, rx * 0.45, ry * 0.45, `rgba(${rgb},${(alpha * 0.7).toFixed(2)})`, target);
  }

  public ellipseGrad(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    colLight: string,
    colMid: string,
    colDark: string,
    lightOffX = -0.32,
    lightOffY = -0.38
  ) {
    if (rx <= 0 || ry <= 0) return;
    const minX = Math.floor(cx - rx - 1);
    const maxX = Math.ceil(cx + rx + 1);
    const minY = Math.floor(cy - ry - 1);
    const maxY = Math.ceil(cy + ry + 1);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d2 = dx * dx + dy * dy;
        if (d2 <= 1.0) {
          const ld = Math.hypot(dx - lightOffX, dy - lightOffY);
          const col = ld < 0.6 ? colLight : ld < 1.18 ? colMid : colDark;
          this.set(x, y, col);
        }
      }
    }
  }

  public line(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    thickness: number,
    col: string,
    target: 'solid' | 'over' = 'solid'
  ) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6));
    const r = Math.max(0.5, thickness * 0.5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      if (thickness <= 1.2) {
        if (target === 'solid') this.set(x, y, col);
        else this.setOver(x, y, col);
      } else {
        this.ellipse(x, y, r, r, col, target);
      }
    }
  }

  public taperedLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    t0: number,
    t1: number,
    col: string,
    target: 'solid' | 'over' = 'solid'
  ) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.8));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = Math.max(0.5, (t0 + (t1 - t0) * t) * 0.5);
      this.ellipse(x, y, r, r, col, target);
    }
  }

  public curve(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    t0: number,
    t1: number,
    col: string,
    target: 'solid' | 'over' = 'solid'
  ) {
    const approxLen = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
    const steps = Math.max(8, Math.ceil(approxLen * 1.9));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const inv = 1 - u;
      const x = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
      const y = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
      const r = Math.max(0.5, (t0 + (t1 - t0) * u) * 0.5);
      if (r <= 0.65) {
        if (target === 'solid') this.set(x, y, col);
        else this.setOver(x, y, col);
      } else {
        this.ellipse(x, y, r, r, col, target);
      }
    }
  }

  public poly(points: Array<[number, number]>, col: string, target: 'solid' | 'over' = 'solid') {
    if (points.length < 3) return;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(this.h - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const intersections: number[] = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if ((yi > y + 0.5) !== (yj > y + 0.5)) {
          intersections.push(xi + ((y + 0.5 - yi) * (xj - xi)) / (yj - yi));
        }
      }
      intersections.sort((a, b) => a - b);
      for (let k = 0; k < intersections.length - 1; k += 2) {
        const xStart = Math.max(0, Math.floor(intersections[k]));
        const xEnd = Math.min(this.w - 1, Math.ceil(intersections[k + 1]));
        for (let x = xStart; x <= xEnd; x++) {
          if (target === 'solid') this.set(x, y, col);
          else this.setOver(x, y, col);
        }
      }
    }
  }

  /**
   * Subtle, overlapping dragon/serpent scale arcs — ZERO polka-dot noise!
   * Only darkens scale creases gently so silhouettes stay sleek & cohesive.
   */
  public serpentScales(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    creaseCol: string,
    subtleHi?: string,
    cellW = 6,
    cellH = 5
  ) {
    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(this.w - 1, Math.ceil(cx + rx));
    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let y = minY; y <= maxY; y++) {
      const row = Math.floor(y / cellH);
      const ryLocal = y % cellH;
      const offsetX = row % 2 === 0 ? 0 : Math.floor(cellW / 2);
      for (let x = minX; x <= maxX; x++) {
        if (!this.get(x, y)) continue;
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 0.92) continue;
        const mx = (x + offsetX) % cellW;
        // Soft U-shaped lower scale crease
        const isCrease =
          (ryLocal === cellH - 1 && mx >= 1 && mx <= cellW - 2) ||
          (ryLocal === cellH - 2 && (mx === 0 || mx === cellW - 1));
        if (isCrease) {
          this.set(x, y, creaseCol);
        } else if (subtleHi && ryLocal === 1 && mx === Math.floor(cellW / 2) && (row + Math.floor(x / cellW)) % 3 === 0) {
          this.set(x, y, subtleHi);
        }
      }
    }
  }

  public flush(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    scale: number,
    outlineColor = PIXEL_OUTLINE
  ) {
    const s = Math.round(scale);

    // 1. Soft aura glow behind sprite
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const g = this.underGlow[y * this.w + x];
        if (g) {
          ctx.fillStyle = g;
          ctx.fillRect(ox + x * s, oy + y * s, s, s);
        }
      }
    }

    // 2. Crisp 4-neighbor outer outline
    ctx.fillStyle = outlineColor;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.data[y * this.w + x] !== null) continue;
        const touch =
          (x > 0 && this.data[y * this.w + x - 1] !== null) ||
          (x < this.w - 1 && this.data[y * this.w + x + 1] !== null) ||
          (y > 0 && this.data[(y - 1) * this.w + x] !== null) ||
          (y < this.h - 1 && this.data[(y + 1) * this.w + x] !== null);
        if (touch) {
          ctx.fillRect(ox + x * s, oy + y * s, s, s);
        }
      }
    }

    // 3. Solid shaded pixel layer
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const col = this.data[y * this.w + x];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(ox + x * s, oy + y * s, s, s);
        }
      }
    }

    // 4. Translucent FX & specular sparkles on top
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const g = this.overGlow[y * this.w + x];
        if (g) {
          ctx.fillStyle = g;
          ctx.fillRect(ox + x * s, oy + y * s, s, s);
        }
      }
    }
  }
}

/**
 * Refined ~32-color Thai fantasy pixel-art palette
 * Warm gold, regal crimson, emerald jade, forest moss, deep indigo-plum, warm ivory
 */
const P = {
  ink: PIXEL_OUTLINE,
  // Light & Skin
  white: '#fff9ed',
  cream: '#f3e3c3',
  paleHi: '#f4f2f8',
  paleMid: '#d5d2e3',
  paleShade: '#a4a3bc',
  paleDeep: '#767794',
  skinHi: '#f5cb9f',
  skinMid: '#d69362',
  skinDark: '#9e5d38',
  skinDeep: '#693920',
  // Bone & Steel
  boneHi: '#ebe4d6',
  boneMid: '#c2b9ae',
  boneShade: '#847e85',
  steelHi: '#94a3b8',
  steelMid: '#475569',
  steelDark: '#262940',
  // Gold & Wood
  goldSpec: '#fff5ba',
  goldHi: '#fbd34d',
  goldMid: '#d98a1c',
  goldShade: '#8c4c0e',
  woodHi: '#b8763e',
  woodMid: '#7d441e',
  woodDark: '#47220f',
  // Crimson & Rose
  roseHi: '#fecdd3',
  roseMid: '#f47292',
  crimsonHi: '#ef4444',
  crimsonMid: '#b91c2c',
  crimsonDark: '#6b1224',
  blood: '#3d0917',
  // Emerald, Jade & Forest Moss
  mintHi: '#99f6e4',
  jadeHi: '#2cbba8',
  jadeMid: '#0e857a',
  jadeDark: '#0a5251',
  jadeDeep: '#063338',
  leafHi: '#5bd177',
  leafMid: '#218c4a',
  leafDark: '#125431',
  leafDeep: '#0a3320',
  // Indigo, Violet & Water
  skyHi: '#bae6fd',
  skyMid: '#38bdf8',
  violetHi: '#c4b5fd',
  violetMid: '#7c3aed',
  plumHi: '#542680',
  plumMid: '#341757',
  plumDark: '#1c0b33',
  navy: '#1a1530',
};

const FRAME_COUNT = 12;

export function registerHighDetailMonsters(scene: Phaser.Scene): void {
  buildMobSheet(scene, 'mob_phi_krasue', 46, 50, drawPhiKrasue);
  buildMobSheet(scene, 'mob_phi_krahang', 56, 54, drawPhiKrahang);
  buildMobSheet(scene, 'mob_phi_pop', 46, 50, drawPhiPop);
  buildMobSheet(scene, 'mob_pret_giant', 54, 76, drawPretGiant);
  buildMobSheet(scene, 'mob_nang_takhian', 50, 58, drawNangTakhian);
  buildMobSheet(scene, 'mob_naga_warrior', 56, 58, drawNagaWarrior);
  buildMobSheet(scene, 'mob_yaksha_boss', 94, 100, drawYakshaBoss);
  buildMobSheet(scene, 'mob_phaya_naga_boss', 112, 94, drawPhayaNagaBoss);
}

function buildMobSheet(
  scene: Phaser.Scene,
  key: string,
  gridW: number,
  gridH: number,
  drawFrame: (b: PixelBuffer, frame: number) => void
) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }

  const S = 2;
  const fw = gridW * S;
  const fh = gridH * S;

  const canvas = document.createElement('canvas');
  canvas.width = fw * FRAME_COUNT;
  canvas.height = fh;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let f = 0; f < FRAME_COUNT; f++) {
    const buf = new PixelBuffer(gridW, gridH);
    drawFrame(buf, f);
    buf.flush(ctx, f * fw, 0, S, P.ink);
  }

  const tex = scene.textures.addCanvas(key, canvas);
  if (tex) {
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    for (let f = 0; f < FRAME_COUNT; f++) {
      tex.add(f, 0, f * fw, 0, fw, fh);
    }
  }

  const animDefs: Array<{ suffix: string; frames: Array<{ f: number; d: number }>; repeat: number }> = [
    { suffix: 'idle', frames: [{ f: 0, d: 390 }, { f: 1, d: 390 }], repeat: -1 },
    { suffix: 'walk', frames: [{ f: 2, d: 135 }, { f: 3, d: 120 }, { f: 4, d: 135 }, { f: 3, d: 120 }], repeat: -1 },
    { suffix: 'windup', frames: [{ f: 5, d: 210 }, { f: 6, d: 210 }], repeat: -1 },
    { suffix: 'attack', frames: [{ f: 7, d: 90 }, { f: 8, d: 170 }, { f: 9, d: 130 }, { f: 0, d: 55 }], repeat: 0 },
    { suffix: 'hit', frames: [{ f: 10, d: 185 }], repeat: 0 },
    { suffix: 'death', frames: [{ f: 11, d: 900 }], repeat: 0 },
  ];

  for (const def of animDefs) {
    const aKey = `${key}_${def.suffix}`;
    if (scene.anims.exists(aKey)) scene.anims.remove(aKey);
    scene.anims.create({
      key: aKey,
      frames: def.frames.map((item) => ({ key, frame: item.f, duration: item.d })),
      repeat: def.repeat,
    });
  }
}

function drawWinceEyes(b: PixelBuffer, lx: number, rx: number, y: number, col = P.ink) {
  b.line(lx - 1.5, y - 1.2, lx + 1.5, y + 0.5, 1, col);
  b.line(lx - 1.5, y + 2.0, lx + 1.5, y + 0.5, 1, col);
  b.line(rx + 1.5, y - 1.2, rx - 1.5, y + 0.5, 1, col);
  b.line(rx + 1.5, y + 2.0, rx - 1.5, y + 0.5, 1, col);
}

function drawAnimeEye(
  b: PixelBuffer,
  cx: number,
  cy: number,
  irisDark: string,
  irisBright: string
) {
  b.ellipse(cx, cy, 2.5, 2.5, P.white);
  b.ellipse(cx - 0.1, cy + 0.2, 1.7, 2.0, irisDark);
  b.ellipse(cx - 0.1, cy + 1.0, 1.2, 0.8, irisBright);
  b.set(cx, cy - 0.1, P.ink);
  b.set(cx + 0.8, cy - 0.9, P.white);
  b.line(cx - 2.6, cy - 1.5, cx + 2.4, cy - 1.9, 1.2, P.ink);
  b.set(cx - 3.0, cy - 0.8, P.ink);
}

function drawWisp(b: PixelBuffer, x: number, y: number, outer: string, inner: string, r = 1.5) {
  b.ellipse(x, y, r + 1.5, r + 1.5, 'rgba(255,255,255,0.12)', 'over');
  b.ellipse(x, y, r, r, outer, 'over');
  b.setOver(x, y, inner);
}

/** Graceful ornate Thai Chada / Rad-Klao crown with gold highlights */
function drawChadaCrown(
  b: PixelBuffer,
  cx: number,
  baseY: number,
  width: number,
  height: number,
  gemCol: string
) {
  b.poly(
    [
      [cx - width * 0.48, baseY + 1],
      [cx + width * 0.48, baseY + 1],
      [cx + width * 0.34, baseY - height * 0.36],
      [cx - width * 0.34, baseY - height * 0.36],
    ],
    P.goldMid
  );
  b.poly(
    [
      [cx - width * 0.3, baseY - height * 0.34],
      [cx + width * 0.3, baseY - height * 0.34],
      [cx + width * 0.15, baseY - height * 0.68],
      [cx - width * 0.15, baseY - height * 0.68],
    ],
    P.goldHi
  );
  b.poly(
    [
      [cx - width * 0.16, baseY - height * 0.65],
      [cx + width * 0.16, baseY - height * 0.65],
      [cx, baseY - height],
    ],
    P.goldSpec
  );
  // Crisp gold highlight left bevel & dark right shadow
  b.line(cx - width * 0.42, baseY, cx, baseY - height + 1, 1.1, P.goldSpec);
  b.line(cx + width * 0.36, baseY - 1, cx + width * 0.1, baseY - height * 0.72, 1.0, P.goldShade);
  // Tiered horizontal rings
  b.line(cx - width * 0.46, baseY + 0.5, cx + width * 0.46, baseY + 0.5, 1.5, P.goldHi);
  b.line(cx - width * 0.32, baseY - height * 0.36, cx + width * 0.32, baseY - height * 0.36, 1.2, P.goldShade);
  // Ornate ear wing tips (กรรเจียกจร)
  b.curve(cx - width * 0.5, baseY + 1, cx - width * 0.72, baseY - 2, cx - width * 0.62, baseY - 7, 2.0, 0.7, P.goldHi);
  b.curve(cx + width * 0.5, baseY + 1, cx + width * 0.72, baseY - 2, cx + width * 0.62, baseY - 7, 2.0, 0.7, P.goldMid);
  // Forehead ruby / jewel
  b.ellipse(cx, baseY - 0.5, Math.max(1.4, width * 0.08), Math.max(1.4, width * 0.08), gemCol);
  b.set(cx - 0.4, baseY - 0.9, P.white);
}

// ── 1. ผีกระสือ (Phi Krasue) — Ethereal Anime Maiden Head + Glowing Spirit Ribbons ──
function drawPhiKrasue(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.softGlow(23, 38, 18, 7, '124,58,237', 0.28);
    // Splayed lush dark hair & fading glowing spirit ribbons beneath tilted face
    b.curve(18, 36, 30, 31, 41, 39, 9.5, 2.2, P.plumDark);
    b.curve(15, 39, 27, 43, 38, 42, 6.2, 1.4, P.plumMid);
    b.curve(18, 41, 25, 46, 33, 45, 2.6, 0.8, P.crimsonMid);
    b.curve(15, 40, 21, 45, 27, 46, 2.0, 0.6, P.jadeMid);
    b.ellipseGrad(17, 36, 7.6, 6.2, P.paleHi, P.paleMid, P.paleShade);
    b.ellipse(15, 33, 7.0, 3.6, P.plumDark);
    b.ellipse(21, 32, 2.0, 2.0, P.roseMid);
    b.set(21, 32, P.goldSpec);
    b.line(12.5, 36.2, 15.6, 36.8, 1.1, P.ink);
    b.line(18.2, 36.8, 21.2, 36.2, 1.1, P.ink);
    b.ellipse(16.8, 39.2, 1.2, 0.6, P.roseHi);
    drawWisp(b, 12, 25, P.jadeHi, P.white, 1.8);
    drawWisp(b, 26, 20, P.roseMid, P.white, 1.6);
    drawWisp(b, 35, 26, P.goldHi, P.white, 1.3);
    return;
  }

  const bob = f === 1 ? -1.8 : f === 2 ? -1 : f === 3 ? 1.2 : f === 4 ? -1.8 : f === 5 ? -2.8 : f === 6 ? -3.6 : f === 8 ? 2 : 0;
  const tx = f === 5 ? 2.5 : f === 6 ? 4 : f === 7 ? -1 : f === 8 ? -2 : f === 9 ? 0 : isHit ? 2.5 : 0;
  const sway = f === 1 ? 2.5 : f === 2 ? 3.5 : f === 4 ? -2 : isWindup ? 3.5 : isAtk ? -3.5 : 0;

  const cx = 24 + tx;
  const cy = 15.5 + bob;

  b.softGlow(cx, cy + 7, 17, 20, isWindup || isAtk ? '244,63,94' : '45,212,191', isAtk ? 0.28 : 0.18);

  // Lush billowing anime hair curtains sweeping organically behind head
  b.curve(cx - 2, cy - 8, cx + 11, cy - 9, cx + 15 + sway * 0.5, cy + 7, 11, 5, P.plumDark);
  b.curve(cx + 3, cy - 4, cx + 13 + sway * 0.4, cy + 8, cx + 15 + sway, cy + 22, 7.8, 1.8, P.plumDark);
  b.curve(cx + 1, cy - 2, cx + 9 + sway * 0.5, cy + 10, cx + 11 + sway, cy + 24, 5.4, 1.0, P.plumMid);
  b.curve(cx - 8, cy - 2, cx - 12 + sway * 0.2, cy + 7, cx - 9 + sway * 0.5, cy + 19, 5.2, 1.2, P.plumDark);
  b.curve(cx - 4, cy - 5, cx + 8, cy - 6, cx + 12 + sway * 0.3, cy + 5, 3.0, 1.4, P.plumHi);

  // Sinuous undulating spirit organs & glowing tendrils (organic S-curves, not straight sticks!)
  const wv = sway * 0.65;
  // Left jade-teal tendril curving outward then inward
  b.curve(cx - 2.5, cy + 11, cx - 10 + wv, cy + 16, cx - 4 - wv * 0.5, cy + 22, 2.8, 1.6, P.jadeDark);
  b.curve(cx - 4 - wv * 0.5, cy + 22, cx + 2 - wv, cy + 26, cx - 6 + wv, cy + 31, 1.8, 0.5, P.jadeHi);
  b.curve(cx - 2.5, cy + 11, cx - 8.5 + wv, cy + 16, cx - 4 - wv * 0.5, cy + 22, 1.2, 0.7, P.mintHi);
  // Center crimson heart-ribbon undulating softly
  b.curve(cx + 0.5, cy + 12, cx + 7 - wv * 0.6, cy + 17, cx - 2 + wv * 0.5, cy + 24, 3.6, 2.0, P.crimsonDark);
  b.curve(cx - 2 + wv * 0.5, cy + 24, cx - 6 + wv, cy + 28, cx + 2 - wv * 0.4, cy + 32, 2.0, 0.5, P.crimsonHi);
  b.curve(cx + 0.5, cy + 12, cx + 5.5 - wv * 0.6, cy + 17, cx - 1 + wv * 0.5, cy + 23, 1.6, 0.7, P.roseHi);
  // Right shorter curling spirit ribbon
  b.curve(cx + 3.5, cy + 10, cx + 10 + wv * 0.5, cy + 16, cx + 6 + wv, cy + 25, 2.6, 0.6, P.jadeMid);
  b.curve(cx + 3.5, cy + 10, cx + 8 + wv * 0.5, cy + 15, cx + 5.5 + wv, cy + 23, 1.1, 0.4, P.mintHi);

  // Pulsing luminous heart & ethereal neck core
  b.ellipseGrad(cx - 0.5, cy + 10.5, 4.8, 3.8, P.roseHi, P.crimsonHi, P.crimsonDark);
  b.ellipseGrad(cx + 3.2, cy + 12.2, 2.8, 2.2, P.mintHi, P.jadeHi, P.jadeDark);
  b.ellipse(cx - 1.2, cy + 10.0, 1.8, 1.3, P.white, 'over');

  // Round soft anime maiden face with clean clean lighting
  b.ellipseGrad(cx - 0.5, cy + 0.8, 8.4, 7.6, P.white, P.paleHi, P.paleMid, -0.3, -0.35);
  b.poly([[cx - 6.2, cy + 4.0], [cx + 5.2, cy + 4.0], [cx - 0.5, cy + 9.0]], P.paleHi);
  b.line(cx - 4.8, cy + 5.5, cx - 0.5, cy + 8.8, 1, P.paleShade);

  // Rounded hair dome + glossy curved anime sheen
  b.ellipseGrad(cx, cy - 4.8, 9.8, 5.8, P.plumHi, P.plumMid, P.plumDark, -0.25, -0.5);
  b.curve(cx - 6.5, cy - 6.5, cx, cy - 8.8, cx + 6.5, cy - 6.0, 1.8, 1.2, P.violetMid);
  b.curve(cx - 3.5, cy - 7.6, cx + 0.5, cy - 8.4, cx + 4.0, cy - 7.2, 1.0, 0.8, P.violetHi);
  // Crisp delicate bangs sitting HIGH so expressive eyes are always clearly readable!
  b.poly([[cx - 8.6, cy - 5], [cx - 5.4, cy - 5], [cx - 7.0, cy + 0.4]], P.plumDark);
  b.poly([[cx - 4.6, cy - 5.5], [cx - 1.8, cy - 5.5], [cx - 3.2, cy - 2.4]], P.plumMid);
  b.poly([[cx + 0.8, cy - 5.5], [cx + 3.6, cy - 5.5], [cx + 2.2, cy - 2.4]], P.plumMid);
  b.poly([[cx + 4.6, cy - 5], [cx + 8.6, cy - 4], [cx + 7.4, cy + 1.5]], P.plumDark);
  // Gold floral Thai hairpin (ปิ่นทองดอกไม้)
  b.line(cx + 5, cy - 7, cx + 11, cy - 11, 1.2, P.goldHi);
  b.ellipse(cx + 5.8, cy - 6.2, 2.3, 2.3, P.roseMid);
  b.set(cx + 5.8, cy - 6.2, P.goldSpec);

  // Expressive luminous haunted eyes!
  if (isHit) {
    drawWinceEyes(b, cx - 4.0, cx + 3.0, cy + 1.2);
  } else {
    drawAnimeEye(b, cx - 4.0, cy + 1.0, isWindup || isAtk ? P.crimsonHi : P.crimsonMid, isWindup || isAtk ? P.goldHi : P.roseHi);
    drawAnimeEye(b, cx + 3.0, cy + 1.0, isWindup || isAtk ? P.crimsonHi : P.crimsonMid, isWindup || isAtk ? P.goldHi : P.roseHi);
  }
  b.ellipse(cx - 5.8, cy + 4.0, 1.3, 0.7, P.roseHi);
  b.ellipse(cx + 4.8, cy + 4.0, 1.3, 0.7, P.roseHi);

  // Fangs / Spirit Fireball teardrop stream!
  if (isWindup) {
    b.ellipse(cx - 0.5, cy + 5.6, 2.8, 2.0, P.blood);
    b.set(cx - 1.9, cy + 4.4, P.white);
    b.set(cx + 0.9, cy + 4.4, P.white);
    const r = f === 6 ? 4.4 : 3.0;
    b.softGlow(cx - 11.5, cy + 4.0, r + 3.5, r + 3.5, '251,191,36', 0.42, 'over');
    b.ellipse(cx - 11.5, cy + 4.0, r, r, P.crimsonHi, 'over');
    b.ellipse(cx - 11.5, cy + 4.0, r * 0.58, r * 0.58, P.goldSpec, 'over');
    b.set(cx - 11.5, cy + 4.0, P.white);
  } else if (isAtk) {
    b.ellipse(cx - 0.5, cy + 5.6, 3.2, 2.4, P.blood);
    b.set(cx - 2.3, cy + 4.2, P.white);
    b.set(cx + 1.3, cy + 4.2, P.white);
    if (f !== 9) {
      const fx = f === 7 ? 10 : 7;
      b.softGlow(fx + 3, cy + 3.5, 8.5, 6.5, '244,63,94', 0.36, 'over');
      b.curve(cx - 4, cy + 5, fx + 9, cy + 2, fx, cy + 3.5, 4.2, 5.2, P.crimsonHi, 'over');
      b.curve(cx - 4, cy + 5, fx + 8, cy + 2.5, fx + 1, cy + 3.5, 2.2, 3.2, P.goldHi, 'over');
      b.ellipse(fx + 1, cy + 3.5, 2.0, 2.0, P.white, 'over');
      drawWisp(b, fx - 2, cy - 2, P.goldHi, P.white, 1.3);
    } else {
      drawWisp(b, 7, cy + 1, P.crimsonHi, P.goldHi, 2.0);
      drawWisp(b, 10, cy + 7, P.jadeHi, P.white, 1.5);
    }
  } else {
    b.line(cx - 2.0, cy + 5.4, cx + 1.0, cy + 5.4, 1.0, P.crimsonDark);
    b.set(cx - 1.8, cy + 5.6, P.white);
    b.set(cx + 0.8, cy + 5.6, P.white);
  }

  const fy = Math.sin(f * 1.1) * 2.5;
  drawWisp(b, 5, 22 + fy, P.jadeHi, P.white, 1.6);
  drawWisp(b, 41, 26 - fy, P.roseMid, P.white, 1.4);
}

// ── 2. ผีกระหัง (Phi Krahang) — Winged Bamboo Basket Spirit w/ Carved Rice Pestle ──
function drawWinnowBasket(b: PixelBuffer, cx: number, cy: number, rx: number, ry: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  const ca = Math.cos(rad);
  const sa = Math.sin(rad);
  const minX = Math.floor(cx - rx - ry - 2);
  const maxX = Math.ceil(cx + rx + ry + 2);
  const minY = Math.floor(cy - rx - ry - 2);
  const maxY = Math.ceil(cy + rx + ry + 2);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const lx = dx * ca + dy * sa;
      const ly = -dx * sa + dy * ca;
      const d = (lx / rx) * (lx / rx) + (ly / ry) * (ly / ry);
      if (d <= 1.0) {
        if (d >= 0.77) {
          b.set(x, y, ly < 0 ? P.goldHi : P.woodMid);
        } else {
          // Warm diagonal woven bamboo texture
          const u = Math.floor((lx + 40) / 2.5);
          const v = Math.floor((ly + 40) / 2.5);
          b.set(x, y, (u + v) % 2 === 0 ? P.goldMid : P.woodHi);
          if ((u % 2 === 0 && v % 2 === 1) && Math.floor(ly + 40) % 3 === 0) {
            b.set(x, y, P.woodDark);
          }
        }
      }
    }
  }
}

function drawPhiKrahang(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.ellipse(28, 46, 22, 5.5, 'rgba(44,21,64,0.34)', 'under');
    drawWinnowBasket(b, 13, 39, 10, 7.5, -18);
    drawWinnowBasket(b, 43, 40, 8.5, 6.2, 22);
    b.poly([[20, 35], [34, 34], [38, 43], [19, 43]], P.crimsonDark);
    b.ellipseGrad(28, 34, 8, 5.5, P.skinMid, P.skinDark, P.skinDeep);
    b.ellipseGrad(35, 31, 6, 5.5, P.skinDark, P.skinDeep, P.navy);
    b.line(31, 30, 34, 30, 1.2, P.ink);
    b.taperedLine(20, 44, 48, 46, 3.2, 4.4, P.woodMid);
    return;
  }

  const hover = f === 1 ? -2 : f === 2 ? -3.5 : f === 3 ? 0 : f === 4 ? -3 : f === 5 ? -4.5 : f === 6 ? -5.5 : f === 8 ? 2 : 0;
  const lx = f === 5 ? 3 : f === 6 ? 4 : f === 7 ? -2 : f === 8 ? -4.5 : f === 9 ? -1.5 : isHit ? 4 : 0;
  const wingAng = f === 1 ? -14 : f === 2 ? -34 : f === 3 ? 6 : f === 4 ? 26 : f === 5 ? -36 : f === 6 ? -46 : f === 7 ? -10 : f === 8 ? 26 : f === 9 ? 34 : -6;
  const wingY = f === 1 ? -1 : f === 2 ? -4 : f === 4 ? 3 : f === 5 ? -5 : f === 6 ? -7 : f === 8 ? 4 : 0;

  const cx = 29 + lx;
  const cy = 24 + hover;

  b.ellipse(29, 49, 14, 3.5, 'rgba(44,21,64,0.38)', 'under');

  // Dual large curved winnowing basket wings (กระด้ง)
  drawWinnowBasket(b, cx - 16, cy - 3 + wingY, 10.6, 8.2, -25 + wingAng);
  drawWinnowBasket(b, cx + 15, cy - 3 + wingY, 11.4, 8.8, 25 - wingAng);

  // Muscular bent legs & dynamic Chong Kraben wrap (โจงกระเบนแดงเข้ม!)
  const lKick = f === 2 ? -3 : f === 4 ? 3 : isAtk ? 4 : 0;
  b.curve(cx - 5, cy + 10, cx - 8 + lKick, cy + 16, cx - 6 + lKick, cy + 21, 4.8, 3.0, P.skinDark);
  b.curve(cx + 4, cy + 9, cx + 8 - lKick, cy + 15, cx + 9 - lKick, cy + 20, 4.8, 3.0, P.skinMid);
  b.poly([[cx - 10, cy + 4], [cx + 10, cy + 4], [cx + 12, cy + 14], [cx + 3, cy + 12], [cx, cy + 15], [cx - 11, cy + 12]], P.crimsonDark);
  b.line(cx - 9, cy + 5, cx + 9, cy + 5, 2.0, P.goldHi);
  b.curve(cx + 7, cy + 6, cx + 13, cy + 10, cx + 15, cy + 17, 2.8, 0.8, P.crimsonMid);

  // Sculpted muscular chest & sacred Yant stripes!
  b.poly([[cx - 9.5, cy - 5.5], [cx + 9.5, cy - 5.5], [cx + 7, cy + 5], [cx - 7, cy + 5]], P.skinMid);
  b.ellipseGrad(cx - 3.5, cy - 1.5, 4.8, 3.8, P.skinHi, P.skinMid, P.skinDark);
  b.ellipseGrad(cx + 3.5, cy - 1.5, 4.8, 3.8, P.skinHi, P.skinMid, P.skinDark);
  // Diagonal white/gold sacred Sai Sin cord & red chest Yant
  b.line(cx - 6, cy - 5, cx + 5.5, cy + 4, 1.3, P.goldSpec);
  b.line(cx - 1, cy - 2, cx - 1, cy + 3, 1.0, P.crimsonDark);
  b.line(cx - 3, cy, cx + 1, cy, 1.0, P.crimsonDark);

  // Wild spiky hair + sculpted tanned head + red bandana ribbons!
  b.ellipse(cx + 0.5, cy - 12.2, 8.6, 7.2, P.navy);
  b.poly([[cx - 7, cy - 15], [cx - 4, cy - 22], [cx - 1, cy - 16]], P.navy);
  b.poly([[cx - 2, cy - 16], [cx + 2, cy - 23], [cx + 5, cy - 15]], P.plumDark);
  b.poly([[cx + 3, cy - 15], [cx + 8, cy - 21], [cx + 9, cy - 13]], P.plumMid);
  b.ellipseGrad(cx - 0.5, cy - 10.2, 7.0, 6.2, P.skinHi, P.skinMid, P.skinDark);
  // Crimson headband with dynamic streaming tails
  b.line(cx - 7.5, cy - 13.5, cx + 7.5, cy - 12.8, 2.2, P.crimsonHi);
  b.curve(cx + 7, cy - 12.8, cx + 14, cy - 14 + wingY * 0.3, cx + 19, cy - 10 + wingY * 0.4, 2.5, 0.8, P.crimsonMid);
  b.curve(cx + 7, cy - 12, cx + 12, cy - 8 + wingY * 0.2, cx + 15, cy - 4 + wingY * 0.3, 2.0, 0.6, P.crimsonDark);

  if (isHit) {
    drawWinceEyes(b, cx - 3.6, cx + 2.6, cy - 9.8);
  } else {
    b.ellipse(cx - 3.4, cy - 10.0, 2.1, 1.7, P.ink);
    b.set(cx - 3.5, cy - 10.0, isWindup ? P.crimsonHi : P.goldHi);
    b.ellipse(cx + 2.3, cy - 10.0, 2.1, 1.7, P.ink);
    b.set(cx + 2.2, cy - 10.0, isWindup ? P.crimsonHi : P.goldHi);
    b.line(cx - 5.4, cy - 12.0, cx - 1.5, cy - 11.0, 1.1, P.ink);
    b.line(cx + 4.4, cy - 12.0, cx + 0.5, cy - 11.0, 1.1, P.ink);
  }
  b.ellipse(cx - 0.5, cy - 6.3, 3.2, 1.4, P.blood);
  b.set(cx - 2.6, cy - 6.9, P.white);
  b.set(cx + 1.6, cy - 6.9, P.white);

  // Muscular shoulder + bold carved wooden Rice Pestle (สากกะเบือ!)
  if (isWindup) {
    b.curve(cx + 8, cy - 4, cx + 14, cy - 10, cx + 14, cy - 16, 4.4, 3.4, P.skinHi);
    b.taperedLine(cx + 13, cy - 10, cx + 19, cy - 26, 3.2, 5.8, P.woodMid);
    b.line(cx + 14, cy - 13, cx + 18, cy - 25, 1.4, P.goldHi);
    b.softGlow(cx + 19, cy - 24, 6.5, 6.5, '253,224,71', 0.45, 'over');
  } else if (f === 7) {
    b.curve(cx - 4, cy - 4, cx - 11, cy - 9, cx - 13, cy - 11, 4.2, 3.2, P.skinHi);
    b.taperedLine(cx - 5, cy - 7, cx - 25, cy - 15, 3.4, 6.0, P.woodMid);
    b.line(cx - 8, cy - 8, cx - 23, cy - 15, 1.3, P.goldSpec);
    b.curve(cx - 20, cy - 21, cx - 26, cy - 13, cx - 22, cy - 4, 2.4, 0.9, P.goldHi, 'over');
  } else if (f === 8) {
    b.curve(cx - 4, cy - 2, cx - 12, cy, cx - 15, cy + 1, 4.4, 3.4, P.skinHi);
    b.taperedLine(cx - 6, cy + 1, cx - 27, cy - 1, 3.4, 6.2, P.woodMid);
    b.line(cx - 8, cy, cx - 25, cy - 1.5, 1.5, P.woodHi);
    b.curve(cx - 21, cy - 14, cx - 29, cy - 1, cx - 21, cy + 12, 3.2, 1.0, P.goldHi, 'over');
    b.curve(cx - 18, cy - 10, cx - 25, cy - 1, cx - 18, cy + 8, 1.8, 0.6, P.white, 'over');
  } else if (f === 9) {
    b.taperedLine(cx - 4, cy + 3, cx - 23, cy + 11, 3.2, 5.2, P.woodDark);
  } else {
    // Held clearly angled across chest/front with bold gold ring tip so silhouette pops off the basket!
    b.taperedLine(cx - 2, cy + 4, cx - 21, cy - 8, 3.6, 6.2, P.woodDark);
    b.taperedLine(cx - 3, cy + 3, cx - 20, cy - 9, 2.8, 5.2, P.woodMid);
    b.line(cx - 5, cy + 2, cx - 18, cy - 8, 1.4, P.woodHi);
    b.line(cx - 16, cy - 7, cx - 20, cy - 3.5, 1.6, P.goldSpec); // carved brass band
    b.ellipse(cx - 6, cy + 1, 3.4, 3.0, P.skinHi);
  }
}

// ── 3. ผีปอบลุ่มน้ำ (Phi Pop) — Menacing Prowling Thai Ghoul w/ Curved Claws ──
function drawPhiPop(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.ellipse(23, 44, 19, 5, 'rgba(44,21,64,0.45)', 'under');
    // Slumped ghoul with tattered cloak, wild hair draped, and outstretched claw arm
    b.curve(22, 34, 32, 33, 39, 41, 7.2, 2.2, P.plumDark);
    b.poly([[14, 37], [34, 35], [39, 44], [12, 44]], P.steelDark);
    b.curve(26, 36, 32, 39, 37, 42, 2.2, 0.8, P.crimsonMid);
    b.ellipseGrad(17, 35, 6.2, 5.0, P.paleMid, P.paleShade, P.paleDeep);
    b.curve(15, 31, 21, 30, 26, 35, 3.2, 1.2, P.navy);
    b.line(13, 35, 16, 35.5, 1.0, P.ink);
    b.curve(14, 38, 9, 41, 6, 43, 2.6, 1.6, P.paleMid);
    b.line(6, 43, 3, 44, 0.9, P.white);
    b.line(6, 43, 4, 46, 0.9, P.white);
    drawWisp(b, 14, 27, P.crimsonMid, P.roseHi, 1.4);
    drawWisp(b, 29, 28, P.violetMid, P.white, 1.2);
    return;
  }

  const bob = f === 1 ? 1.2 : f === 2 ? -1 : f === 3 ? 1 : f === 4 ? -1 : f === 5 ? 2 : f === 6 ? 3 : f === 8 ? 1.5 : 0;
  const lx = f === 5 ? 3 : f === 6 ? 4 : f === 7 ? -2.5 : f === 8 ? -4.5 : f === 9 ? -1.5 : isHit ? 4 : 0;
  const step = f === 2 ? -3.5 : f === 4 ? 3.5 : 0;
  const cx = 24 + lx;
  const cy = 24 + bob;

  b.ellipse(24, 46, 14, 3.6, 'rgba(44,21,64,0.45)', 'under');
  b.softGlow(cx, cy, 15, 16, isWindup || isAtk ? '220,38,38' : '76,29,149', 0.16);

  // Gaunt prowling bent legs
  b.curve(cx - 5, cy + 10, cx - 8 + step, cy + 15, cx - 7 + step, cy + 21, 3.6, 2.0, P.paleShade);
  b.curve(cx + 4, cy + 10, cx + 6 - step, cy + 15, cx + 9 - step, cy + 21, 3.6, 2.0, P.paleDeep);

  // Shredded asymmetric shadow cloak & deep-crimson sash billowing behind
  b.poly([[cx - 9, cy + 1], [cx + 10, cy - 2], [cx + 15, cy + 13], [cx + 8, cy + 10], [cx + 2, cy + 16], [cx - 4, cy + 11], [cx - 11, cy + 15]], P.steelDark);
  b.poly([[cx - 8, cy + 1], [cx + 4, cy], [cx + 2, cy + 12], [cx - 8, cy + 11]], P.steelMid);
  b.curve(cx + 6, cy + 4, cx + 14, cy + 8, cx + 16, cy + 17, 2.6, 0.7, P.crimsonMid);

  // Hunched gaunt torso with ribcage shadows
  b.ellipseGrad(cx - 1, cy - 1, 7.6, 6.2, P.paleMid, P.paleShade, P.paleDeep);
  b.line(cx - 5.5, cy - 2.5, cx + 1.5, cy - 2.0, 0.9, P.paleDeep);
  b.line(cx - 5.0, cy + 0.2, cx + 1.5, cy + 0.6, 0.9, P.paleDeep);

  // Sweeping jagged dark ghoul hair cascading BACKWARD & DOWNWARD (no bunny ears!)
  b.curve(cx - 2, cy - 15, cx + 8, cy - 18, cx + 16, cy - 9, 7.4, 3.0, P.navy);
  b.curve(cx + 3, cy - 14, cx + 14, cy - 8, cx + 17, cy + 3, 6.4, 1.4, P.plumDark);
  b.curve(cx + 1, cy - 12, cx + 10, cy - 5, cx + 12, cy + 6, 4.0, 0.9, P.plumMid);
  b.ellipse(cx - 0.5, cy - 11.5, 8.2, 6.2, P.navy);
  // Subtle wild wispy forehead tufts sweeping backward
  b.curve(cx - 6, cy - 14, cx - 1, cy - 19, cx + 6, cy - 17, 2.2, 0.8, P.plumMid);
  b.curve(cx - 8, cy - 11, cx - 12, cy - 8, cx - 10, cy - 2, 2.0, 0.7, P.navy);

  // Sharp skull-cheeked prowling ghoul face
  b.ellipseGrad(cx - 2.2, cy - 9.0, 6.2, 5.2, P.paleHi, P.paleMid, P.paleShade);
  b.poly([[cx - 6.8, cy - 7.5], [cx + 2.6, cy - 7.5], [cx - 2.4, cy - 2.8]], P.paleMid);
  // Jagged dark brow fringe
  b.poly([[cx - 8, cy - 12], [cx - 3.5, cy - 13], [cx - 6, cy - 8.5]], P.navy);
  b.poly([[cx - 0.5, cy - 13], [cx + 4.5, cy - 12], [cx + 2.2, cy - 8.0]], P.navy);

  if (isHit) {
    drawWinceEyes(b, cx - 5, cx + 1, cy - 9.2);
  } else {
    b.ellipse(cx - 4.8, cy - 9.5, 2.3, 1.8, P.ink);
    b.line(cx - 6.0, cy - 9.6, cx - 3.6, cy - 9.6, 1.1, isWindup ? P.crimsonHi : P.goldHi);
    b.ellipse(cx + 0.6, cy - 9.5, 2.3, 1.8, P.ink);
    b.line(cx - 0.6, cy - 9.6, cx + 1.8, cy - 9.6, 1.1, isWindup ? P.crimsonHi : P.goldHi);
  }
  // Wide menacing fanged snarl
  b.curve(cx - 5.8, cy - 5.2, cx - 2.0, cy - 3.3, cx + 1.8, cy - 5.4, 2.1, 1.4, P.blood);
  b.set(cx - 4.2, cy - 5.7, P.white);
  b.set(cx - 1.8, cy - 5.1, P.white);
  b.set(cx + 0.8, cy - 5.7, P.white);

  // Articulated razor-clawed arms!
  if (isWindup) {
    b.curve(cx + 4, cy - 2, cx + 12, cy - 9, cx + 13, cy - 17, 3.8, 2.4, P.paleMid);
    b.curve(cx + 11, cy - 17, cx + 9, cy - 20, cx + 7, cy - 22, 1.2, 0.5, P.goldHi);
    b.curve(cx + 13, cy - 17, cx + 13, cy - 20, cx + 13, cy - 23, 1.2, 0.5, P.goldHi);
    b.curve(cx + 15, cy - 16, cx + 17, cy - 19, cx + 18, cy - 21, 1.2, 0.5, P.goldHi);
  } else if (f === 7 || f === 8) {
    const reach = f === 8 ? 2 : 6;
    b.curve(cx - 2, cy - 1, cx - 10, cy - 3, reach + 4, cy - 1, 3.6, 2.4, P.paleHi);
    b.curve(reach + 10, cy - 13, reach + 1, cy - 2, reach + 6, cy + 10, 2.8, 0.8, P.crimsonHi, 'over');
    b.curve(reach + 14, cy - 10, reach + 5, cy - 1, reach + 10, cy + 11, 2.0, 0.6, P.roseHi, 'over');
    b.curve(reach + 17, cy - 7, reach + 9, cy + 1, reach + 13, cy + 11, 1.2, 0.5, P.white, 'over');
  } else {
    b.curve(cx - 5, cy - 1, cx - 11, cy + 5, cx - 13, cy + 12, 3.2, 2.0, P.paleHi);
    b.curve(cx - 13, cy + 12, cx - 16, cy + 15, cx - 15, cy + 18, 1.1, 0.6, P.white);
    b.curve(cx - 11, cy + 12, cx - 12, cy + 16, cx - 11, cy + 19, 1.1, 0.6, P.white);
    b.curve(cx + 5, cy, cx + 10, cy + 6, cx + 11, cy + 12, 2.8, 1.8, P.paleShade);
    b.curve(cx + 11, cy + 12, cx + 13, cy + 15, cx + 12, cy + 18, 1.0, 0.5, P.paleHi);
  }
}

// ── 4. เปรตวัดร้าง (Pret Giant) — Towering Haunted Monk-Ghost w/ Sculpted Giant Palms ──
function drawPretGiant(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.softGlow(27, 67, 24, 6, '124,58,237', 0.28);
    b.curve(10, 62, 27, 55, 44, 62, 6, 4, P.boneShade);
    b.poly([[24, 54], [43, 56], [44, 66], [26, 65]], P.crimsonDark);
    b.ellipseGrad(16, 56, 7.2, 6.2, P.boneHi, P.boneMid, P.boneShade);
    b.set(13, 56, P.ink);
    b.set(19, 56, P.ink);
    drawWisp(b, 22, 46, P.violetMid, P.white, 1.8);
    drawWisp(b, 35, 49, P.roseMid, P.white, 1.4);
    return;
  }

  const bob = f === 1 ? -1.5 : f === 2 ? -2.2 : f === 3 ? 0 : f === 4 ? -2 : f === 5 ? -2.8 : f === 6 ? -4 : f === 8 ? 3.5 : 0;
  const lx = f === 5 ? 2.5 : f === 6 ? 4 : f === 7 ? -2 : f === 8 ? -4.5 : f === 9 ? -1.5 : isHit ? 3.5 : 0;
  const legSwing = f === 2 ? -4 : f === 4 ? 4 : 0;

  const cx = 27 + lx;
  const hy = 15 + bob;

  b.ellipse(27, 71, 18, 4.5, 'rgba(44,21,64,0.45)', 'under');
  b.softGlow(cx, 66, 20, 7, '124,58,237', 0.2);

  // Slightly bent haunting skeletal legs with distinct knees
  b.curve(cx - 4, 44 + bob, cx - 8 + legSwing, 56 + bob, cx - 5 + legSwing, 69, 3.8, 2.4, P.boneMid);
  b.ellipse(cx - 6.5 + legSwing, 56 + bob, 2.6, 2.2, P.boneHi);
  b.curve(cx + 4, 44 + bob, cx + 8 - legSwing, 56 + bob, cx + 6 - legSwing, 69, 3.8, 2.4, P.boneShade);
  b.ellipse(cx + 6.5 - legSwing, 56 + bob, 2.5, 2.1, P.boneMid);

  // Shredded ancient saffron-crimson monk loincloth
  b.poly([[cx - 9, 40 + bob], [cx + 9, 40 + bob], [cx + 12, 55 + bob], [cx + 6, 51 + bob], [cx + 2, 58 + bob], [cx - 3, 52 + bob], [cx - 7, 56 + bob], [cx - 11, 51 + bob]], P.crimsonDark);
  b.line(cx - 8, 41 + bob, cx + 8, 41 + bob, 2.2, P.goldShade);
  b.line(cx - 6, 44 + bob, cx + 8, 46 + bob, 1.4, P.crimsonMid);

  // Gaunt slightly arched ribbed torso
  b.ellipseGrad(cx, 32 + bob, 7.6, 10.6, P.boneHi, P.boneMid, P.boneShade);
  // Clavicles & recessed rib arcs
  b.line(cx - 6, 23 + bob, cx + 6, 23 + bob, 1.3, P.boneHi);
  for (let ry = 26; ry <= 36; ry += 3) {
    b.curve(cx - 5.2, ry + bob, cx, ry + 1.4 + bob, cx + 5.2, ry + bob, 1.1, 1.1, P.steelMid);
  }
  b.line(cx, 24 + bob, cx, 38 + bob, 1.0, P.boneShade);

  // Hollow-cheeked sorrowful skull + wispy flowing hair strands
  b.ellipseGrad(cx - 0.5, hy, 7.0, 9.0, P.white, P.boneHi, P.boneMid);
  b.curve(cx - 6, hy - 6, cx + 1, hy - 11, cx + 7, hy - 5, 3.8, 2.2, P.navy);
  b.curve(cx + 5, hy - 4, cx + 11, hy + 5, cx + 10, hy + 15, 2.6, 0.7, P.navy);
  b.curve(cx - 6, hy - 4, cx - 10, hy + 4, cx - 8, hy + 11, 2.0, 0.6, P.plumDark);

  // Eerie hollow crimson-lit eye sockets (narrower brow slant so they never look like sunglasses!)
  if (isHit) {
    drawWinceEyes(b, cx - 3.5, cx + 2.5, hy + 0.5);
  } else {
    b.ellipse(cx - 3.2, hy, 2.0, 2.3, P.ink);
    b.ellipse(cx - 3.2, hy + 0.4, 0.9, 1.0, isWindup ? P.goldHi : P.crimsonHi);
    b.ellipse(cx + 2.3, hy, 2.0, 2.3, P.ink);
    b.ellipse(cx + 2.3, hy + 0.4, 0.9, 1.0, isWindup ? P.goldHi : P.crimsonHi);
    b.line(cx - 5.2, hy - 2.3, cx - 1.5, hy - 1.3, 1.0, P.boneShade);
    b.line(cx + 4.3, hy - 2.3, cx + 0.6, hy - 1.3, 1.0, P.boneShade);
  }
  b.line(cx - 4.6, hy + 3.2, cx - 2.6, hy + 4.4, 1, P.boneShade);
  b.line(cx + 3.6, hy + 3.2, cx + 1.6, hy + 4.4, 1, P.boneShade);
  b.set(cx - 0.4, hy + 5.2, P.ink);

  // Sculpted anatomically clear GIANT PALMS (ฝ่ามือใหญ่เท่าใบตาล!) — gently cupped fingers + knuckle shading
  const drawGiantPalm = (px: number, py: number, scale = 1, glow?: string) => {
    b.ellipseGrad(px, py, 4.9 * scale, 4.8 * scale, P.white, P.boneHi, P.boneShade);
    // Thumb angled smoothly inward
    b.curve(px - 3.6 * scale, py + 0.4 * scale, px - 6.4 * scale, py - 0.6 * scale, px - 6.8 * scale, py - 3.8 * scale, 2.2 * scale, 1.2 * scale, P.boneHi);
    // 4 gently curled tapered fingers with dark shadows separating them
    const fOffsets = [-3.0, -1.0, 1.2, 3.2];
    fOffsets.forEach((fo, idx) => {
      const fx = px + fo * scale;
      const len = (idx === 1 || idx === 2 ? 6.8 : 5.8) * scale;
      const curl = (idx < 2 ? 0.9 : -0.4) * scale;
      b.curve(fx, py + 2.4 * scale, fx + fo * 0.2 * scale, py + 2.4 * scale + len * 0.55, fx + fo * 0.28 * scale + curl, py + 2.4 * scale + len, 1.9 * scale, 1.0 * scale, idx === 3 ? P.boneMid : P.boneHi);
      if (idx < 3) {
        b.line(fx + 1.05 * scale, py + 2.6 * scale, fx + 1.05 * scale + fo * 0.14 * scale, py + 2.4 * scale + len * 0.78, 0.9, P.boneShade);
      }
    });
    // Knuckle bar + palm life-line crease
    b.line(px - 3.6 * scale, py + 2.6 * scale, px + 3.6 * scale, py + 2.6 * scale, 0.9, P.boneShade);
    b.curve(px - 2.4 * scale, py - 0.6 * scale, px, py + 1.0 * scale, px + 2.4 * scale, py - 0.8 * scale, 0.9, 0.9, P.boneShade);
    if (glow) b.softGlow(px, py + 2, 9 * scale, 9 * scale, glow, 0.3, 'over');
  };

  if (isWindup) {
    b.curve(cx + 6, 25 + bob, cx + 14, 18 + bob, cx + 14, 11, 3.8, 3.0, P.boneMid);
    drawGiantPalm(cx + 12, 9, 1.05, '192,132,252');
    b.curve(cx - 6, 26 + bob, cx - 13, 35 + bob, cx - 14, 44 + bob, 3.4, 2.6, P.boneShade);
    drawGiantPalm(cx - 14, 45 + bob, 0.88);
  } else if (f === 7) {
    b.curve(cx - 4, 25 + bob, cx - 12, 20, cx - 17, 23, 3.8, 3.0, P.boneHi);
    drawGiantPalm(cx - 18, 25, 1.05, '192,132,252');
  } else if (f === 8) {
    b.curve(cx - 3, 28 + bob, cx - 12, 42, cx - 16, 61, 4.0, 3.2, P.boneHi);
    drawGiantPalm(cx - 16, 61, 1.15);
    b.softGlow(12, 69, 18, 5, '139,92,246', 0.55, 'over');
    b.ellipse(12, 69, 9, 2.2, P.white, 'over');
  } else if (f === 9) {
    b.curve(cx - 4, 28 + bob, cx - 11, 40, cx - 14, 52, 3.6, 2.8, P.boneShade);
    drawGiantPalm(cx - 14, 52, 0.96);
  } else {
    const pSway = f === 2 ? -2.8 : f === 4 ? 2.8 : 0;
    b.curve(cx - 6, 25 + bob, cx - 14, 37 + bob + pSway, cx - 15, 47 + bob + pSway, 3.4, 2.6, P.boneHi);
    drawGiantPalm(cx - 15, 49 + bob + pSway, 0.92);
    b.curve(cx + 6, 25 + bob, cx + 14, 37 + bob - pSway, cx + 15, 47 + bob - pSway, 3.4, 2.6, P.boneShade);
    drawGiantPalm(cx + 15, 49 + bob - pSway, 0.92);
  }
}

// ── 5. นางตะเคียน (Nang Takhian) — Graceful Thai Forest Spirit Maiden ──
function drawNangTakhian(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.softGlow(25, 50, 22, 7, '33,140,74', 0.3);
    // Flowing emerald Pha-Thung silk draped gracefully across ground + fallen crown & hair
    b.curve(16, 46, 30, 41, 43, 49, 8.5, 4.2, P.jadeDark);
    b.poly([[17, 45], [38, 43], [42, 52], [15, 52]], P.jadeMid);
    b.line(18, 46, 39, 46, 2.0, P.goldHi);
    b.rect(36, 44, 5.2, 7.6, P.goldMid);
    b.curve(13, 43, 21, 38, 30, 45, 5.6, 1.8, P.navy);
    b.ellipseGrad(17, 43, 6.8, 5.6, P.paleHi, P.paleMid, P.paleShade);
    b.ellipse(15.5, 40.5, 6.5, 3.0, P.navy);
    b.line(12.8, 43.2, 15.6, 43.6, 1.0, P.ink);
    b.line(18.0, 43.6, 20.8, 43.2, 1.0, P.ink);
    b.ellipse(16.8, 45.8, 1.2, 0.6, P.roseHi);
    drawChadaCrown(b, 8, 49, 7.5, 6.2, P.leafHi);
    drawWisp(b, 28, 35, P.leafHi, P.goldSpec, 1.6);
    drawWisp(b, 14, 33, P.jadeHi, P.white, 1.4);
    return;
  }

  const bob = f === 1 ? -1.4 : f === 2 ? -2.2 : f === 3 ? 0 : f === 4 ? -2 : f === 5 ? -2.5 : f === 6 ? -3.4 : f === 8 ? 1.5 : 0;
  const lx = f === 5 ? 2 : f === 6 ? 3.5 : f === 7 ? -2 : f === 8 ? -4.5 : f === 9 ? -1.5 : isHit ? 3 : 0;
  const sway = f === 1 ? 2.5 : f === 2 ? 4 : f === 4 ? -2 : isWindup ? 3.5 : isAtk ? -4 : 0;

  const cx = 25 + lx;
  const hy = 15.0 + bob;

  b.softGlow(cx, 31 + bob, 16, 22, isWindup ? '91,209,119' : '44,187,168', 0.16);
  b.ellipse(25, 53, 13, 3.5, 'rgba(44,21,64,0.38)', 'under');

  // Sweeping lush midnight-emerald hair cascading gracefully behind back
  b.curve(cx + 2, hy - 4, cx + 11 + sway * 0.4, hy + 10, cx + 12 + sway, hy + 30, 8.8, 2.2, P.navy);
  b.curve(cx + 1, hy - 2, cx + 8 + sway * 0.4, hy + 12, cx + 9 + sway, hy + 28, 3.6, 1.0, P.jadeDeep);

  // Flowing hourglass Thai Pha-Thung silk skirt (ผ้าถุงลายทอง — soft vertical pleats!)
  b.poly([
    [cx - 5.8, 31 + bob],
    [cx + 5.8, 31 + bob],
    [cx + 10.5, 51 + bob],
    [cx + 2, 52 + bob],
    [cx - 10.5, 51 + bob],
  ], P.jadeMid);
  // Draped light fold on left, cool shadow fold on right
  b.poly([[cx - 5.4, 32 + bob], [cx - 0.5, 32 + bob], [cx - 2.2, 50.5 + bob], [cx - 9.8, 50.5 + bob]], P.jadeHi);
  b.poly([[cx + 3.2, 32 + bob], [cx + 5.8, 32 + bob], [cx + 10.2, 50.5 + bob], [cx + 5.2, 50.5 + bob]], P.jadeDark);
  // Intricate golden Kanok woven hem border (เชิงซิ่นทอง!)
  b.rect(cx - 10.2, 46 + bob, 20.4, 4.8, P.goldMid);
  b.line(cx - 10.2, 46 + bob, cx + 10.2, 46 + bob, 1.1, P.goldSpec);
  for (let gx = -8; gx <= 8; gx += 4) {
    b.poly([[cx + gx - 1.5, 49.5 + bob], [cx + gx, 46.8 + bob], [cx + gx + 1.5, 49.5 + bob]], P.goldHi);
  }
  // Golden belt & ruby clasp
  b.line(cx - 6.2, 31 + bob, cx + 6.2, 31 + bob, 2.2, P.goldHi);
  b.ellipse(cx - 0.5, 31 + bob, 1.8, 1.5, P.crimsonHi);
  b.set(cx - 0.8, 30.6 + bob, P.white);

  // Graceful bare slender shoulder & sculpted diagonal emerald-gold Sabai (สไบ!)
  b.ellipseGrad(cx, 26 + bob, 6.6, 5.2, P.white, P.paleHi, P.paleMid);
  b.poly([
    [cx - 6.2, 22 + bob],
    [cx + 5.5, 24 + bob],
    [cx + 6.8, 31 + bob],
    [cx - 6.8, 30.5 + bob],
  ], P.leafMid);
  b.line(cx - 5.8, 22 + bob, cx + 5.2, 29 + bob, 3.6, P.goldMid);
  b.line(cx - 5.3, 21.8 + bob, cx + 4.8, 28.4 + bob, 1.4, P.goldSpec);
  // Billowing glowing Sabai tail ribbon streaming gracefully behind!
  b.curve(cx + 5.5, 24 + bob, cx + 14 + sway * 0.6, 28 + bob, cx + 18 + sway, 41 + bob, 3.8, 0.8, P.jadeHi);
  b.curve(cx + 5.5, 24 + bob, cx + 14 + sway * 0.6, 28 + bob, cx + 18 + sway, 41 + bob, 1.4, 0.4, P.goldSpec);

  // Fuller luminous anime maiden face (clean, expressive, never pinched!)
  b.ellipseGrad(cx - 0.4, hy + 0.6, 7.6, 7.0, P.white, P.paleHi, P.paleMid, -0.32, -0.35);
  b.poly([[cx - 5.6, hy + 3.4], [cx + 4.8, hy + 3.4], [cx - 0.4, hy + 7.6]], P.paleHi);
  // Swept glossy dark hair frame + soft curve sheen sitting higher for bright clear forehead
  b.ellipseGrad(cx, hy - 4.4, 8.8, 4.8, P.jadeDark, P.navy, P.ink);
  b.curve(cx - 5.6, hy - 5.8, cx, hy - 7.6, cx + 5.2, hy - 5.4, 1.4, 1.0, P.jadeHi);
  b.poly([[cx - 8.0, hy - 3.2], [cx - 5.2, hy - 2.6], [cx - 7.2, hy + 5.2]], P.navy);
  b.poly([[cx + 5.0, hy - 2.6], [cx + 8.4, hy - 1.6], [cx + 7.6, hy + 6.2]], P.navy);
  // Refined golden รัดเกล้า crown & jasmine blossom ear ornament
  drawChadaCrown(b, cx, hy - 7.6, 8.8, 7.0, P.leafHi);
  b.ellipse(cx + 6.6, hy - 0.8, 2.2, 2.2, P.white);
  b.set(cx + 6.6, hy - 0.8, P.goldHi);

  if (isHit) {
    drawWinceEyes(b, cx - 3.6, cx + 2.8, hy + 0.9);
  } else {
    drawAnimeEye(b, cx - 3.6, hy + 0.7, isWindup || isAtk ? P.crimsonHi : P.jadeMid, isWindup || isAtk ? P.goldHi : P.mintHi);
    drawAnimeEye(b, cx + 2.8, hy + 0.7, isWindup || isAtk ? P.crimsonHi : P.jadeMid, isWindup || isAtk ? P.goldHi : P.mintHi);
  }
  b.ellipse(cx - 5.4, hy + 3.4, 1.2, 0.6, P.roseHi);
  b.ellipse(cx + 4.4, hy + 3.4, 1.2, 0.6, P.roseHi);
  b.line(cx - 1.4, hy + 4.6, cx + 0.8, hy + 4.6, 1.0, P.crimsonMid);

  // Delicate bare arms + enchanted jade-gold spirit ribbon whip attack!
  if (isWindup) {
    b.curve(cx - 5, 25 + bob, cx - 12, 17 + bob, cx - 15, 8 + bob, 2.6, 1.0, P.leafHi);
    b.curve(cx - 5, 25 + bob, cx - 12, 17 + bob, cx - 15, 8 + bob, 1.1, 0.4, P.goldSpec);
    drawWisp(b, cx - 15, 8 + bob, P.leafHi, P.white, 2.0);
  } else if (f === 7) {
    b.curve(cx - 5, 26 + bob, cx - 14, 21 + bob, 3, 25 + bob, 2.8, 1.0, P.jadeHi, 'over');
    b.curve(cx - 5, 26 + bob, cx - 14, 21 + bob, 3, 25 + bob, 1.2, 0.5, P.goldSpec, 'over');
  } else if (f === 8) {
    b.curve(cx - 4, 26 + bob, 12, 16 + bob, 1, 30 + bob, 3.6, 1.0, P.jadeHi, 'over');
    b.curve(cx - 4, 26 + bob, 12, 16 + bob, 1, 30 + bob, 1.6, 0.5, P.white, 'over');
    b.curve(6, 18 + bob, 1, 24 + bob, 6, 36 + bob, 2.2, 0.6, P.goldHi, 'over');
  } else if (f === 9) {
    b.curve(cx - 4, 28 + bob, 10, 34 + bob, 4, 38 + bob, 2.0, 0.6, P.leafMid, 'over');
  } else {
    // Graceful Thai classical dance wrist curve with golden bangle!
    b.curve(cx - 5, 24 + bob, cx - 10, 27 + bob, cx - 9, 31 + bob, 2.3, 1.8, P.paleHi);
    b.curve(cx - 9, 31 + bob, cx - 11, 29 + bob, cx - 12, 27 + bob, 1.4, 0.8, P.paleHi);
    b.set(cx - 9, 30 + bob, P.goldHi);
  }

  const ly = Math.sin(f * 0.9) * 3;
  drawWisp(b, 8, 18 + ly, P.leafHi, P.goldSpec, 1.3);
  drawWisp(b, 41, 34 - ly, P.jadeHi, P.white, 1.2);
}

// ── 6. นาคพิทักษ์บาดาล (Naga Warrior) — Sleek Flared-Hood Guardian Serpent ──
function drawNagaWarrior(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.softGlow(28, 49, 22, 7, '14,133,122', 0.35);
    // Coiled fallen Naga warrior with golden hood, ruby collar, crown, and dropped trident
    b.curve(12, 46, 29, 36, 48, 46, 8.5, 4.5, P.jadeDark);
    b.curve(14, 47, 29, 44, 44, 48, 4.0, 2.2, P.goldMid);
    b.ellipseGrad(20, 41, 8.0, 6.2, P.jadeMid, P.jadeDark, P.jadeDeep);
    b.curve(13, 39, 20, 34, 27, 40, 2.4, 1.8, P.goldHi);
    b.ellipse(21, 42, 2.2, 1.8, P.crimsonHi);
    drawChadaCrown(b, 14, 37, 8, 7, P.crimsonDark);
    b.line(16, 42, 19, 42.5, 1.0, P.ink);
    b.line(6, 49, 36, 51, 2.4, P.goldMid);
    b.curve(3, 46, 7, 50, 3, 53, 1.8, 1.8, P.jadeHi);
    return;
  }

  const bob = f === 1 ? -1.2 : f === 2 ? -1.5 : f === 3 ? 1 : f === 4 ? -1.5 : f === 5 ? -2 : f === 6 ? -3 : f === 8 ? 1.5 : 0;
  const lx = f === 5 ? 2.5 : f === 6 ? 4 : f === 7 ? -2 : f === 8 ? -4.5 : f === 9 ? -1.5 : isHit ? 4 : 0;
  const sway = f === 2 ? -2.5 : f === 4 ? 2.5 : 0;
  const cx = 29 + lx;
  const hy = 18 + bob;

  b.ellipse(29, 51, 20, 5, 'rgba(44,21,64,0.42)', 'under');

  // Coiled emerald-teal tail base with subtle smooth scale arcs
  b.curve(cx - 16, 45, cx, 39, cx + 16, 44, 9.5, 6.2, P.jadeDark);
  b.curve(cx - 14, 44, cx, 39, cx + 14, 43, 6.8, 4.2, P.jadeMid);
  b.serpentScales(cx, 44, 16, 6, P.jadeDeep, P.jadeHi, 6, 4);
  b.curve(cx - 12, 47, cx, 49, cx + 13, 46, 3.0, 2.0, P.goldMid);
  b.curve(cx + 15, 43, cx + 22 + sway, 37 + bob, cx + 19 + sway, 29 + bob, 4.8, 1.4, P.jadeHi);
  b.set(cx + 19 + sway, 28 + bob, P.goldHi);

  // Flared cobra-wing golden Naga hood (พังพานทรงโค้งแหลม) with crimson inner trim!
  b.poly([
    [cx, hy - 12],
    [cx - 18, hy - 2],
    [cx - 13, hy + 11],
    [cx + 13, hy + 11],
    [cx + 18, hy - 2],
  ], P.jadeDark);
  b.poly([
    [cx, hy - 9],
    [cx - 14, hy - 1],
    [cx - 10, hy + 9],
    [cx + 10, hy + 9],
    [cx + 14, hy - 1],
  ], P.crimsonDark);
  b.poly([
    [cx, hy - 8],
    [cx - 11, hy],
    [cx - 8, hy + 8],
    [cx + 8, hy + 8],
    [cx + 11, hy],
  ], P.jadeMid);
  b.serpentScales(cx, hy + 1, 11, 8, P.jadeDeep, undefined, 6, 5);
  // Crisp gold scalloped rim
  b.curve(cx - 12, hy + 10, cx - 19, hy - 2, cx, hy - 12, 2.6, 1.9, P.goldHi);
  b.curve(cx + 12, hy + 10, cx + 19, hy - 2, cx, hy - 12, 2.6, 1.9, P.goldMid);

  // Armored chest & ruby collar
  b.ellipseGrad(cx, hy + 15, 8.8, 9.5, P.jadeMid, P.jadeDark, P.jadeDeep);
  b.curve(cx - 8, hy + 9, cx, hy + 13, cx + 8, hy + 9, 3.2, 3.2, P.goldHi);
  b.ellipse(cx, hy + 11, 2.6, 2.2, P.crimsonHi);
  b.set(cx - 0.5, hy + 10.5, P.white);
  b.poly([[cx - 2.5, hy + 19], [cx + 2.5, hy + 19], [cx + 4, hy + 28], [cx - 4, hy + 28]], P.crimsonMid);

  // Fierce sculpted reptilian Naga head (slanted eyes, snout taper, brow ridge & fangs — no frog face!)
  b.poly([
    [cx - 7.5, hy + 2],
    [cx - 4.5, hy - 4],
    [cx + 4.5, hy - 4],
    [cx + 7.5, hy + 2],
    [cx + 4.2, hy + 7.2],
    [cx - 4.2, hy + 7.2],
  ], P.jadeMid);
  b.poly([
    [cx - 5.5, hy + 0.5],
    [cx - 3.0, hy - 3.5],
    [cx + 2.5, hy - 3.5],
    [cx + 3.5, hy + 2.0],
    [cx - 4.5, hy + 2.0],
  ], P.jadeHi);
  drawChadaCrown(b, cx, hy - 4.2, 10.5, 9.5, P.crimsonHi);
  if (isHit) {
    drawWinceEyes(b, cx - 3.4, cx + 2.8, hy + 2.2);
  } else {
    // Fierce angled golden brow ridges
    b.line(cx - 6.2, hy - 0.6, cx - 1.5, hy + 0.8, 1.3, P.goldSpec);
    b.line(cx + 6.0, hy - 0.6, cx + 1.4, hy + 0.8, 1.3, P.goldSpec);
    b.ellipse(cx - 3.8, hy + 1.8, 2.0, 1.3, P.ink);
    b.set(cx - 4.0, hy + 1.8, isWindup || isAtk ? P.white : P.goldHi);
    b.ellipse(cx + 3.5, hy + 1.8, 2.0, 1.3, P.ink);
    b.set(cx + 3.3, hy + 1.8, isWindup || isAtk ? P.white : P.goldHi);
  }
  // Sharp grim mouth & tiny white ivory fangs
  b.line(cx - 3.4, hy + 4.8, cx + 3.2, hy + 4.8, 1.1, P.blood);
  b.set(cx - 2.6, hy + 5.5, P.white);
  b.set(cx + 2.4, hy + 5.5, P.white);

  // Ornate gleaming golden-jade Trident (ตรีศูล!)
  if (isWindup) {
    b.line(cx - 4, hy + 12, cx + 20, hy + 14, 2.4, P.goldMid);
    b.curve(cx - 6, hy + 6, cx - 9, hy + 12, cx - 6, hy + 18, 2.0, 2.0, P.jadeHi);
    b.line(cx - 11, hy + 12, cx - 4, hy + 12, 2.0, P.white);
    b.softGlow(cx - 10, hy + 12, 5.5, 5.5, '56,189,248', 0.4, 'over');
  } else if (f === 7 || f === 8) {
    const reach = f === 8 ? 2 : 7;
    b.line(reach + 4, hy + 12, cx + 6, hy + 12, 2.4, P.goldHi);
    b.poly([[reach, hy + 12], [reach + 7, hy + 7], [reach + 7, hy + 17]], P.jadeHi);
    b.line(reach - 1, hy + 12, reach + 9, hy + 12, 1.8, P.white, 'over');
  } else {
    b.line(cx - 13, hy - 8, cx - 13, hy + 30, 2.2, P.goldMid);
    b.curve(cx - 17, hy - 11, cx - 13, hy - 4, cx - 9, hy - 11, 2.0, 2.0, P.jadeHi);
    b.line(cx - 13, hy - 14, cx - 13, hy - 6, 2.0, P.white);
  }
}

// ── 7. ทศกัณฐ์จำแลง (Yaksha Boss — ยักษ์ถือกระบอง) — Monumental Thai Demon King! ──
function drawYakshaBoss(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.ellipse(47, 90, 40, 8.5, 'rgba(44,21,64,0.55)', 'under');
    // Monumental defeated Demon King kneeling on one knee with broad gold shoulder flames & tusks!
    b.curve(18, 78, 48, 58, 78, 78, 18, 12, P.crimsonDark);
    b.poly([[27, 62], [69, 62], [73, 86], [24, 86]], P.crimsonMid);
    b.curve(26, 62, 48, 69, 70, 62, 5.2, 5.2, P.goldMid);
    b.curve(25, 62, 48, 67, 70, 62, 2.2, 2.2, P.goldSpec);
    // Broad fallen golden Kanok shoulder guards
    b.curve(26, 60, 14, 58, 11, 49, 6.8, 1.4, P.goldMid);
    b.curve(70, 60, 82, 58, 85, 49, 6.8, 1.4, P.goldMid);
    b.poly([[42, 64], [54, 64], [53, 88], [43, 88]], P.goldShade);
    b.poly([[44.5, 66], [51.5, 66], [50.5, 84], [45.5, 84]], P.crimsonHi);
    // Bowed emerald Demon King head + tusks + fallen flanking faces
    b.ellipseGrad(30, 52, 5.2, 5.4, P.leafMid, P.leafDark, P.leafDeep);
    b.ellipseGrad(66, 52, 5.2, 5.4, P.leafMid, P.leafDark, P.leafDeep);
    b.ellipseGrad(48, 54, 14.5, 11.2, P.leafHi, P.leafMid, P.leafDark);
    b.line(38.5, 53.5, 43.5, 55, 2.0, P.ink);
    b.line(57.5, 53.5, 52.5, 55, 2.0, P.ink);
    b.ellipse(48, 60, 8.2, 2.8, P.blood);
    b.curve(41, 60, 38.5, 57, 40.5, 54, 2.6, 0.7, P.white);
    b.curve(55, 60, 57.5, 57, 55.5, 54, 2.6, 0.7, P.white);
    drawChadaCrown(b, 48, 45, 21, 16, P.crimsonDark);
    // Dropped giant spiked obsidian club resting cleanly across foreground
    b.taperedLine(6, 82, 42, 87, 10.5, 4.8, P.steelMid);
    b.taperedLine(8, 80, 39, 85, 3.2, 1.5, P.steelHi);
    b.line(14, 75, 14, 88, 3.2, P.goldHi);
    b.line(25, 77, 25, 88, 2.8, P.goldMid);
    b.ellipse(14, 74, 1.6, 1.6, P.goldSpec);
    b.ellipse(25, 76, 1.6, 1.6, P.goldSpec);
    return;
  }

  const bob = f === 1 ? -1.8 : f === 2 ? -2.2 : f === 3 ? 1.2 : f === 4 ? -2 : f === 5 ? -3.2 : f === 6 ? -5 : f === 8 ? 3.8 : f === 9 ? 1.8 : 0;
  const lx = f === 5 ? 3 : f === 6 ? 5 : f === 7 ? -2.5 : f === 8 ? -6 : f === 9 ? -2 : isHit ? 4.5 : 0;
  const step = f === 2 ? -4.5 : f === 4 ? 4.5 : 0;

  const cx = 48 + lx;
  const cy = 44 + bob;

  // Soft royal golden-crimson ambient aura (no hard circle!)
  b.softGlow(cx, cy + 4, 34, 38, isWindup || isAtk ? '244,63,94' : '217,119,6', isAtk ? 0.25 : 0.14);
  b.ellipse(cx, 91, 30, 6.5, 'rgba(44,21,64,0.58)', 'under');

  // Heavy billowing royal cape sweeping behind shoulders
  b.curve(cx - 12, cy - 12, cx - 28, cy + 16, cx - 25 - step * 0.5, cy + 40, 12, 5, P.crimsonDark);
  b.curve(cx + 12, cy - 12, cx + 30, cy + 14, cx + 27 + step * 0.5, cy + 41, 13, 6, P.blood);

  // Connected sturdy armored legs in dynamic heroic stance + golden knee guards (กระบังเข่า!)
  b.curve(cx - 10, cy + 18, cx - 14 + step, cy + 32, cx - 13 + step, 89, 12.5, 9.5, P.leafDark);
  b.ellipseGrad(cx - 13 + step, 82, 6.8, 7.6, P.goldSpec, P.goldMid, P.goldShade);
  b.ellipse(cx - 13 + step, 81, 2.4, 2.6, P.crimsonHi);

  b.curve(cx + 10, cy + 18, cx + 14 - step, cy + 32, cx + 13 - step, 89, 12.5, 9.5, P.leafDeep);
  b.ellipseGrad(cx + 13 - step, 82, 6.8, 7.6, P.goldSpec, P.goldMid, P.goldShade);
  b.ellipse(cx + 13 - step, 81, 2.4, 2.6, P.crimsonHi);

  // Layered royal Thai waistcloth (ผ้านุ่งลายกนก!) + flared armor faulds
  b.poly([[cx - 22, cy + 12], [cx + 22, cy + 12], [cx + 26, cy + 28], [cx, cy + 30], [cx - 26, cy + 28]], P.crimsonDark);
  b.poly([[cx - 21, cy + 12], [cx, cy + 12], [cx - 1, cy + 27], [cx - 24, cy + 26]], P.crimsonMid);
  b.line(cx - 21, cy + 13, cx + 21, cy + 13, 3.2, P.goldHi);
  b.line(cx - 24, cy + 26, cx + 24, cy + 26, 2.4, P.goldMid);
  // Central ornate golden panel (ห้อยหน้า!)
  b.poly([[cx - 6.5, cy + 12], [cx + 6.5, cy + 12], [cx + 5.5, cy + 35], [cx, cy + 39], [cx - 5.5, cy + 35]], P.goldMid);
  b.poly([[cx - 4, cy + 14], [cx + 4, cy + 14], [cx + 3, cy + 32], [cx, cy + 35], [cx - 3, cy + 32]], P.crimsonHi);
  b.ellipse(cx, cy + 22, 2.3, 2.3, P.goldSpec);

  // Massive heroic crimson-and-gold chest armor
  b.ellipseGrad(cx, cy + 1, 21, 16, P.crimsonHi, P.crimsonMid, P.crimsonDark);
  b.curve(cx - 18, cy - 10, cx, cy - 1.5, cx + 18, cy - 10, 6.2, 6.2, P.goldMid);
  b.curve(cx - 16, cy - 10, cx, cy - 3.0, cx + 16, cy - 10, 3.0, 3.0, P.goldSpec);
  b.line(cx - 14, cy - 6, cx + 14, cy + 12, 3.0, P.goldHi);
  b.line(cx + 14, cy - 6, cx - 14, cy + 12, 3.0, P.goldMid);
  b.ellipseGrad(cx, cy + 2, 6.6, 6.0, P.goldSpec, P.goldMid, P.goldShade);
  b.ellipse(cx, cy + 2, 3.3, 2.9, P.skyMid);
  b.set(cx - 0.8, cy + 1.2, P.white);

  // Sweeping upturned Kanok shoulder flames (อินทรธนู!)
  b.curve(cx - 18, cy - 7, cx - 29, cy - 10, cx - 33, cy - 22, 7.8, 1.5, P.goldMid);
  b.curve(cx - 18, cy - 7, cx - 28, cy - 11, cx - 32, cy - 21, 3.6, 0.8, P.goldSpec);
  b.curve(cx + 18, cy - 7, cx + 29, cy - 10, cx + 33, cy - 22, 7.8, 1.5, P.goldMid);
  b.curve(cx + 18, cy - 7, cx + 28, cy - 11, cx + 32, cy - 21, 3.6, 0.8, P.goldSpec);

  // Flanking secondary crowned faces (Thotsakan's 10 faces!)
  b.ellipseGrad(cx - 19, cy - 19, 5.8, 6.2, P.leafMid, P.leafDark, P.leafDeep);
  drawChadaCrown(b, cx - 19, cy - 24, 9, 8.5, P.goldSpec);
  b.set(cx - 20.5, cy - 19, P.goldHi);

  b.ellipseGrad(cx + 19, cy - 19, 5.8, 6.2, P.leafMid, P.leafDark, P.leafDeep);
  drawChadaCrown(b, cx + 19, cy - 24, 9, 8.5, P.goldSpec);
  b.set(cx + 20.5, cy - 19, P.goldHi);

  // Primary fierce emerald-jade Demon King face + towering Golden Chada!
  b.ellipseGrad(cx, cy - 20, 14.5, 11.8, P.leafHi, P.leafMid, P.leafDark, -0.25, -0.35);
  drawChadaCrown(b, cx, cy - 28, 22, 17, P.crimsonHi);

  if (isHit) {
    drawWinceEyes(b, cx - 7, cx + 6, cy - 21);
  } else {
    b.curve(cx - 11.5, cy - 25.5, cx - 6.5, cy - 28, cx - 1.8, cy - 23.5, 2.0, 1.2, P.goldSpec);
    b.curve(cx + 11.5, cy - 25.5, cx + 6.5, cy - 28, cx + 1.8, cy - 23.5, 2.0, 1.2, P.goldSpec);
    b.ellipse(cx - 6.5, cy - 21.5, 3.8, 3.2, P.ink);
    b.ellipse(cx - 6.5, cy - 21.5, 2.3, 2.0, isWindup || isAtk ? P.crimsonHi : P.goldHi);
    b.set(cx - 7.0, cy - 22.0, P.white);
    b.ellipse(cx + 6.5, cy - 21.5, 3.8, 3.2, P.ink);
    b.ellipse(cx + 6.5, cy - 21.5, 2.3, 2.0, isWindup || isAtk ? P.crimsonHi : P.goldHi);
    b.set(cx + 6.0, cy - 22.0, P.white);
  }

  // Roaring jaw + dramatic sweeping curved ivory tusks (เขี้ยวยักษ์!)
  b.ellipse(cx, cy - 13.4, 9.6, isWindup || isAtk ? 4.6 : 3.4, P.blood);
  b.curve(cx - 7.8, cy - 13, cx - 11, cy - 16.5, cx - 9, cy - 20.5, 3.0, 0.7, P.white);
  b.curve(cx + 7.8, cy - 13, cx + 11, cy - 16.5, cx + 9, cy - 20.5, 3.0, 0.7, P.white);
  b.set(cx - 3.2, cy - 15.6, P.white);
  b.set(cx, cy - 15.6, P.white);
  b.set(cx + 3.2, cy - 15.6, P.white);

  // Heavy metallic spiked Obsidian-and-Gold Yaksha Mace (กระบองยักษ์!)
  const drawMace = (hx: number, hy: number, tx: number, ty: number, flare = false) => {
    b.taperedLine(hx, hy, tx, ty, 4.2, 13.5, P.steelMid);
    b.taperedLine(hx - 1.5, hy - 1, tx - 2.8, ty - 2, 1.5, 4.8, P.steelHi);
    for (const frac of [0.34, 0.62, 0.85]) {
      const bx = hx + (tx - hx) * frac;
      const by = hy + (ty - hy) * frac;
      const ang = Math.atan2(ty - hy, tx - hx) + Math.PI / 2;
      const w = 3.6 + frac * 4.8;
      b.line(bx - Math.cos(ang) * w, by - Math.sin(ang) * w, bx + Math.cos(ang) * w, by + Math.sin(ang) * w, 2.8, P.goldHi);
      // Studded spikes jutting out along rings!
      if (frac > 0.4) {
        b.ellipse(bx - Math.cos(ang) * (w + 1.8), by - Math.sin(ang) * (w + 1.8), 1.6, 1.6, P.goldSpec);
        b.ellipse(bx + Math.cos(ang) * (w + 1.8), by + Math.sin(ang) * (w + 1.8), 1.6, 1.6, P.goldSpec);
      }
    }
    const ang = Math.atan2(ty - hy, tx - hx);
    b.taperedLine(tx, ty, tx + Math.cos(ang) * 7.5, ty + Math.sin(ang) * 7.5, 4.5, 0.9, P.goldSpec);
    if (flare) {
      b.softGlow(tx, ty, 15, 15, '253,224,71', 0.4, 'over');
      b.softGlow(tx, ty, 9, 9, '244,63,94', 0.48, 'over');
    }
  };

  if (isWindup) {
    drawMace(cx + 22, cy - 12, cx + 26, 5, f === 6);
    b.curve(cx + 15, cy - 2, cx + 25, cy - 10, cx + 22, cy - 14, 8.2, 6.2, P.leafMid);
    b.ellipse(cx + 22, cy - 13, 4.4, 3.8, P.leafHi);
    b.curve(cx - 16, cy - 3, cx - 26, cy + 7, cx - 24, cy + 16, 7.6, 5.8, P.leafDark);
  } else if (f === 7) {
    drawMace(cx - 6, cy - 10, 9, cy - 14, true);
    b.curve(cx + 14, cy - 3, cx + 8, cy - 14, cx - 7, cy - 10, 7.8, 6.2, P.leafMid);
    b.curve(22, cy - 24, 6, cy - 14, 14, cy + 4, 4.5, 1.2, P.goldHi, 'over');
  } else if (f === 8) {
    drawMace(cx - 26, cy + 14, 15, 83, true);
    b.curve(cx - 14, cy - 2, cx - 24, cy + 8, cx - 26, cy + 16, 8.0, 6.4, P.leafHi);
    // Cracked-earth crimson & gold shockwave ring (no flat pancake sticker!)
    b.softGlow(16, 88, 22, 6, '244,63,94', 0.45, 'over');
    b.curve(3, 88, 16, 83, 29, 88, 2.2, 2.2, P.goldHi, 'over');
    b.curve(5, 88, 16, 93, 27, 88, 2.2, 2.2, P.goldSpec, 'over');
    b.line(6, 86, 1, 80, 1.8, P.goldHi, 'over');
    b.line(26, 86, 33, 79, 1.8, P.goldHi, 'over');
    b.line(16, 83, 16, 73, 1.6, P.white, 'over');
  } else if (f === 9) {
    drawMace(cx - 23, cy + 20, 18, 76, false);
    b.curve(cx - 14, cy, cx - 22, cy + 12, cx - 23, cy + 20, 7.8, 6.0, P.leafDark);
  } else {
    const mSway = f === 2 ? -2.5 : f === 4 ? 2.5 : 0;
    // Mace shaft firmly gripped inside clenched emerald fist with golden gauntlet band!
    b.curve(cx - 15, cy - 2, cx - 24 + mSway, cy + 6, cx - 25 + mSway, cy + 15, 8.0, 6.4, P.leafHi);
    drawMace(cx - 25 + mSway, cy + 16, cx - 32 + mSway, 24, false);
    // Clenched foreground fingers wrapping cleanly around the mace shaft
    b.ellipseGrad(cx - 25 + mSway, cy + 15, 5.2, 4.4, P.leafHi, P.leafMid, P.leafDark);
    b.line(cx - 28 + mSway, cy + 13.5, cx - 22 + mSway, cy + 13.5, 1.0, P.leafDeep);
    b.line(cx - 28 + mSway, cy + 16.0, cx - 22 + mSway, cy + 16.0, 1.0, P.leafDeep);
    b.curve(cx + 16, cy - 2, cx + 25, cy + 10, cx + 24, cy + 22, 7.4, 5.8, P.leafDark);
    b.ellipse(cx - 25 + mSway, cy + 11.5, 4.4, 2.2, P.goldHi);
    b.ellipse(cx + 24, cy + 20, 3.8, 2.2, P.goldMid);
  }
}

// ── 8. พญานาคราช (Phaya Naga Boss) — Sleek Serpent Emperor (Zero polka dots!) ──
function drawPhayaNagaBoss(b: PixelBuffer, f: number) {
  const isWindup = f === 5 || f === 6;
  const isAtk = f === 7 || f === 8 || f === 9;
  const isHit = f === 10;
  const isDead = f === 11;

  if (isDead) {
    b.softGlow(56, 82, 48, 11, '14,133,122', 0.35);
    // Dramatic fallen Serpent Emperor coils + fanned golden crest + elongated dragon snout & tusks!
    b.curve(22, 77, 56, 56, 94, 72, 16, 8.5, P.jadeDark);
    b.curve(16, 80, 56, 86, 96, 76, 15, 9, P.jadeMid);
    b.serpentScales(56, 76, 38, 12, P.jadeDeep, undefined, 8, 6);
    b.curve(20, 82, 56, 88, 90, 79, 4.6, 3.0, P.goldMid);
    // Draped golden Naga hood behind fallen dragon head
    b.curve(26, 62, 40, 44, 54, 62, 7.5, 4.2, P.goldMid);
    // Sculpted resting dragon head with curved snout horn & whiskers
    b.poly([[10, 66], [20, 57], [38, 59], [40, 70], [20, 72], [10, 69]], P.jadeMid);
    b.poly([[12, 65], [20, 58], [34, 60], [34, 65], [12, 65]], P.jadeHi);
    b.curve(13, 62, 7, 58, 11, 50, 4.2, 0.8, P.goldHi);
    b.curve(26, 58, 36, 48, 45, 55, 5.2, 1.0, P.goldHi);
    b.line(18, 63, 25, 63.5, 1.8, P.ink);
    b.line(13, 68, 28, 69, 1.4, P.blood);
    b.set(16, 68, P.white);
    b.curve(16, 69, 10, 76, 15, 81, 1.8, 0.5, P.goldHi);
    // Dimmed Naga Mani pearl beside chest
    b.ellipse(42, 75, 4.8, 4.2, P.goldShade);
    b.ellipse(42, 75, 2.5, 2.2, P.crimsonDark);
    return;
  }

  const bob = f === 1 ? -1.8 : f === 2 ? -2.2 : f === 3 ? 2 : f === 4 ? -2 : f === 5 ? -4 : f === 6 ? -6 : f === 8 ? 3 : f === 9 ? 1 : 0;
  const slither = f === 2 ? -4 : f === 4 ? 4 : 0;
  const hx = f === 5 ? 6 : f === 6 ? 10 : f === 7 ? -4 : f === 8 ? -8 : f === 9 ? -2 : isHit ? 8 : 0;

  // Soft aquatic royal glow behind Phaya Naga
  b.softGlow(56 + hx * 0.3, 46 + bob, 40, 38, isWindup ? '56,189,248' : '44,187,168', isAtk ? 0.28 : 0.16);
  b.ellipse(56, 86, 42, 7.5, 'rgba(44,21,64,0.52)', 'under');

  // Sweeping dragon tail fin with blazing golden flame spines!
  const tailSwing = isAtk ? -7 : slither;
  b.curve(76 + slither, 73, 103 + tailSwing, 68, 97 + tailSwing, 38 + bob, 14, 4.2, P.jadeMid);
  b.curve(76 + slither, 73, 100 + tailSwing, 68, 95 + tailSwing, 40 + bob, 7.2, 2.2, P.jadeHi);
  b.curve(97 + tailSwing, 38 + bob, 93 + tailSwing, 25 + bob, 104 + tailSwing, 17 + bob, 5.4, 0.9, P.goldHi);
  b.curve(96 + tailSwing, 35 + bob, 87 + tailSwing, 31 + bob, 84 + tailSwing, 23 + bob, 3.6, 0.7, P.goldSpec);

  // Back S-curve coil rising gracefully behind body for true 3D depth!
  b.curve(30 + slither, 66, 60 + slither, 48, 86 + slither, 66, 15, 13, P.jadeDeep);
  b.curve(32 + slither, 64, 59 + slither, 50, 84 + slither, 64, 9.5, 8.2, P.jadeDark);
  // Front sweeping rounded coil tucking smoothly with sculpted crevice shadow
  b.curve(16 + slither, 76, 42 + slither, 66, 66 + slither, 77, 13.5, 12.5, P.jadeMid);
  b.curve(52 + slither, 78, 74 + slither, 68, 92 + slither, 74, 12.5, 10.5, P.jadeMid);
  b.curve(19 + slither, 73, 42 + slither, 64, 64 + slither, 74, 6.2, 5.0, P.jadeHi);
  b.curve(56 + slither, 74, 74 + slither, 66, 89 + slither, 72, 5.4, 4.4, P.jadeHi);
  b.serpentScales(54 + slither, 74, 38, 14, P.jadeDeep, undefined, 8, 6);
  // Layered cream-gold ventral belly plates curving along the S-waves!
  b.curve(18 + slither, 81, 44 + slither, 73, 66 + slither, 82, 4.6, 3.8, P.goldMid);
  b.curve(20 + slither, 80, 44 + slither, 72, 64 + slither, 81, 2.2, 1.8, P.goldSpec);
  b.curve(56 + slither, 82, 74 + slither, 74, 90 + slither, 79, 4.2, 3.4, P.goldMid);
  for (let gx = 24; gx <= 84; gx += 7) {
    const gy = 78 + Math.sin((gx - 24) * 0.13) * 3.5;
    b.line(gx + slither, gy - 2, gx + slither, gy + 3, 1.0, P.goldShade);
  }

  // Proud arched serpentine neck with golden mane spines along the back!
  b.curve(58 + hx * 0.4, 66, 64 + hx * 0.5, 44 + bob, 48 + hx * 0.8, 30 + bob, 16.5, 12.5, P.jadeMid);
  b.curve(55 + hx * 0.4, 64, 60 + hx * 0.5, 44 + bob, 45 + hx * 0.8, 31 + bob, 7.2, 5.2, P.jadeHi);
  b.serpentScales(56 + hx * 0.5, 48 + bob, 14, 22, P.jadeDeep, undefined, 7, 5);
  b.curve(50 + hx * 0.4, 62, 54 + hx * 0.5, 44 + bob, 42 + hx * 0.8, 32 + bob, 4.8, 3.6, P.goldHi);
  for (let i = 0; i < 4; i++) {
    const sy = 36 + i * 7 + bob;
    b.poly([[65 + hx * 0.5, sy], [73 + hx * 0.5, sy - 4], [67 + hx * 0.5, sy + 5]], i % 2 === 0 ? P.goldHi : P.goldMid);
  }

  // Sweeping WING-FLARED golden-bordered Thai Naga Hood (พังพาน!) — sharp fierce silhouette!
  const nx = 46 + hx;
  const ny = 30 + bob;
  b.poly([
    [nx + 4, ny - 23],
    [nx - 24, ny - 10],
    [nx - 21, ny + 12],
    [nx + 2, ny + 18],
    [nx + 27, ny + 12],
    [nx + 33, ny - 10],
  ], P.jadeDark);
  b.poly([
    [nx + 4, ny - 20],
    [nx - 20, ny - 8],
    [nx - 17, ny + 10],
    [nx + 2, ny + 15],
    [nx + 23, ny + 10],
    [nx + 28, ny - 8],
  ], P.jadeMid);
  // Crisp gold Kanok filigree bordering both flared wings!
  b.curve(nx - 20, ny + 11, nx - 28, ny - 10, nx + 4, ny - 23, 3.6, 3.2, P.goldHi);
  b.curve(nx + 27, ny + 11, nx + 37, ny - 10, nx + 4, ny - 23, 3.6, 3.2, P.goldMid);
  b.curve(nx - 16, ny + 8, nx - 20, ny - 7, nx + 3, ny - 17, 1.5, 1.2, P.goldSpec);
  b.curve(nx + 22, ny + 8, nx + 26, ny - 7, nx + 5, ny - 17, 1.5, 1.2, P.goldHi);

  // Radiant ruby Naga Mani Jewel (ดวงแก้วมณีนาคา!) nestled at throat
  b.ellipseGrad(nx + 2, ny + 14, 6.8, 5.8, P.goldSpec, P.goldMid, P.goldShade);
  b.ellipse(nx + 2, ny + 14, 3.9, 3.3, P.crimsonHi);
  b.set(nx + 0.8, ny + 12.6, P.white);
  b.softGlow(nx + 2, ny + 14, 8.5, 7.5, '244,63,94', 0.25, 'over');

  // Sweeping multi-flame Royal Golden Crest (หงอนพญานาค!)
  b.curve(nx - 2, ny - 11, nx + 2, ny - 27, nx - 7, ny - 32 + bob * 0.3, 10.5, 1.5, P.goldMid);
  b.curve(nx - 1, ny - 11, nx + 2, ny - 25, nx - 5, ny - 30 + bob * 0.3, 5.2, 0.9, P.goldSpec);
  b.curve(nx + 8, ny - 10, nx + 16, ny - 22, nx + 12, ny - 28, 7.2, 1.0, P.goldHi);
  b.ellipse(nx, ny - 16, 2.8, 2.6, P.crimsonHi);

  // Fierce sculpted Dragon-Serpent UPPER jaw & snout (never boxy!)
  b.poly([
    [nx - 26, ny - 1],
    [nx - 17, ny - 10],
    [nx + 2, ny - 11],
    [nx + 7, ny - 2],
    [nx - 5, ny + 2.5],
    [nx - 24, ny + 1.5],
  ], P.jadeMid);
  b.poly([
    [nx - 24, ny - 2],
    [nx - 16, ny - 9],
    [nx + 1, ny - 10],
    [nx, ny - 2.5],
    [nx - 22, ny - 1.5],
  ], P.jadeHi);
  // Upturned curved golden dragon snout horn (จะงอยปากนาค!)
  b.curve(nx - 22, ny - 5, nx - 30, ny - 11, nx - 24, ny - 20, 4.8, 0.9, P.goldHi);
  b.curve(nx - 22, ny - 5, nx - 29, ny - 11, nx - 24, ny - 19, 2.0, 0.5, P.goldSpec);
  // Golden whisker tendrils (หนวดนาค)
  b.curve(nx - 18, ny + 1, nx - 26, ny + 11, nx - 20, ny + 19, 2.0, 0.5, P.goldHi);

  // Glowing ferocious dragon eye & arched golden brow ridge
  if (isHit) {
    drawWinceEyes(b, nx - 14, nx - 6.5, ny - 5);
  } else {
    b.curve(nx - 19, ny - 10, nx - 12, ny - 12.5, nx - 4, ny - 8, 2.2, 1.2, P.goldSpec);
    b.ellipse(nx - 12, ny - 5.5, 4.2, 3.0, P.ink);
    b.ellipse(nx - 12, ny - 5.5, 2.6, 2.0, isWindup || isAtk ? P.white : P.goldHi);
    b.set(nx - 12.6, ny - 5.5, P.crimsonHi);
  }

  // Tapered hinged roaring LOWER jaw + sharp fangs + crackling dragon breath beam!
  if (isWindup) {
    b.poly([[nx - 21, ny + 1], [nx - 3, ny + 0.5], [nx - 5, ny + 10], [nx - 18, ny + 12]], P.blood);
    // Hinged lower jaw tilted downward
    b.poly([[nx - 22, ny + 11], [nx - 4, ny + 8], [nx - 2, ny + 13], [nx - 19, ny + 15]], P.jadeDark);
    b.poly([[nx - 20, ny + 1], [nx - 18, ny + 6.5], [nx - 16, ny + 1.5]], P.white);
    b.poly([[nx - 18, ny + 11], [nx - 16, ny + 7], [nx - 14, ny + 10.5]], P.white);
    const orbR = f === 6 ? 6.0 : 4.2;
    b.softGlow(nx - 27, ny + 6, orbR + 4.5, orbR + 4.5, '56,189,248', 0.45, 'over');
    b.ellipse(nx - 27, ny + 6, orbR, orbR, P.jadeHi, 'over');
    b.ellipse(nx - 27, ny + 6, orbR * 0.55, orbR * 0.55, P.white, 'over');
  } else if (f === 7 || f === 8) {
    b.poly([[nx - 21, ny + 0.5], [nx - 2, ny], [nx - 5, ny + 11], [nx - 19, ny + 13]], P.blood);
    b.poly([[nx - 23, ny + 12], [nx - 4, ny + 9], [nx - 2, ny + 14], [nx - 20, ny + 16]], P.jadeDark);
    b.poly([[nx - 20, ny + 0.5], [nx - 18, ny + 6.5], [nx - 16, ny + 1]], P.white);
    // Tapered roaring energy beam erupting from throat with crackling rings
    b.softGlow(15, ny + 6, 18, 9, '56,189,248', 0.35, 'over');
    b.taperedLine(nx - 17, ny + 6, 2, ny + 6, 7.5, 13.5, P.jadeHi);
    b.taperedLine(nx - 17, ny + 6, 2, ny + 6, 4.5, 8.2, P.skyMid);
    b.taperedLine(nx - 17, ny + 6, 2, ny + 6, 2.2, 4.2, P.white);
    b.curve(16, ny - 2, 22, ny + 6, 16, ny + 14, 1.8, 0.8, P.mintHi, 'over');
    b.curve(6, ny - 5, 12, ny + 6, 6, ny + 17, 2.2, 0.9, P.white, 'over');
  } else if (f === 9) {
    b.poly([[nx - 20, ny + 1.5], [nx - 4, ny + 1.5], [nx - 6, ny + 8], [nx - 18, ny + 7]], P.blood);
    b.poly([[nx - 21, ny + 6], [nx - 5, ny + 4], [nx - 4, ny + 9], [nx - 19, ny + 10]], P.jadeDark);
    drawWisp(b, 10, ny + 3, P.jadeHi, P.white, 2.4);
    drawWisp(b, 6, ny + 10, P.skyMid, P.white, 1.8);
  } else {
    b.poly([[nx - 22, ny + 2.5], [nx - 4, ny + 1], [nx - 3, ny + 6.5], [nx - 20, ny + 6]], P.jadeDark);
    b.line(nx - 22, ny + 2.2, nx - 6, ny + 1.8, 1.8, P.blood);
    b.set(nx - 20, ny + 2.6, P.white);
    b.set(nx - 14, ny + 2.4, P.white);
  }

  const py = Math.sin(f * 0.9) * 3.5;
  drawWisp(b, 14, 18 + py, P.skyMid, P.white, 2.2);
  drawWisp(b, 88, 16 - py, P.goldHi, P.white, 2.0);
}
