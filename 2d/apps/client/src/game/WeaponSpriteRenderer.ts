import Phaser from 'phaser';
import type { WeaponKind } from '@phop-suwan/shared';
import { PIXEL_OUTLINE } from './ChibiSpriteRenderer';

/**
 * Tiny auto-outlined pixel buffer matching the #2c1540 plum-ink pixel style
 * of ChibiSpriteRenderer and MonsterAndBossRenderer.
 */
class WpnBuf {
  public readonly w: number;
  public readonly h: number;
  private px: Array<string | null>;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
  }

  set(x: number, y: number, col: string) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    this.px[yi * this.w + xi] = col;
  }

  get(x: number, y: number): string | null {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return null;
    return this.px[yi * this.w + xi];
  }

  rect(x: number, y: number, w: number, h: number, col: string) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, col);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, thickness: number, col: string) {
    const dist = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
    const steps = Math.ceil(dist * 2);
    const r = thickness / 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;
      for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
        for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
          if (dx * dx + dy * dy <= r * r + 0.25) {
            this.set(cx + dx, cy + dy, col);
          }
        }
      }
    }
  }

  tapered(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, col: string) {
    const dist = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
    const steps = Math.ceil(dist * 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;
      const r = (r0 + (r1 - r0) * t) / 2;
      for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
        for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
          if (dx * dx + dy * dy <= r * r + 0.25) {
            this.set(cx + dx, cy + dy, col);
          }
        }
      }
    }
  }

  curve(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, t0: number, t1: number, col: string) {
    const steps = Math.max(12, Math.ceil((Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy)) * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      const r = (t0 + (t1 - t0) * t) / 2;
      for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
        for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
          if (dx * dx + dy * dy <= r * r + 0.2) {
            this.set(x + dx, y + dy, col);
          }
        }
      }
    }
  }

  poly(pts: Array<[number, number]>, col: string) {
    let minY = this.h;
    let maxY = 0;
    for (const [, y] of pts) {
      if (y < minY) minY = Math.floor(y);
      if (y > maxY) maxY = Math.ceil(y);
    }
    minY = Math.max(0, minY);
    maxY = Math.min(this.h - 1, maxY);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const startX = Math.max(0, Math.round(xs[i]));
        const endX = Math.min(this.w - 1, Math.round(xs[i + 1]));
        for (let x = startX; x <= endX; x++) {
          this.set(x, y, col);
        }
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, col: string) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) this.set(x, y, col);
      }
    }
  }

  flush(ctx: CanvasRenderingContext2D, scale: number, outlineCol: string) {
    // 4-neighbor outer outline pass
    ctx.fillStyle = outlineCol;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) {
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
    // Main crisp color pass
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.get(x, y);
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
}

export interface WeaponDef {
  w: number;
  h: number;
  /** Exact handle pixel coordinate where the chibi's fingers wrap! */
  gripX: number;
  gripY: number;
  scale: number;
  draw: (b: WpnBuf) => void;
}

const GOLD_DARK = '#b45309';
const GOLD_MID = '#f59e0b';
const GOLD_HI = '#fde047';
const GOLD_SPEC = '#fef9c3';
const STEEL_DARK = '#334155';
const STEEL_MID = '#64748b';
const STEEL_HI = '#cbd5e1';
const STEEL_SPEC = '#f8fafc';
const CRIMSON_DARK = '#7f1d1d';
const CRIMSON_MID = '#dc2626';
const CRIMSON_HI = '#f87171';
const WOOD_DARK = '#5c2d16';
const WOOD_MID = '#92400e';
const WOOD_HI = '#c27834';
const JADE_DARK = '#065f46';
const JADE_MID = '#10b981';
const JADE_HI = '#5eead4';

/**
 * All weapons point along +X (right) with the grip handle located at (gripX, gripY),
 * except Bow which stands upright (+Y downward) with the hand holding the riser at (gripX, gripY).
 */
export const WEAPON_DEFS: Record<WeaponKind, WeaponDef> = {
  rope_wraps: {
    w: 16,
    h: 16,
    gripX: 6,
    gripY: 8,
    scale: 1.05,
    draw: (b) => {
      b.ellipse(8, 8, 4.5, 3.8, '#f5efe2');
      b.rect(5, 6, 6, 2, GOLD_HI);
      b.rect(6, 9, 5, 2, CRIMSON_MID);
      b.line(10, 5, 13, 8, 1.5, GOLD_SPEC);
      b.line(10, 11, 13, 8, 1.5, GOLD_HI);
    },
  },
  daggers: {
    w: 24,
    h: 14,
    gripX: 5,
    gripY: 7,
    scale: 1.05,
    draw: (b) => {
      b.line(2, 7, 7, 7, 2.2, '#4c1d95');
      b.ellipse(2, 7, 1.8, 1.8, GOLD_HI);
      b.line(7, 4, 7, 10, 2.0, GOLD_HI);
      // Wavy Ayutthaya Kris blade
      b.curve(8, 7, 12, 4, 16, 9, 3.0, 2.2, '#a855f7');
      b.curve(15, 9, 19, 6, 22, 7, 2.2, 0.8, '#f3e8ff');
      b.curve(8, 6, 12, 3.5, 16, 8, 1.2, 0.8, '#ffffff');
    },
  },
  krabi: {
    w: 32,
    h: 16,
    gripX: 6,
    gripY: 9,
    scale: 1.12,
    draw: (b) => {
      // Crimson wrapped Ayutthaya hilt + curved golden D-guard
      b.line(2, 9, 8, 9, 2.4, CRIMSON_DARK);
      b.set(4, 9, GOLD_HI);
      b.set(6, 9, GOLD_HI);
      b.ellipse(2, 9, 1.8, 2.0, GOLD_HI);
      b.curve(4, 11, 7, 13, 9, 9, 1.4, 1.4, GOLD_MID);
      b.line(9, 5, 9, 12, 2.0, GOLD_HI);
      // Gently curved gleaming saber blade
      b.curve(10, 9, 20, 8, 29, 4, 3.6, 1.2, STEEL_MID);
      b.curve(10, 8, 20, 7, 29, 4, 2.0, 0.8, STEEL_HI);
      b.curve(12, 7, 21, 6, 28, 3.5, 1.0, 0.5, STEEL_SPEC);
    },
  },
  greatsword: {
    w: 44,
    h: 20,
    gripX: 8,
    gripY: 10,
    scale: 1.22,
    draw: (b) => {
      // Long two-handed crimson silk handle + ornate gold pommel
      b.line(3, 10, 13, 10, 2.8, CRIMSON_DARK);
      b.line(5, 9, 5, 11, 1.0, GOLD_HI);
      b.line(8, 9, 8, 11, 1.0, GOLD_HI);
      b.line(11, 9, 11, 11, 1.0, GOLD_HI);
      b.poly([[1, 10], [3, 7], [5, 10], [3, 13]], GOLD_MID);
      b.set(3, 9, GOLD_SPEC);
      // Massive broad steel Siamese greatsword blade with fuller groove
      b.poly([[14, 6], [35, 5], [42, 10], [35, 15], [14, 14]], STEEL_DARK);
      b.poly([[15, 7], [35, 6], [41, 10], [35, 14], [15, 13]], STEEL_MID);
      b.poly([[15, 7], [34, 6.2], [40, 10], [15, 10]], STEEL_HI);
      b.line(16, 6.5, 39, 9.5, 1.1, STEEL_SPEC);
      // Decorative gold flame-edge base & recessed crimson fuller
      b.line(16, 10, 32, 10, 1.2, GOLD_MID);
      b.line(17, 10, 28, 10, 0.8, GOLD_SPEC);
      // Ornate winged golden Kanok crossguard
      b.curve(13, 10, 15, 5, 19, 3, 3.2, 1.0, GOLD_HI);
      b.curve(13, 10, 15, 15, 19, 17, 3.2, 1.0, GOLD_MID);
      b.ellipse(13.5, 10, 2.2, 2.4, CRIMSON_HI);
      b.set(13, 9.2, '#ffffff');
    },
  },
  halberd: {
    w: 50,
    h: 22,
    gripX: 13,
    gripY: 11,
    scale: 1.24,
    draw: (b) => {
      // Long sturdy teakwar pole with gold bands + spiked butt-cap
      b.line(2, 11, 35, 11, 2.4, WOOD_DARK);
      b.line(3, 10.5, 34, 10.5, 1.2, WOOD_HI);
      b.poly([[1, 11], [4, 9], [4, 13]], GOLD_MID);
      b.rect(12, 9, 2, 4, GOLD_MID);
      b.rect(24, 9, 2, 4, GOLD_MID);
      // Billowing crimson war-tassel dangling below collar!
      b.curve(33, 12, 31, 17, 27, 20, 3.4, 1.2, CRIMSON_MID);
      b.curve(33, 12, 32, 16, 29, 19, 1.6, 0.6, CRIMSON_HI);
      // Ornate dragon-collar socket
      b.rect(32, 8.5, 5, 5, GOLD_MID);
      b.line(32, 9, 37, 9, 1.2, GOLD_SPEC);
      // Forward spear point!
      b.poly([[36, 9], [48, 11], [36, 13]], STEEL_MID);
      b.poly([[36, 9], [48, 11], [36, 11]], STEEL_SPEC);
      // Broad sweeping crescent moon-blade (ง้าวศึกสุพรรณ!)
      b.poly([[30, 6], [35, 2], [43, 4], [45, 9], [37, 9.5], [32, 8]], STEEL_DARK);
      b.curve(30, 6, 37, 1.5, 45, 8.5, 4.4, 2.2, STEEL_MID);
      b.curve(31, 5, 38, 1.8, 45, 8.2, 2.2, 1.0, STEEL_HI);
      b.curve(33, 3.8, 40, 2.5, 45, 7.6, 1.2, 0.6, '#38bdf8');
      b.curve(34, 4.2, 40, 3.0, 44.5, 7.2, 0.8, 0.4, '#ffffff');
    },
  },
  spear: {
    w: 44,
    h: 16,
    gripX: 14,
    gripY: 8,
    scale: 1.2,
    draw: (b) => {
      b.line(2, 8, 31, 8, 2.2, WOOD_DARK);
      b.line(3, 7.5, 30, 7.5, 1.0, WOOD_HI);
      b.rect(28, 6, 4, 4, GOLD_HI);
      b.curve(29, 9, 27, 13, 24, 14, 2.4, 0.8, CRIMSON_MID);
      // Emerald Naga spearhead
      b.poly([[31, 4], [42, 8], [31, 12]], JADE_DARK);
      b.poly([[32, 5], [41, 8], [32, 11]], JADE_MID);
      b.poly([[32, 5], [40, 8], [32, 8]], JADE_HI);
      b.line(34, 7.5, 41, 8, 1.0, '#ffffff');
    },
  },
  hammer: {
    w: 38,
    h: 22,
    gripX: 9,
    gripY: 11,
    scale: 1.24,
    draw: (b) => {
      // Heavy crimson-wrapped handle + golden end-cap
      b.line(3, 11, 16, 11, 3.0, STEEL_DARK);
      b.line(4, 11, 11, 11, 2.8, CRIMSON_DARK);
      b.set(6, 11, GOLD_HI);
      b.set(9, 11, GOLD_HI);
      b.ellipse(3, 11, 2.2, 2.6, GOLD_MID);
      // Massive tapered Yaksha Lek-Lai War Club (กระบอง!)
      b.tapered(14, 11, 34, 11, 6.2, 13.8, STEEL_DARK);
      b.tapered(15, 10, 33, 10, 3.4, 7.5, STEEL_MID);
      b.tapered(16, 8.2, 32, 7.5, 1.6, 3.2, STEEL_HI);
      // Golden studded armor rings
      for (const [rx, hh] of [[18, 4], [25, 6], [31, 7.5]] as Array<[number, number]>) {
        b.line(rx, 11 - hh, rx, 11 + hh, 2.0, GOLD_MID);
        b.set(rx, 11 - hh, GOLD_SPEC);
        b.set(rx, 11 + hh, GOLD_HI);
      }
      // Glowing cyan Lek-Lai rune core
      b.ellipse(28, 11, 2.6, 2.6, '#38bdf8');
      b.set(27.5, 10.5, '#e0f2fe');
      // Blunt golden crown spike tip
      b.poly([[34, 8], [37, 11], [34, 14]], GOLD_HI);
    },
  },
  bow: {
    w: 24,
    h: 34,
    gripX: 11,
    gripY: 17,
    scale: 1.15,
    draw: (b) => {
      // Taut vertical bowstring
      b.line(5, 4, 5, 30, 1.0, '#fef3c7');
      // Curved carved bamboo & gold Himmapan recurve limbs
      b.curve(5, 4, 17, 10, 12, 17, 2.4, 3.4, JADE_DARK);
      b.curve(5, 30, 17, 24, 12, 17, 2.4, 3.4, JADE_DARK);
      b.curve(6, 5, 16, 10, 12, 17, 1.2, 2.0, JADE_MID);
      b.curve(6, 29, 16, 24, 12, 17, 1.2, 2.0, JADE_MID);
      // Golden tip nocks & central grip wrap
      b.curve(3, 2, 5, 4, 8, 5, 1.8, 1.8, GOLD_HI);
      b.curve(3, 32, 5, 30, 8, 29, 1.8, 1.8, GOLD_HI);
      b.rect(10, 14, 4, 6, GOLD_MID);
      b.rect(10, 15, 3, 4, CRIMSON_MID);
    },
  },
  staff: {
    w: 36,
    h: 18,
    gripX: 13,
    gripY: 9,
    scale: 1.18,
    draw: (b) => {
      b.line(2, 9, 26, 9, 2.4, WOOD_DARK);
      b.line(3, 8.5, 25, 8.5, 1.0, WOOD_HI);
      // Hanging sacred yellow Yant talisman strip
      b.rect(22, 10, 3, 6, '#fde047');
      b.set(23, 12, CRIMSON_MID);
      b.set(23, 14, CRIMSON_MID);
      // Ornate golden lotus prongs cradling spirit orb
      b.curve(24, 9, 28, 3, 32, 6, 1.8, 1.0, GOLD_HI);
      b.curve(24, 9, 28, 15, 32, 12, 1.8, 1.0, GOLD_MID);
      b.ellipse(29, 9, 3.8, 3.8, '#9333ea');
      b.ellipse(29, 9, 2.4, 2.4, '#e9d5ff');
      b.set(28, 8, '#ffffff');
    },
  },
  lute: {
    w: 28,
    h: 18,
    gripX: 14,
    gripY: 9,
    scale: 1.15,
    draw: (b) => {
      b.ellipse(8, 9, 6.0, 5.4, WOOD_MID);
      b.ellipse(8, 9, 4.0, 3.6, GOLD_MID);
      b.ellipse(8, 9, 1.8, 1.8, GOLD_SPEC);
      b.line(12, 9, 24, 9, 2.8, GOLD_MID);
      b.line(12, 8.5, 23, 8.5, 1.0, GOLD_SPEC);
      // Curved golden Naga headstock
      b.curve(22, 9, 25, 6, 23, 2, 2.4, 1.0, GOLD_HI);
      // Strings
      b.line(6, 8, 22, 8, 0.8, '#fffbeb');
      b.line(6, 10, 22, 10, 0.8, '#fffbeb');
    },
  },
  relic_sword: {
    w: 44,
    h: 18,
    gripX: 8,
    gripY: 9,
    scale: 1.24,
    draw: (b) => {
      b.line(3, 9, 12, 9, 2.6, CRIMSON_MID);
      b.ellipse(2, 9, 2.2, 2.4, GOLD_SPEC);
      b.curve(11, 9, 13, 4, 16, 2, 3.0, 1.0, GOLD_HI);
      b.curve(11, 9, 13, 14, 16, 16, 3.0, 1.0, GOLD_MID);
      // Radiant golden Phra Khan blade
      b.poly([[13, 5], [34, 5], [42, 9], [34, 13], [13, 13]], GOLD_DARK);
      b.poly([[14, 6], [34, 6], [41, 9], [34, 12], [14, 12]], GOLD_MID);
      b.poly([[14, 6], [33, 6.2], [40, 9], [14, 9]], GOLD_HI);
      b.line(16, 8.5, 38, 9, 1.3, '#ffffff');
      b.ellipse(12, 9, 1.8, 1.8, '#38bdf8');
      b.set(11.5, 8.5, '#ffffff');
    },
  },
};

export function ensureWeaponTextures(scene: Phaser.Scene): void {
  const S = 2;
  for (const [kind, def] of Object.entries(WEAPON_DEFS)) {
    const texKey = `wpn_${kind}`;
    if (scene.textures.exists(texKey)) scene.textures.remove(texKey);
    const c = document.createElement('canvas');
    c.width = def.w * S;
    c.height = def.h * S;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const buf = new WpnBuf(def.w, def.h);
    def.draw(buf);
    buf.flush(ctx, S, PIXEL_OUTLINE);
    const tex = scene.textures.addCanvas(texKey, c);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // Flexed bow draw variant with pulled bowstring + glowing emerald-gold nocked arrow!
  if (scene.textures.exists('wpn_bow_drawn')) scene.textures.remove('wpn_bow_drawn');
  {
    const w = 28;
    const h = 34;
    const c = document.createElement('canvas');
    c.width = w * S;
    c.height = h * S;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const b = new WpnBuf(w, h);
    // Pulled string angled sharply back!
    b.line(6, 5, 1, 17, 1.0, '#fef3c7');
    b.line(6, 29, 1, 17, 1.0, '#fef3c7');
    // Slightly bent recurve limbs under tension
    b.curve(6, 5, 17, 10, 12, 17, 2.4, 3.4, JADE_DARK);
    b.curve(6, 29, 17, 24, 12, 17, 2.4, 3.4, JADE_DARK);
    b.curve(7, 6, 16, 10, 12, 17, 1.2, 2.0, JADE_MID);
    b.curve(7, 28, 16, 24, 12, 17, 1.2, 2.0, JADE_MID);
    b.curve(4, 3, 6, 5, 9, 6, 1.8, 1.8, GOLD_HI);
    b.curve(4, 31, 6, 29, 9, 28, 1.8, 1.8, GOLD_HI);
    b.rect(10, 14, 4, 6, GOLD_MID);
    b.rect(10, 15, 3, 4, CRIMSON_MID);
    // Glowing nocked arrow stretching from string to past the riser!
    b.line(1, 17, 23, 17, 1.5, GOLD_HI);
    b.poly([[1, 15], [4, 17], [1, 19]], CRIMSON_HI);
    b.poly([[21, 14], [27, 17], [21, 20]], '#4ade80');
    b.set(24, 17, '#ffffff');
    b.flush(ctx, S, PIXEL_OUTLINE);
    const tex = scene.textures.addCanvas('wpn_bow_drawn', c);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // Crisp glowing arrow projectile & swing crescent arc VFX
  const makeVfx = (key: string, w: number, h: number, draw: (b: WpnBuf) => void) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const c = document.createElement('canvas');
    c.width = w * S;
    c.height = h * S;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const buf = new WpnBuf(w, h);
    draw(buf);
    buf.flush(ctx, S, PIXEL_OUTLINE);
    const tex = scene.textures.addCanvas(key, c);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };

  makeVfx('vfx_arrow', 22, 10, (b) => {
    b.poly([[1, 2], [6, 5], [1, 8]], CRIMSON_HI);
    b.line(3, 5, 16, 5, 1.6, GOLD_HI);
    b.poly([[15, 2], [21, 5], [15, 8]], '#4ade80');
    b.set(18, 5, '#ffffff');
  });

  makeVfx('vfx_slash_arc', 34, 42, (b) => {
    b.curve(4, 3, 30, 14, 10, 39, 1.6, 1.6, '#ffffff');
    b.curve(6, 5, 26, 15, 11, 36, 4.4, 2.2, '#fde047');
    b.curve(8, 7, 23, 16, 13, 33, 2.0, 1.0, '#ffffff');
  });

  makeVfx('vfx_note', 14, 14, (b) => {
    b.line(5, 3, 11, 3, 2.0, '#f472b6');
    b.line(10, 3, 10, 10, 1.6, '#f472b6');
    b.ellipse(7, 10, 2.6, 2.2, '#fde047');
    b.set(6.5, 9.5, '#ffffff');
  });

  makeVfx('vfx_loot_orb', 16, 16, (b) => {
    b.ellipse(8, 8, 5.2, 5.2, GOLD_MID);
    b.ellipse(8, 8, 3.6, 3.6, GOLD_HI);
    b.ellipse(7, 7, 1.6, 1.6, '#ffffff');
  });
}

/**
 * Exact chibi RIGHT hand pixel coordinates (gx, gy) on the 32x36 logical grid,
 * matched 1:1 against ChibiSpriteRenderer.ts arm drawings for every animation frame 0..17.
 */
export function getChibiHandAnchor(frameIndex: number): { gx: number; gy: number } {
  switch (frameIndex) {
    case 0: return { gx: 24, gy: 26 };    // idle 1
    case 1: return { gx: 24, gy: 27 };    // idle 2 (bob +1)
    case 2: return { gx: 25, gy: 25 };    // run 1
    case 3: return { gx: 25, gy: 24 };    // run 2
    case 4: return { gx: 21, gy: 22 };    // punch windup
    case 5: return { gx: 31, gy: 21.5 };  // straight punch lunge
    case 6: return { gx: 24, gy: 18.5 };  // kick windup
    case 7: return { gx: 22, gy: 18.5 };  // high kick
    case 8: return { gx: 20, gy: 21 };    // guard / parry crossed hands
    case 9: return { gx: 21, gy: 24 };    // hit stagger
    case 10: return { gx: 26, gy: 17 };   // jump arms lifted
    case 11: return { gx: 24, gy: 24 };   // fall descending
    case 12: return { gx: 21, gy: 13.5 }; // overhead slash windup (arms raised!)
    case 13: return { gx: 30, gy: 26 };   // heavy slash follow-through
    case 14: return { gx: 25, gy: 14 };   // cast raise high
    case 15: return { gx: 26, gy: 22 };   // cast release push
    case 16: return { gx: 24, gy: 21 };   // bow / ranged aim
    case 17: return { gx: 29, gy: 21 };   // ranged snap / spear thrust
    default: return { gx: 24, gy: 26 };
  }
}

export interface WeaponPoseResult {
  anchorGx: number;
  anchorGy: number;
  angleDeg: number;
  zLayer: 'front' | 'back';
  texVariant: 'normal' | 'drawn';
  scaleMult: number;
  /** Subtle extra hand lunge along facing X (in grid pixels) */
  thrustGx: number;
}

/**
 * Computes exact hand-locked weapon orientation, back/front z-order, and swing angle
 * for every weapon type across idle, run, jump, parry, and active attack progress (0..1).
 */
export function computeWeaponPose(
  kind: WeaponKind,
  frameIndex: number,
  animState: string,
  now: number,
  attackProgress: number | null
): WeaponPoseResult {
  const hand = getChibiHandAnchor(frameIndex);
  const breathe = Math.sin(now * (animState === 'run' ? 0.015 : 0.0042));

  // Guard / parry pose: hold weapon across front as shield
  if (frameIndex === 8 && attackProgress === null) {
    return {
      anchorGx: kind === 'bow' ? hand.gx + 3.5 : hand.gx - 1,
      anchorGy: hand.gy,
      angleDeg: kind === 'bow' ? 0 : -80,
      zLayer: 'front',
      texVariant: 'normal',
      scaleMult: 1,
      thrustGx: 0,
    };
  }

  // ACTIVE ATTACK PROGRESS (0 -> 1) — unique kinematics per weapon type!
  if (attackProgress !== null) {
    const p = Math.max(0, Math.min(1, attackProgress));
    switch (kind) {
      case 'greatsword': {
        // Heavy 2-handed overhead windup (back) -> blazing forward arc slam (front)
        if (p < 0.32) {
          const t = p / 0.32;
          return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -125 - t * 30, zLayer: 'back', texVariant: 'normal', scaleMult: 1.06, thrustGx: -2 * t };
        }
        const t = (p - 0.32) / 0.68;
        const ease = 1 - Math.pow(1 - t, 3);
        const ang = -155 + ease * 198;
        return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: ang, zLayer: ang < -82 ? 'back' : 'front', texVariant: 'normal', scaleMult: 1.12, thrustGx: ease * 2.5 };
      }
      case 'halberd': {
        // Wide sweeping war-glaive cleave extending far forward
        if (p < 0.28) {
          const t = p / 0.28;
          return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -135 - t * 25, zLayer: 'back', texVariant: 'normal', scaleMult: 1.04, thrustGx: -2 * t };
        }
        const t = (p - 0.28) / 0.72;
        const ease = 1 - Math.pow(1 - t, 2.6);
        const sweep = -160 + ease * 176;
        return { anchorGx: hand.gx + 1, anchorGy: hand.gy, angleDeg: sweep, zLayer: sweep < -82 ? 'back' : 'front', texVariant: 'normal', scaleMult: 1.12, thrustGx: Math.sin(t * Math.PI) * 4.5 };
      }
      case 'hammer': {
        // Heavy vertical lift behind shoulder -> snappy overhead forward smash!
        if (p < 0.36) {
          const t = p / 0.36;
          return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -124 - t * 28, zLayer: 'back', texVariant: 'normal', scaleMult: 1.06, thrustGx: -1 };
        }
        const t = (p - 0.36) / 0.64;
        const swing = 1 - Math.pow(1 - t, 2.6);
        const ang = -152 + swing * 212;
        return { anchorGx: hand.gx + 1, anchorGy: hand.gy, angleDeg: ang, zLayer: ang < -80 ? 'back' : 'front', texVariant: 'normal', scaleMult: 1.14, thrustGx: swing * 2.5 };
      }
      case 'bow': {
        // Upright braced draw with flexed bow + glowing arrow -> crisp recoil snap!
        if (p < 0.52) {
          return { anchorGx: hand.gx + 2, anchorGy: hand.gy - 0.5, angleDeg: -4, zLayer: 'front', texVariant: 'drawn', scaleMult: 1.04, thrustGx: -0.5 };
        }
        const t = (p - 0.52) / 0.48;
        return { anchorGx: hand.gx + 2, anchorGy: hand.gy - 0.5, angleDeg: -4 + Math.sin(t * Math.PI) * 10, zLayer: 'front', texVariant: 'normal', scaleMult: 1.0, thrustGx: -Math.sin(t * Math.PI) * 1.5 };
      }
      case 'spear': {
        // Rapid coiled pullback -> piercing long horizontal lunge thrust
        const poke = p < 0.25 ? -(p / 0.25) * 3 : Math.sin(((p - 0.25) / 0.75) * Math.PI) * 8.5;
        return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: 0, zLayer: 'front', texVariant: 'normal', scaleMult: 1.06, thrustGx: poke };
      }
      case 'krabi':
      case 'relic_sword': {
        if (p < 0.25) {
          return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -120, zLayer: 'back', texVariant: 'normal', scaleMult: 1.06, thrustGx: -1 };
        }
        const t = (p - 0.25) / 0.75;
        const ease = 1 - Math.pow(1 - t, 3);
        return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -120 + ease * 165, zLayer: 'front', texVariant: 'normal', scaleMult: 1.1, thrustGx: ease * 2 };
      }
      case 'daggers': {
        const swing = -70 + Math.sin(p * Math.PI) * 140;
        return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: swing, zLayer: 'front', texVariant: 'normal', scaleMult: 1.08, thrustGx: Math.sin(p * Math.PI) * 4 };
      }
      case 'staff': {
        const raise = Math.sin(p * Math.PI);
        return { anchorGx: hand.gx, anchorGy: hand.gy - raise * 1.5, angleDeg: -75 + raise * 38, zLayer: 'front', texVariant: 'normal', scaleMult: 1.08, thrustGx: raise * 1.5 };
      }
      case 'lute': {
        return { anchorGx: hand.gx - 3, anchorGy: hand.gy, angleDeg: 18 + Math.sin(p * Math.PI * 2) * 14, zLayer: 'front', texVariant: 'normal', scaleMult: 1.06, thrustGx: 0 };
      }
      case 'rope_wraps':
      default: {
        const jab = Math.sin(p * Math.PI);
        return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -12 + jab * 14, zLayer: 'front', texVariant: 'normal', scaleMult: 1.0 + jab * 0.35, thrustGx: jab * 2.5 };
      }
    }
  }

  // RESTING / RUNNING / JUMPING GRIPS — locked to pixel hand with natural z-layer!
  const runTilt = animState === 'run' ? 12 : animState === 'jump' ? -10 : 0;
  switch (kind) {
    case 'greatsword':
      // Heroic diagonal shoulder-rest BEHIND character body
      return { anchorGx: hand.gx - 2, anchorGy: hand.gy - 3, angleDeg: -128 + breathe * 3 + runTilt, zLayer: 'back', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'halberd':
      // Regal tall diagonal carry BEHIND shoulder
      return { anchorGx: hand.gx - 1, anchorGy: hand.gy - 3, angleDeg: -108 + breathe * 2.5 + runTilt * 0.8, zLayer: 'back', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'hammer':
      // Heavy war-club resting solidly across back shoulder
      return { anchorGx: hand.gx - 1.5, anchorGy: hand.gy - 5, angleDeg: -124 + breathe * 2.5 + runTilt * 0.7, zLayer: 'back', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'spear':
      // Angled battle-ready spear (slides behind torso while running)
      return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: animState === 'run' ? -145 : -24 + breathe * 2.5, zLayer: animState === 'run' ? 'back' : 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'bow':
      // Held cleanly forward upright in front hand!
      return { anchorGx: hand.gx + 2.5, anchorGy: hand.gy - 3, angleDeg: 3 + breathe * 2, zLayer: 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'staff':
      return { anchorGx: hand.gx, anchorGy: hand.gy - 1, angleDeg: -82 + breathe * 2.5 + runTilt * 0.4, zLayer: 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'krabi':
      return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -34 + breathe * 3.5 + runTilt, zLayer: 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'relic_sword':
      return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -38 + breathe * 3 + runTilt, zLayer: 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'lute':
      return { anchorGx: hand.gx - 4, anchorGy: hand.gy, angleDeg: 18 + breathe * 3, zLayer: 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'daggers':
      return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: 132 + breathe * 5 - runTilt, zLayer: 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
    case 'rope_wraps':
    default:
      return { anchorGx: hand.gx, anchorGy: hand.gy, angleDeg: -10 + breathe * 4, zLayer: 'front', texVariant: 'normal', scaleMult: 1, thrustGx: 0 };
  }
}

export function getWeaponPivot(kind: WeaponKind, variant: 'normal' | 'drawn' = 'normal'): { ox: number; oy: number; scale: number } {
  if (kind === 'bow' && variant === 'drawn') {
    return { ox: 12 / 28, oy: 17 / 34, scale: WEAPON_DEFS.bow.scale };
  }
  const d = WEAPON_DEFS[kind] || WEAPON_DEFS.rope_wraps;
  return { ox: d.gripX / d.w, oy: d.gripY / d.h, scale: d.scale };
}

/**
 * Spawns rich attack VFX synced with the weapon's exact strike moment & reach
 * (never moves or fights the hand-anchored weapon sprite itself!).
 */
export function spawnWeaponAttackVfx(
  scene: Phaser.Scene,
  kind: WeaponKind,
  originX: number,
  originY: number,
  groundY: number,
  facing: 1 | -1,
  color: number
): void {
  const f = facing;

  switch (kind) {
    case 'greatsword': {
      scene.time.delayedCall(110, () => {
        const arc = scene.add
          .sprite(originX + f * 52, originY - 6, 'vfx_slash_arc')
          .setFlipX(f === -1)
          .setTint(color)
          .setScale(1.75)
          .setDepth(16);
        scene.tweens.add({
          targets: arc,
          x: arc.x + f * 24,
          alpha: 0,
          scaleX: arc.scaleX * 1.25,
          duration: 240,
          ease: 'Cubic.easeOut',
          onComplete: () => arc.destroy(),
        });
      });
      break;
    }
    case 'halberd': {
      scene.time.delayedCall(95, () => {
        const sweep = scene.add
          .sprite(originX + f * 72, originY - 8, 'vfx_slash_arc')
          .setFlipX(f === -1)
          .setTint(0x38bdf8)
          .setScale(2.05, 1.45)
          .setDepth(16);
        const streak = scene.add.rectangle(originX + f * 86, originY - 4, 110, 7, 0xe0f2fe, 0.92).setDepth(16);
        scene.tweens.add({
          targets: [sweep, streak],
          x: `+=${f * 26}`,
          alpha: 0,
          duration: 250,
          ease: 'Cubic.easeOut',
          onComplete: () => { sweep.destroy(); streak.destroy(); },
        });
      });
      break;
    }
    case 'hammer': {
      scene.time.delayedCall(180, () => {
        const ring = scene.add.ellipse(originX + f * 54, groundY, 96, 22, color, 0.72).setDepth(15);
        const core = scene.add.ellipse(originX + f * 54, groundY, 44, 10, 0xfef08a, 0.9).setDepth(16);
        scene.tweens.add({
          targets: ring,
          scaleX: 2.0,
          scaleY: 1.5,
          alpha: 0,
          duration: 320,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
        scene.tweens.add({
          targets: core,
          scaleX: 1.6,
          alpha: 0,
          duration: 220,
          onComplete: () => core.destroy(),
        });
        scene.cameras.main.shake(130, 0.009);
      });
      break;
    }
    case 'bow': {
      scene.time.delayedCall(135, () => {
        const arrow = scene.add
          .sprite(originX + f * 26, originY - 6, 'vfx_arrow')
          .setFlipX(f === -1)
          .setScale(1.35)
          .setDepth(16);
        scene.tweens.add({
          targets: arrow,
          x: originX + f * 380,
          duration: 280,
          ease: 'Linear',
          onComplete: () => arrow.destroy(),
        });
      });
      break;
    }
    case 'spear': {
      scene.time.delayedCall(75, () => {
        const thrust = scene.add.rectangle(originX + f * 72, originY - 2, 92, 6, 0x2dd4bf, 0.92).setDepth(16);
        const tip = scene.add.triangle(originX + f * 116, originY - 2, 0, -8, f * 18, 0, 0, 8, 0xe0f2fe).setDepth(16);
        scene.tweens.add({
          targets: [thrust, tip],
          x: `+=${f * 26}`,
          alpha: 0,
          duration: 190,
          onComplete: () => { thrust.destroy(); tip.destroy(); },
        });
      });
      break;
    }
    case 'krabi':
    case 'relic_sword': {
      scene.time.delayedCall(80, () => {
        const arc = scene.add
          .sprite(originX + f * 44, originY - 4, 'vfx_slash_arc')
          .setFlipX(f === -1)
          .setTint(color)
          .setScale(kind === 'relic_sword' ? 1.65 : 1.25)
          .setDepth(16);
        scene.tweens.add({
          targets: arc,
          alpha: 0,
          scaleX: arc.scaleX * 1.3,
          duration: 220,
          onComplete: () => arc.destroy(),
        });
      });
      break;
    }
    case 'staff': {
      const sigil = scene.add.sprite(originX + f * 44, originY - 10, 'vfx_sigil').setTint(color).setScale(0.7).setDepth(16);
      scene.tweens.add({ targets: sigil, scale: 1.65, angle: 180, alpha: 0, duration: 360, onComplete: () => sigil.destroy() });
      break;
    }
    case 'lute': {
      for (let i = 0; i < 3; i++) {
        const note = scene.add.sprite(originX + f * 22, originY - 8 + i * 8, 'vfx_note').setScale(1.1).setDepth(16);
        scene.tweens.add({
          targets: note,
          x: originX + f * (170 + i * 44),
          y: originY - 28 + (i - 1) * 22,
          alpha: 0,
          duration: 460,
          onComplete: () => note.destroy(),
        });
      }
      break;
    }
    case 'daggers': {
      const s1 = scene.add.rectangle(originX + f * 38, originY - 2, 52, 5, color, 0.95).setAngle(40).setDepth(16);
      const s2 = scene.add.rectangle(originX + f * 38, originY - 2, 52, 5, 0xffffff, 0.9).setAngle(-40).setDepth(16);
      scene.tweens.add({ targets: [s1, s2], alpha: 0, scaleX: 1.4, duration: 190, onComplete: () => { s1.destroy(); s2.destroy(); } });
      break;
    }
    case 'rope_wraps':
    default: {
      const fist = scene.add.circle(originX + f * 38, originY - 4, 15, color, 0.65).setDepth(16);
      scene.tweens.add({ targets: fist, scale: 2.1, alpha: 0, duration: 220, onComplete: () => fist.destroy() });
      break;
    }
  }
}
