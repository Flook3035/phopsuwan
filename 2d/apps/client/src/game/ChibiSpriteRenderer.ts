import { DEFAULT_APPEARANCE, type CharacterAppearance, type JobClassId } from '@phop-suwan/shared';

// Crisp anime pixel-art outline color (dark plum-indigo like classic cute chibi pixel sprites)
export const PIXEL_OUTLINE = '#2c1540';
export const CHIBI_GRID_W = 32;
export const CHIBI_GRID_H = 36;
export const CHIBI_SCALE = 2; // Output frame is 64x72 crisp unblurred pixels
export const CHIBI_FRAME_W = CHIBI_GRID_W * CHIBI_SCALE;
export const CHIBI_FRAME_H = CHIBI_GRID_H * CHIBI_SCALE;
export const CHIBI_FRAME_COUNT = 18;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shadeHex(hex: string, factor: number): string {
  try {
    const [r, g, b] = hexToRgb(hex);
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    const rr = clamp(factor >= 0 ? r + (255 - r) * factor : r * (1 + factor));
    const gg = clamp(factor >= 0 ? g + (255 - g) * factor : g * (1 + factor));
    const bb = clamp(factor >= 0 ? b + (255 - b) * factor : b * (1 + factor));
    return `rgb(${rr},${gg},${bb})`;
  } catch {
    return hex;
  }
}

export function defaultAppearanceForClass(jobClass: JobClassId): CharacterAppearance {
  switch (jobClass) {
    case 'THAI_MARTIAL_ARTS':
      return { ...DEFAULT_APPEARANCE, skin: '#f5cfa8', hairStyle: 'spiky', hairColor: '#2a203b', eyeStyle: 'determined', eyeColor: '#f59e0b', mouthStyle: 'grin', outfitStyle: 'muay_thai', outfitColor: '#b91c1c', accessory: 'mongkhon', backItem: 'red_cape' };
    case 'NECROMANCER_OCCULT':
      return { ...DEFAULT_APPEARANCE, skin: '#fce3d2', hairStyle: 'side_sweep', hairColor: '#3b1d5e', eyeStyle: 'mystic', eyeColor: '#c084fc', mouthStyle: 'serious', outfitStyle: 'occult_robe', outfitColor: '#581c87', accessory: 'yaksha_mask', backItem: 'khoy_scroll' };
    case 'WILD_HUNTER':
      return { ...DEFAULT_APPEARANCE, skin: '#ecc29f', hairStyle: 'messy', hairColor: '#5a3524', eyeStyle: 'anime', eyeColor: '#10b981', mouthStyle: 'smile', outfitStyle: 'ranger', outfitColor: '#166534', accessory: 'bamboo_hat', backItem: 'bamboo_quiver' };
    case 'SPIRIT_SUMMONER':
      return { ...DEFAULT_APPEARANCE, skin: '#ffe4cf', hairStyle: 'braided_long', hairColor: '#3a222a', eyeStyle: 'sparkle', eyeColor: '#f59e0b', mouthStyle: 'smile', outfitStyle: 'lanna_silk', outfitColor: '#9f1239', accessory: 'lotus_crown', backItem: 'spirit_orbs' };
    case 'LEK_LAI_WARLORD':
      return { ...DEFAULT_APPEARANCE, skin: '#e8b994', hairStyle: 'warrior_topknot', hairColor: '#cbd5e1', eyeStyle: 'determined', eyeColor: '#38bdf8', mouthStyle: 'serious', outfitStyle: 'siam_armor', outfitColor: '#334155', accessory: 'chada_crown', backItem: 'red_cape' };
    case 'ARCANE_ENGINEER':
      return { ...DEFAULT_APPEARANCE, skin: '#f5cfa8', hairStyle: 'bob', hairColor: '#312e81', eyeStyle: 'anime', eyeColor: '#f59e0b', mouthStyle: 'grin', outfitStyle: 'mor_hom', outfitColor: '#273a6e', accessory: 'pha_khao_ma', backItem: 'khoy_scroll' };
    case 'MYSTIC_MINSTREL':
      return { ...DEFAULT_APPEARANCE, skin: '#ffe7d4', hairStyle: 'ponytail', hairColor: '#4c1d3d', eyeStyle: 'happy', eyeColor: '#e11d48', mouthStyle: 'grin', outfitStyle: 'festival_tunic', outfitColor: '#b45309', accessory: 'feather_band', backItem: 'gold_sash' };
    case 'AYUTTHAYA_SHADOW':
      return { ...DEFAULT_APPEARANCE, skin: '#eec6a8', hairStyle: 'messy', hairColor: '#1e1b4b', eyeStyle: 'cool', eyeColor: '#fbbf24', mouthStyle: 'serious', outfitStyle: 'ranger', outfitColor: '#1e1b4b', accessory: 'hanuman_ears', backItem: 'none' };
    default:
      return { ...DEFAULT_APPEARANCE };
  }
}

export function normalizeAppearance(raw: unknown, jobClass?: JobClassId): CharacterAppearance {
  const base = jobClass ? defaultAppearanceForClass(jobClass) : DEFAULT_APPEARANCE;
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CharacterAppearance>;
  return {
    skin: typeof r.skin === 'string' ? r.skin : base.skin,
    hairStyle: r.hairStyle || base.hairStyle,
    hairColor: typeof r.hairColor === 'string' ? r.hairColor : base.hairColor,
    eyeStyle: r.eyeStyle || base.eyeStyle,
    eyeColor: typeof r.eyeColor === 'string' ? r.eyeColor : base.eyeColor,
    mouthStyle: r.mouthStyle || base.mouthStyle || 'smile',
    outfitStyle: r.outfitStyle || base.outfitStyle,
    outfitColor: typeof r.outfitColor === 'string' ? r.outfitColor : base.outfitColor,
    accessory: r.accessory || base.accessory,
    backItem: r.backItem || base.backItem || 'none',
    blush: typeof r.blush === 'boolean' ? r.blush : base.blush,
  };
}

export function appearanceKey(a: CharacterAppearance): string {
  return `chibi_${a.skin}_${a.hairStyle}_${a.hairColor}_${a.eyeStyle}_${a.eyeColor}_${a.mouthStyle}_${a.outfitStyle}_${a.outfitColor}_${a.accessory}_${a.backItem}_${a.blush ? 1 : 0}`.replace(/#/g, '');
}

/**
 * Draws a cute Siam-fantasy anime chibi pixel character with thick plum outlines (#2c1540),
 * back capes/orbs/halos, 10 hairstyles, 8 eye styles, 5 mouths, 10 Thai outfits, and 12 accessories.
 */
export function drawChibiFrame(
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  scale: number,
  rawApp: CharacterAppearance,
  frameIndex: number,
  options?: { showShadow?: boolean; facing?: 1 | -1 }
): void {
  const a = normalizeAppearance(rawApp);
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(offsetX + x * scale), Math.round(offsetY + y * scale), Math.round(w * scale), Math.round(h * scale));
  };

  ctx.save();
  if (options?.facing === -1) {
    ctx.translate(offsetX * 2 + CHIBI_GRID_W * scale, 0);
    ctx.scale(-1, 1);
  }

  const O = PIXEL_OUTLINE;
  const skinShadow = shadeHex(a.skin, -0.14);
  const hairLight = shadeHex(a.hairColor, 0.45);
  const hairDark = shadeHex(a.hairColor, -0.2);
  const outfitLight = shadeHex(a.outfitColor, 0.25);
  const outfitDark = shadeHex(a.outfitColor, -0.28);
  const sandalStrap = a.outfitStyle === 'muay_thai' ? '#f5efe2' : '#78350f';
  const sandalSole = '#3f2213';

  // Per-frame distinct body kinematics (18 frames total):
  // 0-1: idle | 2-3: run | 4-5: punch jab/straight | 6-7: high kick/knee |
  // 8: guard/parry | 9: hit stagger | 10-11: jump/fall |
  // 12-13: overhead slash/slam | 14-15: spell cast/summon | 16-17: ranged/lute/thrust
  let bob = 0;
  let lean = 0;
  let legLX = 10;
  let legLY = 28;
  let legRX = 17;
  let legRY = 28;
  let kickExtended = false;
  if (frameIndex === 1) {
    bob = 1;
  } else if (frameIndex === 2) {
    bob = -1; lean = 2; legLX = 7; legLY = 26; legRX = 19; legRY = 29;
  } else if (frameIndex === 3) {
    bob = 0; lean = 2; legLX = 18; legLY = 26; legRX = 8; legRY = 29;
  } else if (frameIndex === 4) {
    // Punch windup: coil torso back, braced wide stance
    bob = 1; lean = -2; legLX = 8; legLY = 28; legRX = 19; legRY = 28;
  } else if (frameIndex === 5) {
    // Explosive straight punch: lunge forward!
    bob = 1; lean = 4; legLX = 6; legLY = 28; legRX = 19; legRY = 27;
  } else if (frameIndex === 6) {
    // Kick / knee windup: knee tucked high
    bob = -1; lean = 0; legLX = 11; legLY = 28; legRX = 19; legRY = 23;
  } else if (frameIndex === 7) {
    // High roundhouse kick extended far forward!
    bob = -1; lean = -2; legLX = 11; legLY = 28; legRX = 21; legRY = 22; kickExtended = true;
  } else if (frameIndex === 8) {
    // Parry guard crouch
    bob = 2; lean = -1; legLX = 8; legLY = 28; legRX = 19; legRY = 28;
  } else if (frameIndex === 9) {
    // Hit stagger backward
    bob = -1; lean = -3; legLX = 9; legLY = 27; legRX = 18; legRY = 29;
  } else if (frameIndex === 10) {
    // Jump rising (knees tucked)
    bob = -3; lean = 1; legLX = 9; legLY = 25; legRX = 18; legRY = 24;
  } else if (frameIndex === 11) {
    // Fall descending (legs stretched)
    bob = -1; lean = 0; legLX = 9; legLY = 29; legRX = 18; legRY = 29;
  } else if (frameIndex === 12) {
    // Heavy overhead slash windup
    bob = -1; lean = -2; legLX = 9; legLY = 28; legRX = 19; legRY = 28;
  } else if (frameIndex === 13) {
    // Heavy slash follow-through lunge downward
    bob = 2; lean = 4; legLX = 7; legLY = 28; legRX = 20; legRY = 27;
  } else if (frameIndex === 14) {
    // Spell cast levitating channel
    bob = -2; lean = 0; legLX = 10; legLY = 27; legRX = 17; legRY = 28;
  } else if (frameIndex === 15) {
    // Spell release thrust
    bob = 0; lean = 2; legLX = 8; legLY = 28; legRX = 19; legRY = 28;
  } else if (frameIndex === 16) {
    // Bow / lute / spear aim pullback
    bob = 1; lean = -1; legLX = 8; legLY = 28; legRX = 18; legRY = 28;
  } else if (frameIndex === 17) {
    // Ranged recoil / spear lunge
    bob = 1; lean = 3; legLX = 7; legLY = 28; legRX = 20; legRY = 28;
  }

  const isHit = frameIndex === 9;

  // Soft ground shadow (smaller when airborne)
  if (options?.showShadow !== false && frameIndex !== 10 && frameIndex !== 11) {
    px(8 + Math.round(lean * 0.4), 33, 16, 2, 'rgba(44,21,64,0.34)');
    px(10 + Math.round(lean * 0.4), 32, 12, 1, 'rgba(44,21,64,0.2)');
  } else if (options?.showShadow !== false) {
    px(11, 33, 10, 2, 'rgba(44,21,64,0.22)');
  }

  // ── 0. Back Item / Cape / Sacred Halo / Orbs / Scroll / Quiver ──
  const wave = frameIndex % 2 === 0 ? 0 : 1;
  if (a.backItem === 'red_cape') {
    px(4 + lean - wave, 20 + bob, 24, 11, O);
    px(5 + lean - wave, 21 + bob, 22, 9, '#991b1b');
    px(6 + lean - wave, 21 + bob, 8, 8, '#dc2626');
    px(5 + lean - wave, 29 + bob, 22, 1, '#fbbf24');
  } else if (a.backItem === 'gold_sash') {
    px(2 + lean, 16 + bob + wave, 5, 13, O);
    px(3 + lean, 17 + bob + wave, 3, 11, '#fbbf24');
    px(25 + lean, 16 + bob - wave, 5, 13, O);
    px(26 + lean, 17 + bob - wave, 3, 11, '#fde047');
    px(4 + lean, 14 + bob, 24, 2, '#f59e0b');
  } else if (a.backItem === 'spirit_orbs') {
    px(2 + lean, 10 + bob + wave, 4, 4, O);
    px(3 + lean, 11 + bob + wave, 2, 2, '#38bdf8');
    px(26 + lean, 10 + bob - wave, 4, 4, O);
    px(27 + lean, 11 + bob - wave, 2, 2, '#c084fc');
    px(3 + lean, 21 + bob - wave, 3, 3, '#fde047');
    px(26 + lean, 21 + bob + wave, 3, 3, '#fde047');
  } else if (a.backItem === 'khoy_scroll') {
    px(3 + lean, 13 + bob, 6, 15, O);
    px(4 + lean, 14 + bob, 4, 13, '#fef3c7');
    px(4 + lean, 16 + bob, 4, 2, '#dc2626');
    px(4 + lean, 22 + bob, 4, 2, '#dc2626');
    px(4 + lean, 13 + bob, 4, 1, '#d97706');
  } else if (a.backItem === 'bamboo_quiver') {
    px(23 + lean, 13 + bob, 6, 13, O);
    px(24 + lean, 14 + bob, 4, 11, '#92400e');
    px(24 + lean, 11 + bob, 1, 3, '#fef08a');
    px(26 + lean, 10 + bob, 1, 4, '#ef4444');
    px(27 + lean, 11 + bob, 1, 3, '#4ade80');
  } else if (a.backItem === 'golden_halo') {
    px(7 + lean, 2 + bob, 18, 1, '#fbbf24');
    px(4 + lean, 4 + bob, 3, 14, 'rgba(253,224,71,0.55)');
    px(25 + lean, 4 + bob, 3, 14, 'rgba(253,224,71,0.55)');
    px(6 + lean, 3 + bob, 20, 14, 'rgba(251,191,36,0.2)');
    px(5 + lean, 8 + bob, 2, 2, '#fef08a');
    px(25 + lean, 8 + bob, 2, 2, '#fef08a');
  }

  // ── 1. Back Hair ───────────────────────────────────────────
  if (a.hairStyle === 'long' || a.hairStyle === 'braided_long') {
    px(6 + lean, 11 + bob, 20, 14, O);
    px(7 + lean, 12 + bob, 18, 12, hairDark);
    px(8 + lean, 13 + bob, 16, 10, a.hairColor);
    if (a.hairStyle === 'braided_long') {
      px(23 + lean, 17 + bob, 5, 11, O);
      px(24 + lean, 18 + bob, 3, 9, a.hairColor);
      px(24 + lean, 20 + bob, 3, 1, '#fbbf24');
      px(24 + lean, 24 + bob, 3, 1, '#fbbf24');
    }
  } else if (a.hairStyle === 'ponytail') {
    px(22 + lean, 10 + bob, 6, 4, O);
    px(24 + lean, 13 + bob, 5, 8, O);
    px(23 + lean, 11 + bob, 4, 2, hairLight);
    px(25 + lean, 13 + bob, 3, 7, a.hairColor);
    px(24 + lean, 12 + bob, 2, 2, '#dc2626');
  } else if (a.hairStyle === 'twin_buns') {
    px(5 + lean, 5 + bob, 5, 5, O);
    px(6 + lean, 6 + bob, 3, 3, a.hairColor);
    px(6 + lean, 6 + bob, 2, 1, hairLight);
    px(22 + lean, 5 + bob, 5, 5, O);
    px(23 + lean, 6 + bob, 3, 3, a.hairColor);
    px(23 + lean, 6 + bob, 2, 1, hairLight);
  } else if (a.hairStyle === 'warrior_topknot') {
    px(12 + lean, 2 + bob, 8, 6, O);
    px(13 + lean, 3 + bob, 6, 4, a.hairColor);
    px(13 + lean, 6 + bob, 6, 1, '#fbbf24'); // gold bun ring
    px(15 + lean, 0 + bob, 2, 3, '#dc2626'); // crimson hair tie
  }

  // ── 2. Dynamic Legs & Kicks ────────────────────────────────
  px(legLX + lean, legLY, 5, 6, O);
  px(legLX + 1 + lean, legLY, 3, 2, a.skin);
  px(legLX + 1 + lean, legLY + 2, 3, 1, a.outfitStyle === 'muay_thai' ? '#f5efe2' : shadeHex(a.outfitColor, -0.1));
  px(legLX + 1 + lean, legLY + 3, 3, 1, a.outfitStyle === 'muay_thai' ? a.skin : sandalStrap);
  px(legLX + 1 + lean, legLY + 4, 3, 1, a.outfitStyle === 'muay_thai' ? '#d9b38c' : sandalSole);

  if (kickExtended) {
    // Extended high Muay Thai kick leg stretched forward horizontally!
    px(legRX + lean - 2, legRY, 11, 5, O);
    px(legRX + lean - 1, legRY + 1, 5, 3, a.skin);
    px(legRX + lean + 4, legRY + 1, 4, 3, a.outfitStyle === 'muay_thai' ? '#f5efe2' : sandalStrap);
  } else {
    px(legRX + lean, legRY, 5, 6, O);
    px(legRX + 1 + lean, legRY, 3, 2, a.skin);
    px(legRX + 1 + lean, legRY + 2, 3, 1, a.outfitStyle === 'muay_thai' ? '#f5efe2' : shadeHex(a.outfitColor, -0.1));
    px(legRX + 1 + lean, legRY + 3, 3, 1, a.outfitStyle === 'muay_thai' ? a.skin : sandalStrap);
    px(legRX + 1 + lean, legRY + 4, 3, 1, a.outfitStyle === 'muay_thai' ? '#d9b38c' : sandalSole);
  }

  // ── 3. Torso / 10 Thai-Fantasy Outfits ─────────────────────
  px(8 + lean, 20 + bob, 16, 9, O);
  px(9 + lean, 21 + bob, 14, 7, a.outfitColor);

  const bareArms = a.outfitStyle === 'muay_thai' || a.outfitStyle === 'hermit_cloth';
  const handCol = a.outfitStyle === 'muay_thai' ? '#f5efe2' : a.skin;
  const sleeveCol = bareArms ? a.skin : outfitLight;

  // Dynamic arms per animation state!
  let armLY = 21;
  let armRY = 21;
  if (frameIndex === 2) {
    // Running swing
    px(5 + lean, 20 + bob, 4, 7, O); px(6 + lean, 21 + bob, 2, 3, sleeveCol); px(6 + lean, 24 + bob, 2, 2, handCol);
    px(22 + lean, 22 + bob, 4, 6, O); px(23 + lean, 23 + bob, 2, 2, sleeveCol); px(23 + lean, 25 + bob, 2, 2, handCol);
  } else if (frameIndex === 3) {
    px(6 + lean, 22 + bob, 4, 6, O); px(7 + lean, 23 + bob, 2, 2, sleeveCol); px(7 + lean, 25 + bob, 2, 2, handCol);
    px(22 + lean, 19 + bob, 4, 7, O); px(23 + lean, 20 + bob, 2, 3, sleeveCol); px(23 + lean, 23 + bob, 2, 2, handCol);
  } else if (frameIndex === 4) {
    // Punch windup: front fist pulled tightly near chest, back fist coiled low!
    px(4 + lean, 22 + bob, 5, 5, O); px(5 + lean, 23 + bob, 3, 3, handCol);
    px(22 + lean, 19 + bob, 4, 5, O); px(23 + lean, 20 + bob, 2, 3, handCol);
  } else if (frameIndex === 5) {
    // Explosive straight punch: huge horizontal punching arm extended right!
    px(6 + lean, 21 + bob, 3, 6, O); px(7 + lean, 22 + bob, 2, 3, handCol);
    px(21 + lean, 18 + bob, 11, 5, O);
    px(22 + lean, 19 + bob, 5, 3, sleeveCol);
    px(27 + lean, 19 + bob, 4, 3, handCol);
  } else if (frameIndex === 6 || frameIndex === 7) {
    // Kick guard arms raised high for balance
    px(4 + lean, 16 + bob, 4, 6, O); px(5 + lean, 17 + bob, 2, 4, handCol);
    px(22 + lean, 17 + bob, 4, 5, O); px(23 + lean, 18 + bob, 2, 3, handCol);
  } else if (frameIndex === 8) {
    // Guard / Parry crossed arms right in front!
    px(11 + lean, 18 + bob, 4, 7, O); px(12 + lean, 19 + bob, 2, 5, handCol);
    px(19 + lean, 17 + bob, 4, 8, O); px(20 + lean, 18 + bob, 2, 6, handCol);
  } else if (frameIndex === 10) {
    // Jump arms lifted
    px(4 + lean, 17 + bob, 4, 6, O); px(5 + lean, 18 + bob, 2, 4, handCol);
    px(23 + lean, 17 + bob, 4, 6, O); px(24 + lean, 18 + bob, 2, 4, handCol);
  } else if (frameIndex === 12) {
    // Heavy overhead slash windup: both arms high above head!
    px(6 + lean, 12 + bob, 4, 8, O); px(7 + lean, 13 + bob, 2, 6, sleeveCol);
    px(21 + lean, 11 + bob, 4, 8, O); px(22 + lean, 12 + bob, 2, 6, handCol);
  } else if (frameIndex === 13) {
    // Heavy slash follow-through low-forward
    px(5 + lean, 21 + bob, 4, 6, O); px(6 + lean, 22 + bob, 2, 4, handCol);
    px(22 + lean, 22 + bob, 9, 5, O); px(23 + lean, 23 + bob, 4, 3, sleeveCol); px(27 + lean, 23 + bob, 3, 3, handCol);
  } else if (frameIndex === 14) {
    // Spell cast: right hand floating high channeling aura
    px(6 + lean, 20 + bob, 3, 6, O); px(7 + lean, 21 + bob, 2, 4, sleeveCol);
    px(23 + lean, 13 + bob, 4, 8, O); px(24 + lean, 14 + bob, 2, 6, handCol);
  } else if (frameIndex === 15) {
    // Spell release: both arms pushing forward releasing energy
    px(20 + lean, 18 + bob, 8, 4, O); px(21 + lean, 19 + bob, 6, 2, handCol);
    px(22 + lean, 22 + bob, 8, 4, O); px(23 + lean, 23 + bob, 6, 2, handCol);
  } else if (frameIndex === 16) {
    // Bow / lute / spear aim pullback
    px(4 + lean, 19 + bob, 5, 4, O); px(5 + lean, 20 + bob, 3, 2, handCol);
    px(22 + lean, 19 + bob, 6, 4, O); px(23 + lean, 20 + bob, 4, 2, handCol);
  } else if (frameIndex === 17) {
    // Ranged recoil / spear thrust snap
    px(5 + lean, 19 + bob, 4, 5, O); px(6 + lean, 20 + bob, 2, 3, handCol);
    px(22 + lean, 19 + bob, 9, 4, O); px(23 + lean, 20 + bob, 7, 2, handCol);
  } else {
    // Default idle arms
    px(6 + lean, armLY + bob, 3, 7, O);
    px(7 + lean, armLY + 1 + bob, 2, 3, sleeveCol);
    px(7 + lean, armLY + 4 + bob, 2, 2, a.skin);
    px(23 + lean, armRY + bob, 3, 7, O);
    px(23 + lean, armRY + 1 + bob, 2, 3, sleeveCol);
    px(23 + lean, armRY + 4 + bob, 2, 2, a.skin);
  }

  if (a.outfitStyle === 'mor_hom') {
    px(11 + lean, 20 + bob, 10, 1, '#fde68a');
    px(15 + lean, 21 + bob, 2, 3, '#f8fafc');
    px(9 + lean, 23 + bob, 14, 2, '#b91c1c');
    px(11 + lean, 23 + bob, 2, 2, '#fde68a');
    px(15 + lean, 23 + bob, 2, 2, '#fde68a');
    px(19 + lean, 23 + bob, 2, 2, '#fde68a');
    px(9 + lean, 25 + bob, 14, 3, outfitDark);
    px(7 + lean, armLY + 3 + bob, 2, 1, '#f5efe2');
    px(23 + lean, armRY + 3 + bob, 2, 1, '#f5efe2');
  } else if (a.outfitStyle === 'thai_chut') {
    px(9 + lean, 21 + bob, 4, 2, '#fde047');
    px(12 + lean, 22 + bob, 5, 2, '#fbbf24');
    px(16 + lean, 23 + bob, 6, 2, '#f59e0b');
    px(9 + lean, 25 + bob, 14, 1, '#fde047');
    px(9 + lean, 26 + bob, 14, 2, outfitDark);
  } else if (a.outfitStyle === 'muay_thai') {
    px(10 + lean, 21 + bob, 12, 4, a.skin);
    px(11 + lean, 21 + bob, 1, 3, '#b91c1c');
    px(14 + lean, 21 + bob, 4, 2, '#78350f');
    px(15 + lean, 22 + bob, 2, 2, '#d97706');
    px(9 + lean, 25 + bob, 14, 1, '#fbbf24');
    px(9 + lean, 26 + bob, 14, 2, a.outfitColor);
    px(7 + lean, armLY + 1 + bob, 2, 1, '#dc2626');
    px(23 + lean, armRY + 1 + bob, 2, 1, '#dc2626');
    px(7 + lean, armLY + 4 + bob, 2, 2, '#f5efe2');
    px(23 + lean, armRY + 4 + bob, 2, 2, '#f5efe2');
  } else if (a.outfitStyle === 'occult_robe') {
    px(10 + lean, 21 + bob, 12, 7, '#f8fafc');
    px(9 + lean, 21 + bob, 3, 7, a.outfitColor);
    px(20 + lean, 21 + bob, 3, 7, a.outfitColor);
    px(15 + lean, 21 + bob, 2, 5, '#fde047');
    px(15 + lean, 23 + bob, 2, 1, '#dc2626');
  } else if (a.outfitStyle === 'ranger') {
    px(9 + lean, 20 + bob, 14, 2, '#f59e0b');
    px(9 + lean, 25 + bob, 14, 1, '#451a03');
    px(15 + lean, 25 + bob, 2, 1, '#fde047');
    px(9 + lean, 26 + bob, 14, 2, outfitDark);
  } else if (a.outfitStyle === 'royal_coat') {
    px(13 + lean, 21 + bob, 6, 4, '#ffffff');
    px(15 + lean, 21 + bob, 2, 2, '#f43f5e');
    px(9 + lean, 20 + bob, 3, 2, '#fde047');
    px(20 + lean, 20 + bob, 3, 2, '#fde047');
    px(9 + lean, 26 + bob, 14, 2, '#fbbf24');
  } else if (a.outfitStyle === 'siam_armor') {
    // Golden layered Ayutthaya warrior lamellar armor
    px(9 + lean, 20 + bob, 4, 3, '#fbbf24');
    px(19 + lean, 20 + bob, 4, 3, '#fbbf24');
    px(12 + lean, 21 + bob, 8, 4, '#64748b');
    px(14 + lean, 22 + bob, 4, 2, '#fde047');
    px(9 + lean, 25 + bob, 14, 1, '#f59e0b');
    px(10 + lean, 26 + bob, 4, 2, '#475569');
    px(18 + lean, 26 + bob, 4, 2, '#475569');
  } else if (a.outfitStyle === 'lanna_silk') {
    // Northern Lanna brocade tunic with white lace & diagonal gold motif
    px(9 + lean, 20 + bob, 14, 2, '#fffbeb');
    px(9 + lean, 24 + bob, 14, 1, '#fbbf24');
    px(11 + lean, 25 + bob, 2, 1, '#fde047');
    px(15 + lean, 25 + bob, 2, 1, '#fde047');
    px(19 + lean, 25 + bob, 2, 1, '#fde047');
    px(9 + lean, 26 + bob, 14, 2, outfitDark);
  } else if (a.outfitStyle === 'hermit_cloth') {
    // Reusi tiger-stripe draped sash with sacred prayer beads
    px(9 + lean, 21 + bob, 14, 7, '#d97706');
    px(10 + lean, 22 + bob, 3, 1, '#292524');
    px(16 + lean, 23 + bob, 4, 1, '#292524');
    px(11 + lean, 25 + bob, 4, 1, '#292524');
    px(18 + lean, 26 + bob, 3, 1, '#292524');
    px(14 + lean, 21 + bob, 1, 1, '#5c2d16');
    px(16 + lean, 22 + bob, 1, 1, '#5c2d16');
    px(18 + lean, 21 + bob, 1, 1, '#5c2d16');
  } else if (a.outfitStyle === 'festival_tunic') {
    // Lantern festival gold-trimmed silk tunic with bright tassels
    px(9 + lean, 20 + bob, 14, 2, '#fbbf24');
    px(15 + lean, 22 + bob, 2, 5, '#fde047');
    px(11 + lean, 24 + bob, 2, 2, '#f472b6');
    px(19 + lean, 24 + bob, 2, 2, '#f472b6');
    px(9 + lean, 27 + bob, 14, 1, '#fde047');
  }

  // ── 4. Big Cute Chibi Head ─────────────────────────────────
  px(7 + lean, 6 + bob, 18, 1, O);
  px(6 + lean, 7 + bob, 20, 12, O);
  px(7 + lean, 19 + bob, 18, 2, O);

  px(8 + lean, 11 + bob, 16, 8, a.skin);
  px(9 + lean, 18 + bob, 14, 1, skinShadow);

  // ── 5. Anime Hair Crown & 10 Styles ────────────────────────
  if (a.hairStyle === 'short_monk') {
    // Neat cropped fighter/monk buzz with soft highlight
    px(8 + lean, 7 + bob, 16, 4, shadeHex(a.hairColor, 0.08));
    px(10 + lean, 8 + bob, 6, 1, hairLight);
  } else {
    px(8 + lean, 7 + bob, 16, 5, a.hairColor);
    px(7 + lean, 8 + bob, 18, 4, a.hairColor);
    px(10 + lean, 8 + bob, 6, 2, hairLight);
    px(18 + lean, 9 + bob, 3, 1, hairLight);
  }

  if (a.hairStyle === 'spiky') {
    px(9 + lean, 12 + bob, 2, 2, a.hairColor);
    px(13 + lean, 12 + bob, 2, 3, a.hairColor);
    px(18 + lean, 12 + bob, 2, 2, a.hairColor);
    px(21 + lean, 12 + bob, 2, 2, a.hairColor);
    px(14 + lean, 4 + bob, 3, 2, O);
    px(15 + lean, 5 + bob, 1, 2, a.hairColor);
  } else if (a.hairStyle === 'bob') {
    px(7 + lean, 12 + bob, 2, 6, a.hairColor);
    px(23 + lean, 12 + bob, 2, 6, a.hairColor);
    px(10 + lean, 12 + bob, 12, 1, a.hairColor);
    px(11 + lean, 13 + bob, 2, 1, a.hairColor);
    px(19 + lean, 13 + bob, 2, 1, a.hairColor);
  } else if (a.hairStyle === 'messy') {
    px(8 + lean, 12 + bob, 3, 2, a.hairColor);
    px(14 + lean, 12 + bob, 3, 3, a.hairColor);
    px(20 + lean, 12 + bob, 3, 3, a.hairColor);
    px(11 + lean, 5 + bob, 4, 2, O);
    px(12 + lean, 6 + bob, 2, 1, a.hairColor);
    px(19 + lean, 5 + bob, 3, 2, O);
  } else if (a.hairStyle === 'ponytail' || a.hairStyle === 'twin_buns' || a.hairStyle === 'warrior_topknot') {
    px(8 + lean, 12 + bob, 2, 4, a.hairColor);
    px(22 + lean, 12 + bob, 2, 4, a.hairColor);
    px(12 + lean, 12 + bob, 8, 1, a.hairColor);
  } else if (a.hairStyle === 'long' || a.hairStyle === 'braided_long') {
    px(7 + lean, 12 + bob, 3, 7, a.hairColor);
    px(22 + lean, 12 + bob, 3, 7, a.hairColor);
    px(13 + lean, 12 + bob, 6, 1, a.hairColor);
  } else if (a.hairStyle === 'side_sweep') {
    px(7 + lean, 12 + bob, 6, 3, a.hairColor);
    px(8 + lean, 15 + bob, 4, 2, a.hairColor);
    px(22 + lean, 12 + bob, 2, 6, a.hairColor);
  }

  // ── 6. Eyes (8 Styles), Blush & Mouth (5 Styles) ────────────
  if (a.eyeStyle === 'anime' || a.eyeStyle === 'sparkle' || a.eyeStyle === 'mystic') {
    px(10 + lean, 13 + bob, 4, 4, '#1b0f33');
    px(10 + lean, 15 + bob, 4, 2, a.eyeStyle === 'mystic' ? '#facc15' : a.eyeColor);
    px(11 + lean, 14 + bob, 1, 1, '#ffffff');
    if (a.eyeStyle !== 'anime') px(13 + lean, 16 + bob, 1, 1, '#ffffff');
    px(18 + lean, 13 + bob, 4, 4, '#1b0f33');
    px(18 + lean, 15 + bob, 4, 2, a.eyeStyle === 'mystic' ? '#facc15' : a.eyeColor);
    px(19 + lean, 14 + bob, 1, 1, '#ffffff');
    if (a.eyeStyle !== 'anime') px(21 + lean, 16 + bob, 1, 1, '#ffffff');
  } else if (a.eyeStyle === 'happy') {
    px(10 + lean, 14 + bob, 4, 2, '#1b0f33');
    px(11 + lean, 13 + bob, 2, 1, '#1b0f33');
    px(18 + lean, 14 + bob, 4, 2, '#1b0f33');
    px(19 + lean, 13 + bob, 2, 1, '#1b0f33');
  } else if (a.eyeStyle === 'cool') {
    px(10 + lean, 14 + bob, 4, 3, '#1b0f33');
    px(10 + lean, 15 + bob, 4, 2, a.eyeColor);
    px(10 + lean, 13 + bob, 4, 1, hairDark);
    px(11 + lean, 15 + bob, 1, 1, '#ffffff');
    px(18 + lean, 14 + bob, 4, 3, '#1b0f33');
    px(18 + lean, 15 + bob, 4, 2, a.eyeColor);
    px(18 + lean, 13 + bob, 4, 1, hairDark);
    px(19 + lean, 15 + bob, 1, 1, '#ffffff');
  } else if (a.eyeStyle === 'cat') {
    px(10 + lean, 13 + bob, 4, 4, '#1b0f33');
    px(10 + lean, 15 + bob, 4, 2, a.eyeColor);
    px(12 + lean, 13 + bob, 1, 4, '#0f0722');
    px(10 + lean, 14 + bob, 1, 1, '#ffffff');
    px(18 + lean, 13 + bob, 4, 4, '#1b0f33');
    px(18 + lean, 15 + bob, 4, 2, a.eyeColor);
    px(20 + lean, 13 + bob, 1, 4, '#0f0722');
    px(18 + lean, 14 + bob, 1, 1, '#ffffff');
  } else if (a.eyeStyle === 'determined') {
    px(10 + lean, 13 + bob, 4, 1, '#2c1540');
    px(11 + lean, 14 + bob, 3, 3, '#1b0f33');
    px(11 + lean, 15 + bob, 3, 2, a.eyeColor);
    px(12 + lean, 15 + bob, 1, 1, '#ffffff');
    px(18 + lean, 13 + bob, 4, 1, '#2c1540');
    px(18 + lean, 14 + bob, 3, 3, '#1b0f33');
    px(18 + lean, 15 + bob, 3, 2, a.eyeColor);
    px(19 + lean, 15 + bob, 1, 1, '#ffffff');
  } else if (a.eyeStyle === 'sleepy') {
    px(10 + lean, 15 + bob, 4, 2, '#1b0f33');
    px(10 + lean, 16 + bob, 4, 1, a.eyeColor);
    px(18 + lean, 15 + bob, 4, 2, '#1b0f33');
    px(18 + lean, 16 + bob, 4, 1, a.eyeColor);
  }

  if (a.blush) {
    px(8 + lean, 16 + bob, 2, 1, '#ff9bb5');
    px(22 + lean, 16 + bob, 2, 1, '#ff9bb5');
  }

  const m = a.mouthStyle || 'smile';
  if (m === 'cat') {
    px(14 + lean, 17 + bob, 1, 1, '#4a2159');
    px(15 + lean, 18 + bob, 2, 1, '#4a2159');
    px(17 + lean, 17 + bob, 1, 1, '#4a2159');
  } else if (m === 'grin') {
    px(14 + lean, 17 + bob, 4, 2, '#4a2159');
    px(15 + lean, 17 + bob, 2, 1, '#ffffff');
  } else if (m === 'serious') {
    px(14 + lean, 17 + bob, 4, 1, '#4a2159');
  } else if (m === 'o') {
    px(15 + lean, 17 + bob, 2, 2, '#4a2159');
  } else {
    px(15 + lean, 17 + bob, 2, 1, '#4a2159');
  }

  // ── 7. 12 Authentic Thai-Fantasy Head Accessories ──────────
  if (a.accessory === 'pha_khao_ma') {
    px(6 + lean, 7 + bob, 20, 2, O);
    px(7 + lean, 7 + bob, 18, 1, '#dc2626');
    px(9 + lean, 7 + bob, 2, 1, '#fde68a');
    px(13 + lean, 7 + bob, 2, 1, '#fde68a');
    px(17 + lean, 7 + bob, 2, 1, '#fde68a');
    px(21 + lean, 7 + bob, 2, 1, '#fde68a');
    px(25 + lean, 7 + bob, 3, 2, O);
    px(26 + lean, 8 + bob, 2, 4, '#dc2626');
    px(25 + lean, 10 + bob, 1, 3, '#fde68a');
  } else if (a.accessory === 'mongkhon') {
    px(6 + lean, 7 + bob, 20, 2, O);
    px(7 + lean, 7 + bob, 18, 1, '#fbbf24');
    px(14 + lean, 6 + bob, 4, 2, O);
    px(15 + lean, 6 + bob, 2, 2, '#fde047');
    px(25 + lean, 8 + bob, 3, 2, O);
    px(26 + lean, 9 + bob, 2, 4, '#dc2626');
    px(25 + lean, 11 + bob, 1, 3, '#f8fafc');
  } else if (a.accessory === 'dok_pin') {
    px(19 + lean, 6 + bob, 6, 5, O);
    px(20 + lean, 7 + bob, 4, 3, '#fffbeb');
    px(21 + lean, 8 + bob, 2, 1, '#f59e0b');
    px(24 + lean, 9 + bob, 1, 3, '#fbbf24');
  } else if (a.accessory === 'bamboo_hat') {
    px(2 + lean, 7 + bob, 28, 3, O);
    px(3 + lean, 8 + bob, 26, 1, '#facc15');
    px(6 + lean, 5 + bob, 20, 3, O);
    px(7 + lean, 6 + bob, 18, 2, '#eab308');
    px(11 + lean, 3 + bob, 10, 3, O);
    px(12 + lean, 4 + bob, 8, 2, '#ca8a04');
  } else if (a.accessory === 'chada_crown') {
    px(9 + lean, 5 + bob, 14, 3, O);
    px(10 + lean, 6 + bob, 12, 2, '#fbbf24');
    px(13 + lean, 2 + bob, 6, 4, O);
    px(14 + lean, 3 + bob, 4, 3, '#fde047');
    px(15 + lean, 0 + bob, 2, 3, '#f59e0b');
    px(15 + lean, 6 + bob, 2, 1, '#f43f5e');
  } else if (a.accessory === 'hanuman_ears') {
    px(6 + lean, 6 + bob, 20, 2, O);
    px(7 + lean, 6 + bob, 18, 1, '#fbbf24');
    px(5 + lean, 3 + bob, 4, 4, O);
    px(6 + lean, 4 + bob, 2, 2, '#fde047');
    px(23 + lean, 3 + bob, 4, 4, O);
    px(24 + lean, 4 + bob, 2, 2, '#fde047');
    px(15 + lean, 4 + bob, 2, 2, '#f59e0b');
  } else if (a.accessory === 'yaksha_mask') {
    px(17 + lean, 4 + bob, 9, 7, O);
    px(18 + lean, 5 + bob, 7, 5, '#047857');
    px(19 + lean, 5 + bob, 5, 1, '#fbbf24');
    px(19 + lean, 7 + bob, 2, 1, '#fde047');
    px(22 + lean, 7 + bob, 2, 1, '#fde047');
    px(19 + lean, 9 + bob, 1, 1, '#f8fafc');
    px(23 + lean, 9 + bob, 1, 1, '#f8fafc');
    px(20 + lean, 9 + bob, 3, 1, '#b91c1c');
  } else if (a.accessory === 'lotus_crown') {
    px(7 + lean, 5 + bob, 18, 3, O);
    px(8 + lean, 6 + bob, 16, 1, '#fbbf24');
    px(13 + lean, 3 + bob, 6, 4, O);
    px(14 + lean, 4 + bob, 4, 2, '#f472b6');
    px(15 + lean, 4 + bob, 2, 1, '#fde047');
  } else if (a.accessory === 'feather_band') {
    px(6 + lean, 7 + bob, 20, 2, O);
    px(7 + lean, 7 + bob, 18, 1, '#f59e0b');
    px(22 + lean, 2 + bob, 4, 6, O);
    px(23 + lean, 3 + bob, 2, 4, '#ef4444');
    px(23 + lean, 2 + bob, 2, 2, '#fde047');
  } else if (a.accessory === 'spirit_beads') {
    px(7 + lean, 7 + bob, 18, 2, O);
    px(8 + lean, 7 + bob, 2, 1, '#b45309');
    px(11 + lean, 7 + bob, 2, 1, '#fde047');
    px(14 + lean, 7 + bob, 2, 1, '#b45309');
    px(17 + lean, 7 + bob, 2, 1, '#fde047');
    px(20 + lean, 7 + bob, 2, 1, '#b45309');
    px(23 + lean, 7 + bob, 2, 1, '#fde047');
  } else if (a.accessory === 'naga_crest') {
    px(12 + lean, 2 + bob, 8, 6, O);
    px(13 + lean, 3 + bob, 6, 4, '#10b981');
    px(14 + lean, 1 + bob, 4, 3, '#fde047');
    px(15 + lean, 4 + bob, 2, 2, '#5eead4');
  }

  // ── 8. Action-Specific Pixel FX Overlay ────────────────────
  if (frameIndex === 4) {
    // Windup glint near coiled fist
    px(1, 21 + bob, 3, 3, '#fef08a');
    px(2, 20 + bob, 1, 5, '#ffffff');
  } else if (frameIndex === 5) {
    // Punch speed cone & impact flash!
    px(26, 16 + bob, 5, 2, '#fef08a');
    px(28, 18 + bob, 4, 5, '#ffffff');
    px(25, 23 + bob, 6, 2, '#f97316');
  } else if (frameIndex === 7) {
    // High kick wind crescent
    px(26, 17 + bob, 5, 3, '#38bdf8');
    px(28, 20 + bob, 4, 5, '#ffffff');
    px(25, 25 + bob, 5, 2, '#fde047');
  } else if (frameIndex === 8) {
    // Glowing Parry barrier shield
    px(24, 10 + bob, 4, 18, '#38bdf8');
    px(25, 11 + bob, 2, 16, '#e0f2fe');
    px(23, 14 + bob, 6, 2, '#fde047');
  } else if (frameIndex === 10) {
    // Jump upward breeze lines
    px(7, 30, 1, 4, '#e0f2fe');
    px(23, 30, 1, 4, '#e0f2fe');
  } else if (frameIndex === 12) {
    // Overhead charge glint
    px(21, 8 + bob, 3, 3, '#fef08a');
    px(22, 6 + bob, 1, 7, '#ffffff');
  } else if (frameIndex === 13) {
    // Heavy downward slash arc
    px(26, 12 + bob, 3, 16, '#fde047');
    px(28, 16 + bob, 3, 12, '#ffffff');
    px(24, 27 + bob, 7, 2, '#fb923c');
  } else if (frameIndex === 14) {
    // Floating golden Yant orb above raised hand
    px(24, 8 + bob, 4, 4, '#c084fc');
    px(25, 9 + bob, 2, 2, '#fef08a');
  } else if (frameIndex === 15) {
    // Spell burst ring forward
    px(27, 16 + bob, 4, 10, '#e9d5ff');
    px(29, 18 + bob, 3, 6, '#ffffff');
  } else if (frameIndex === 17) {
    // Thrust/arrow streak
    px(28, 19 + bob, 4, 3, '#fde047');
    px(29, 20 + bob, 3, 1, '#ffffff');
  }

  if (isHit) {
    ctx.fillStyle = 'rgba(255, 240, 245, 0.72)';
    ctx.fillRect(Math.round(offsetX + 6 * scale), Math.round(offsetY + 5 * scale), Math.round(20 * scale), Math.round(28 * scale));
  }

  ctx.restore();
}
