import { GAME_WORLD, REGION_SPAWNS } from '@phop-suwan/shared';
import { roomManager } from './RoomManager';
import type { ActivePlayerEntity, MobEntity, MobPendingAttack } from './types';

const TICK_MS = 50;

function pickBossAttack(mob: MobEntity, nearest: ActivePlayerEntity, now: number): MobPendingAttack {
  const isP2 = mob.phase === 2;
  const dir: 1 | -1 = nearest.x >= mob.x ? 1 : -1;
  mob.facing = dir;
  const pattern = mob.attackPatternIdx % 3;
  mob.attackPatternIdx += 1;

  if (mob.spriteKey === 'phaya_naga_boss') {
    if (pattern === 0) {
      // 1. หางนาคสะบัดวารี — sweeping horizontal ground whip
      const windup = isP2 ? 680 : 900;
      const w = isP2 ? 290 : 230;
      return {
        attackKey: 'tail_whip',
        labelTh: 'หางนาคสะบัดวารี!',
        triggerAt: now + windup,
        damageMult: isP2 ? 1.25 : 1.05,
        color: 0x2dd4bf,
        vfxType: 'WAVE',
        zones: [{ x: mob.x + dir * (w * 0.45), y: GAME_WORLD.GROUND_Y, width: w, height: 84, kind: 'wave' }],
      };
    }
    if (pattern === 1) {
      // 2. พิษบาดาลทะลวง — ranged surging venom beam towards player
      const windup = isP2 ? 720 : 960;
      const w = isP2 ? 360 : 300;
      return {
        attackKey: 'venom_wave',
        labelTh: 'พิษบาดาลทะลวง!',
        triggerAt: now + windup,
        damageMult: isP2 ? 1.35 : 1.15,
        color: 0x10b981,
        vfxType: 'BURST',
        zones: [{ x: mob.x + dir * (w * 0.55), y: GAME_WORLD.GROUND_Y, width: w, height: 105, kind: 'ground_zone' }],
      };
    }
    // 3. สายฟ้ามณีนาคา — erupting water-lightning geyser pillars with safe gaps
    const windup = isP2 ? 760 : 1020;
    const offsets = isP2 ? [-210, -70, 70, 210] : [-110, 110];
    return {
      attackKey: 'celestial_fang',
      labelTh: isP2 ? 'มณีนาคาพิโรธ!' : 'สายฟ้ามณีนาคา!',
      triggerAt: now + windup,
      damageMult: isP2 ? 1.45 : 1.25,
      color: 0x38bdf8,
      vfxType: 'SIGIL',
      zones: offsets.map((off) => ({
        x: Math.max(90, Math.min(GAME_WORLD.STAGE_WIDTH - 90, nearest.x + off * (isP2 ? 0.9 : 0.7))),
        y: GAME_WORLD.GROUND_Y,
        width: 82,
        height: 220,
        kind: 'pillar' as const,
      })),
    };
  }

  // Default Boss: yaksha_boss (ทศกัณฐ์จำแลง / ยักษ์ถือกระบอง)
  if (pattern === 0) {
    // 1. กระบองฟาดปฐพี — massive directional mace slam
    const windup = isP2 ? 680 : 920;
    const w = isP2 ? 250 : 200;
    return {
      attackKey: 'club_slam',
      labelTh: 'กระบองฟาดปฐพี!',
      triggerAt: now + windup,
      damageMult: isP2 ? 1.4 : 1.2,
      color: 0xf59e0b,
      vfxType: 'SLASH',
      zones: [{ x: mob.x + dir * (w * 0.55), y: GAME_WORLD.GROUND_Y, width: w, height: 118, kind: 'slam' }],
    };
  }
  if (pattern === 1) {
    // 2. กระทืบปฐพีสะเทือน — wide dual-side earthquake stomp
    const windup = isP2 ? 720 : 980;
    const w = isP2 ? 480 : 380;
    return {
      attackKey: 'shockwave_stomp',
      labelTh: 'กระทืบปฐพีสะเทือน!',
      triggerAt: now + windup,
      damageMult: isP2 ? 1.3 : 1.1,
      color: 0xf97316,
      vfxType: 'WAVE',
      zones: [{ x: mob.x, y: GAME_WORLD.GROUND_Y, width: w, height: 76, kind: 'ground_zone' }],
    };
  }
  // 3. เพลิงลงกาถล่ม — targeted falling fire pillars
  const windup = isP2 ? 760 : 1040;
  const targets = isP2 ? [nearest.x - 140, nearest.x, nearest.x + 140] : [nearest.x, nearest.x + dir * 130];
  return {
    attackKey: 'meteor_roar',
    labelTh: isP2 ? 'อัคคีลงกาคลั่ง!' : 'เพลิงลงกาถล่ม!',
    triggerAt: now + windup,
    damageMult: isP2 ? 1.45 : 1.25,
    color: 0xef4444,
    vfxType: 'BURST',
    zones: targets.map((tx) => ({
      x: Math.max(90, Math.min(GAME_WORLD.STAGE_WIDTH - 90, tx)),
      y: GAME_WORLD.GROUND_Y,
      width: 92,
      height: 240,
      kind: 'pillar' as const,
    })),
  };
}

function getMobAttackConfig(spriteKey: string): {
  labelTh: string;
  range: number;
  windupMs: number;
  cooldownMs: number;
  zoneW: number;
  color: number;
  vfxType: MobPendingAttack['vfxType'];
} {
  switch (spriteKey) {
    case 'phi_krasue':
      return { labelTh: 'ลูกไฟกระสือ', range: 175, windupMs: 460, cooldownMs: 1950, zoneW: 110, color: 0xf43f5e, vfxType: 'BURST' };
    case 'phi_krahang':
      return { labelTh: 'กระด้งโหมพายุ', range: 135, windupMs: 440, cooldownMs: 1850, zoneW: 120, color: 0xfbbf24, vfxType: 'WAVE' };
    case 'pret_giant':
      return { labelTh: 'ฝ่ามือเปรตฟาด', range: 130, windupMs: 560, cooldownMs: 2250, zoneW: 130, color: 0xa855f7, vfxType: 'SLASH' };
    case 'nang_takhian':
      return { labelTh: 'แพรตะเคียนรัด', range: 155, windupMs: 480, cooldownMs: 2050, zoneW: 125, color: 0x10b981, vfxType: 'WAVE' };
    case 'naga_warrior':
      return { labelTh: 'ตรีศูลนาคราช', range: 145, windupMs: 480, cooldownMs: 1950, zoneW: 130, color: 0x2dd4bf, vfxType: 'SLASH' };
    default:
      return { labelTh: 'กรงเล็บผีปอบ', range: 105, windupMs: 420, cooldownMs: 1750, zoneW: 96, color: 0xfb7185, vfxType: 'SLASH' };
  }
}

export function startGameLoop(): NodeJS.Timeout {
  return setInterval(() => {
    const io = roomManager.getIo();
    if (!io) return;

    const now = Date.now();

    if (now >= roomManager.events.nextWorldBossAt) {
      roomManager.spawnWorldBoss();
    }

    for (const room of roomManager.rooms.values()) {
      if (room.players.size === 0) continue;

      for (const [sumId, sum] of room.summons.entries()) {
        if (now >= sum.expiresAt) {
          room.summons.delete(sumId);
          continue;
        }
        if (now - sum.lastShotAt >= 1200) {
          const target = Array.from(room.mobs.values()).find((m) => m.hp > 0 && Math.abs(m.x - sum.x) < 280);
          if (target) {
            sum.lastShotAt = now;
            target.hp = Math.max(0, target.hp - sum.damage);
            if (target.hp > 0) {
              target.hitUntil = now + 180;
              if (target.aiState === 'idle' || target.aiState === 'walk') target.aiState = 'hit';
            } else if (!target.respawnAt) {
              target.aiState = 'dead';
              target.deadUntil = now + 1100;
              target.pendingAttack = null;
              target.telegraphs = [];
              target.respawnAt = target.isWorldBoss ? null : now + 9000;
            }
            io.to(room.roomId).emit('combat:events', [
              {
                attackerSocketId: sum.ownerSocketId,
                targetId: target.id,
                targetType: 'MOB',
                x: target.x,
                y: target.y - 30,
                damage: sum.damage,
                isCrit: false,
                isParry: false,
                elementBonus: false,
                skillId: sum.type,
                vfxType: sum.type === 'TURRET' ? 'SHOT' : 'BURST',
                vfxColor: 0x38bdf8,
                khongKuenBurst: false,
              },
            ]);
          }
        }
      }

      for (const mob of room.mobs.values()) {
        // Dead state: keep visible for death collapse animation until deadUntil, then respawn
        if (mob.hp <= 0) {
          mob.pendingAttack = null;
          mob.telegraphs = [];
          if (mob.aiState !== 'dead') {
            mob.aiState = 'dead';
            if (!mob.deadUntil) mob.deadUntil = now + 1100;
          }
          if (mob.respawnAt && now >= mob.respawnAt) {
            const fresh = roomManager.buildMob(mob.templateId || (REGION_SPAWNS[room.regionId] || ['phi_krasue'])[0], 480 + Math.random() * 1100);
            mob.hp = fresh.maxHp;
            mob.maxHp = fresh.maxHp;
            mob.attack = fresh.attack;
            mob.x = fresh.x;
            mob.armorShredUntil = 0;
            mob.respawnAt = null;
            mob.aiState = 'idle';
            mob.aiStateUntil = 0;
            mob.hitUntil = 0;
            mob.deadUntil = 0;
            mob.phase = 1;
            mob.attackPatternIdx = 0;
            mob.pendingAttack = null;
            mob.telegraphs = [];
          }
          continue;
        }

        // Boss Phase 2 enrage transition below 50% HP!
        if (mob.isBoss && mob.phase === 1 && mob.hp <= mob.maxHp * 0.5) {
          mob.phase = 2;
          mob.attack = Math.round(mob.attack * 1.2);
          roomManager.broadcast(
            mob.spriteKey === 'phaya_naga_boss'
              ? `⚠️ ${mob.nameTh} เข้าสู่ร่างพิโรธ! (เฟส 2 — ท่าโจมตีรุนแรงและเร็วขึ้น!)`
              : `⚠️ ${mob.nameTh} เข้าสู่ร่างคลั่ง! (เฟส 2 — ท่าโจมตีรุนแรงและเร็วขึ้น!)`,
            'WARNING',
            room.regionId
          );
          io.to(room.roomId).emit('combat:events', [
            {
              attackerSocketId: mob.id,
              mobSpriteKey: mob.spriteKey,
              attackKey: 'phase2_roar',
              isMobAttack: false,
              targetId: mob.id,
              targetType: 'MOB',
              x: mob.x,
              y: mob.y - mob.height * 0.5,
              damage: 0,
              isCrit: true,
              isParry: false,
              elementBonus: false,
              skillId: 'phase2_roar',
              vfxType: 'BURST',
              vfxColor: mob.spriteKey === 'phaya_naga_boss' ? 0x2dd4bf : 0xef4444,
              khongKuenBurst: true,
            },
          ]);
        }

        // Clean up expired hit recoil
        if (mob.aiState === 'hit' && now >= mob.hitUntil) {
          mob.aiState = 'idle';
        }

        // Keep playing attack follow-through frames
        if (mob.aiState === 'attack') {
          if (now >= mob.aiStateUntil) {
            mob.aiState = 'idle';
          }
          continue;
        }

        // Execute pending windup attack when telegraph finishes
        if (mob.pendingAttack) {
          mob.aiState = 'windup';
          if (now >= mob.pendingAttack.triggerAt) {
            const pending = mob.pendingAttack;
            mob.pendingAttack = null;
            mob.telegraphs = [];
            mob.aiState = 'attack';
            mob.aiStateUntil = now + (mob.isBoss ? 560 : 450);
            mob.lastAttackAt = now;

            const events: any[] = [];
            let hitAny = false;
            for (const p of room.players.values()) {
              if (now < p.stealthUntil) continue;
              const inZone = pending.zones.some(
                (z) =>
                  Math.abs(p.x - z.x) <= z.width * 0.5 + 18 &&
                  GAME_WORLD.GROUND_Y - p.y <= z.height
              );
              if (!inZone) continue;
              hitAny = true;

              if (now < p.parryWindowUntil) {
                p.khongKuenGauge = Math.min(100, p.khongKuenGauge + 22);
                events.push({
                  attackerSocketId: mob.id,
                  mobSpriteKey: mob.spriteKey,
                  attackKey: pending.attackKey,
                  isMobAttack: true,
                  targetId: p.socketId,
                  targetType: 'PLAYER',
                  x: p.x,
                  y: p.y - 36,
                  damage: 0,
                  isCrit: false,
                  isParry: true,
                  elementBonus: false,
                  skillId: 'parry',
                  vfxType: 'WAVE',
                  vfxColor: 0x38bdf8,
                  khongKuenBurst: false,
                });
              } else {
                const dmg = Math.max(
                  1,
                  Math.round(mob.attack * pending.damageMult * (now < p.superArmorUntil ? 0.5 : 1.0))
                );
                p.hp = Math.max(0, p.hp - dmg);
                p.animState = 'hit';
                events.push({
                  attackerSocketId: mob.id,
                  mobSpriteKey: mob.spriteKey,
                  attackKey: pending.attackKey,
                  isMobAttack: true,
                  targetId: p.socketId,
                  targetType: 'PLAYER',
                  x: p.x,
                  y: p.y - 36,
                  damage: dmg,
                  isCrit: mob.isBoss && mob.phase === 2,
                  isParry: false,
                  elementBonus: false,
                  skillId: pending.attackKey,
                  vfxType: pending.vfxType,
                  vfxColor: pending.color,
                  khongKuenBurst: false,
                });
                if (p.hp === 0) {
                  p.hp = Math.round(p.maxHp * 0.6);
                  p.x = 180;
                }
              }
            }

            // Always emit visual impact at telegraphed zones even if player dodged cleanly!
            if (!hitAny && pending.zones.length > 0) {
              events.push({
                attackerSocketId: mob.id,
                mobSpriteKey: mob.spriteKey,
                attackKey: pending.attackKey,
                isMobAttack: true,
                isDodgeMiss: true,
                zones: pending.zones,
                targetId: '',
                targetType: 'PLAYER',
                x: pending.zones[0].x,
                y: pending.zones[0].y - 28,
                damage: 0,
                isCrit: false,
                isParry: false,
                elementBonus: false,
                skillId: pending.attackKey,
                vfxType: pending.vfxType,
                vfxColor: pending.color,
                khongKuenBurst: false,
              });
            }

            if (events.length > 0) {
              io.to(room.roomId).emit('combat:events', events);
            }
          }
          continue;
        }

        // Find nearest visible player
        let nearest: ActivePlayerEntity | null = null;
        let minDist = Infinity;
        for (const p of room.players.values()) {
          if (now < p.stealthUntil) continue;
          const d = Math.abs(p.x - mob.x);
          if (d < minDist) {
            minDist = d;
            nearest = p;
          }
        }

        if (mob.isBoss) {
          const bossCd = mob.phase === 2 ? 1950 : 2700;
          const aggroRange = 540;
          const attackRange = 360;
          if (nearest && minDist < aggroRange && now - mob.lastAttackAt >= bossCd) {
            const pending = pickBossAttack(mob, nearest, now);
            mob.pendingAttack = pending;
            mob.aiState = 'windup';
            mob.telegraphs = pending.zones.map((z) => ({
              kind: z.kind,
              x: z.x,
              y: z.y,
              width: z.width,
              height: z.height,
              labelTh: pending.labelTh,
              color: pending.color,
              startedAt: now,
              expiresAt: pending.triggerAt,
              attackKey: pending.attackKey,
            }));
          } else if (nearest && minDist < 600 && minDist > 130) {
            const dir = (Math.sign(nearest.x - mob.x) || 1) as 1 | -1;
            mob.facing = dir;
            const speed = mob.phase === 2 ? 84 : 62;
            mob.vx = dir * speed;
            mob.x = Math.max(120, Math.min(GAME_WORLD.STAGE_WIDTH - 120, mob.x + mob.vx * (TICK_MS / 1000)));
            if (now >= mob.hitUntil) mob.aiState = 'walk';
          } else if (now >= mob.hitUntil) {
            mob.vx = 0;
            mob.aiState = 'idle';
          }
          // unused variable guard
          void attackRange;
        } else {
          const cfg = getMobAttackConfig(mob.spriteKey);
          if (nearest && minDist <= cfg.range && now - mob.lastAttackAt >= cfg.cooldownMs) {
            const dir = (Math.sign(nearest.x - mob.x) || 1) as 1 | -1;
            mob.facing = dir;
            const triggerAt = now + cfg.windupMs;
            const zoneX = mob.x + dir * Math.min(minDist, cfg.range * 0.72);
            mob.pendingAttack = {
              attackKey: `mob_${mob.spriteKey}`,
              labelTh: cfg.labelTh,
              triggerAt,
              damageMult: 1.0,
              color: cfg.color,
              vfxType: cfg.vfxType,
              zones: [{ x: zoneX, y: GAME_WORLD.GROUND_Y, width: cfg.zoneW, height: 88, kind: 'ground_zone' }],
            };
            mob.aiState = 'windup';
            mob.telegraphs = [
              {
                kind: 'ground_zone',
                x: zoneX,
                y: GAME_WORLD.GROUND_Y,
                width: cfg.zoneW,
                height: 88,
                labelTh: '!',
                color: cfg.color,
                startedAt: now,
                expiresAt: triggerAt,
                attackKey: `mob_${mob.spriteKey}`,
              },
            ];
          } else if (nearest && minDist < 420 && minDist > Math.max(60, cfg.range * 0.65)) {
            const dir = (Math.sign(nearest.x - mob.x) || 1) as 1 | -1;
            mob.facing = dir;
            mob.vx = dir * (mob.spriteKey === 'phi_krahang' ? 74 : mob.spriteKey === 'phi_krasue' ? 66 : 56);
            mob.x = Math.max(120, Math.min(GAME_WORLD.STAGE_WIDTH - 120, mob.x + mob.vx * (TICK_MS / 1000)));
            if (now >= mob.hitUntil) mob.aiState = 'walk';
          } else if (now >= mob.hitUntil) {
            mob.vx = 0;
            mob.aiState = 'idle';
          }
        }
      }

      for (const p of room.players.values()) {
        p.mp = Math.min(p.maxMp, p.mp + 0.45);
      }

      for (const [dropId, drop] of room.lootDrops.entries()) {
        if (now >= drop.expiresAt) room.lootDrops.delete(dropId);
      }

      io.to(room.roomId).emit('room:snapshot', {
        roomId: room.roomId,
        bloodMoonActive: roomManager.events.bloodMoonActive,
        players: Array.from(room.players.values()).map((p) => ({
          socketId: p.socketId,
          characterId: p.characterId,
          name: p.name,
          jobClass: p.jobClass,
          appearance: p.appearance,
          rankTier: p.rankTier,
          level: p.level,
          exp: p.exp,
          expNeeded: p.level * 120,
          gold: p.gold,
          statPoints: p.statPoints,
          equippedWeaponId: p.equippedWeaponId,
          equippedWeaponKind: p.equippedWeaponKind,
          x: Math.round(p.x),
          y: Math.round(p.y),
          facing: p.facing,
          animState: p.animState,
          hp: p.hp,
          maxHp: p.maxHp,
          mp: Math.floor(p.mp),
          maxMp: p.maxMp,
          khongKuenGauge: p.khongKuenGauge,
          preceptsLevel: p.preceptsLevel,
          stealthed: now < p.stealthUntil,
          superArmor: now < p.superArmorUntil,
          sakYantCount: p.jobClass === 'THAI_MARTIAL_ARTS' ? p.sakYants.length : 0,
        })),
        mobs: Array.from(room.mobs.values())
          .filter((m) => m.hp > 0 || now < m.deadUntil)
          .map((m) => ({
            id: m.id,
            nameTh: m.nameTh,
            spriteKey: m.spriteKey,
            x: Math.round(m.x),
            y: Math.round(m.y),
            facing: m.facing,
            hp: m.hp,
            maxHp: m.maxHp,
            isBoss: m.isBoss,
            isWorldBoss: m.isWorldBoss,
            aiState: m.aiState,
            phase: m.phase,
            telegraphs: m.telegraphs.map((t) => ({
              kind: t.kind,
              x: Math.round(t.x),
              y: Math.round(t.y),
              width: t.width,
              height: t.height,
              labelTh: t.labelTh,
              color: t.color,
              progress: Math.max(0, Math.min(1, (now - t.startedAt) / Math.max(1, t.expiresAt - t.startedAt))),
            })),
          })),
        summons: Array.from(room.summons.values()).map((s) => ({
          id: s.id,
          type: s.type,
          x: Math.round(s.x),
          y: Math.round(s.y),
        })),
        lootDrops: Array.from(room.lootDrops.values()).map((d) => ({
          id: d.id,
          itemId: d.itemId,
          nameTh: d.nameTh,
          tier: d.tier,
          itemType: d.itemType,
          x: Math.round(d.x),
          y: Math.round(d.y),
        })),
      });
    }
  }, TICK_MS);
}
