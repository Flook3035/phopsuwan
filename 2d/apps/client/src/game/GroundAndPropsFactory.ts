import Phaser from 'phaser';
import { GAME_WORLD, type MapNpcConfig } from '@phop-suwan/shared';
import { PIXEL_OUTLINE } from './ChibiSpriteRenderer';

/**
 * Generates crisp pixel-art role-accurate NPCs (e.g. shaved-head saffron-robed
 * Thai monk for Sak Yant, warm market vendor with Sabai for Shop, venerable
 * shrine keeper with Siam-Si cylinder for Fortune Telling) plus their matching
 * grounded environment props (incense urn, market stall, red-gold spirit altar).
 */
export function ensureRoleNpcTexture(
  scene: Phaser.Scene,
  npcId: string,
  role: MapNpcConfig['role'],
  shirtColor: string,
  hairColor: string
): string {
  const texKey = `rolenpc_${npcId}`;
  if (scene.textures.exists(texKey)) return texKey;

  const W = 40;
  const H = 44;
  const S = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * S;
  canvas.height = H * S;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * S, y * S, w * S, h * S);
  };
  const O = PIXEL_OUTLINE;

  // Ground contact shadow
  px(10, 40, 20, 3, 'rgba(28,12,42,0.38)');

  if (role === 'SAKYANT') {
    // ── Thai Buddhist Monk / Sak Yant Ajarn (หลวงพ่อสักยันต์) ──
    const skin = '#e7b98f';
    const skinShade = '#c9976d';
    const robeMain = '#d97706';
    const robeLight = '#f59e0b';
    const robeDark = '#9a3412';

    // Seated / calm standing feet & sandals
    px(13, 36, 5, 5, O);
    px(14, 37, 3, 2, skin);
    px(14, 39, 3, 1, '#5c2d16');
    px(22, 36, 5, 5, O);
    px(23, 37, 3, 2, skin);
    px(23, 39, 3, 1, '#5c2d16');

    // Saffron monk robe (จีวร) draped across body
    px(9, 23, 22, 14, O);
    px(10, 24, 20, 12, robeMain);
    px(11, 24, 10, 11, robeLight);
    px(20, 24, 10, 12, robeDark);
    // Diagonal draped kasaya sash over left shoulder
    px(10, 23, 7, 3, robeDark);
    px(13, 26, 6, 3, robeDark);
    px(16, 29, 7, 3, robeDark);
    px(19, 32, 8, 3, robeDark);
    // Bare right shoulder
    px(23, 24, 6, 4, skin);
    // Wooden prayer beads (ลูกประคำ)
    px(15, 25, 1, 1, '#5c2d16');
    px(17, 26, 1, 1, '#78350f');
    px(19, 27, 1, 1, '#5c2d16');
    px(21, 26, 1, 1, '#78350f');
    px(23, 25, 1, 1, '#5c2d16');

    // Golden Sak Yant needle staff in right hand
    px(30, 12, 3, 28, O);
    px(31, 13, 1, 26, '#fbbf24');
    px(29, 10, 5, 4, O);
    px(30, 11, 3, 2, '#fde047');
    px(31, 8, 1, 3, '#fffbeb');

    // Left arm & praying/blessing hand
    px(7, 25, 4, 8, O);
    px(8, 26, 2, 4, robeMain);
    px(8, 30, 2, 2, skin);

    // Calm shaved monk head (ศีรษะโกนเกลี้ยง)
    px(12, 9, 16, 15, O);
    px(13, 10, 14, 13, skin);
    // Subtle shaved-head shine
    px(15, 11, 5, 2, '#f5d4b4');
    px(21, 11, 2, 1, '#f5d4b4');
    px(13, 21, 14, 2, skinShade);
    // Subtle grey-blue hairline stubble halo
    px(13, 10, 14, 1, '#d4a680');

    // Ears
    px(10, 15, 2, 4, O);
    px(11, 16, 1, 2, skin);
    px(28, 15, 2, 4, O);
    px(28, 16, 1, 2, skin);

    // Wise serene eyebrows & closed-smiling eyes
    px(14, 15, 4, 1, '#5c3c24');
    px(22, 15, 4, 1, '#5c3c24');
    px(15, 17, 3, 1, '#2c1540');
    px(22, 17, 3, 1, '#2c1540');
    // Gentle serene smile & faint gold sacred forehead dot
    px(19, 13, 2, 1, '#f59e0b');
    px(18, 20, 4, 1, '#78350f');

    // Faint golden sacred aura halo behind monk
    ctx.globalCompositeOperation = 'destination-over';
    px(9, 6, 22, 20, 'rgba(253, 224, 71, 0.22)');
    px(11, 8, 18, 16, 'rgba(251, 191, 36, 0.25)');
    ctx.globalCompositeOperation = 'source-over';
  } else if (role === 'SIAMSI') {
    // ── Shrine Keeper / Fortune Teller (ผู้ดูแลศาลเซียมซี) ──
    const skin = '#f5cfa8';
    const whiteSilk = '#f8fafc';
    const goldTrim = '#f59e0b';
    const redSash = '#9f1239';

    // Feet
    px(13, 36, 5, 5, O);
    px(14, 37, 3, 3, '#78350f');
    px(22, 36, 5, 5, O);
    px(23, 37, 3, 3, '#78350f');

    // Ceremonial white-and-gold robe with deep crimson waist sash
    px(10, 23, 20, 14, O);
    px(11, 24, 18, 12, whiteSilk);
    px(11, 24, 6, 2, goldTrim);
    px(14, 25, 6, 2, goldTrim);
    px(18, 26, 9, 2, goldTrim);
    px(11, 31, 18, 2, redSash);
    px(11, 34, 18, 2, goldTrim);

    // Holding bamboo Siam-Si fortune cylinder (กระบอกเซียมซี)
    px(28, 23, 6, 9, O);
    px(29, 24, 4, 7, '#b45309');
    px(29, 25, 4, 1, '#fde047');
    px(30, 21, 1, 3, '#fef3c7');
    px(32, 20, 1, 4, '#ef4444');
    px(29, 22, 1, 2, '#fef3c7');

    // Head & dignified bun hair with white lotus pin
    px(11, 8, 18, 16, O);
    px(12, 12, 16, 11, skin);
    px(12, 9, 16, 4, hairColor || '#2a203b');
    px(16, 5, 8, 4, O);
    px(17, 6, 6, 3, hairColor || '#2a203b');
    px(22, 6, 3, 2, '#fbbf24');
    px(18, 10, 4, 2, '#fde047'); // golden crown circlet
    px(14, 15, 3, 3, '#1b0f33');
    px(15, 16, 1, 1, '#ffffff');
    px(14, 17, 3, 1, '#a855f7');
    px(23, 15, 3, 3, '#1b0f33');
    px(24, 16, 1, 1, '#ffffff');
    px(23, 17, 3, 1, '#a855f7');
    px(12, 18, 2, 1, '#f4a3b5');
    px(26, 18, 2, 1, '#f4a3b5');
    px(18, 19, 4, 1, '#78350f');
  } else {
    // ── Thai Market Vendor / Shopkeeper (แม่ค้าตลาดโบราณ) ──
    const skin = '#f5cfa8';
    const apron = '#fef3c7';

    // Feet
    px(13, 36, 5, 5, O);
    px(14, 37, 3, 3, '#78350f');
    px(22, 36, 5, 5, O);
    px(23, 37, 3, 3, '#78350f');

    // Thai Chut & neat apron
    px(10, 23, 20, 14, O);
    px(11, 24, 18, 12, shirtColor || '#9f1239');
    px(11, 24, 12, 2, '#fbbf24'); // golden Sabai edge
    px(14, 27, 12, 8, apron);
    px(15, 29, 10, 1, '#d97706');
    px(11, 35, 18, 1, '#fbbf24');

    // Holding a little brass coin pouch / potion jar
    px(28, 26, 6, 6, O);
    px(29, 27, 4, 4, '#22c55e');
    px(30, 25, 2, 2, '#fbbf24');
    px(30, 28, 1, 1, '#bbf7d0');

    // Head with cute traditional bun & jasmine hairpin
    px(11, 8, 18, 16, O);
    px(12, 12, 16, 11, skin);
    px(12, 9, 16, 4, hairColor || '#3a2220');
    px(14, 9, 5, 2, '#6d4c41');
    px(11, 12, 2, 6, hairColor || '#3a2220');
    px(27, 12, 2, 6, hairColor || '#3a2220');
    // Dok mali jasmine pin
    px(24, 8, 5, 4, O);
    px(25, 9, 3, 2, '#fffbeb');
    px(26, 9, 1, 1, '#f59e0b');
    // Happy welcoming eyes & blush
    px(14, 15, 4, 2, '#2c1540');
    px(15, 14, 2, 1, '#2c1540');
    px(22, 15, 4, 2, '#2c1540');
    px(23, 14, 2, 1, '#2c1540');
    px(12, 18, 2, 1, '#ff9bb5');
    px(26, 18, 2, 1, '#ff9bb5');
    px(18, 19, 4, 1, '#78350f');
  }

  scene.textures.addCanvas(texKey, canvas);
  return texKey;
}

/**
 * Generates grounded tileable pixel-art floor strips + location-specific props
 * so characters stand firmly on textured Siam stone, wood, earth, or jade floors.
 */
export function ensureGroundAndPropTextures(scene: Phaser.Scene, regionId: string): void {
  const groundKey = `gfloor_${regionId}`;
  if (!scene.textures.exists(groundKey)) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const palette = getGroundPalette(regionId);
    // Base soil/stone depth
    ctx.fillStyle = palette.deep;
    ctx.fillRect(0, 0, 128, 128);
    // Top walkable slab layer
    ctx.fillStyle = palette.top;
    ctx.fillRect(0, 0, 128, 22);
    ctx.fillStyle = palette.edge;
    ctx.fillRect(0, 0, 128, 4);
    ctx.fillStyle = palette.trim;
    ctx.fillRect(0, 22, 128, 6);

    // Sub-layer masonry / planks / grass detail
    for (let x = 0; x < 128; x += 32) {
      ctx.fillStyle = palette.seam;
      ctx.fillRect(x, 4, 2, 18);
      ctx.fillRect(x + 14, 28, 2, 24);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(x + 6, 8, 8, 3);
      ctx.fillRect(x + 18, 36, 10, 4);
    }
    // Lower strata stones
    ctx.fillStyle = palette.mid;
    ctx.fillRect(0, 28, 128, 26);
    for (let y = 54; y < 128; y += 22) {
      for (let x = 0; x < 128; x += 24) {
        ctx.fillStyle = (x + y) % 48 === 0 ? palette.mid : palette.seam;
        ctx.fillRect(x + 2, y + 2, 18, 14);
      }
    }
    // Top tuft/grass/petal speckles
    for (let x = 2; x < 128; x += 14) {
      ctx.fillStyle = palette.tuft;
      ctx.fillRect(x, 0, 4, 3);
      if (x % 28 === 2) ctx.fillRect(x + 2, -0, 2, 5);
    }
    scene.textures.addCanvas(groundKey, c);
  }

  // Build crisp reusable ground prop textures once
  const props: Array<{ key: string; w: number; h: number; draw: (px: PxFn) => void }> = [
    {
      key: 'prop_lantern_post',
      w: 22,
      h: 48,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(5, 44, 12, 3, 'rgba(20,10,30,0.4)');
        px(9, 12, 4, 34, O);
        px(10, 13, 2, 32, '#78350f');
        px(8, 8, 10, 4, O);
        px(9, 9, 8, 2, '#92400e');
        px(13, 12, 7, 9, O);
        px(14, 13, 5, 7, '#fbbf24');
        px(15, 14, 3, 5, '#fef08a');
        px(12, 11, 9, 2, '#dc2626');
        px(15, 21, 2, 4, '#dc2626');
      },
    },
    {
      key: 'prop_lotus_jar',
      w: 22,
      h: 22,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(4, 19, 14, 3, 'rgba(20,10,30,0.38)');
        px(5, 10, 12, 11, O);
        px(6, 11, 10, 9, '#9a3412');
        px(7, 12, 4, 6, '#c2410c');
        px(4, 9, 14, 3, O);
        px(5, 10, 12, 1, '#38bdf8');
        // Lotus leaf & blossom
        px(7, 7, 8, 3, '#16a34a');
        px(9, 4, 4, 4, O);
        px(10, 5, 2, 2, '#f472b6');
        px(11, 6, 1, 1, '#fde047');
      },
    },
    {
      key: 'prop_incense_urn',
      w: 24,
      h: 28,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(4, 25, 16, 3, 'rgba(20,10,30,0.4)');
        px(6, 16, 12, 10, O);
        px(7, 17, 10, 8, '#b45309');
        px(8, 18, 4, 6, '#f59e0b');
        px(5, 14, 14, 3, O);
        px(6, 15, 12, 1, '#d6d3d1');
        // Burning incense sticks
        px(10, 7, 1, 8, '#78350f');
        px(12, 6, 1, 9, '#78350f');
        px(14, 8, 1, 7, '#78350f');
        px(10, 6, 1, 1, '#ef4444');
        px(12, 5, 1, 1, '#ef4444');
        px(14, 7, 1, 1, '#ef4444');
        // Smoke wisps
        px(11, 2, 2, 3, 'rgba(248,250,252,0.55)');
        px(13, 0, 2, 3, 'rgba(248,250,252,0.4)');
      },
    },
    {
      key: 'prop_market_stall',
      w: 64,
      h: 52,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(4, 48, 56, 4, 'rgba(20,10,30,0.42)');
        // Wooden posts
        px(6, 14, 4, 36, O);
        px(7, 15, 2, 34, '#78350f');
        px(54, 14, 4, 36, O);
        px(55, 15, 2, 34, '#78350f');
        // Striped Thai fabric awning
        px(2, 6, 60, 12, O);
        for (let x = 4; x < 60; x += 8) {
          px(x, 8, 4, 8, (x / 8) % 2 === 0 ? '#b91c1c' : '#fef3c7');
          px(x + 4, 8, 4, 8, (x / 8) % 2 === 0 ? '#fef3c7' : '#b91c1c');
        }
        // Counter table
        px(4, 32, 56, 16, O);
        px(5, 33, 54, 4, '#b45309');
        px(5, 37, 54, 10, '#78350f');
        // Jars, baskets & potions on counter
        px(10, 25, 8, 7, O);
        px(11, 26, 6, 5, '#d97706');
        px(22, 26, 6, 6, O);
        px(23, 27, 4, 4, '#ef4444');
        px(32, 26, 6, 6, O);
        px(33, 27, 4, 4, '#38bdf8');
        px(44, 27, 10, 5, O);
        px(45, 28, 8, 3, '#facc15');
      },
    },
    {
      key: 'prop_shrine_altar',
      w: 44,
      h: 48,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(4, 44, 36, 4, 'rgba(20,10,30,0.42)');
        // Tiered red-gold shrine base
        px(8, 28, 28, 18, O);
        px(9, 29, 26, 16, '#991b1b');
        px(9, 29, 26, 2, '#fbbf24');
        px(9, 42, 26, 2, '#fbbf24');
        // Tiered golden Thai gable roof
        px(10, 12, 24, 16, O);
        px(11, 13, 22, 14, '#7f1d1d');
        px(15, 16, 14, 10, '#fde047'); // golden shrine glow
        px(4, 10, 36, 5, O);
        px(5, 11, 34, 3, '#b91c1c');
        px(12, 4, 20, 7, O);
        px(13, 5, 18, 5, '#fbbf24');
        px(20, 0, 4, 5, '#fde047');
        // Flower garland
        px(14, 26, 16, 2, '#f472b6');
        px(16, 28, 2, 2, '#fde047');
        px(26, 28, 2, 2, '#fde047');
      },
    },
    {
      key: 'prop_sak_yant_mat',
      w: 52,
      h: 22,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        // Woven bamboo mat on floor + small offering table
        px(2, 16, 48, 5, O);
        px(3, 17, 46, 3, '#b45309');
        px(5, 17, 42, 1, '#f59e0b');
        // Candle & betel tray
        px(8, 9, 12, 8, O);
        px(9, 10, 10, 6, '#78350f');
        px(11, 6, 2, 4, '#fef08a');
        px(11, 4, 2, 2, '#f97316');
        px(16, 8, 3, 2, '#16a34a');
      },
    },
    {
      key: 'prop_spirit_rock',
      w: 28,
      h: 26,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(4, 22, 20, 4, 'rgba(20,10,30,0.4)');
        px(4, 10, 20, 13, O);
        px(5, 11, 18, 11, '#57534e');
        px(7, 8, 14, 5, O);
        px(8, 9, 12, 4, '#78716c');
        // Glowing moss & sacred red ribbon
        px(8, 9, 8, 2, '#22c55e');
        px(6, 15, 16, 2, '#dc2626');
        px(12, 17, 4, 3, '#fde047');
      },
    },
    {
      key: 'prop_glow_mushroom',
      w: 18,
      h: 18,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(4, 15, 10, 3, 'rgba(20,10,30,0.35)');
        px(7, 9, 4, 7, O);
        px(8, 10, 2, 5, '#fef3c7');
        px(3, 4, 12, 6, O);
        px(4, 5, 10, 4, '#2dd4bf');
        px(6, 6, 2, 2, '#ccfbf1');
        px(11, 7, 2, 1, '#99f6e4');
      },
    },
    {
      key: 'prop_rice_sheaf',
      w: 24,
      h: 28,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(4, 24, 16, 3, 'rgba(20,10,30,0.3)');
        px(8, 10, 8, 16, O);
        px(9, 11, 6, 14, '#ca8a04');
        px(4, 6, 16, 6, O);
        px(5, 7, 14, 4, '#facc15');
        px(8, 16, 8, 2, '#b91c1c');
      },
    },
    {
      key: 'prop_crystal_cluster',
      w: 26,
      h: 28,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(3, 24, 20, 4, 'rgba(20,10,30,0.45)');
        px(10, 4, 7, 21, O);
        px(11, 5, 5, 19, '#a855f7');
        px(12, 6, 2, 12, '#e9d5ff');
        px(4, 12, 7, 13, O);
        px(5, 13, 5, 11, '#7e22ce');
        px(16, 11, 7, 14, O);
        px(17, 12, 5, 12, '#c084fc');
      },
    },
    {
      key: 'prop_bush',
      w: 28,
      h: 18,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(3, 15, 22, 3, 'rgba(20,10,30,0.35)');
        px(3, 7, 22, 10, O);
        px(4, 8, 20, 8, '#15803d');
        px(7, 4, 14, 6, O);
        px(8, 5, 12, 4, '#22c55e');
        px(6, 10, 2, 2, '#f472b6');
        px(19, 9, 2, 2, '#fde047');
      },
    },
    {
      key: 'prop_wood_barrel',
      w: 20,
      h: 22,
      draw: (px) => {
        const O = PIXEL_OUTLINE;
        px(3, 19, 14, 3, 'rgba(20,10,30,0.4)');
        px(4, 5, 12, 16, O);
        px(5, 6, 10, 14, '#78350f');
        px(6, 6, 3, 14, '#92400e');
        px(4, 8, 12, 2, '#334155');
        px(4, 15, 12, 2, '#334155');
      },
    },
  ];

  for (const p of props) {
    if (scene.textures.exists(p.key)) continue;
    const S = 2;
    const c = document.createElement('canvas');
    c.width = p.w * S;
    c.height = p.h * S;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const px: PxFn = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * S, y * S, w * S, h * S);
    };
    p.draw(px);
    scene.textures.addCanvas(p.key, c);
  }
}

type PxFn = (x: number, y: number, w: number, h: number, color: string) => void;

function getGroundPalette(regionId: string) {
  switch (regionId) {
    case 'temple_courtyard':
      return { top: '#d6c193', edge: '#f3e5c0', trim: '#a68b5b', seam: '#7c623b', mid: '#8b6f47', deep: '#463322', accent: '#e8d7ad', tuft: '#4d7c0f' };
    case 'sala_thai_plaza':
    case 'lantern_market':
    case 'ghost_shipyard':
      return { top: '#8c5a3c', edge: '#b57b52', trim: '#5e3824', seam: '#402516', mid: '#4b2d1d', deep: '#241416', accent: '#9e6945', tuft: '#d97706' };
    case 'himmapan_forest':
    case 'rice_fields':
      return { top: '#4d7c43', edge: '#84cc16', trim: '#5c4033', seam: '#3b261c', mid: '#4a3123', deep: '#231618', accent: '#65a30d', tuft: '#a3e635' };
    case 'sakura_shrine':
      return { top: '#cbb4bc', edge: '#fbcfe8', trim: '#8c6977', seam: '#5d4350', mid: '#6e5160', deep: '#301f2d', accent: '#f9a8d4', tuft: '#f472b6' };
    case 'laterite_mine':
      return { top: '#8c3b2b', edge: '#d97706', trim: '#572219', seam: '#3b1511', mid: '#4a1d17', deep: '#1f0b0f', accent: '#ef4444', tuft: '#f97316' };
    case 'naga_abyss':
      return { top: '#115e59', edge: '#2dd4bf', trim: '#0f3d3e', seam: '#0b252c', mid: '#134e4a', deep: '#061a1f', accent: '#5eead4', tuft: '#2dd4bf' };
    case 'abyss_rift':
    case 'lanka_tower':
      return { top: '#3b234a', edge: '#a855f7', trim: '#251430', seam: '#1a0c24', mid: '#2c1738', deep: '#120818', accent: '#ec4899', tuft: '#c084fc' };
    default:
      return { top: '#a88360', edge: '#d6b692', trim: '#6f4e37', seam: '#4a3222', mid: '#593e2b', deep: '#2a1c1a', accent: '#c49d74', tuft: '#65a30d' };
  }
}

export function placeRegionProps(scene: Phaser.Scene, regionId: string): Phaser.GameObjects.GameObject[] {
  const placed: Phaser.GameObjects.GameObject[] = [];
  const gy = GAME_WORLD.GROUND_Y;

  const addProp = (key: string, x: number, scale = 1.25, depth = 5) => {
    const sp = scene.add.image(x, gy + 4, key).setOrigin(0.5, 1).setScale(scale).setDepth(depth);
    placed.push(sp);
  };

  // Pick curated, grounded props matching each Thai location
  const layouts: Record<string, Array<[string, number, number?]>> = {
    temple_courtyard: [
      ['prop_lantern_post', 180, 1.3],
      ['prop_lotus_jar', 330, 1.2],
      ['prop_incense_urn', 540, 1.25],
      ['prop_lotus_jar', 940, 1.2],
      ['prop_lantern_post', 1050, 1.3],
      ['prop_incense_urn', 1360, 1.2],
      ['prop_lantern_post', 1620, 1.3],
      ['prop_bush', 1760, 1.25],
    ],
    sala_thai_plaza: [
      ['prop_lantern_post', 200, 1.3],
      ['prop_lotus_jar', 340, 1.25],
      ['prop_bush', 470, 1.2],
      ['prop_lotus_jar', 860, 1.25],
      ['prop_lantern_post', 1020, 1.3],
      ['prop_wood_barrel', 1430, 1.2],
      ['prop_lantern_post', 1640, 1.3],
    ],
    old_market: [
      ['prop_lantern_post', 180, 1.3],
      ['prop_wood_barrel', 310, 1.2],
      ['prop_lotus_jar', 760, 1.2],
      ['prop_lantern_post', 1210, 1.3],
      ['prop_wood_barrel', 1610, 1.2],
      ['prop_lantern_post', 1740, 1.3],
    ],
    lantern_market: [
      ['prop_lantern_post', 180, 1.35],
      ['prop_wood_barrel', 630, 1.2],
      ['prop_lantern_post', 820, 1.35],
      ['prop_lotus_jar', 1120, 1.25],
      ['prop_lantern_post', 1360, 1.35],
      ['prop_wood_barrel', 1650, 1.2],
    ],
    rice_fields: [
      ['prop_rice_sheaf', 220, 1.3],
      ['prop_bush', 360, 1.25],
      ['prop_rice_sheaf', 640, 1.25],
      ['prop_spirit_rock', 920, 1.25],
      ['prop_rice_sheaf', 1220, 1.3],
      ['prop_bush', 1490, 1.25],
      ['prop_rice_sheaf', 1700, 1.3],
    ],
    himmapan_forest: [
      ['prop_bush', 190, 1.35],
      ['prop_glow_mushroom', 310, 1.25],
      ['prop_spirit_rock', 560, 1.3],
      ['prop_glow_mushroom', 790, 1.3],
      ['prop_bush', 1020, 1.4],
      ['prop_glow_mushroom', 1280, 1.25],
      ['prop_spirit_rock', 1540, 1.3],
      ['prop_glow_mushroom', 1720, 1.25],
    ],
    night_street_food: [
      ['prop_lantern_post', 190, 1.35],
      ['prop_wood_barrel', 460, 1.2],
      ['prop_lantern_post', 950, 1.35],
      ['prop_lotus_jar', 1100, 1.2],
      ['prop_lantern_post', 1500, 1.35],
      ['prop_wood_barrel', 1680, 1.2],
    ],
    sakura_shrine: [
      ['prop_lantern_post', 220, 1.3],
      ['prop_bush', 380, 1.3],
      ['prop_lotus_jar', 660, 1.2],
      ['prop_incense_urn', 1220, 1.25],
      ['prop_bush', 1460, 1.3],
      ['prop_lantern_post', 1680, 1.3],
    ],
    laterite_mine: [
      ['prop_spirit_rock', 220, 1.35],
      ['prop_crystal_cluster', 480, 1.25],
      ['prop_wood_barrel', 760, 1.25],
      ['prop_spirit_rock', 1120, 1.4],
      ['prop_crystal_cluster', 1460, 1.3],
      ['prop_spirit_rock', 1720, 1.35],
    ],
    naga_abyss: [
      ['prop_crystal_cluster', 220, 1.3],
      ['prop_glow_mushroom', 460, 1.3],
      ['prop_spirit_rock', 780, 1.3],
      ['prop_crystal_cluster', 1160, 1.35],
      ['prop_glow_mushroom', 1520, 1.3],
      ['prop_crystal_cluster', 1740, 1.25],
    ],
    abyss_rift: [
      ['prop_crystal_cluster', 200, 1.45],
      ['prop_spirit_rock', 520, 1.35],
      ['prop_crystal_cluster', 900, 1.5],
      ['prop_crystal_cluster', 1320, 1.4],
      ['prop_spirit_rock', 1640, 1.35],
    ],
    lanka_tower: [
      ['prop_incense_urn', 240, 1.3],
      ['prop_crystal_cluster', 560, 1.35],
      ['prop_spirit_rock', 980, 1.35],
      ['prop_crystal_cluster', 1380, 1.35],
      ['prop_incense_urn', 1660, 1.3],
    ],
  };

  const list = layouts[regionId] || layouts.old_market;
  for (const [key, x, scale] of list) {
    addProp(key, x, scale || 1.25, 5);
  }
  return placed;
}
