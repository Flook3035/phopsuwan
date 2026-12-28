import Phaser from 'phaser';
import {
  CLASS_SKILLS,
  GAME_WORLD,
  REGIONS,
  WEAPON_COMBAT_SPECS,
  type CharacterAppearance,
  type JobClassId,
  type MapNpcConfig,
  type WeaponKind,
} from '@phop-suwan/shared';
import { getGameSocket } from '../lib/socket';
import {
  buildParallaxTextures,
  ensureChibiTextureAndAnims,
  registerAllProceduralAssets,
} from './PixelSpriteFactory';
import {
  ensureGroundAndPropTextures,
  ensureRoleNpcTexture,
  placeRegionProps,
} from './GroundAndPropsFactory';
import {
  computeWeaponPose,
  ensureWeaponTextures,
  getWeaponPivot,
  spawnWeaponAttackVfx,
} from './WeaponSpriteRenderer';
import { thaiAudio } from './ThaiChiptuneAudio';
import { AfterimagePool, VfxManager } from './VfxAndAfterimage';

export interface SceneInitData {
  regionId: string;
  characterId: string;
  jobClass: JobClassId;
  name: string;
  appearance?: CharacterAppearance | null;
  initialX?: number;
  spellSlots?: string[];
  onHudUpdate?: (snapshot: any) => void;
  onEdgeTransition?: (targetRegionId: string, spawnSide: 'left' | 'right') => void;
  onNpcInteract?: (npc: MapNpcConfig) => void;
  onLootPicked?: (loot: { itemId: string; nameTh: string; tier: number }) => void;
  onSkillCast?: (skillId: string, cooldownMs: number) => void;
}

function getBasicAttackCooldown(kind: WeaponKind): number {
  return (WEAPON_COMBAT_SPECS[kind] || WEAPON_COMBAT_SPECS.rope_wraps).cooldownMs;
}

function getMobVisualSpec(spriteKey: string, isWorldBoss: boolean): {
  scale: number;
  hoverBase: number;
  hoverAmp: number;
  hpOffsetY: number;
  labelOffsetY: number;
  shadowW: number;
} {
  // Player rendered height ≈ 72 * 1.42 = ~102px -> Bosses are ~2.3-2.5x player height!
  if (spriteKey === 'yaksha_boss') {
    return { scale: 1.28, hoverBase: 5, hoverAmp: 0, hpOffsetY: 246, labelOffsetY: 266, shadowW: 148 };
  }
  if (spriteKey === 'phaya_naga_boss') {
    return { scale: 1.26, hoverBase: 6, hoverAmp: 2.5, hpOffsetY: 232, labelOffsetY: 252, shadowW: 176 };
  }
  if (isWorldBoss) {
    return { scale: 1.28, hoverBase: 5, hoverAmp: 0, hpOffsetY: 242, labelOffsetY: 262, shadowW: 150 };
  }
  if (spriteKey === 'pret_giant') {
    return { scale: 1.15, hoverBase: 4, hoverAmp: 1.5, hpOffsetY: 174, labelOffsetY: 192, shadowW: 78 };
  }
  if (spriteKey === 'nang_takhian') {
    return { scale: 1.12, hoverBase: 2, hoverAmp: 4, hpOffsetY: 132, labelOffsetY: 150, shadowW: 64 };
  }
  if (spriteKey === 'naga_warrior') {
    return { scale: 1.12, hoverBase: 4, hoverAmp: 2, hpOffsetY: 134, labelOffsetY: 152, shadowW: 80 };
  }
  if (spriteKey === 'phi_krahang') {
    return { scale: 1.12, hoverBase: -18, hoverAmp: 9, hpOffsetY: 134, labelOffsetY: 152, shadowW: 62 };
  }
  if (spriteKey === 'phi_krasue') {
    return { scale: 1.1, hoverBase: -16, hoverAmp: 8, hpOffsetY: 124, labelOffsetY: 142, shadowW: 54 };
  }
  // phi_pop and default
  return { scale: 1.1, hoverBase: 4, hoverAmp: 1.5, hpOffsetY: 114, labelOffsetY: 132, shadowW: 60 };
}

// Resting/swing weapon kinematics now live in WeaponSpriteRenderer.computeWeaponPose()

const TIER_COLORS: Record<number, number> = {
  1: 0xe2e8f0,
  2: 0x38bdf8,
  3: 0xc084fc,
  4: 0xfacc15,
};

export class PhopSuwanScene extends Phaser.Scene {
  private initData!: SceneInitData;
  private afterimage!: AfterimagePool;
  private vfx!: VfxManager;
  private playerSprites = new Map<
    string,
    {
      sprite: Phaser.GameObjects.Sprite;
      weapon: Phaser.GameObjects.Sprite;
      shadow: Phaser.GameObjects.Ellipse;
      label: Phaser.GameObjects.Text;
      texKey: string;
      weaponKind: WeaponKind;
      animState: string;
      attackingUntil: number;
      attackStartAt: number;
      attackDurationMs: number;
    }
  >();
  private mobSprites = new Map<
    string,
    {
      sprite: Phaser.GameObjects.Sprite;
      shadow: Phaser.GameObjects.Ellipse;
      hpBg: Phaser.GameObjects.Rectangle;
      hpBar: Phaser.GameObjects.Rectangle;
      label: Phaser.GameObjects.Text;
      spriteKey: string;
      baseScale: number;
      attackingUntil: number;
      lungeX: number;
    }
  >();
  private lootSprites = new Map<
    string,
    {
      orb: Phaser.GameObjects.Sprite;
      beam: Phaser.GameObjects.Rectangle;
      label: Phaser.GameObjects.Text;
      x: number;
      y: number;
      picked: boolean;
    }
  >();
  private summonSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private telegraphGraphics: Phaser.GameObjects.Graphics | null = null;
  private telegraphLabels: Phaser.GameObjects.Text[] = [];
  private npcEntries: Array<{ config: MapNpcConfig; sprite: Phaser.GameObjects.Sprite; prompt: Phaser.GameObjects.Text }> = [];
  private bgLayers: Array<Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image> = [];
  private groundProps: Phaser.GameObjects.GameObject[] = [];
  private ambientPetals: Array<{ sprite: Phaser.GameObjects.Sprite; vx: number; vy: number; sway: number }> = [];
  private localX = 320;
  private localY: number = GAME_WORLD.GROUND_Y;
  private localVy = 0;
  private wasGrounded = true;
  private facing: 1 | -1 = 1;
  private lastSendAt = 0;
  private lastDustAt = 0;
  private lastPickupScanAt = 0;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private currentBloodMoon = false;
  private followedSocketId: string | null = null;
  private transitionLocked = false;
  private nearbyNpc: MapNpcConfig | null = null;
  private comboStep = 0;
  private lastAttackAt = 0;
  private localRecoilX = 0;
  private localHopY = 0;
  private localScaleX = 1.42;
  private localScaleY = 1.42;
  private spellSlots: string[] = [];
  private spellCooldowns = new Map<string, number>();
  private lastRelicSparkleAt = 0;

  constructor() {
    super('PhopSuwanScene');
  }

  public setSpellSlots(slots: string[]) {
    this.spellSlots = slots.slice(0, 4);
  }

  init(data: SceneInitData) {
    this.initData = data;
    this.localX = Math.max(96, Math.min(GAME_WORLD.STAGE_WIDTH - 96, data.initialX || 320));
    this.localY = GAME_WORLD.GROUND_Y;
    this.localVy = 0;
    this.wasGrounded = true;
    this.followedSocketId = null;
    this.transitionLocked = false;
    this.nearbyNpc = null;
    this.npcEntries = [];
    this.groundProps = [];
    this.ambientPetals = [];
    this.playerSprites.clear();
    this.mobSprites.clear();
    this.summonSprites.clear();
    this.lootSprites.clear();
    this.telegraphGraphics = null;
    this.telegraphLabels = [];
    const defaultSkills = Object.values(CLASS_SKILLS)
      .filter((s) => s.jobClass === data.jobClass)
      .slice(0, 4)
      .map((s) => s.id);
    this.spellSlots = data.spellSlots && data.spellSlots.length > 0 ? data.spellSlots.slice(0, 4) : defaultSkills;
  }

  preload() {
    const reg = REGIONS[this.initData.regionId];
    if (reg?.bgImage) {
      const key = `mapimg_${reg.id}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, reg.bgImage);
      }
    }
  }

  create() {
    registerAllProceduralAssets(this);
    ensureGroundAndPropTextures(this, this.initData.regionId);
    ensureWeaponTextures(this);
    ensureChibiTextureAndAnims(this, this.initData.jobClass, this.initData.appearance);

    this.cameras.main.setBounds(0, 0, GAME_WORLD.STAGE_WIDTH, 580);
    this.cameras.main.setRoundPixels(true);

    this.buildLayers(false);
    this.afterimage = new AfterimagePool(this, 42);
    this.vfx = new VfxManager(this);
    this.telegraphGraphics = this.add.graphics().setDepth(7);

    this.buildEdgePortals();
    this.buildNpcs();
    this.buildAmbientParticles();

    this.keys = this.input.keyboard!.addKeys(
      'A,D,W,E,SPACE,J,K,U,I,ONE,TWO,THREE,FOUR,LEFT,RIGHT,UP',
      false
    ) as Record<string, Phaser.Input.Keyboard.Key>;

    const socket = getGameSocket();
    if (socket) {
      socket.off('room:snapshot');
      socket.off('combat:events');
      socket.off('player:left');
      socket.off('loot:picked');

      socket.on('room:snapshot', (snap) => this.handleSnapshot(snap));
      socket.on('combat:events', (events) => this.handleCombatEvents(events));
      socket.on('loot:picked', (loot) => {
        thaiAudio.sfxParry();
        this.vfx.spawnSparkleBurst(loot.x, loot.y - 16, TIER_COLORS[loot.tier] || 0xfde047, 8);
        const pop = this.add
          .text(loot.x, loot.y - 44, `+ ${loot.nameTh}`, {
            fontFamily: 'sans-serif',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#2c1540',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(28);
        this.tweens.add({
          targets: pop,
          y: pop.y - 42,
          alpha: 0,
          duration: 1100,
          onComplete: () => pop.destroy(),
        });
        this.initData.onLootPicked?.(loot);
      });
      socket.on('player:left', ({ socketId }) => {
        const entry = this.playerSprites.get(socketId);
        if (entry) {
          entry.sprite.destroy();
          entry.weapon.destroy();
          entry.shadow.destroy();
          entry.label.destroy();
          this.playerSprites.delete(socketId);
        }
        if (this.followedSocketId === socketId) this.followedSocketId = null;
      });
    }

    this.events.once('shutdown', () => {
      const s = getGameSocket();
      s?.off('room:snapshot');
      s?.off('combat:events');
      s?.off('player:left');
      s?.off('loot:picked');
      this.playerSprites.clear();
      this.mobSprites.clear();
      this.summonSprites.clear();
      this.lootSprites.clear();
      this.telegraphLabels.forEach((l) => l.destroy());
      this.telegraphLabels = [];
      this.telegraphGraphics?.destroy();
      this.telegraphGraphics = null;
    });

    thaiAudio.startBgm();
  }

  private buildLayers(bloodMoon: boolean) {
    this.bgLayers.forEach((l) => l.destroy());
    this.bgLayers = [];
    this.groundProps.forEach((p) => p.destroy());
    this.groundProps = [];

    const reg = REGIONS[this.initData.regionId] || REGIONS.sala_thai_plaza;
    const imgKey = `mapimg_${reg.id}`;

    if (reg.bgImage && this.textures.exists(imgKey)) {
      const bg = this.add.image(GAME_WORLD.STAGE_WIDTH / 2, 238, imgKey).setDepth(0);
      const scaleX = GAME_WORLD.STAGE_WIDTH / bg.width;
      const scaleY = 500 / bg.height;
      const coverScale = Math.max(scaleX, scaleY);
      bg.setScale(coverScale);
      if (bloodMoon) bg.setTint(0xff9a9e);
      this.bgLayers = [bg];
    } else {
      buildParallaxTextures(this, this.initData.regionId, bloodMoon);
      const suffix = bloodMoon ? 'bm' : 'n';
      const sky = this.add.tileSprite(0, 0, 1280, 480, `bg_${this.initData.regionId}_sky_${suffix}`).setOrigin(0).setScrollFactor(0).setDepth(0);
      const clouds = this.add.tileSprite(0, 0, 1280, 480, `bg_${this.initData.regionId}_clouds_${suffix}`).setOrigin(0).setScrollFactor(0).setDepth(1);
      const temples = this.add.tileSprite(0, 0, 1280, 480, `bg_${this.initData.regionId}_temples_${suffix}`).setOrigin(0).setScrollFactor(0).setDepth(2);
      this.bgLayers = [sky, clouds, temples];
    }

    // Grounded textured Thai pixel-art floor strip + contact seam so nothing ever floats!
    const groundTile = this.add
      .tileSprite(0, GAME_WORLD.GROUND_Y - 2, GAME_WORLD.STAGE_WIDTH, 130, `gfloor_${this.initData.regionId}`)
      .setOrigin(0, 0)
      .setDepth(3);
    if (bloodMoon) groundTile.setTint(0xfca5a5);
    this.bgLayers.push(groundTile);

    // Subtle dark-plum horizon seam line right under character feet for crisp depth separation
    const seamLine = this.add
      .rectangle(GAME_WORLD.STAGE_WIDTH / 2, GAME_WORLD.GROUND_Y - 1, GAME_WORLD.STAGE_WIDTH, 3, 0x2c1540, 0.55)
      .setDepth(4);
    this.groundProps.push(seamLine);

    // Curated grounded props matching this Thai location
    this.groundProps.push(...placeRegionProps(this, this.initData.regionId));

    this.currentBloodMoon = bloodMoon;
  }

  private buildEdgePortals() {
    const reg = REGIONS[this.initData.regionId];
    if (!reg) return;

    if (reg.leftRegionId && REGIONS[reg.leftRegionId]) {
      const dest = REGIONS[reg.leftRegionId];
      const glow = this.add.rectangle(26, GAME_WORLD.GROUND_Y - 62, 52, 126, 0xfde047, 0.16).setDepth(6);
      this.tweens.add({ targets: glow, alpha: 0.38, duration: 900, yoyo: true, repeat: -1 });
      const sigil = this.add.sprite(42, GAME_WORLD.GROUND_Y - 48, 'vfx_sigil').setTint(0xfef08a).setScale(0.75).setDepth(7).setAlpha(0.78);
      this.tweens.add({ targets: sigil, angle: -360, duration: 7000, repeat: -1 });
      this.add
        .text(88, GAME_WORLD.GROUND_Y - 122, `← ไป${dest.nameTh}`, {
          fontFamily: 'sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#fef08a',
          stroke: '#2c1540',
          strokeThickness: 4,
          backgroundColor: 'rgba(44,21,64,0.78)',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(20);
    }

    if (reg.rightRegionId && REGIONS[reg.rightRegionId]) {
      const dest = REGIONS[reg.rightRegionId];
      const glow = this.add.rectangle(GAME_WORLD.STAGE_WIDTH - 26, GAME_WORLD.GROUND_Y - 62, 52, 126, 0xfde047, 0.16).setDepth(6);
      this.tweens.add({ targets: glow, alpha: 0.38, duration: 900, yoyo: true, repeat: -1 });
      const sigil = this.add.sprite(GAME_WORLD.STAGE_WIDTH - 42, GAME_WORLD.GROUND_Y - 48, 'vfx_sigil').setTint(0xfef08a).setScale(0.75).setDepth(7).setAlpha(0.78);
      this.tweens.add({ targets: sigil, angle: 360, duration: 7000, repeat: -1 });
      this.add
        .text(GAME_WORLD.STAGE_WIDTH - 96, GAME_WORLD.GROUND_Y - 122, `ไป${dest.nameTh} →`, {
          fontFamily: 'sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#fef08a',
          stroke: '#2c1540',
          strokeThickness: 4,
          backgroundColor: 'rgba(44,21,64,0.78)',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(20);
    }
  }

  private buildNpcs() {
    const reg = REGIONS[this.initData.regionId];
    if (!reg?.npcs) return;

    for (const npc of reg.npcs) {
      // Grounded role-matching station prop behind each NPC!
      if (npc.role === 'SHOP') {
        this.add.image(npc.x, GAME_WORLD.GROUND_Y + 4, 'prop_market_stall').setOrigin(0.5, 1).setScale(1.45).setDepth(6);
      } else if (npc.role === 'SAKYANT') {
        this.add.image(npc.x, GAME_WORLD.GROUND_Y + 5, 'prop_sak_yant_mat').setOrigin(0.5, 1).setScale(1.35).setDepth(6);
        this.add.image(npc.x + 56, GAME_WORLD.GROUND_Y + 4, 'prop_incense_urn').setOrigin(0.5, 1).setScale(1.25).setDepth(7);
      } else if (npc.role === 'SIAMSI') {
        this.add.image(npc.x - 52, GAME_WORLD.GROUND_Y + 4, 'prop_shrine_altar').setOrigin(0.5, 1).setScale(1.35).setDepth(6);
        this.add.image(npc.x + 48, GAME_WORLD.GROUND_Y + 4, 'prop_incense_urn').setOrigin(0.5, 1).setScale(1.15).setDepth(7);
      }

      const texKey = ensureRoleNpcTexture(this, npc.id, npc.role, npc.shirtColor, npc.hairColor);
      const sp = this.add
        .sprite(npc.x, GAME_WORLD.GROUND_Y + 2, texKey)
        .setOrigin(0.5, 1)
        .setScale(1.26)
        .setDepth(8)
        .setInteractive({ useHandCursor: true });

      this.tweens.add({
        targets: sp,
        scaleY: 1.29,
        duration: 1300 + Math.random() * 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      sp.on('pointerdown', () => {
        this.initData.onNpcInteract?.(npc);
      });

      const badgeColor = npc.role === 'SHOP' ? '#7dd3fc' : npc.role === 'SAKYANT' ? '#facc15' : '#f9a8d4';
      const roleTag = npc.role === 'SHOP' ? 'ร้านค้า' : npc.role === 'SAKYANT' ? 'พระอาจารย์สักยันต์' : 'ศาลเซียมซี';
      this.add
        .text(npc.x, GAME_WORLD.GROUND_Y - 122, `${npc.nameTh}`, {
          fontFamily: 'sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: badgeColor,
          stroke: '#2c1540',
          strokeThickness: 4,
          backgroundColor: 'rgba(44,21,64,0.6)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(16);

      const prompt = this.add
        .text(npc.x, GAME_WORLD.GROUND_Y - 146, `[E] คุยกับ${roleTag}`, {
          fontFamily: 'sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fef08a',
          stroke: '#2c1540',
          strokeThickness: 3,
          backgroundColor: 'rgba(44,21,64,0.9)',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(22)
        .setVisible(false);

      this.npcEntries.push({ config: npc, sprite: sp, prompt });
    }
  }

  private buildAmbientParticles() {
    const isBlossom = ['sala_thai_plaza', 'temple_courtyard', 'sakura_shrine'].includes(this.initData.regionId);
    const isFirefly = ['himmapan_forest', 'lantern_market', 'night_street_food'].includes(this.initData.regionId);
    const count = isBlossom || isFirefly ? 22 : 10;

    for (let i = 0; i < count; i++) {
      const tex = isBlossom ? 'vfx_petal' : 'vfx_sparkle';
      const sp = this.add
        .sprite(Math.random() * GAME_WORLD.STAGE_WIDTH, Math.random() * 440, tex)
        .setScale(isBlossom ? 0.65 + Math.random() * 0.45 : 0.3 + Math.random() * 0.35)
        .setAlpha(isBlossom ? 0.85 : 0.65)
        .setTint(isBlossom ? 0xffb7d5 : 0xfde047)
        .setDepth(18);
      this.ambientPetals.push({
        sprite: sp,
        vx: isBlossom ? -18 - Math.random() * 18 : -8 + Math.random() * 16,
        vy: isBlossom ? 22 + Math.random() * 20 : -10 + Math.random() * 12,
        sway: Math.random() * Math.PI * 2,
      });
    }
  }

  private resolveAttackStyle(
    skillId: string | undefined,
    weaponKind: WeaponKind,
    isCombo: boolean
  ): 'punch' | 'kick' | 'slash' | 'cast' | 'ranged' {
    if (skillId === 'tma_jorake') return 'kick';
    if (skillId === 'tma_krabi') return 'slash';
    if (skillId === 'tma_khong_kuen' || skillId === 'occ_khoy_bolt' || skillId === 'occ_saisin' || skillId === 'occ_phra_ruang' || skillId?.startsWith('sum_') || skillId === 'war_leklai' || skillId === 'eng_mine' || skillId === 'hun_herb') {
      return 'cast';
    }
    if (skillId === 'hun_shot' || skillId === 'eng_turret' || skillId?.startsWith('min_song_')) {
      return 'ranged';
    }
    if (skillId === 'sha_backstab' || skillId === 'sha_slash' || skillId === 'war_strike') {
      return 'slash';
    }
    if (skillId === 'sha_smoke') return 'cast';

    const spec = WEAPON_COMBAT_SPECS[weaponKind];
    if (weaponKind === 'rope_wraps') {
      if (!isCombo) return 'punch';
      const seq: Array<'punch' | 'kick' | 'slash'> = ['punch', 'kick', 'punch', 'slash'];
      return seq[this.comboStep % seq.length];
    }
    return spec?.attackStyle || 'slash';
  }

  private playBodyActionMotion(
    entry: { sprite: Phaser.GameObjects.Sprite; texKey: string },
    style: 'punch' | 'kick' | 'slash' | 'cast' | 'ranged',
    facing: 1 | -1,
    color: number,
    isSelf: boolean
  ) {
    const animKey = `${entry.texKey}_attack_${style}`;
    entry.sprite.play(this.anims.exists(animKey) ? animKey : `${entry.texKey}_attack`, true);
    this.afterimage.spawnTrail(entry.sprite, color, style === 'slash' ? 5 : 3);

    if (isSelf) {
      this.tweens.killTweensOf(this);
      if (style === 'punch') {
        this.localRecoilX = facing * 14;
        this.localScaleX = 1.56;
        this.localScaleY = 1.32;
        this.tweens.add({ targets: this, localRecoilX: 0, localScaleX: 1.42, localScaleY: 1.42, duration: 220, ease: 'Cubic.easeOut' });
        this.vfx.spawnImpactVfx(this.localX + facing * 46, this.localY - 38, 'WAVE', color, false);
      } else if (style === 'kick') {
        this.localRecoilX = facing * 18;
        this.localHopY = -18;
        this.localScaleX = 1.52;
        this.localScaleY = 1.36;
        this.tweens.add({ targets: this, localRecoilX: 0, localHopY: 0, localScaleX: 1.42, localScaleY: 1.42, duration: 270, ease: 'Back.easeOut' });
        this.vfx.spawnImpactVfx(this.localX + facing * 48, this.localY - 40, 'SLASH', color, false);
      } else if (style === 'slash') {
        this.localRecoilX = facing * 22;
        this.localHopY = -10;
        this.localScaleX = 1.6;
        this.localScaleY = 1.28;
        this.tweens.add({ targets: this, localRecoilX: 0, localHopY: 0, localScaleX: 1.42, localScaleY: 1.42, duration: 260, ease: 'Cubic.easeOut' });
      } else if (style === 'cast') {
        this.localHopY = -20;
        this.localScaleX = 1.34;
        this.localScaleY = 1.56;
        this.tweens.add({ targets: this, localHopY: 0, localScaleX: 1.42, localScaleY: 1.42, duration: 360, ease: 'Sine.easeInOut' });
        this.vfx.spawnImpactVfx(this.localX, this.localY - 38, 'SIGIL', color, false);
      } else {
        // Ranged / spear / lute recoil step
        this.localRecoilX = -facing * 9;
        this.localScaleX = 1.48;
        this.localScaleY = 1.36;
        this.tweens.add({ targets: this, localRecoilX: 0, localScaleX: 1.42, localScaleY: 1.42, duration: 210, ease: 'Quad.easeOut' });
      }
    }
  }

  public triggerBasicAttack() {
    const socket = getGameSocket();
    if (!socket) return;
    const now = Date.now();
    const myEntry = this.playerSprites.get(socket.id || '');
    const wpnKind: WeaponKind = myEntry?.weaponKind || 'rope_wraps';
    const spec = WEAPON_COMBAT_SPECS[wpnKind] || WEAPON_COMBAT_SPECS.rope_wraps;
    const cooldownMs = getBasicAttackCooldown(wpnKind);
    if (now - this.lastAttackAt < cooldownMs) return;

    if (now - this.lastAttackAt < 1400) this.comboStep++;
    else this.comboStep = 0;
    this.lastAttackAt = now;

    socket.emit('player:attack', { aimFacing: this.facing });
    this.initData.onSkillCast?.('__basic_attack', cooldownMs);

    if (myEntry) {
      const style = this.resolveAttackStyle(undefined, myEntry.weaponKind, true);
      myEntry.attackStartAt = now;
      myEntry.attackDurationMs = spec.swingDurationMs;
      myEntry.attackingUntil = now + spec.swingDurationMs;
      this.playBodyActionMotion(myEntry, style, this.facing, spec.vfxColor, true);
      spawnWeaponAttackVfx(
        this,
        myEntry.weaponKind,
        myEntry.sprite.x,
        myEntry.sprite.y + 4,
        GAME_WORLD.GROUND_Y,
        this.facing,
        spec.vfxColor
      );
      this.syncWeaponToHand(myEntry, now);
    }
    thaiAudio.sfxAttack();
  }

  public triggerSkill(skillId: string) {
    const socket = getGameSocket();
    if (!socket || !skillId) return;
    const skill = CLASS_SKILLS[skillId];
    const now = Date.now();
    const readyAt = this.spellCooldowns.get(skillId) || 0;
    if (now < readyAt) return;
    if (skill) {
      this.spellCooldowns.set(skillId, now + skill.cooldownMs);
      this.initData.onSkillCast?.(skillId, skill.cooldownMs);
    }
    socket.emit('player:skill', { skillId, aimFacing: this.facing });

    if (now - this.lastAttackAt < 1800) this.comboStep++;
    else this.comboStep = 0;
    this.lastAttackAt = now;

    const myEntry = this.playerSprites.get(socket.id || '');
    if (myEntry) {
      const style = this.resolveAttackStyle(skillId, myEntry.weaponKind, true);
      const dur = style === 'cast' ? 420 : Math.max(300, (WEAPON_COMBAT_SPECS[myEntry.weaponKind]?.swingDurationMs || 300));
      myEntry.attackStartAt = now;
      myEntry.attackDurationMs = dur;
      myEntry.attackingUntil = now + dur;
      const vfxColor = skill?.vfxColor || 0xfde047;
      this.vfx.spawnCastingCircle(this.localX, GAME_WORLD.GROUND_Y, vfxColor, style === 'cast' ? 620 : 460);
      this.playBodyActionMotion(myEntry, style, this.facing, vfxColor, true);
      this.vfx.spawnSparkleBurst(myEntry.sprite.x + this.facing * 28, myEntry.sprite.y - 4, vfxColor, style === 'cast' ? 10 : 7);
      spawnWeaponAttackVfx(
        this,
        myEntry.weaponKind,
        myEntry.sprite.x,
        myEntry.sprite.y + 4,
        GAME_WORLD.GROUND_Y,
        this.facing,
        vfxColor
      );
      this.syncWeaponToHand(myEntry, now);
    }
    if (skillId === 'tma_khong_kuen') thaiAudio.sfxKhongKuen();
    else thaiAudio.sfxAttack();
  }

  public triggerParry() {
    const socket = getGameSocket();
    socket?.emit('player:parry');
    this.initData.onSkillCast?.('__parry', 700);
    const myEntry = this.playerSprites.get(socket?.id || '');
    if (myEntry) {
      const now = Date.now();
      myEntry.attackingUntil = now + 280;
      myEntry.attackStartAt = 0;
      myEntry.attackDurationMs = 0;
      myEntry.sprite.play(`${myEntry.texKey}_parry`, true);
      this.syncWeaponToHand(myEntry, now);
      this.vfx.spawnGuardShield(myEntry.sprite.x, myEntry.sprite.y, this.facing);
    }
    thaiAudio.sfxParry();
  }

  /**
   * Locks a player's equipped weapon sprite mathematically to the exact hand pixel
   * on the current chibi animation frame, handling left/right facing, squash-and-stretch,
   * swing kinematics, bow draw textures, and front/back z-ordering every frame.
   */
  private syncWeaponToHand(
    entry: {
      sprite: Phaser.GameObjects.Sprite;
      weapon: Phaser.GameObjects.Sprite;
      weaponKind: WeaponKind;
      animState: string;
      attackStartAt: number;
      attackDurationMs: number;
    },
    now: number
  ) {
    const rawFrame = entry.sprite.frame?.name;
    const frameIdx = typeof rawFrame === 'number' ? rawFrame : Number(rawFrame) || 0;
    const attackActive = entry.attackDurationMs > 0 && now < entry.attackStartAt + entry.attackDurationMs;
    const attackProgress = attackActive
      ? (now - entry.attackStartAt) / Math.max(1, entry.attackDurationMs)
      : null;
    const face: 1 | -1 = entry.sprite.flipX ? -1 : 1;
    const pose = computeWeaponPose(entry.weaponKind, frameIdx, entry.animState, now, attackProgress);

    const wpnTexKey =
      entry.weaponKind === 'bow' && pose.texVariant === 'drawn' && this.textures.exists('wpn_bow_drawn')
        ? 'wpn_bow_drawn'
        : this.textures.exists(`wpn_${entry.weaponKind}`)
        ? `wpn_${entry.weaponKind}`
        : 'wpn_rope_wraps';
    if (entry.weapon.texture.key !== wpnTexKey) {
      entry.weapon.setTexture(wpnTexKey);
    }

    const pivot = getWeaponPivot(entry.weaponKind, pose.texVariant);
    const sx = entry.sprite.scaleX;
    const sy = entry.sprite.scaleY;
    // Map chibi 32x36 grid (CHIBI_SCALE=2) center-origin directly to world coordinates
    const worldX = entry.sprite.x + face * (pose.anchorGx + pose.thrustGx - 16) * 2 * sx;
    const worldY = entry.sprite.y + (pose.anchorGy - 18) * 2 * sy;

    entry.weapon
      .setOrigin(face === -1 ? 1 - pivot.ox : pivot.ox, pivot.oy)
      .setPosition(worldX, worldY)
      .setFlipX(face === -1)
      .setScale(pivot.scale * pose.scaleMult)
      .setAngle(face * pose.angleDeg)
      .setDepth(pose.zLayer === 'back' ? 9.6 : 11)
      .setAlpha(entry.sprite.alpha);
  }

  update(time: number, delta: number) {
    const dt = Math.min(0.05, delta / 1000);
    const socket = getGameSocket();
    if (!socket) return;

    for (const p of this.ambientPetals) {
      p.sprite.x += (p.vx + Math.sin(time * 0.002 + p.sway) * 14) * dt;
      p.sprite.y += p.vy * dt;
      p.sprite.angle += 24 * dt;
      if (p.sprite.y > 460) {
        p.sprite.y = -12;
        p.sprite.x = Math.random() * GAME_WORLD.STAGE_WIDTH;
      }
      if (p.sprite.y < -20) p.sprite.y = 450;
      if (p.sprite.x < -20) p.sprite.x = GAME_WORLD.STAGE_WIDTH + 10;
      if (p.sprite.x > GAME_WORLD.STAGE_WIDTH + 20) p.sprite.x = -10;
    }

    const activeTag = document.activeElement?.tagName;
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

    let vx = 0;
    if (!isTyping && !this.transitionLocked) {
      if (this.keys.A.isDown || this.keys.LEFT.isDown) {
        vx = -GAME_WORLD.PLAYER_SPEED;
        this.facing = -1;
      } else if (this.keys.D.isDown || this.keys.RIGHT.isDown) {
        vx = GAME_WORLD.PLAYER_SPEED;
        this.facing = 1;
      }

      if ((this.keys.W.isDown || this.keys.SPACE.isDown || this.keys.UP.isDown) && this.localY >= GAME_WORLD.GROUND_Y - 2) {
        this.localVy = GAME_WORLD.JUMP_VELOCITY;
        this.vfx.spawnFootstepDust(this.localX, GAME_WORLD.GROUND_Y);
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.E) && this.nearbyNpc) {
        this.initData.onNpcInteract?.(this.nearbyNpc);
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.J)) {
        this.triggerBasicAttack();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.K)) {
        this.triggerParry();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.ONE) && this.spellSlots[0]) {
        this.triggerSkill(this.spellSlots[0]);
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.TWO) && this.spellSlots[1]) {
        this.triggerSkill(this.spellSlots[1]);
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.THREE) && this.spellSlots[2]) {
        this.triggerSkill(this.spellSlots[2]);
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR) && this.spellSlots[3]) {
        this.triggerSkill(this.spellSlots[3]);
      }
    }

    this.localVy += GAME_WORLD.GRAVITY * dt;
    this.localX = Math.max(24, Math.min(GAME_WORLD.STAGE_WIDTH - 24, this.localX + vx * dt));
    this.localY = Math.min(GAME_WORLD.GROUND_Y, this.localY + this.localVy * dt);

    const isGrounded = this.localY >= GAME_WORLD.GROUND_Y - 1;
    if (isGrounded) {
      this.localVy = 0;
      if (!this.wasGrounded) {
        this.vfx.spawnFootstepDust(this.localX, GAME_WORLD.GROUND_Y);
        this.localScaleX = 1.56;
        this.localScaleY = 1.26;
        this.tweens.add({ targets: this, localScaleX: 1.42, localScaleY: 1.42, duration: 180, ease: 'Back.easeOut' });
      }
      if (vx !== 0 && Date.now() - this.lastDustAt > 240) {
        this.lastDustAt = Date.now();
        this.vfx.spawnFootstepDust(this.localX, GAME_WORLD.GROUND_Y);
      }
    }
    this.wasGrounded = isGrounded;

    // Auto-collect nearby glowing ground loot drops!
    if (Date.now() - this.lastPickupScanAt > 180) {
      this.lastPickupScanAt = Date.now();
      for (const [dropId, l] of this.lootSprites.entries()) {
        if (!l.picked && Math.abs(this.localX - l.x) < 62) {
          l.picked = true;
          socket.emit('loot:pickup', { dropId });
        }
      }
    }

    // Edge-of-map black curtain transition
    if (!this.transitionLocked) {
      const reg = REGIONS[this.initData.regionId];
      if (this.localX <= 42 && reg?.leftRegionId) {
        this.transitionLocked = true;
        this.initData.onEdgeTransition?.(reg.leftRegionId, 'right');
      } else if (this.localX >= GAME_WORLD.STAGE_WIDTH - 42 && reg?.rightRegionId) {
        this.transitionLocked = true;
        this.initData.onEdgeTransition?.(reg.rightRegionId, 'left');
      }
    }

    let closestNpc: MapNpcConfig | null = null;
    for (const entry of this.npcEntries) {
      const show = Math.abs(this.localX - entry.config.x) < 115;
      entry.prompt.setVisible(show);
      if (show) closestNpc = entry.config;
    }
    this.nearbyNpc = closestNpc;

    if (this.bgLayers.length >= 4 && !REGIONS[this.initData.regionId]?.bgImage) {
      const camX = this.cameras.main.scrollX;
      (this.bgLayers[1] as Phaser.GameObjects.TileSprite).tilePositionX = camX * 0.2;
      (this.bgLayers[2] as Phaser.GameObjects.TileSprite).tilePositionX = camX * 0.45;
    }

    const mySocketId = socket.id || '';
    const myEntry = this.playerSprites.get(mySocketId);
    if (myEntry && this.followedSocketId !== mySocketId) {
      this.cameras.main.startFollow(myEntry.sprite, true, 0.12, 0.12);
      this.followedSocketId = mySocketId;
    }

    const frameNow = Date.now();
    for (const entry of this.playerSprites.values()) {
      this.syncWeaponToHand(entry, frameNow);
    }

    if (Date.now() - this.lastSendAt >= 50) {
      this.lastSendAt = Date.now();
      socket.emit('player:move', {
        x: this.localX,
        y: this.localY,
        vx,
        vy: this.localVy,
        facing: this.facing,
        animState: !isGrounded ? 'jump' : vx !== 0 ? 'run' : 'idle',
      });
    }
  }

  private handleSnapshot(snap: any) {
    if (!this.sys || !this.sys.isActive() || !this.add) return;
    if (!snap || !Array.isArray(snap.players)) return;
    if (snap.bloodMoonActive !== this.currentBloodMoon) {
      this.buildLayers(snap.bloodMoonActive);
    }

    const now = Date.now();
    const alivePlayers = new Set<string>();
    for (const p of snap.players) {
      alivePlayers.add(p.socketId);
      const texKey = ensureChibiTextureAndAnims(this, p.jobClass, p.appearance);
      const wpnKind: WeaponKind = p.equippedWeaponKind || 'rope_wraps';
      const wpnTex = this.textures.exists(`wpn_${wpnKind}`) ? `wpn_${wpnKind}` : 'wpn_rope_wraps';
      let entry = this.playerSprites.get(p.socketId);

      if (!entry || entry.texKey !== texKey) {
        if (entry) {
          entry.sprite.destroy();
          entry.weapon.destroy();
          entry.shadow.destroy();
          entry.label.destroy();
        }
        const shadow = this.add.ellipse(p.x, p.y + 1, 52, 12, 0x1a0b2e, 0.45).setDepth(9);
        const sprite = this.add.sprite(p.x, p.y - 44, texKey, 0).setDepth(10).setScale(1.42);
        const weapon = this.add.sprite(p.x + 20, p.y - 28, wpnTex).setDepth(11).setScale(1.18);
        const label = this.add
          .text(p.x, p.y - 108, `${p.name} · Lv.${p.level}`, {
            fontFamily: 'sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            color: p.sakYantCount > 0 ? '#fde047' : '#fff8dc',
            stroke: '#2c1540',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(15);
        entry = {
          sprite,
          weapon,
          shadow,
          label,
          texKey,
          weaponKind: wpnKind,
          animState: p.animState || 'idle',
          attackingUntil: 0,
          attackStartAt: 0,
          attackDurationMs: 0,
        };
        this.playerSprites.set(p.socketId, entry);
      } else if (entry.weaponKind !== wpnKind) {
        entry.weaponKind = wpnKind;
        entry.weapon.setTexture(wpnTex);
      }

      const isSelf = p.socketId === getGameSocket()?.id;
      const targetX = isSelf ? this.localX + this.localRecoilX : p.x;
      const targetY = isSelf ? this.localY + this.localHopY : p.y;
      const face: 1 | -1 = isSelf ? this.facing : p.facing;

      entry.animState = p.animState || 'idle';
      entry.shadow.setPosition(targetX, GAME_WORLD.GROUND_Y + 2).setScale(Math.max(0.5, 1 - (GAME_WORLD.GROUND_Y - targetY) / 260));
      entry.sprite
        .setPosition(targetX, targetY - 44)
        .setScale(isSelf ? this.localScaleX : 1.42, isSelf ? this.localScaleY : 1.42)
        .setFlipX(face === -1)
        .setAlpha(p.stealthed ? 0.35 : 1);
      entry.label.setPosition(targetX, targetY - 106).setText(`${p.name} · Lv.${p.level}`);

      this.syncWeaponToHand(entry, now);

      // Faint divine gold sparkles radiating off the legendary relic sword
      if (wpnKind === 'relic_sword' && !p.stealthed && isSelf && now - this.lastRelicSparkleAt > 360) {
        this.lastRelicSparkleAt = now;
        const mote = this.add
          .sprite(
            entry.weapon.x + face * (12 + Math.random() * 20),
            entry.weapon.y - 10 + (Math.random() - 0.5) * 16,
            'vfx_sparkle'
          )
          .setTint(0xfde047)
          .setScale(0.32)
          .setDepth(17);
        this.tweens.add({
          targets: mote,
          y: mote.y - 18,
          alpha: 0,
          duration: 420,
          onComplete: () => mote.destroy(),
        });
      }

      const desiredAnim =
        p.animState === 'jump'
          ? isSelf && this.localVy > 30
            ? `${texKey}_fall`
            : `${texKey}_jump`
          : p.animState === 'run'
          ? `${texKey}_run`
          : `${texKey}_idle`;
      const currentKey = entry.sprite.anims.currentAnim?.key || '';
      if (now > entry.attackingUntil && (!entry.sprite.anims.isPlaying || currentKey !== desiredAnim)) {
        entry.sprite.play(desiredAnim, true);
      }
      if (p.superArmor) entry.sprite.setTint(0x93c5fd);
      else entry.sprite.clearTint();
    }

    for (const [sid, e] of this.playerSprites.entries()) {
      if (!alivePlayers.has(sid)) {
        e.sprite.destroy();
        e.weapon.destroy();
        e.shadow.destroy();
        e.label.destroy();
        this.playerSprites.delete(sid);
      }
    }

    // Clear and redraw live boss/monster telegraph warning zones so players can dodge!
    if (this.telegraphGraphics) this.telegraphGraphics.clear();
    this.telegraphLabels.forEach((l) => l.destroy());
    this.telegraphLabels = [];

    const aliveMobs = new Set<string>();
    for (const m of snap.mobs) {
      aliveMobs.add(m.id);
      const spec = getMobVisualSpec(m.spriteKey, Boolean(m.isWorldBoss));
      const texKey = `mob_${m.spriteKey}`;
      let entry = this.mobSprites.get(m.id);
      if (!entry) {
        const shadow = this.add.ellipse(m.x, m.y + 3, spec.shadowW, m.isWorldBoss ? 24 : 13, 0x1a0b2e, 0.52).setDepth(8);
        const sprite = this.add
          .sprite(m.x, m.y + spec.hoverBase, texKey, 0)
          .setOrigin(0.5, 1)
          .setDepth(m.isWorldBoss ? 10 : 9)
          .setScale(spec.scale);
        if (this.anims.exists(`${texKey}_idle`)) {
          sprite.play(`${texKey}_idle`, true);
        }
        const bw = m.isWorldBoss ? 132 : 64;
        const hpBg = this.add.rectangle(m.x, m.y - spec.hpOffsetY, bw + 4, 9, 0x2c1540).setDepth(13);
        const hpBar = this.add.rectangle(m.x, m.y - spec.hpOffsetY, bw, 5, m.isWorldBoss ? 0xf59e0b : 0xf43f5e).setDepth(14);
        const label = this.add
          .text(m.x, m.y - spec.labelOffsetY, m.nameTh, {
            fontFamily: 'sans-serif',
            fontSize: m.isWorldBoss ? '13px' : '11px',
            fontStyle: 'bold',
            color: m.isWorldBoss ? '#fde047' : '#fecdd3',
            stroke: '#2c1540',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(14);
        entry = { sprite, shadow, hpBg, hpBar, label, spriteKey: m.spriteKey, baseScale: spec.scale, attackingUntil: 0, lungeX: 0 };
        this.mobSprites.set(m.id, entry);
      }

      const aiState: string = m.aiState || 'idle';
      const isDead = aiState === 'dead' || m.hp <= 0;
      const hover = isDead ? 0 : spec.hoverAmp > 0 ? Math.sin(now * 0.005 + m.x * 0.02) * spec.hoverAmp : 0;

      entry.shadow.setPosition(m.x + entry.lungeX * 0.5, m.y + 3).setAlpha(isDead ? 0.2 : 0.52);
      entry.sprite.setPosition(m.x + entry.lungeX, m.y + spec.hoverBase + hover).setFlipX(m.facing === 1);

      if (isDead) {
        entry.hpBg.setVisible(false);
        entry.hpBar.setVisible(false);
        entry.label.setVisible(false);
        entry.sprite.setAlpha(Math.max(0.28, entry.sprite.alpha * 0.94));
      } else {
        entry.hpBg.setVisible(true).setPosition(m.x, m.y - spec.hpOffsetY);
        entry.hpBar
          .setVisible(true)
          .setPosition(m.x, m.y - spec.hpOffsetY)
          .setFillStyle(m.phase === 2 ? 0xf43f5e : m.isWorldBoss ? 0xf59e0b : 0xf43f5e)
          .setScale(Math.max(0.02, m.hp / Math.max(1, m.maxHp)), 1);
        entry.label
          .setVisible(true)
          .setPosition(m.x, m.y - spec.labelOffsetY)
          .setText(m.phase === 2 ? `${m.nameTh} · คลั่ง` : m.nameTh);
        entry.sprite.setAlpha(1);
      }

      // Boss Phase 2 pulsing crimson-gold aura tint
      if (m.phase === 2 && !isDead) {
        const pulse = Math.sin(now * 0.012) > 0;
        entry.sprite.setTint(pulse ? 0xff9a9e : 0xfde68a);
      } else if (aiState === 'windup' && !isDead) {
        entry.sprite.setTint(Math.sin(now * 0.025) > 0 ? 0xfef08a : 0xffffff);
      } else if (!isDead) {
        entry.sprite.clearTint();
      }

      // Drive all 6 articulated pixel animations directly from server AI state!
      const desiredSuffix =
        isDead
          ? 'death'
          : aiState === 'hit'
          ? 'hit'
          : aiState === 'attack' || now < entry.attackingUntil
          ? 'attack'
          : aiState === 'windup'
          ? 'windup'
          : aiState === 'walk'
          ? 'walk'
          : 'idle';
      const targetAnim = `${texKey}_${desiredSuffix}`;
      const curAnim = entry.sprite.anims.currentAnim?.key || '';
      if (this.anims.exists(targetAnim) && (!entry.sprite.anims.isPlaying || curAnim !== targetAnim)) {
        entry.sprite.play(targetAnim, true);
      }

      // Draw crisp pulsing danger telegraph zones for windup & boss attacks
      if (!isDead && Array.isArray(m.telegraphs) && this.telegraphGraphics) {
        for (const t of m.telegraphs) {
          const prog = Math.max(0, Math.min(1, t.progress || 0));
          const col = typeof t.color === 'number' ? t.color : 0xef4444;
          const left = t.x - t.width * 0.5;
          if (t.kind === 'pillar') {
            // Vertical sky pillar warning indicator
            this.telegraphGraphics.fillStyle(col, 0.14 + prog * 0.25);
            this.telegraphGraphics.fillRect(left, t.y - t.height, t.width, t.height);
            this.telegraphGraphics.lineStyle(3, col, 0.75 + prog * 0.25);
            this.telegraphGraphics.strokeRect(left, t.y - t.height, t.width, t.height);
            // Growing base target bar
            this.telegraphGraphics.fillStyle(0xfef08a, 0.55);
            this.telegraphGraphics.fillRect(left, t.y - 6, t.width * prog, 8);
          } else {
            // Ground impact danger bar with expanding fill progress
            const h = t.kind === 'wave' ? 28 : 22;
            this.telegraphGraphics.fillStyle(col, 0.18 + prog * 0.22);
            this.telegraphGraphics.fillRect(left, t.y - h, t.width, h + 4);
            // Expanding inner charge bar showing exact impact timing
            const innerW = t.width * prog;
            this.telegraphGraphics.fillStyle(col, 0.42 + prog * 0.35);
            this.telegraphGraphics.fillRect(t.x - innerW * 0.5, t.y - h + 3, innerW, h - 2);
            this.telegraphGraphics.lineStyle(3, 0xfef08a, 0.85);
            this.telegraphGraphics.strokeRect(left, t.y - h, t.width, h + 4);
          }

          if (t.labelTh) {
            const labelY = t.kind === 'pillar' ? t.y - t.height - 16 : t.y - 44;
            const warn = this.add
              .text(t.x, labelY, t.labelTh === '!' ? '⚠' : `⚠ ${t.labelTh}`, {
                fontFamily: 'sans-serif',
                fontSize: t.labelTh === '!' ? '15px' : '12px',
                fontStyle: 'bold',
                color: '#fef08a',
                stroke: '#2c1540',
                strokeThickness: 4,
                backgroundColor: 'rgba(153,27,27,0.75)',
                padding: { x: 5, y: 2 },
              })
              .setOrigin(0.5)
              .setDepth(26);
            this.telegraphLabels.push(warn);
          }
        }
      }
    }

    for (const [mid, e] of this.mobSprites.entries()) {
      if (!aliveMobs.has(mid)) {
        e.sprite.destroy();
        e.shadow.destroy();
        e.hpBg.destroy();
        e.hpBar.destroy();
        e.label.destroy();
        this.mobSprites.delete(mid);
      }
    }

    // Physical glowing ground loot drop orbs!
    const aliveLoot = new Set<string>();
    for (const d of snap.lootDrops || []) {
      aliveLoot.add(d.id);
      let entry = this.lootSprites.get(d.id);
      if (!entry) {
        const beamColor = TIER_COLORS[d.tier] || 0xfde047;
        const beam = this.add.rectangle(d.x, d.y - 36, 10, 74, beamColor, 0.28).setDepth(8);
        const orb = this.add
          .sprite(d.x, d.y - 12, 'vfx_loot_orb')
          .setTint(beamColor)
          .setScale(1.0)
          .setDepth(12)
          .setInteractive({ useHandCursor: true });
        orb.on('pointerdown', () => {
          getGameSocket()?.emit('loot:pickup', { dropId: d.id });
        });
        const label = this.add
          .text(d.x, d.y - 42, d.nameTh, {
            fontFamily: 'sans-serif',
            fontSize: '10px',
            fontStyle: 'bold',
            color: d.tier >= 4 ? '#fde047' : d.tier === 3 ? '#e9d5ff' : d.tier === 2 ? '#bae6fd' : '#f8fafc',
            stroke: '#2c1540',
            strokeThickness: 3,
            backgroundColor: 'rgba(44,21,64,0.72)',
            padding: { x: 4, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(14);
        // Cute bounce-in drop animation
        this.tweens.add({ targets: orb, y: d.y - 26, duration: 240, yoyo: true, ease: 'Quad.easeOut' });
        entry = { orb, beam, label, x: d.x, y: d.y, picked: false };
        this.lootSprites.set(d.id, entry);
      }
      entry.orb.y = d.y - 14 + Math.sin(now * 0.007 + d.x) * 4;
      entry.beam.alpha = 0.18 + Math.sin(now * 0.006 + d.x) * 0.1;
    }

    for (const [lid, l] of this.lootSprites.entries()) {
      if (!aliveLoot.has(lid)) {
        l.orb.destroy();
        l.beam.destroy();
        l.label.destroy();
        this.lootSprites.delete(lid);
      }
    }

    const aliveSums = new Set<string>();
    for (const s of snap.summons || []) {
      aliveSums.add(s.id);
      let sp = this.summonSprites.get(s.id);
      if (!sp) {
        sp = this.add.sprite(s.x, s.y - 26, 'summon_pixel').setTint(s.type === 'TURRET' ? 0x38bdf8 : 0xfbbf24).setDepth(9);
        this.summonSprites.set(s.id, sp);
      }
      sp.setPosition(s.x, s.y - 26);
    }
    for (const [sid, sp] of this.summonSprites.entries()) {
      if (!aliveSums.has(sid)) {
        sp.destroy();
        this.summonSprites.delete(sid);
      }
    }

    this.initData.onHudUpdate?.(snap);
  }

  private handleCombatEvents(events: any[]) {
    if (!this.sys || !this.sys.isActive() || !this.add) return;
    if (!Array.isArray(events)) return;
    const mySid = getGameSocket()?.id;
    for (const ev of events) {
      // Monster or Boss attacking (including parried strikes & clean dodges!)
      const attackerMob = this.mobSprites.get(ev.attackerSocketId);
      if (attackerMob && (ev.isMobAttack || ev.targetType === 'PLAYER')) {
        const mobKey = ev.mobSpriteKey || attackerMob.spriteKey;
        const atkAnim = `mob_${mobKey}_attack`;
        attackerMob.attackingUntil = Date.now() + (mobKey === 'yaksha_boss' || mobKey === 'phaya_naga_boss' ? 560 : 450);
        if (this.anims.exists(atkAnim)) {
          attackerMob.sprite.play(atkAnim, true);
        }
        const dir: 1 | -1 = ev.x >= attackerMob.sprite.x ? 1 : -1;
        this.tweens.killTweensOf(attackerMob);
        attackerMob.lungeX = dir * (mobKey === 'yaksha_boss' || mobKey === 'phaya_naga_boss' ? 28 : 18);
        this.tweens.add({
          targets: attackerMob,
          lungeX: 0,
          duration: 340,
          ease: 'Cubic.easeOut',
        });

        if (ev.isDodgeMiss) {
          if (Array.isArray(ev.zones)) {
            for (const z of ev.zones) {
              this.vfx.spawnMobAttackVfx(z.x, z.y - 26, mobKey, dir, ev.attackKey);
            }
          } else {
            this.vfx.spawnMobAttackVfx(ev.x, ev.y, mobKey, dir, ev.attackKey);
          }
          continue;
        }

        if (ev.isParry) {
          this.vfx.spawnGuardShield(ev.x, ev.y, dir === 1 ? -1 : 1);
          this.vfx.spawnSparkleBurst(ev.x, ev.y, 0x38bdf8, 10);
        } else {
          this.vfx.spawnMobAttackVfx(ev.x, ev.y, mobKey, dir, ev.attackKey);
          const victim = this.playerSprites.get(ev.targetId);
          if (victim) {
            this.vfx.flashWhiteOneFrame(victim.sprite, 90);
            victim.attackingUntil = Date.now() + 180;
            victim.sprite.play(`${victim.texKey}_hit`, true);
          }
          if (ev.targetId === mySid) {
            this.vfx.shake(mobKey === 'yaksha_boss' || mobKey === 'phaya_naga_boss' ? 0.015 : 0.008, 130);
          }
        }
        this.vfx.spawnDamageNumber(ev.x, ev.y, ev.damage, ev.isCrit, ev.isParry, ev.khongKuenBurst);
        if (ev.isParry) thaiAudio.sfxParry();
        continue;
      }

      // Player skill / basic attack hitting monster
      const isSpell = Boolean(ev.skillId && ev.skillId !== 'basic_attack' && !ev.isParry);
      if (isSpell) {
        this.vfx.spawnSpellImpact(ev.x, ev.y, ev.skillId, ev.vfxType, ev.vfxColor, ev.khongKuenBurst);
      } else {
        this.vfx.spawnImpactVfx(ev.x, ev.y, ev.vfxType, ev.vfxColor, ev.khongKuenBurst);
      }
      this.vfx.spawnDamageNumber(ev.x, ev.y, ev.damage, ev.isCrit, ev.isParry, ev.khongKuenBurst);

      const targetMobEntry = this.mobSprites.get(ev.targetId);
      if (targetMobEntry) {
        const targetMob = targetMobEntry.sprite;
        this.vfx.flashWhiteOneFrame(targetMob);
        const baseScale = targetMobEntry.baseScale;
        this.tweens.add({
          targets: targetMob,
          scaleX: baseScale * 1.14,
          scaleY: baseScale * 0.88,
          duration: 75,
          yoyo: true,
          onComplete: () => {
            if (targetMob.active) targetMob.setScale(baseScale);
          },
        });
      }

      // Show other players' distinct weapon swings, casting circles & body poses!
      if (ev.attackerSocketId && ev.attackerSocketId !== mySid) {
        const attacker = this.playerSprites.get(ev.attackerSocketId);
        if (attacker) {
          const style = this.resolveAttackStyle(ev.skillId === 'basic_attack' || ev.skillId === '__basic_attack' ? undefined : ev.skillId, attacker.weaponKind, false);
          const dur = WEAPON_COMBAT_SPECS[attacker.weaponKind]?.swingDurationMs || 280;
          const nowTs = Date.now();
          attacker.attackStartAt = nowTs;
          attacker.attackDurationMs = dur;
          attacker.attackingUntil = nowTs + dur;
          const dir: 1 | -1 = ev.x >= attacker.sprite.x ? 1 : -1;
          if (isSpell) {
            this.vfx.spawnCastingCircle(attacker.sprite.x, GAME_WORLD.GROUND_Y, ev.vfxColor || 0xfde047, 460);
          }
          this.playBodyActionMotion(attacker, style, dir, ev.vfxColor || 0xfde047, false);
          spawnWeaponAttackVfx(
            this,
            attacker.weaponKind,
            attacker.sprite.x,
            attacker.sprite.y + 4,
            GAME_WORLD.GROUND_Y,
            dir,
            ev.vfxColor || 0xfde047
          );
          this.syncWeaponToHand(attacker, nowTs);
        }
      }

      if (ev.isCrit || ev.khongKuenBurst || ev.isParry) {
        this.vfx.triggerHitstop(ev.khongKuenBurst ? 85 : 50);
        this.vfx.shake(ev.khongKuenBurst ? 0.014 : 0.008, 140);
      }
      if (ev.isParry) thaiAudio.sfxParry();
    }
  }
}
