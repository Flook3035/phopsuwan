import crypto from 'crypto';
import type { Server } from 'socket.io';
import { GAME_WORLD, MOB_TEMPLATES, REGIONS, REGION_SPAWNS, WORLD_BOSS_CONFIG } from '@phop-suwan/shared';
import type { GameRoomState, GlobalEventState, MobEntity } from './types';

export class RoomManager {
  public rooms = new Map<string, GameRoomState>();
  public socketToRoom = new Map<string, string>();
  public userToSocket = new Map<string, string>();
  public events: GlobalEventState = {
    bloodMoonActive: false,
    lanternExpX2Active: false,
    maintenanceMode: false,
    nextWorldBossAt: Date.now() + WORLD_BOSS_CONFIG.INTERVAL_MS,
    recentBroadcasts: [],
  };

  private io: Server | null = null;

  constructor() {
    for (const regionId of Object.keys(REGIONS)) {
      this.createShard(regionId, 1);
    }
  }

  public attachIo(io: Server): void {
    this.io = io;
  }

  public getIo(): Server | null {
    return this.io;
  }

  public createShard(regionId: string, shardNumber: number): GameRoomState {
    const region = REGIONS[regionId];
    if (!region) throw new Error(`Unknown region: ${regionId}`);

    const roomId = `${regionId}#${shardNumber}`;
    if (this.rooms.has(roomId)) return this.rooms.get(roomId)!;

    const mobs = new Map<string, MobEntity>();
    const spawnPool = REGION_SPAWNS[regionId] ?? [];
    const bossTemplates = spawnPool.filter((id) => Boolean(MOB_TEMPLATES[id]?.isBoss));
    const regularPool = spawnPool.filter((id) => !MOB_TEMPLATES[id]?.isBoss);

    // Spawn 1 boss per boss template in assigned boss zones (e.g. naga_abyss, lanka_tower, abyss_rift)
    bossTemplates.forEach((bossId, idx) => {
      const bx = bossTemplates.length === 1 ? 1120 : 880 + idx * 460;
      const boss = this.buildMob(bossId, bx);
      mobs.set(boss.id, boss);
    });

    const spawnCount = region.isSafeTown || regularPool.length === 0 ? 0 : bossTemplates.length > 0 ? 4 : 6;

    for (let i = 0; i < spawnCount; i++) {
      const templateId = regularPool[i % regularPool.length];
      const mob = this.buildMob(templateId, 520 + i * 210);
      mobs.set(mob.id, mob);
    }

    const room: GameRoomState = {
      roomId,
      regionId,
      shardNumber,
      nameTh: `${region.nameTh} #${shardNumber}`,
      minRank: region.minRank,
      isPvp: region.isPvp,
      maxClients: GAME_WORLD.MAX_CLIENTS_PER_ROOM,
      maintenance: false,
      players: new Map(),
      mobs,
      summons: new Map(),
      lootDrops: new Map(),
    };

    this.rooms.set(roomId, room);
    return room;
  }

  public buildMob(templateId: string, x: number): MobEntity {
    const t = MOB_TEMPLATES[templateId] || MOB_TEMPLATES.phi_krasue;
    const bloodMult = this.events.bloodMoonActive ? 1.35 : 1.0;
    return {
      id: `mob_${crypto.randomBytes(4).toString('hex')}`,
      templateId: t.id,
      nameTh: t.nameTh,
      spriteKey: t.spriteKey,
      x,
      y: GAME_WORLD.GROUND_Y,
      vx: 0,
      facing: -1,
      hp: Math.round(t.maxHp * bloodMult),
      maxHp: Math.round(t.maxHp * bloodMult),
      attack: Math.round(t.attack * bloodMult),
      expReward: t.expReward,
      goldReward: t.goldReward,
      element: t.element,
      isBoss: Boolean(t.isBoss),
      isWorldBoss: Boolean(t.isWorldBoss),
      width: t.width,
      height: t.height,
      armorShredUntil: 0,
      lastAttackAt: 0,
      respawnAt: null,
      aiState: 'idle',
      aiStateUntil: 0,
      hitUntil: 0,
      deadUntil: 0,
      phase: 1,
      attackPatternIdx: 0,
      pendingAttack: null,
      telegraphs: [],
    };
  }

  public listRoomSummaries() {
    return Array.from(this.rooms.values()).map((r) => ({
      roomId: r.roomId,
      regionId: r.regionId,
      shardNumber: r.shardNumber,
      nameTh: r.nameTh,
      minRank: r.minRank,
      isPvp: r.isPvp,
      playerCount: r.players.size,
      maxClients: r.maxClients,
      status:
        this.events.maintenanceMode || r.maintenance
          ? 'MAINTENANCE'
          : r.players.size >= r.maxClients
          ? 'FULL'
          : 'NORMAL',
      hasWorldBoss: Array.from(r.mobs.values()).some((m) => m.isWorldBoss && m.hp > 0),
    }));
  }

  public findOrCreateAvailableRoom(regionId: string): GameRoomState {
    const region = REGIONS[regionId];
    if (!region) throw new Error('ไม่พบโซนที่ระบุ');

    const matching = Array.from(this.rooms.values())
      .filter((r) => r.regionId === regionId && !r.maintenance && r.players.size < r.maxClients)
      .sort((a, b) => a.players.size - b.players.size);

    if (matching.length > 0) return matching[0];

    const existingCount = Array.from(this.rooms.values()).filter((r) => r.regionId === regionId).length;
    return this.createShard(regionId, existingCount + 1);
  }

  public spawnWorldBoss(regionId: string = WORLD_BOSS_CONFIG.DEFAULT_REGION): { roomId: string; mob: MobEntity } {
    const room = this.findOrCreateAvailableRoom(regionId);
    const boss = this.buildMob('yaksha_boss', 1100);
    room.mobs.set(boss.id, boss);
    this.events.nextWorldBossAt = Date.now() + WORLD_BOSS_CONFIG.INTERVAL_MS;
    this.broadcast(`เวิลด์บอส "${boss.nameTh}" จุติแล้ว ณ ${room.nameTh}!`, 'EVENT');
    return { roomId: room.roomId, mob: boss };
  }

  public broadcast(message: string, severity: 'INFO' | 'WARNING' | 'EVENT' | 'MAINTENANCE', regionId?: string): void {
    const payload = {
      id: crypto.randomBytes(4).toString('hex'),
      message,
      severity,
      createdAt: Date.now(),
    };
    this.events.recentBroadcasts.unshift(payload);
    this.events.recentBroadcasts = this.events.recentBroadcasts.slice(0, 10);

    if (!this.io) return;
    if (regionId) {
      for (const room of this.rooms.values()) {
        if (room.regionId === regionId) {
          this.io.to(room.roomId).emit('system:broadcast', payload);
        }
      }
    } else {
      this.io.emit('system:broadcast', payload);
    }
  }

  public restartRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    if (this.io) {
      this.io.to(roomId).emit('account:kicked', { reason: `ห้อง ${room.nameTh} กำลังรีสตาร์ตโดยผู้ดูแลระบบ` });
      for (const socketId of Array.from(room.players.keys())) {
        const sock = this.io.sockets.sockets.get(socketId);
        sock?.disconnect(true);
      }
    }
    room.players.clear();
    room.summons.clear();
    room.lootDrops.clear();
    this.rooms.delete(roomId);
    this.createShard(room.regionId, room.shardNumber);
    return true;
  }

  public disconnectUser(userId: string, event: 'account:kicked' | 'account:banned', payload: Record<string, unknown>): boolean {
    const socketId = this.userToSocket.get(userId);
    if (!socketId || !this.io) return false;
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit(event, payload);
      setTimeout(() => socket.disconnect(true), 120);
      return true;
    }
    return false;
  }

  public disconnectByIp(ipAddress: string, payload: Record<string, unknown>): number {
    if (!this.io) return 0;
    let count = 0;
    for (const room of this.rooms.values()) {
      for (const player of room.players.values()) {
        if (player.ipAddress === ipAddress) {
          const socket = this.io.sockets.sockets.get(player.socketId);
          socket?.emit('account:banned', payload);
          setTimeout(() => socket?.disconnect(true), 120);
          count++;
        }
      }
    }
    return count;
  }

  public getTotalOnlinePlayers(): number {
    let total = 0;
    for (const r of this.rooms.values()) total += r.players.size;
    return total;
  }

  public removeSocketFromRooms(socketId: string): void {
    const roomId = this.socketToRoom.get(socketId);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (room) {
      const player = room.players.get(socketId);
      if (player) {
        this.userToSocket.delete(player.userId);
        room.players.delete(socketId);
        this.io?.to(roomId).emit('player:left', { socketId, characterId: player.characterId });
      }
      for (const [sumId, sum] of room.summons.entries()) {
        if (sum.ownerSocketId === socketId) room.summons.delete(sumId);
      }
    }
    this.socketToRoom.delete(socketId);
  }
}

export const roomManager = new RoomManager();
