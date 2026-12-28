import type Phaser from 'phaser';
import { REGIONS, type CharacterAppearance, type JobClassId } from '@phop-suwan/shared';
import {
  appearanceKey,
  CHIBI_FRAME_COUNT,
  CHIBI_FRAME_H,
  CHIBI_FRAME_W,
  CHIBI_SCALE,
  defaultAppearanceForClass,
  drawChibiFrame,
  normalizeAppearance,
  PIXEL_OUTLINE,
} from './ChibiSpriteRenderer';
import { registerHighDetailMonsters } from './MonsterAndBossRenderer';

function drawPx(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function ensureChibiTextureAndAnims(
  scene: Phaser.Scene,
  jobClass: JobClassId,
  rawAppearance?: CharacterAppearance | null
): string {
  const appearance = normalizeAppearance(rawAppearance || defaultAppearanceForClass(jobClass), jobClass);
  const key = appearanceKey(appearance);

  if (!scene.textures.exists(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = CHIBI_FRAME_W * CHIBI_FRAME_COUNT;
    canvas.height = CHIBI_FRAME_H;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    for (let f = 0; f < CHIBI_FRAME_COUNT; f++) {
      drawChibiFrame(ctx, f * CHIBI_FRAME_W, 0, CHIBI_SCALE, appearance, f, { showShadow: true });
    }

    const texture = scene.textures.addCanvas(key, canvas);
    if (texture) {
      for (let f = 0; f < CHIBI_FRAME_COUNT; f++) {
        texture.add(f, 0, f * CHIBI_FRAME_W, 0, CHIBI_FRAME_W, CHIBI_FRAME_H);
      }
    }
  }

  if (!scene.anims.exists(`${key}_idle`)) {
    scene.anims.create({
      key: `${key}_idle`,
      frames: [
        { key, frame: 0, duration: 420 },
        { key, frame: 1, duration: 420 },
      ],
      repeat: -1,
    });
  }
  if (!scene.anims.exists(`${key}_run`)) {
    scene.anims.create({
      key: `${key}_run`,
      frames: [
        { key, frame: 2, duration: 105 },
        { key, frame: 0, duration: 70 },
        { key, frame: 3, duration: 105 },
        { key, frame: 1, duration: 70 },
      ],
      repeat: -1,
    });
  }
  if (!scene.anims.exists(`${key}_jump`)) {
    scene.anims.create({ key: `${key}_jump`, frames: [{ key, frame: 10, duration: 240 }], repeat: -1 });
  }
  if (!scene.anims.exists(`${key}_fall`)) {
    scene.anims.create({ key: `${key}_fall`, frames: [{ key, frame: 11, duration: 240 }], repeat: -1 });
  }
  if (!scene.anims.exists(`${key}_attack_punch`)) {
    scene.anims.create({
      key: `${key}_attack_punch`,
      frames: [
        { key, frame: 4, duration: 65 },
        { key, frame: 5, duration: 130 },
        { key, frame: 4, duration: 55 },
      ],
      repeat: 0,
    });
  }
  if (!scene.anims.exists(`${key}_attack_kick`)) {
    scene.anims.create({
      key: `${key}_attack_kick`,
      frames: [
        { key, frame: 6, duration: 75 },
        { key, frame: 7, duration: 155 },
        { key, frame: 0, duration: 50 },
      ],
      repeat: 0,
    });
  }
  if (!scene.anims.exists(`${key}_attack_slash`)) {
    scene.anims.create({
      key: `${key}_attack_slash`,
      frames: [
        { key, frame: 12, duration: 90 },
        { key, frame: 13, duration: 165 },
        { key, frame: 0, duration: 55 },
      ],
      repeat: 0,
    });
  }
  if (!scene.anims.exists(`${key}_attack_cast`)) {
    scene.anims.create({
      key: `${key}_attack_cast`,
      frames: [
        { key, frame: 14, duration: 115 },
        { key, frame: 15, duration: 165 },
        { key, frame: 0, duration: 55 },
      ],
      repeat: 0,
    });
  }
  if (!scene.anims.exists(`${key}_attack_ranged`)) {
    scene.anims.create({
      key: `${key}_attack_ranged`,
      frames: [
        { key, frame: 16, duration: 85 },
        { key, frame: 17, duration: 140 },
        { key, frame: 0, duration: 50 },
      ],
      repeat: 0,
    });
  }
  if (!scene.anims.exists(`${key}_attack`)) {
    scene.anims.create({
      key: `${key}_attack`,
      frames: [
        { key, frame: 4, duration: 70 },
        { key, frame: 5, duration: 85 },
        { key, frame: 6, duration: 70 },
        { key, frame: 7, duration: 105 },
      ],
      repeat: 0,
    });
  }
  if (!scene.anims.exists(`${key}_parry`)) {
    scene.anims.create({ key: `${key}_parry`, frames: [{ key, frame: 8, duration: 240 }], repeat: 0 });
  }
  if (!scene.anims.exists(`${key}_hit`)) {
    scene.anims.create({ key: `${key}_hit`, frames: [{ key, frame: 9, duration: 120 }], repeat: 0 });
  }

  return key;
}

export function ensureNpcTexture(scene: Phaser.Scene, key: string, shirtColor: string, hairColor: string, role: string): string {
  const texKey = `npc_${key}`;
  if (scene.textures.exists(texKey)) return texKey;

  const canvas = document.createElement('canvas');
  canvas.width = CHIBI_FRAME_W;
  canvas.height = CHIBI_FRAME_H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const npcApp: CharacterAppearance = {
    skin: '#f5cfa8',
    hairStyle: role === 'SAKYANT' ? 'ponytail' : role === 'SIAMSI' ? 'twin_buns' : 'bob',
    hairColor,
    eyeStyle: role === 'SHOP' ? 'happy' : 'sparkle',
    eyeColor: role === 'SIAMSI' ? '#a855f7' : '#f59e0b',
    mouthStyle: 'smile',
    outfitStyle: role === 'SAKYANT' ? 'occult_robe' : 'thai_chut',
    outfitColor: shirtColor,
    accessory: role === 'SHOP' ? 'dok_pin' : role === 'SAKYANT' ? 'mongkhon' : 'chada_crown',
    backItem: 'none',
    blush: true,
  };
  drawChibiFrame(ctx, 0, 0, CHIBI_SCALE, npcApp, 0, { showShadow: true });
  scene.textures.addCanvas(texKey, canvas);
  return texKey;
}

export function registerAllProceduralAssets(scene: Phaser.Scene): void {
  // Pre-build default class textures
  const classes: JobClassId[] = [
    'THAI_MARTIAL_ARTS',
    'NECROMANCER_OCCULT',
    'WILD_HUNTER',
    'SPIRIT_SUMMONER',
    'LEK_LAI_WARLORD',
    'ARCANE_ENGINEER',
    'MYSTIC_MINSTREL',
    'AYUTTHAYA_SHADOW',
  ];
  classes.forEach((c) => ensureChibiTextureAndAnims(scene, c));

  // High-detail 3-frame pixel-art Thai mythology monsters & boss spritesheets
  registerHighDetailMonsters(scene);

  const O = PIXEL_OUTLINE;

  buildMobTexture(scene, 'summon_pixel', 40, 40, (ctx) => {
    drawPx(ctx, 8, 12, 24, 16, O);
    drawPx(ctx, 10, 14, 20, 12, '#fbbf24');
    drawPx(ctx, 6, 6, 9, 9, O);
    drawPx(ctx, 8, 8, 5, 5, '#fef08a');
    drawPx(ctx, 25, 6, 9, 9, O);
    drawPx(ctx, 27, 8, 5, 5, '#fef08a');
    drawPx(ctx, 12, 28, 6, 8, O);
    drawPx(ctx, 22, 28, 6, 8, O);
  });

  // Crisp anime VFX sprites
  buildVfxTexture(scene, 'vfx_slash', 64, 64, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(20, 32, 28, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(22, 32, 22, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
  });

  buildVfxTexture(scene, 'vfx_sigil', 80, 80, (ctx) => {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(40, 40, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 44, 44);
    ctx.beginPath();
    ctx.moveTo(40, 6);
    ctx.lineTo(68, 58);
    ctx.lineTo(12, 58);
    ctx.closePath();
    ctx.stroke();
  });

  buildVfxTexture(scene, 'vfx_smoke', 40, 40, (ctx) => {
    drawPx(ctx, 10, 10, 20, 20, '#ffffff');
    drawPx(ctx, 4, 14, 32, 12, '#ffffff');
    drawPx(ctx, 14, 4, 12, 32, '#f8fafc');
  });

  buildVfxTexture(scene, 'vfx_wave', 72, 72, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(36, 36, 28, 0, Math.PI * 2);
    ctx.stroke();
  });

  buildVfxTexture(scene, 'vfx_sparkle', 24, 24, (ctx) => {
    drawPx(ctx, 10, 2, 4, 20, '#ffffff');
    drawPx(ctx, 2, 10, 20, 4, '#ffffff');
    drawPx(ctx, 8, 8, 8, 8, '#fef08a');
  });

  buildVfxTexture(scene, 'vfx_petal', 12, 10, (ctx) => {
    drawPx(ctx, 2, 0, 8, 10, '#ffb7d5');
    drawPx(ctx, 0, 2, 12, 6, '#ff85b3');
    drawPx(ctx, 3, 2, 4, 3, '#ffe4ef');
  });

  // Ornate rotating Thai Yant mandala circle (ยันต์มงคล)
  buildVfxTexture(scene, 'vfx_yant_circle', 128, 128, (ctx) => {
    const cx = 64;
    const cy = 64;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.stroke();

    // 8-point sacred lotus star
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const x1 = cx + Math.cos(a) * 56;
      const y1 = cy + Math.sin(a) * 56;
      const x2 = cx + Math.cos(a + Math.PI * 0.75) * 44;
      const y2 = cy + Math.sin(a + Math.PI * 0.75) * 44;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Cardinal lotus bead
      drawPx(ctx, cx + Math.cos(a) * 52 - 3, cy + Math.sin(a) * 52 - 3, 6, 6, '#ffffff');
    }

    // Dual overlapping sacred squares (ยันต์แปดทิศ)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 28, cy - 28, 56, 56);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#fde047';
    ctx.strokeRect(-28, -28, 56, 56);
    ctx.restore();

    // Center radiant eye dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Multi-petal radiant lotus spell burst
  buildVfxTexture(scene, 'vfx_lotus_burst', 96, 96, (ctx) => {
    const cx = 48;
    const cy = 48;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(14, -26, 0, -44);
      ctx.quadraticCurveTo(-14, -26, 0, -10);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  });

  // Dramatic tall vertical lightning/spell pillar
  buildVfxTexture(scene, 'vfx_lightning_pillar', 56, 160, (ctx) => {
    drawPx(ctx, 14, 0, 28, 160, 'rgba(255,255,255,0.45)');
    drawPx(ctx, 20, 0, 16, 160, 'rgba(255,255,255,0.85)');
    drawPx(ctx, 24, 0, 8, 160, '#ffffff');
    // Jagged pixel lightning bolt weaving down the beam
    const pts = [
      [28, 0], [16, 26], [36, 48], [14, 80], [38, 108], [20, 136], [28, 160],
    ];
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    // Base flash ring
    drawPx(ctx, 4, 146, 48, 12, 'rgba(255,255,255,0.75)');
    drawPx(ctx, 10, 142, 36, 14, '#ffffff');
  });

  // Triple jagged crimson claw rake arcs (Phi Pop & melee beast attacks)
  buildVfxTexture(scene, 'vfx_claw_slash', 80, 68, (ctx) => {
    for (let i = 0; i < 3; i++) {
      const yOff = i * 16;
      ctx.strokeStyle = '#2c1540';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10, 12 + yOff);
      ctx.quadraticCurveTo(42, 4 + yOff, 70, 26 + yOff);
      ctx.stroke();

      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(10, 12 + yOff);
      ctx.quadraticCurveTo(42, 4 + yOff, 70, 26 + yOff);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, 11 + yOff);
      ctx.quadraticCurveTo(42, 5 + yOff, 64, 22 + yOff);
      ctx.stroke();
    }
  });

  // Swirling spirit fire orb (Phi Krasue & occult projectiles)
  buildVfxTexture(scene, 'vfx_spirit_orb', 44, 44, (ctx) => {
    drawPx(ctx, 8, 8, 28, 28, 'rgba(251,113,133,0.4)');
    drawPx(ctx, 12, 12, 20, 20, '#2c1540');
    drawPx(ctx, 14, 14, 16, 16, '#fb7185');
    drawPx(ctx, 16, 16, 12, 12, '#fde047');
    drawPx(ctx, 18, 18, 8, 8, '#ffffff');
    drawPx(ctx, 6, 18, 8, 6, '#34d399');
    drawPx(ctx, 30, 18, 8, 6, '#34d399');
  });

  // Diamond-shaped Thai Yant Krop Phet Guard Shield (ยันต์เกราะเพชร)
  buildVfxTexture(scene, 'vfx_shield_barrier', 64, 84, (ctx) => {
    ctx.fillStyle = 'rgba(56,189,248,0.28)';
    ctx.beginPath();
    ctx.moveTo(32, 4);
    ctx.lineTo(58, 42);
    ctx.lineTo(32, 80);
    ctx.lineTo(6, 42);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 14);
    ctx.lineTo(48, 42);
    ctx.lineTo(32, 70);
    ctx.lineTo(16, 42);
    ctx.closePath();
    ctx.stroke();

    // Crossed sacred lines
    ctx.beginPath();
    ctx.moveTo(32, 14);
    ctx.lineTo(32, 70);
    ctx.moveTo(16, 42);
    ctx.lineTo(48, 42);
    ctx.stroke();

    drawPx(ctx, 28, 38, 8, 8, '#ffffff');
  });
}

function buildMobTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  scene.textures.addCanvas(key, c);
}

function buildVfxTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  scene.textures.addCanvas(key, c);
}

/**
 * Generates rich anime pixel-art parallax layers for maps without a custom generated image.
 */
export function buildParallaxTextures(scene: Phaser.Scene, regionId: string, bloodMoon: boolean) {
  const reg = REGIONS[regionId] || REGIONS.sala_thai_plaza;
  const skyTop = bloodMoon ? '#2d0618' : reg.skyTop || '#3b2667';
  const skyBottom = bloodMoon ? '#b91c1c' : reg.skyBottom || '#ffb7c5';
  const groundColor = bloodMoon ? '#3b1822' : reg.groundTint || '#6b4226';

  const layers = ['sky', 'clouds', 'temples', 'ground'];
  layers.forEach((layer, idx) => {
    const key = `bg_${regionId}_${layer}_${bloodMoon ? 'bm' : 'n'}`;
    if (scene.textures.exists(key)) return;

    const c = document.createElement('canvas');
    c.width = 640;
    c.height = idx === 3 ? 140 : 480;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    if (idx === 0) {
      const grad = ctx.createLinearGradient(0, 0, 0, 480);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(1, skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Anime sun / crescent moon
      ctx.fillStyle = bloodMoon ? '#ff6b6b' : '#fff8dc';
      ctx.beginPath();
      ctx.arc(470, 108, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bloodMoon ? 'rgba(255,107,107,0.25)' : 'rgba(255,248,220,0.28)';
      ctx.beginPath();
      ctx.arc(470, 108, 62, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling pixel stars
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 36; i++) {
        const sx = (i * 89) % 640;
        const sy = (i * 37) % 190;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 4 : 2, i % 4 === 0 ? 4 : 2);
      }
    } else if (idx === 1) {
      // Fluffy rounded anime pixel clouds
      for (let i = 0; i < 5; i++) {
        const cx = (i * 145 + 30) % 640;
        const cy = 90 + (i % 3) * 42;
        const col = bloodMoon ? 'rgba(255,180,180,0.3)' : 'rgba(255,255,255,0.65)';
        drawPx(ctx, cx, cy, 76, 20, col);
        drawPx(ctx, cx + 12, cy - 12, 48, 14, col);
        drawPx(ctx, cx + 22, cy - 20, 26, 10, 'rgba(255,255,255,0.8)');
      }
      // Soft distant hills
      ctx.fillStyle = bloodMoon ? 'rgba(92,16,38,0.65)' : 'rgba(88,65,130,0.35)';
      for (let x = -20; x < 680; x += 110) {
        ctx.beginPath();
        ctx.moveTo(x, 480);
        ctx.quadraticCurveTo(x + 70, 240 + (x % 3) * 24, x + 150, 480);
        ctx.fill();
      }
    } else if (idx === 2) {
      // Detailed Thai Sala / Chedi silhouettes with warm glowing lanterns
      const bodyCol = bloodMoon ? '#3b071e' : '#3a2452';
      const roofCol = bloodMoon ? '#991b1b' : '#b45309';
      for (let x = 20; x < 640; x += 160) {
        // Ornate roof
        drawPx(ctx, x - 8, 304, 88, 14, PIXEL_OUTLINE);
        drawPx(ctx, x - 6, 306, 84, 10, roofCol);
        drawPx(ctx, x + 8, 286, 56, 20, PIXEL_OUTLINE);
        drawPx(ctx, x + 10, 288, 52, 16, '#f59e0b');
        drawPx(ctx, x + 28, 250, 16, 38, '#fbbf24');
        // Pillars & warm glowing window
        drawPx(ctx, x + 4, 318, 64, 162, PIXEL_OUTLINE);
        drawPx(ctx, x + 8, 320, 56, 160, bodyCol);
        drawPx(ctx, x + 22, 344, 28, 34, '#fde68a');
        drawPx(ctx, x + 26, 348, 20, 26, '#fb923c');
        // Hanging lantern
        drawPx(ctx, x - 18, 320, 12, 16, '#fde047');
        drawPx(ctx, x - 16, 322, 8, 12, '#ff6b6b');
      }
      // Blooming trees
      for (let x = 110; x < 640; x += 160) {
        drawPx(ctx, x + 16, 368, 12, 112, '#4a2c2a');
        drawPx(ctx, x - 12, 330, 68, 42, PIXEL_OUTLINE);
        drawPx(ctx, x - 10, 332, 64, 38, regionId === 'sakura_shrine' ? '#ff9bb5' : '#22c55e');
        drawPx(ctx, x, 336, 40, 16, regionId === 'sakura_shrine' ? '#ffd6e0' : '#86efac');
      }
    } else {
      // Crisp pixel cobblestone/grass walkway
      drawPx(ctx, 0, 0, 640, 4, PIXEL_OUTLINE);
      drawPx(ctx, 0, 4, 640, 12, '#fde68a');
      drawPx(ctx, 0, 16, 640, 124, groundColor);
      for (let x = 0; x < 640; x += 40) {
        drawPx(ctx, x + 4, 22, 32, 10, 'rgba(255,255,255,0.14)');
        drawPx(ctx, x + 10, 42, 24, 8, 'rgba(0,0,0,0.12)');
      }
    }

    scene.textures.addCanvas(key, c);
  });
}
