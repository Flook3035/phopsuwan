import type { Server as HttpServer } from 'http';
import { Server, type Socket } from 'socket.io';
import { prisma } from '@phop-suwan/database';
import {
  GAME_WORLD,
  ITEMS,
  REGIONS,
  socketChatSchema,
  socketMoveSchema,
  socketSkillSchema,
  type WeaponKind,
} from '@phop-suwan/shared';
import { verifyAccessToken, type AccessTokenPayload } from '../utils/jwt';
import { extractClientIp, sanitizeChatText } from '../utils/security';
import { getParryWindowMs, resolveBasicAttack, resolveSkillCast } from './CombatEngine';
import { roomManager } from './RoomManager';
import type { ActivePlayerEntity } from './types';

interface AuthedSocket extends Socket {
  user?: AccessTokenPayload;
  ipAddress?: string;
  packetTokens?: number;
  lastRefillAt?: number;
}

function defaultWeaponKindForClass(jobClass: string): WeaponKind {
  switch (jobClass) {
    case 'NECROMANCER_OCCULT':
    case 'SPIRIT_SUMMONER':
      return 'staff';
    case 'WILD_HUNTER':
      return 'bow';
    case 'LEK_LAI_WARLORD':
      return 'hammer';
    case 'ARCANE_ENGINEER':
      return 'spear';
    case 'MYSTIC_MINSTREL':
      return 'lute';
    case 'AYUTTHAYA_SHADOW':
      return 'daggers';
    default:
      return 'rope_wraps';
  }
}

function allowSocketPacket(socket: AuthedSocket): boolean {
  const now = Date.now();
  if (!socket.lastRefillAt) {
    socket.lastRefillAt = now;
    socket.packetTokens = 30;
  }
  const elapsed = (now - socket.lastRefillAt) / 1000;
  socket.packetTokens = Math.min(35, (socket.packetTokens || 0) + elapsed * 25);
  socket.lastRefillAt = now;
  if (socket.packetTokens < 1) return false;
  socket.packetTokens -= 1;
  return true;
}

export function attachSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: true, credentials: true },
    pingInterval: 10000,
    pingTimeout: 5000,
  });

  roomManager.attachIo(io);

  io.use(async (socket: AuthedSocket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) return next(new Error('AUTH_REQUIRED'));

      const payload = verifyAccessToken(token);
      const ip = extractClientIp(socket.handshake.headers['x-forwarded-for'], socket.handshake.address);

      const session = await prisma.session.findUnique({ where: { id: payload.sessionId } });
      if (!session || !session.isActive || session.expiresAt < new Date()) {
        return next(new Error('SESSION_INVALID'));
      }

      const activeBan = await prisma.ban.findFirst({
        where: {
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          AND: [{ OR: [{ userId: payload.userId }, { ipAddress: ip, type: 'IP_BAN' }] }],
        },
      });

      if (activeBan) {
        return next(new Error(`BANNED:${activeBan.reason}`));
      }

      socket.user = payload;
      socket.ipAddress = ip;
      next();
    } catch {
      next(new Error('INVALID_TOKEN'));
    }
  });

  io.on('connection', (socket: AuthedSocket) => {
    const user = socket.user!;

    const prevSocketId = roomManager.userToSocket.get(user.userId);
    if (prevSocketId && prevSocketId !== socket.id) {
      const prevSock = io.sockets.sockets.get(prevSocketId);
      if (prevSock && prevSock.connected) {
        roomManager.removeSocketFromRooms(prevSocketId);
        prevSock.disconnect(true);
      } else {
        roomManager.removeSocketFromRooms(prevSocketId);
      }
    }

    socket.on('ping:probe', (cb?: () => void) => {
      if (typeof cb === 'function') cb();
    });

    socket.on(
      'room:join',
      async (
        payload: { characterId: string; roomId?: string; regionId?: string; spawnSide?: 'left' | 'right' },
        cb?: (res: Record<string, unknown>) => void
      ) => {
        try {
          const character = await prisma.character.findFirst({
            where: { id: payload.characterId, userId: user.userId },
            include: { sakYants: true, inventory: true, user: true },
          });

          if (!character) {
            cb?.({ ok: false, error: 'ไม่พบตัวละครของคุณ' });
            return;
          }

          const userRole = character.user?.role || user.role;
          if (roomManager.events.maintenanceMode && userRole === 'USER') {
            cb?.({ ok: false, error: 'เซิร์ฟเวอร์อยู่ในโหมดปิดปรับปรุง' });
            return;
          }

          let room = payload.roomId ? roomManager.rooms.get(payload.roomId) : undefined;
          if (!room) {
            room = roomManager.findOrCreateAvailableRoom(payload.regionId || character.regionId || 'sala_thai_plaza');
          }

          if (room.maintenance && userRole === 'USER') {
            cb?.({ ok: false, error: 'ห้องนี้ปิดปรับปรุงชั่วคราว' });
            return;
          }

          if (room.players.size >= room.maxClients) {
            cb?.({ ok: false, error: `ห้องเต็มแล้ว (${room.maxClients}/${room.maxClients})` });
            return;
          }

          const regionCfg = REGIONS[room.regionId] || REGIONS.sala_thai_plaza;
          if (character.rankTier < regionCfg.minRank) {
            cb?.({ ok: false, error: `ต้องมียศขั้น ${regionCfg.minRank} ขึ้นไปจึงจะเข้า ${regionCfg.nameTh} ได้` });
            return;
          }

          roomManager.removeSocketFromRooms(socket.id);
          await socket.join(room.roomId);

          const equippedInv = (character.inventory || []).find(
            (i: { isEquipped?: boolean; itemId: string }) => i.isEquipped && ITEMS[i.itemId]?.weaponKind
          );
          const eqCfg = equippedInv ? ITEMS[equippedInv.itemId] : undefined;
          const wb = {
            str: eqCfg?.bonusStats?.str || 0,
            agi: eqCfg?.bonusStats?.agi || 0,
            int: eqCfg?.bonusStats?.int || 0,
            vit: eqCfg?.bonusStats?.vit || 0,
            luk: eqCfg?.bonusStats?.luk || 0,
            spirit: eqCfg?.bonusStats?.spirit || 0,
          };
          const maxHp = 220 + (character.statVit + wb.vit) * 18 + character.level * 25;
          const maxMp = 100 + (character.statInt + wb.int) * 10 + (character.statSpirit + wb.spirit) * 12;
          const spawnX =
            payload.spawnSide === 'left'
              ? 120
              : payload.spawnSide === 'right'
              ? GAME_WORLD.STAGE_WIDTH - 120
              : Math.max(120, Math.min(GAME_WORLD.STAGE_WIDTH - 120, character.posX || 320));

          const entity: ActivePlayerEntity = {
            socketId: socket.id,
            userId: user.userId,
            username: user.username,
            ipAddress: socket.ipAddress || 'unknown',
            role: user.role,
            characterId: character.id,
            name: character.name,
            jobClass: character.jobClass,
            subStyle: character.subStyle,
            appearance: character.appearance || null,
            level: character.level,
            exp: Number(character.exp || 0),
            gold: Number(character.gold || 0),
            statPoints: character.statPoints || 0,
            rankTier: character.rankTier,
            equippedWeaponId: equippedInv?.itemId || null,
            equippedWeaponKind: eqCfg?.weaponKind || defaultWeaponKindForClass(character.jobClass),
            weaponBonus: wb,
            x: spawnX,
            y: GAME_WORLD.GROUND_Y,
            vx: 0,
            vy: 0,
            facing: payload.spawnSide === 'right' ? -1 : 1,
            animState: 'idle',
            hp: maxHp,
            maxHp,
            mp: maxMp,
            maxMp,
            str: character.statStr,
            agi: character.statAgi,
            int: character.statInt,
            vit: character.statVit,
            luk: character.statLuk,
            spirit: character.statSpirit,
            preceptsLevel: character.preceptsLevel,
            khongKuenGauge: character.khongKuenGauge,
            sakYants:
              character.jobClass === 'THAI_MARTIAL_ARTS'
                ? character.sakYants.map((s: { slot: number; yantId: string; inkTier: number }) => ({ slot: s.slot, yantId: s.yantId, inkTier: s.inkTier }))
                : [],
            parryWindowUntil: 0,
            superArmorUntil: 0,
            stealthUntil: 0,
            attackBuffUntil: 0,
            lastMovePacketAt: Date.now(),
            skillCooldowns: new Map(),
            isMuted: Boolean(character.user?.isMuted),
            muteUntil: character.user?.muteUntil || null,
            worldBossRuns: 0,
            summonsCount: 0,
          };

          room.players.set(socket.id, entity);
          roomManager.socketToRoom.set(socket.id, room.roomId);
          roomManager.userToSocket.set(user.userId, socket.id);

          await prisma.character.update({
            where: { id: character.id },
            data: { regionId: room.regionId, posX: spawnX },
          });

          cb?.({
            ok: true,
            roomId: room.roomId,
            regionId: room.regionId,
            roomName: room.nameTh,
            spawnX,
            isPvp: room.isPvp,
            playerCount: room.players.size,
            maxClients: room.maxClients,
            recentBroadcasts: roomManager.events.recentBroadcasts,
          });
        } catch (err) {
          console.error('room:join error', err);
          cb?.({ ok: false, error: 'ไม่สามารถเข้าห้องได้' });
        }
      }
    );

    socket.on('player:move', (raw: unknown) => {
      if (!allowSocketPacket(socket)) return;
      const parsed = socketMoveSchema.safeParse(raw);
      if (!parsed.success) return;

      const roomId = roomManager.socketToRoom.get(socket.id);
      if (!roomId) return;
      const room = roomManager.rooms.get(roomId);
      const player = room?.players.get(socket.id);
      if (!player) return;

      const now = Date.now();
      const dt = Math.max(0.016, Math.min(0.5, (now - player.lastMovePacketAt) / 1000));
      const maxDist = GAME_WORLD.MAX_SPEED_TOLERANCE * dt + 65;
      const dist = Math.abs(parsed.data.x - player.x);

      if (dist <= maxDist) {
        player.x = parsed.data.x;
        player.y = Math.min(GAME_WORLD.GROUND_Y, parsed.data.y);
      }
      player.vx = parsed.data.vx;
      player.vy = parsed.data.vy;
      player.facing = parsed.data.facing;
      if (parsed.data.animState) player.animState = parsed.data.animState;
      player.lastMovePacketAt = now;
    });

    socket.on('player:parry', () => {
      if (!allowSocketPacket(socket)) return;
      const roomId = roomManager.socketToRoom.get(socket.id);
      const player = roomId ? roomManager.rooms.get(roomId)?.players.get(socket.id) : undefined;
      if (!player) return;
      player.parryWindowUntil = Date.now() + getParryWindowMs(player);
      player.animState = 'parry';
    });

    socket.on('player:attack', (raw: { aimFacing?: 1 | -1 }, cb?: (res: Record<string, unknown>) => void) => {
      try {
        if (!allowSocketPacket(socket)) return;
        const roomId = roomManager.socketToRoom.get(socket.id);
        const room = roomId ? roomManager.rooms.get(roomId) : undefined;
        const player = room?.players.get(socket.id);
        if (!room || !player) return;

        const facing: 1 | -1 = raw?.aimFacing === -1 ? -1 : 1;
        const expMult = roomManager.events.lanternExpX2Active ? 2.0 : 1.0;
        const result = resolveBasicAttack(room, player, facing, expMult);
        if (!result.ok) {
          cb?.({ ok: false, error: result.error });
          return;
        }
        if (result.events.length > 0) {
          io.to(room.roomId).emit('combat:events', result.events);
        }
        if (result.lootNotice) {
          socket.emit('system:notice', { message: result.lootNotice });
        }
        cb?.({ ok: true, cooldownMs: result.cooldownMs });
      } catch (err) {
        console.error('player:attack error', err);
      }
    });

    socket.on('player:skill', (raw: unknown, cb?: (res: Record<string, unknown>) => void) => {
      try {
        if (!allowSocketPacket(socket)) return;
        const parsed = socketSkillSchema.safeParse(raw);
        if (!parsed.success) return;

        const roomId = roomManager.socketToRoom.get(socket.id);
        const room = roomId ? roomManager.rooms.get(roomId) : undefined;
        const player = room?.players.get(socket.id);
        if (!room || !player) return;

        const expMult = roomManager.events.lanternExpX2Active ? 2.0 : 1.0;
        const result = resolveSkillCast(room, player, parsed.data.skillId, parsed.data.aimFacing, expMult);
        if (!result.ok) {
          cb?.({ ok: false, error: result.error });
          return;
        }

        if (result.events.length > 0) {
          io.to(room.roomId).emit('combat:events', result.events);
        }
        if (result.lootNotice) {
          socket.emit('system:notice', { message: result.lootNotice });
        }
        cb?.({ ok: true, healed: result.healed, summonCreated: result.summonCreated });
      } catch (err) {
        console.error('player:skill error', err);
      }
    });

    socket.on('loot:pickup', async (raw: { dropId?: string }) => {
      if (!allowSocketPacket(socket)) return;
      const dropId = raw?.dropId;
      if (!dropId) return;

      const roomId = roomManager.socketToRoom.get(socket.id);
      const room = roomId ? roomManager.rooms.get(roomId) : undefined;
      const player = room?.players.get(socket.id);
      if (!room || !player) return;

      const drop = room.lootDrops.get(dropId);
      if (!drop) return;
      if (Math.abs(player.x - drop.x) > 130) return;

      room.lootDrops.delete(dropId);
      try {
        const existing = await prisma.inventory.findFirst({ where: { characterId: player.characterId, itemId: drop.itemId } });
        if (existing) {
          await prisma.inventory.update({ where: { id: existing.id }, data: { quantity: existing.quantity + 1 } });
        } else {
          await prisma.inventory.create({ data: { characterId: player.characterId, itemId: drop.itemId, quantity: 1 } });
        }
        socket.emit('loot:picked', { itemId: drop.itemId, nameTh: drop.nameTh, tier: drop.tier, x: drop.x, y: drop.y });
        socket.emit('system:notice', { message: `เก็บของสำเร็จ: ${drop.nameTh} x1` });
      } catch (err) {
        console.error('loot:pickup error', err);
      }
    });

    socket.on('chat:send', (raw: unknown) => {
      if (!allowSocketPacket(socket)) return;
      const parsed = socketChatSchema.safeParse(raw);
      if (!parsed.success) return;

      const roomId = roomManager.socketToRoom.get(socket.id);
      const player = roomId ? roomManager.rooms.get(roomId)?.players.get(socket.id) : undefined;
      if (!roomId || !player) return;

      if (player.isMuted && (!player.muteUntil || player.muteUntil > new Date())) {
        socket.emit('system:notice', { message: 'บัญชีของคุณถูกปิดเสียงแชทชั่วคราว' });
        return;
      }

      const cleanMsg = sanitizeChatText(parsed.data.message);
      if (!cleanMsg) return;

      const payload = {
        channel: parsed.data.channel,
        sender: player.name,
        jobClass: player.jobClass,
        message: cleanMsg,
        createdAt: Date.now(),
      };

      if (parsed.data.channel === 'WORLD') {
        io.emit('chat:message', payload);
      } else {
        io.to(roomId).emit('chat:message', payload);
      }
    });

    socket.on('disconnect', async () => {
      const roomId = roomManager.socketToRoom.get(socket.id);
      const player = roomId ? roomManager.rooms.get(roomId)?.players.get(socket.id) : undefined;
      if (player) {
        await prisma.character
          .update({
            where: { id: player.characterId },
            data: {
              posX: player.x,
              posY: player.y,
              khongKuenGauge: player.khongKuenGauge,
            },
          })
          .catch(() => null);
      }
      roomManager.removeSocketFromRooms(socket.id);
    });
  });

  return io;
}
