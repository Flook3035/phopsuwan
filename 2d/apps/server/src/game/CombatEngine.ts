import crypto from 'crypto';
import { prisma } from '@phop-suwan/database';
import {
  CLASS_SKILLS,
  ELEMENT_ADVANTAGE,
  GAME_WORLD,
  INK_TIERS,
  ITEMS,
  MOB_TEMPLATES,
  SAK_YANTS,
  WEAPON_COMBAT_SPECS,
  WORLD_BOSS_CONFIG,
  type SkillConfig,
} from '@phop-suwan/shared';
import { canClassUseSakYant } from '../utils/security';
import type { ActivePlayerEntity, GameRoomState, MobEntity } from './types';

export interface CombatEventPayload {
  attackerSocketId: string;
  targetId: string;
  targetType: 'MOB' | 'PLAYER';
  x: number;
  y: number;
  damage: number;
  isCrit: boolean;
  isParry: boolean;
  elementBonus: boolean;
  skillId: string;
  vfxType: SkillConfig['vfxType'];
  vfxColor: number;
  khongKuenBurst: boolean;
}

export function computeEffectiveSakYantBonuses(player: ActivePlayerEntity) {
  const result = { str: 0, agi: 0, vit: 0, critRate: 0, parryWindowMs: 0 };
  if (!canClassUseSakYant(player.jobClass)) {
    return result;
  }

  const preceptMultiplier = Math.max(0.2, player.preceptsLevel / 5);
  for (const sy of player.sakYants) {
    const cfg = SAK_YANTS[sy.yantId];
    const ink = INK_TIERS[sy.inkTier as 1 | 2 | 3 | 4];
    if (!cfg || !ink) continue;
    const mult = ink.multiplier * preceptMultiplier;
    result.str += Math.round((cfg.bonusStats.str || 0) * mult);
    result.agi += Math.round((cfg.bonusStats.agi || 0) * mult);
    result.vit += Math.round((cfg.bonusStats.vit || 0) * mult);
    result.critRate += (cfg.bonusStats.critRate || 0) * mult;
    result.parryWindowMs += Math.round((cfg.bonusStats.parryWindowMs || 0) * mult);
  }
  return result;
}

export function getParryWindowMs(player: ActivePlayerEntity): number {
  const bonus = computeEffectiveSakYantBonuses(player);
  return 260 + bonus.parryWindowMs;
}

export function resolveBasicAttack(
  room: GameRoomState,
  player: ActivePlayerEntity,
  aimFacing: 1 | -1,
  expMultiplier: number
): { ok: boolean; error?: string; events: CombatEventPayload[]; lootNotice?: string; cooldownMs: number } {
  const now = Date.now();
  const readyAt = player.skillCooldowns.get('__basic_attack') || 0;
  if (now < readyAt) {
    return { ok: false, error: 'กำลังออกท่า', events: [], cooldownMs: 420 };
  }

  const wpnKind = player.equippedWeaponKind || 'rope_wraps';
  const spec = WEAPON_COMBAT_SPECS[wpnKind] || WEAPON_COMBAT_SPECS.rope_wraps;
  const cooldownMs = spec.cooldownMs;
  const rangePx = spec.rangePx;

  player.facing = aimFacing;
  player.skillCooldowns.set('__basic_attack', now + cooldownMs);
  player.animState = 'attack';

  const syBonus = computeEffectiveSakYantBonuses(player);
  const wb = player.weaponBonus || { str: 0, agi: 0, int: 0, vit: 0, luk: 0, spirit: 0 };
  const attackStat =
    player.jobClass === 'NECROMANCER_OCCULT' || player.jobClass === 'ARCANE_ENGINEER'
      ? player.int + wb.int
      : player.jobClass === 'WILD_HUNTER'
      ? player.agi + wb.agi
      : player.jobClass === 'SPIRIT_SUMMONER' || player.jobClass === 'MYSTIC_MINSTREL'
      ? player.spirit + wb.spirit
      : player.jobClass === 'LEK_LAI_WARLORD'
      ? (player.vit + wb.vit) * 0.65 + (player.str + wb.str) * 0.55
      : player.jobClass === 'AYUTTHAYA_SHADOW'
      ? (player.luk + wb.luk) * 0.75 + (player.agi + wb.agi) * 0.35
      : player.str + wb.str + syBonus.str;

  const baseDmg = (18 + attackStat * 2.2 + player.level * 3.0) * spec.dmgMultiplier;
  const critChance = Math.min(0.85, 0.1 + player.luk * 0.005 + syBonus.critRate);
  const vfxType: SkillConfig['vfxType'] = spec.vfxType;
  const vfxColor = spec.vfxColor;

  const events: CombatEventPayload[] = [];
  let lootNotice: string | undefined;
  let hits = 0;

  for (const mob of room.mobs.values()) {
    if (mob.hp <= 0) continue;
    const dx = mob.x - player.x;
    const dist = Math.hypot(dx, mob.y - player.y);
    if (dist > rangePx + mob.width * 0.5) continue;
    if (Math.sign(dx || aimFacing) !== aimFacing && dist > 64) continue;

    const isCrit = Math.random() < critChance;
    const dmg = Math.max(1, Math.round(baseDmg * (isCrit ? 1.7 : 1.0)));
    mob.hp = Math.max(0, mob.hp - dmg);
    if (mob.hp > 0) {
      mob.hitUntil = now + 220;
      if (mob.aiState === 'idle' || mob.aiState === 'walk') {
        mob.aiState = 'hit';
      }
    }
    events.push({
      attackerSocketId: player.socketId,
      targetId: mob.id,
      targetType: 'MOB',
      x: mob.x,
      y: mob.y - mob.height * 0.6,
      damage: dmg,
      isCrit,
      isParry: false,
      elementBonus: false,
      skillId: '__basic_attack',
      vfxType,
      vfxColor,
      khongKuenBurst: false,
    });
    if (mob.hp === 0) {
      lootNotice = handleMobDefeated(room, player, mob, expMultiplier);
    }
    hits++;
    if (hits >= spec.maxTargets) break;
  }

  return { ok: true, events, lootNotice, cooldownMs };
}

export function resolveSkillCast(
  room: GameRoomState,
  player: ActivePlayerEntity,
  skillId: string,
  aimFacing: 1 | -1,
  expMultiplier: number
): { ok: boolean; error?: string; events: CombatEventPayload[]; summonCreated?: unknown; healed?: number; lootNotice?: string } {
  const skill = CLASS_SKILLS[skillId];
  if (!skill) return { ok: false, error: 'ไม่พบสกิลนี้', events: [] };
  if (skill.jobClass !== player.jobClass) return { ok: false, error: 'สกิลไม่ตรงกับสายอาชีพของคุณ', events: [] };
  if (skill.requiresPrecepts && player.preceptsLevel < skill.requiresPrecepts) {
    return { ok: false, error: 'ต้องถือศีลอย่างน้อย 1 ข้อเพื่อปลุกของขึ้น', events: [] };
  }

  const now = Date.now();
  const readyAt = player.skillCooldowns.get(skillId) || 0;
  if (now < readyAt) {
    return { ok: false, error: 'สกิลกำลังคูลดาวน์', events: [] };
  }
  if (player.mp < skill.mpCost) {
    return { ok: false, error: 'พลังปราณ/MP ไม่เพียงพอ', events: [] };
  }

  player.facing = aimFacing;
  player.mp -= skill.mpCost;
  player.skillCooldowns.set(skillId, now + skill.cooldownMs);
  player.animState = 'attack';

  const events: CombatEventPayload[] = [];
  const syBonus = computeEffectiveSakYantBonuses(player);

  if (skill.grantsSuperArmorMs) {
    player.superArmorUntil = now + skill.grantsSuperArmorMs;
  }
  if (skill.stealthMs) {
    player.stealthUntil = now + skill.stealthMs;
  }
  if (skill.id === 'min_song_1' || skill.id === 'min_song_5') {
    for (const ally of room.players.values()) {
      if (Math.hypot(ally.x - player.x, ally.y - player.y) <= skill.rangePx) {
        ally.attackBuffUntil = now + 10000;
      }
    }
  }
  if (skill.damageMultiplier === 0) {
    let healed = 0;
    if (skill.id === 'hun_herb' || skill.id === 'min_song_4') {
      healed = Math.round(player.maxHp * 0.25 + player.spirit * 3);
      player.hp = Math.min(player.maxHp, player.hp + healed);
    }
    return { ok: true, events, healed };
  }

  let summonCreated: unknown = undefined;
  if (skill.summonType) {
    const owned = Array.from(room.summons.values()).filter((s) => s.ownerSocketId === player.socketId);
    const maxSummons = skill.summonType === 'TURRET' ? 2 : 3;
    if (owned.length >= maxSummons) {
      room.summons.delete(owned[0].id);
    }
    const summon = {
      id: `sum_${crypto.randomBytes(3).toString('hex')}`,
      ownerSocketId: player.socketId,
      type: skill.summonType,
      x: player.x + aimFacing * 56,
      y: player.y,
      expiresAt: now + 15000,
      lastShotAt: 0,
      damage: Math.round((player.spirit * 2.5 + player.int * 2 + player.level * 3) * skill.damageMultiplier),
    };
    room.summons.set(summon.id, summon);
    summonCreated = summon;
  }

  const isKhongKuen = skill.id === 'tma_khong_kuen' && player.khongKuenGauge >= 50 && canClassUseSakYant(player.jobClass);
  if (isKhongKuen) {
    player.khongKuenGauge = 0;
  } else if (canClassUseSakYant(player.jobClass)) {
    player.khongKuenGauge = Math.min(100, player.khongKuenGauge + 14);
  }

  const wb = player.weaponBonus || { str: 0, agi: 0, int: 0, vit: 0, luk: 0, spirit: 0 };
  const attackStat =
    player.jobClass === 'NECROMANCER_OCCULT' || player.jobClass === 'ARCANE_ENGINEER'
      ? player.int + wb.int
      : player.jobClass === 'WILD_HUNTER'
      ? player.agi + wb.agi
      : player.jobClass === 'SPIRIT_SUMMONER' || player.jobClass === 'MYSTIC_MINSTREL'
      ? player.spirit + wb.spirit
      : player.jobClass === 'LEK_LAI_WARLORD'
      ? (player.vit + wb.vit) * 0.65 + (player.str + wb.str) * 0.55
      : player.jobClass === 'AYUTTHAYA_SHADOW'
      ? (player.luk + wb.luk) * 0.75 + (player.agi + wb.agi) * 0.35
      : player.str + wb.str + syBonus.str;

  const baseDmg = (20 + attackStat * 2.6 + player.level * 3.5) * skill.damageMultiplier;
  const buffMult = now < player.attackBuffUntil ? 1.25 : 1.0;
  const khongMult = isKhongKuen ? 1.65 : 1.0;
  const stealthBackstab = now < player.stealthUntil && skill.id === 'sha_backstab';
  const critChance = Math.min(0.85, 0.1 + player.luk * 0.005 + syBonus.critRate + (stealthBackstab ? 0.6 : 0));

  let lootNotice: string | undefined;

  for (const mob of room.mobs.values()) {
    if (mob.hp <= 0) continue;
    const dx = mob.x - player.x;
    const dist = Math.hypot(dx, mob.y - player.y);
    if (dist > skill.rangePx + mob.width * 0.5) continue;
    if (Math.sign(dx || aimFacing) !== aimFacing && dist > 64) continue;

    if (skill.id === 'min_song_3') {
      mob.armorShredUntil = now + 8000;
    }

    const elementBonus = ELEMENT_ADVANTAGE[skill.element] === mob.element;
    const isCrit = Math.random() < critChance;
    const shredMult = now < mob.armorShredUntil ? 1.25 : 1.0;
    const dmg = Math.max(
      1,
      Math.round(baseDmg * buffMult * khongMult * shredMult * (elementBonus ? 1.25 : 1.0) * (isCrit ? 1.75 : 1.0))
    );

    mob.hp = Math.max(0, mob.hp - dmg);
    if (mob.hp > 0) {
      mob.hitUntil = now + 220;
      if (mob.aiState === 'idle' || mob.aiState === 'walk') {
        mob.aiState = 'hit';
      }
    }
    events.push({
      attackerSocketId: player.socketId,
      targetId: mob.id,
      targetType: 'MOB',
      x: mob.x,
      y: mob.y - mob.height * 0.6,
      damage: dmg,
      isCrit,
      isParry: false,
      elementBonus,
      skillId,
      vfxType: skill.vfxType,
      vfxColor: isKhongKuen ? 0xfacc15 : skill.vfxColor,
      khongKuenBurst: isKhongKuen,
    });

    if (mob.hp === 0) {
      lootNotice = handleMobDefeated(room, player, mob, expMultiplier);
    }
  }

  if (room.isPvp) {
    for (const enemy of room.players.values()) {
      if (enemy.socketId === player.socketId || enemy.hp <= 0) continue;
      const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (dist > skill.rangePx) continue;

      if (now < enemy.parryWindowUntil) {
        enemy.khongKuenGauge = Math.min(100, enemy.khongKuenGauge + 25);
        events.push({
          attackerSocketId: player.socketId,
          targetId: enemy.socketId,
          targetType: 'PLAYER',
          x: enemy.x,
          y: enemy.y - 36,
          damage: 0,
          isCrit: false,
          isParry: true,
          elementBonus: false,
          skillId,
          vfxType: 'WAVE',
          vfxColor: 0x38bdf8,
          khongKuenBurst: false,
        });
        continue;
      }

      const equalizedDmg = Math.round(baseDmg * 0.45 * (now < enemy.superArmorUntil ? 0.55 : 1.0));
      enemy.hp = Math.max(0, enemy.hp - equalizedDmg);
      events.push({
        attackerSocketId: player.socketId,
        targetId: enemy.socketId,
        targetType: 'PLAYER',
        x: enemy.x,
        y: enemy.y - 36,
        damage: equalizedDmg,
        isCrit: false,
        isParry: false,
        elementBonus: false,
        skillId,
        vfxType: skill.vfxType,
        vfxColor: skill.vfxColor,
        khongKuenBurst: isKhongKuen,
      });

      if (enemy.hp === 0) {
        enemy.hp = enemy.maxHp;
        enemy.x = 180;
      }
    }
  }

  return { ok: true, events, summonCreated, lootNotice };
}

function handleMobDefeated(room: GameRoomState, player: ActivePlayerEntity, mob: MobEntity, expMultiplier: number): string {
  const now = Date.now();
  mob.aiState = 'dead';
  mob.deadUntil = now + 1100;
  mob.pendingAttack = null;
  mob.telegraphs = [];
  mob.respawnAt = mob.isWorldBoss ? null : now + 9000;
  const gainedExp = Math.round(mob.expReward * expMultiplier);
  const gainedGold = Math.round(mob.goldReward * expMultiplier);
  let dropMsg = `ได้รับ EXP +${gainedExp} และ ${gainedGold} เหรียญ`;

  // Update live in-room player stats immediately for crisp HUD responsiveness
  player.gold += gainedGold;
  player.exp += gainedExp;
  const neededNow = player.level * 120;
  if (player.exp >= neededNow && player.level < 100) {
    player.exp -= neededNow;
    player.level += 1;
    player.statPoints += 4;
    player.maxHp += 30;
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    dropMsg += ` · เลเวลอัป Lv.${player.level}! (+4 แต้มสตัท)`;
  }

  // Spawn physical glowing ground loot drops from the mob's crafting drop table!
  const tpl = MOB_TEMPLATES[mob.templateId];
  const luckBonus = 1 + Math.min(0.45, (player.luk + (player.weaponBonus?.luk || 0)) * 0.008);
  const spawnedNames: string[] = [];

  const drops = tpl?.dropTable || [];
  let offsetIdx = 0;
  for (const d of drops) {
    if (Math.random() <= d.chance * luckBonus) {
      const cfg = ITEMS[d.itemId];
      if (!cfg) continue;
      const dropId = `drop_${crypto.randomBytes(4).toString('hex')}`;
      const scatter = (offsetIdx % 2 === 0 ? 1 : -1) * (14 + Math.floor(offsetIdx / 2) * 28);
      room.lootDrops.set(dropId, {
        id: dropId,
        itemId: cfg.id,
        nameTh: cfg.nameTh,
        tier: cfg.tier,
        itemType: cfg.type,
        x: Math.max(80, Math.min(GAME_WORLD.STAGE_WIDTH - 80, mob.x + scatter)),
        y: GAME_WORLD.GROUND_Y,
        ownerSocketId: player.socketId,
        expiresAt: Date.now() + 45000,
      });
      spawnedNames.push(cfg.nameTh);
      offsetIdx++;
    }
  }

  if (mob.isWorldBoss) {
    player.worldBossRuns += 1;
    if (player.worldBossRuns >= WORLD_BOSS_CONFIG.PITY_MAX_RUNS) {
      player.worldBossRuns = 0;
      const cfg = ITEMS.lek_lai_shard;
      const dropId = `drop_${crypto.randomBytes(4).toString('hex')}`;
      room.lootDrops.set(dropId, {
        id: dropId,
        itemId: cfg.id,
        nameTh: cfg.nameTh,
        tier: cfg.tier,
        itemType: cfg.type,
        x: Math.max(80, Math.min(GAME_WORLD.STAGE_WIDTH - 80, mob.x)),
        y: GAME_WORLD.GROUND_Y,
        expiresAt: Date.now() + 60000,
      });
      spawnedNames.push(cfg.nameTh);
    }
  }

  if (spawnedNames.length > 0) {
    dropMsg += ` | ดรอป: ${spawnedNames.join(', ')}`;
  }

  const expBig = BigInt(gainedExp);
  const goldBig = BigInt(gainedGold);

  void prisma.$transaction(async (tx) => {
    const ch = await tx.character.findUnique({ where: { id: player.characterId } });
    if (!ch) return;

    let newExp = ch.exp + expBig;
    let newLevel = ch.level;
    let newStatPoints = ch.statPoints;
    const needed = BigInt(newLevel * 120);
    if (newExp >= needed && newLevel < 100) {
      newExp -= needed;
      newLevel += 1;
      newStatPoints += 4;
    }

    await tx.character.update({
      where: { id: ch.id },
      data: {
        exp: newExp,
        level: newLevel,
        statPoints: newStatPoints,
        gold: ch.gold + goldBig,
      },
    });
  });

  return dropMsg;
}
