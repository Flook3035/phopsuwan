import os from 'os';
import { Router, type Request, type Response } from 'express';
import { prisma, Prisma, Role } from '@phop-suwan/database';
import {
  adminBanSchema,
  adminBroadcastSchema,
  adminEditCharacterSchema,
  adminEventSchema,
  adminMuteSchema,
  adminReportStatusSchema,
  adminRoleSchema,
  adminSpawnMobSchema,
  ITEMS,
  MOB_TEMPLATES,
  REGIONS,
} from '@phop-suwan/shared';
import { roomManager } from '../game/RoomManager';
import { requireAuth, requireRoles, type AuthRequest } from '../middleware/auth';
import { extractClientIp, serializeJsonSafe } from '../utils/security';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRoles([Role.MOD, Role.ADMIN, Role.SUPERADMIN]));

const ROLE_WEIGHT: Record<string, number> = {
  USER: 0,
  MOD: 1,
  ADMIN: 2,
  SUPERADMIN: 3,
};

function canModerateTarget(actorRole: string, targetRole: string): boolean {
  if (actorRole === Role.SUPERADMIN) return true;
  return (ROLE_WEIGHT[actorRole] ?? 0) > (ROLE_WEIGHT[targetRole] ?? 0);
}

function findOnlinePlayer(characterId: string) {
  for (const room of roomManager.rooms.values()) {
    for (const p of room.players.values()) {
      if (p.characterId === characterId) {
        return { room, player: p };
      }
    }
  }
  return null;
}

async function writeAudit(params: {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  oldValue?: unknown;
  newValue?: unknown;
  reason: string;
  ipAddress: string;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId || null,
      oldValue: params.oldValue !== undefined ? (serializeJsonSafe(params.oldValue) as Prisma.InputJsonValue) : undefined,
      newValue: params.newValue !== undefined ? (serializeJsonSafe(params.newValue) as Prisma.InputJsonValue) : undefined,
      reason: params.reason,
      ipAddress: params.ipAddress,
    },
  });
}

adminRouter.get('/overview', async (_req: Request, res: Response): Promise<void> => {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [totalUsers, newUsers24h, goldAgg, openReports, activeBans] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.character.aggregate({ _sum: { gold: true } }),
    prisma.report.count({ where: { status: 'OPEN' } }),
    prisma.ban.findMany({ where: { isActive: true } }),
  ]);

  const memTotal = os.totalmem();
  const memUsed = memTotal - os.freemem();
  const rooms = roomManager.listRoomSummaries();

  res.json({
    onlinePlayers: roomManager.getTotalOnlinePlayers(),
    totalRooms: rooms.length,
    activeRooms: rooms.filter((r) => r.playerCount > 0).length,
    cpuLoad1m: Number(os.loadavg()[0].toFixed(2)),
    ramUsedPercent: Math.round((memUsed / memTotal) * 100),
    totalUsers,
    newUsers24h,
    economyGoldTotal: (goldAgg._sum.gold ?? BigInt(0)).toString(),
    openReports,
    activeBansCount: activeBans.length,
    events: roomManager.events,
  });
});

adminRouter.get('/rooms', (_req: Request, res: Response): void => {
  const detailed = Array.from(roomManager.rooms.values()).map((r) => ({
    roomId: r.roomId,
    regionId: r.regionId,
    nameTh: r.nameTh,
    playerCount: r.players.size,
    maxClients: r.maxClients,
    mobCount: Array.from(r.mobs.values()).filter((m) => m.hp > 0).length,
    maintenance: r.maintenance || roomManager.events.maintenanceMode,
    players: Array.from(r.players.values()).map((p) => ({
      userId: p.userId,
      username: p.username,
      characterId: p.characterId,
      name: p.name,
      jobClass: p.jobClass,
      level: p.level,
      hp: Math.round(p.hp),
      maxHp: Math.round(p.maxHp),
      ipAddress: p.ipAddress,
    })),
  }));
  res.json({ rooms: detailed });
});

adminRouter.post('/broadcast', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminBroadcastSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อความประกาศไม่ถูกต้อง' });
    return;
  }

  roomManager.broadcast(parsed.data.message, parsed.data.severity, parsed.data.regionId);
  await writeAudit({
    actorId: req.user!.userId,
    action: 'BROADCAST',
    targetType: 'SERVER',
    targetId: parsed.data.regionId || 'ALL',
    newValue: parsed.data,
    reason: parsed.data.message,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true });
});

adminRouter.post('/rooms/:roomId/restart', requireRoles([Role.ADMIN, Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const roomId = decodeURIComponent(req.params.roomId);
  const ok = roomManager.restartRoom(roomId);
  if (!ok) {
    res.status(404).json({ error: 'ไม่พบห้อง' });
    return;
  }
  await writeAudit({
    actorId: req.user!.userId,
    action: 'RESTART_ROOM',
    targetType: 'SERVER',
    targetId: roomId,
    reason: String(req.body?.reason || 'Restart room'),
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true });
});

adminRouter.get('/players', async (req: Request, res: Response): Promise<void> => {
  const q = String(req.query.q || '').trim();
  const users = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { id: { contains: q } },
            { username: { contains: q, mode: 'insensitive' } },
            { lastIp: { contains: q } },
            { characters: { some: { name: { contains: q, mode: 'insensitive' } } } },
          ],
        }
      : undefined,
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: {
      bans: { where: { isActive: true } },
      characters: {
        include: {
          sakYants: true,
          inventory: true,
          gachaLogs: { take: 15, orderBy: { createdAt: 'desc' } },
          tradesOut: { take: 10, orderBy: { createdAt: 'desc' } },
        },
      },
    },
  });

  res.json({
    players: serializeJsonSafe(
      users.map(({ passwordHash: _hash, ...rest }) => ({
        ...rest,
        isOnline: roomManager.userToSocket.has(rest.id),
      }))
    ),
  });
});

adminRouter.post('/players/:userId/kick', async (req: AuthRequest, res: Response): Promise<void> => {
  const target = await prisma.user.findUnique({ where: { id: req.params.userId } });
  if (!target) {
    res.status(404).json({ error: 'ไม่พบผู้เล่น' });
    return;
  }
  if (target.id !== req.user!.userId && !canModerateTarget(req.user!.role, target.role)) {
    res.status(403).json({ error: 'ไม่มีสิทธิ์เตะบัญชีระดับสูงกว่าหรือเท่ากัน' });
    return;
  }

  const reason = String(req.body?.reason || 'ถูกเตะออกโดยผู้ดูแลระบบ').slice(0, 240);
  const disconnected = roomManager.disconnectUser(req.params.userId, 'account:kicked', { reason });
  await writeAudit({
    actorId: req.user!.userId,
    action: 'KICK',
    targetType: 'USER',
    targetId: req.params.userId,
    reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true, disconnected });
});

adminRouter.post('/players/:userId/role', requireRoles([Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลยศทีมงานไม่ถูกต้อง' });
    return;
  }
  const target = await prisma.user.findUnique({ where: { id: req.params.userId } });
  if (!target) {
    res.status(404).json({ error: 'ไม่พบบัญชีผู้เล่น' });
    return;
  }
  if (target.id === req.user!.userId && parsed.data.role !== Role.SUPERADMIN) {
    res.status(400).json({ error: 'ไม่สามารถลดสิทธิ์บัญชีตัวเองได้' });
    return;
  }
  const updated = await prisma.user.update({
    where: { id: target.id },
    data: { role: parsed.data.role },
  });
  await writeAudit({
    actorId: req.user!.userId,
    action: 'SET_ROLE',
    targetType: 'USER',
    targetId: target.id,
    oldValue: { role: target.role },
    newValue: { role: updated.role },
    reason: parsed.data.reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true, role: updated.role });
});

adminRouter.get('/bans', async (_req: Request, res: Response): Promise<void> => {
  const bans = await prisma.ban.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  const users = await prisma.user.findMany({ take: 200 });
  const userMap = new Map(users.map((u) => [u.id, u.username]));
  res.json({
    bans: bans.map((b) => ({
      ...b,
      username: b.userId ? userMap.get(b.userId) || b.userId : null,
      issuerName: userMap.get(b.issuedBy) || b.issuedBy,
    })),
  });
});

adminRouter.post('/bans', requireRoles([Role.ADMIN, Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminBanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลแบนไม่ถูกต้อง' });
    return;
  }

  const { userId, ipAddress, type, durationMinutes, reason } = parsed.data;
  if (!userId && !ipAddress) {
    res.status(400).json({ error: 'กรุณาระบุผู้ใช้หรือ IP ที่ต้องการแบน' });
    return;
  }
  if (userId) {
    if (userId === req.user!.userId) {
      res.status(400).json({ error: 'ไม่สามารถแบนบัญชีตัวเองได้' });
      return;
    }
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (target && !canModerateTarget(req.user!.role, target.role)) {
      res.status(403).json({ error: 'ไม่มีสิทธิ์แบนบัญชีระดับสูงกว่าหรือเท่ากัน' });
      return;
    }
  }

  const expiresAt =
    type === 'TEMPORARY' && durationMinutes
      ? new Date(Date.now() + durationMinutes * 60 * 1000)
      : null;

  const ban = await prisma.ban.create({
    data: {
      userId: userId || null,
      ipAddress: ipAddress || null,
      type,
      reason,
      issuedBy: req.user!.userId,
      expiresAt,
      isActive: true,
    },
  });

  if (userId) {
    await prisma.session.updateMany({ where: { userId, isActive: true }, data: { isActive: false } });
    roomManager.disconnectUser(userId, 'account:banned', { reason, expiresAt, type });
  }
  if (type === 'IP_BAN' && ipAddress) {
    roomManager.disconnectByIp(ipAddress, { reason, expiresAt, type });
  }

  await writeAudit({
    actorId: req.user!.userId,
    action: `BAN_${type}`,
    targetType: 'USER',
    targetId: userId || ipAddress,
    newValue: ban,
    reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });

  res.status(201).json({ ban });
});

adminRouter.post('/bans/record/:banId/unban', requireRoles([Role.ADMIN, Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const reason = String(req.body?.reason || 'ปลดแบนโดยผู้ดูแลระบบ').slice(0, 240);
  let updated;
  try {
    updated = await prisma.ban.update({
      where: { id: req.params.banId },
      data: { isActive: false },
    });
  } catch {
    res.status(404).json({ error: 'ไม่พบรายการแบนที่ต้องการปลด' });
    return;
  }
  await writeAudit({
    actorId: req.user!.userId,
    action: 'UNBAN_RECORD',
    targetType: 'BAN',
    targetId: req.params.banId,
    newValue: updated,
    reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true });
});

adminRouter.post('/bans/:userId/unban', requireRoles([Role.ADMIN, Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const reason = String(req.body?.reason || 'ปลดแบนโดยผู้ดูแลระบบ').slice(0, 240);
  await prisma.ban.updateMany({
    where: { userId: req.params.userId, isActive: true },
    data: { isActive: false },
  });
  await writeAudit({
    actorId: req.user!.userId,
    action: 'UNBAN',
    targetType: 'USER',
    targetId: req.params.userId,
    reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true });
});

adminRouter.post('/mute', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminMuteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูล Mute ไม่ถูกต้อง' });
    return;
  }
  const target = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!target) {
    res.status(404).json({ error: 'ไม่พบผู้เล่น' });
    return;
  }
  if (target.id !== req.user!.userId && !canModerateTarget(req.user!.role, target.role)) {
    res.status(403).json({ error: 'ไม่มีสิทธิ์ปิดเสียงบัญชีระดับสูงกว่าหรือเท่ากัน' });
    return;
  }

  const muteUntil =
    parsed.data.isMuted && parsed.data.durationMinutes
      ? new Date(Date.now() + parsed.data.durationMinutes * 60 * 1000)
      : null;

  await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { isMuted: parsed.data.isMuted, muteUntil },
  });

  await writeAudit({
    actorId: req.user!.userId,
    action: parsed.data.isMuted ? 'MUTE' : 'UNMUTE',
    targetType: 'USER',
    targetId: parsed.data.userId,
    newValue: { isMuted: parsed.data.isMuted, muteUntil },
    reason: parsed.data.reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true });
});

adminRouter.post('/characters/edit', requireRoles([Role.ADMIN, Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminEditCharacterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลแก้ไขตัวละครไม่ถูกต้อง' });
    return;
  }

  const {
    characterId,
    goldDelta,
    setGold,
    grantItemId,
    grantItemQty,
    grantStarterPack,
    removeInventoryId,
    resetStats,
    statPointsDelta,
    setLevel,
    setRankTier,
    setPreceptsLevel,
    clearSakYants,
    healFull,
    unstuckToHub,
    teleportRegionId,
    reason,
  } = parsed.data;

  if (grantItemId && !ITEMS[grantItemId]) {
    res.status(400).json({ error: `ไม่พบไอเทมรหัส "${grantItemId}" ในระบบ` });
    return;
  }
  if (teleportRegionId && !REGIONS[teleportRegionId]) {
    res.status(400).json({ error: `ไม่พบแผนที่รหัส "${teleportRegionId}" ในระบบ` });
    return;
  }

  const oldChar = await prisma.character.findUnique({ where: { id: characterId } });
  if (!oldChar) {
    res.status(404).json({ error: 'ไม่พบตัวละคร' });
    return;
  }

  const nextGold =
    setGold !== undefined
      ? BigInt(setGold)
      : goldDelta
      ? BigInt(Math.max(0, Number(oldChar.gold) + goldDelta))
      : oldChar.gold;

  const targetRegion = teleportRegionId || (unstuckToHub ? 'old_market' : oldChar.regionId);
  const nextStatPoints = resetStats
    ? (setLevel ?? oldChar.level) * 4 + 6
    : statPointsDelta
    ? Math.max(0, oldChar.statPoints + statPointsDelta)
    : oldChar.statPoints;

  const updated = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.update({
      where: { id: characterId },
      data: {
        gold: nextGold,
        level: setLevel ?? oldChar.level,
        rankTier: setRankTier ?? oldChar.rankTier,
        preceptsLevel: setPreceptsLevel ?? oldChar.preceptsLevel,
        regionId: targetRegion,
        posX: teleportRegionId || unstuckToHub ? 320 : oldChar.posX,
        posY: teleportRegionId || unstuckToHub ? 460 : oldChar.posY,
        statPoints: nextStatPoints,
        ...(resetStats
          ? {
              statStr: 5,
              statAgi: 5,
              statInt: 5,
              statVit: 5,
              statLuk: 5,
              statSpirit: 5,
            }
          : {}),
      },
    });

    if (clearSakYants) {
      await tx.sakYant.deleteMany({ where: { characterId } });
    }

    if (removeInventoryId) {
      const existingInv = await tx.inventory.findFirst({ where: { id: removeInventoryId, characterId } });
      if (existingInv) {
        await tx.inventory.delete({ where: { id: existingInv.id } });
      }
    }

    const grantList: Array<{ itemId: string; quantity: number }> = [];
    if (grantItemId) grantList.push({ itemId: grantItemId, quantity: grantItemQty || 1 });
    if (grantStarterPack) {
      grantList.push(
        { itemId: 'potion_hp_lg', quantity: 10 },
        { itemId: 'potion_mp_lg', quantity: 10 },
        { itemId: 'herb_wan', quantity: 10 },
        { itemId: 'iron_laterite', quantity: 10 },
        { itemId: 'holy_thread', quantity: 10 },
        { itemId: 'lek_lai_shard', quantity: 5 },
        { itemId: 'gold_leaf', quantity: 5 }
      );
    }

    for (const g of grantList) {
      const cfg = ITEMS[g.itemId];
      if (!cfg) continue;
      if (cfg.type === 'MATERIAL' || cfg.type === 'CONSUMABLE') {
        const existing = await tx.inventory.findFirst({ where: { characterId, itemId: g.itemId } });
        if (existing) {
          await tx.inventory.update({ where: { id: existing.id }, data: { quantity: existing.quantity + g.quantity } });
          continue;
        }
      }
      await tx.inventory.create({ data: { characterId, itemId: g.itemId, quantity: g.quantity } });
    }

    return ch;
  });

  // Live-sync changes to online player entity immediately!
  const online = findOnlinePlayer(characterId);
  if (online) {
    const p = online.player;
    p.gold = Number(updated.gold);
    p.level = updated.level;
    p.statPoints = updated.statPoints;
    p.preceptsLevel = updated.preceptsLevel;
    if (resetStats) {
      p.str = 5; p.agi = 5; p.int = 5; p.vit = 5; p.luk = 5; p.spirit = 5;
      p.maxHp = 220 + p.vit * 18 + p.level * 25;
      p.maxMp = 100 + p.int * 10 + p.spirit * 12;
      p.hp = Math.min(p.hp, p.maxHp);
      p.mp = Math.min(p.mp, p.maxMp);
    }
    if (clearSakYants) p.sakYants = [];
    if (healFull) {
      p.hp = p.maxHp;
      p.mp = p.maxMp;
    }
    const io = roomManager.getIo();
    const notices: string[] = [];
    if (grantItemId) notices.push(`ได้รับ ${ITEMS[grantItemId].nameTh} x${grantItemQty || 1}`);
    if (grantStarterPack) notices.push('ได้รับชุดเสบียงและแร่คราฟต์จากแอดมิน');
    if (goldDelta || setGold !== undefined) notices.push(`เหรียญถูกปรับเป็น ${Number(updated.gold).toLocaleString()}`);
    if (healFull) notices.push('ฟื้นฟู HP/MP เต็ม 100%');
    if (setLevel) notices.push(`เลเวลถูกปรับเป็น Lv.${updated.level}`);
    if (teleportRegionId || unstuckToHub) notices.push(`ย้ายไปยัง ${REGIONS[targetRegion]?.nameTh || targetRegion}`);
    if (notices.length > 0 && io) {
      io.to(p.socketId).emit('system:notice', { message: `[แอดมิน] ${notices.join(' · ')}` });
    }
  }

  await writeAudit({
    actorId: req.user!.userId,
    action: 'EDIT_CHARACTER',
    targetType: 'CHARACTER',
    targetId: characterId,
    oldValue: serializeJsonSafe(oldChar),
    newValue: serializeJsonSafe({ ...updated, grantItemId, grantItemQty, grantStarterPack, removeInventoryId, healFull }),
    reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ character: serializeJsonSafe(updated) });
});

adminRouter.post('/spawn-mob', requireRoles([Role.ADMIN, Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminSpawnMobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลเสกมอนสเตอร์ไม่ถูกต้อง' });
    return;
  }
  const { regionId, templateId, count, reason } = parsed.data;
  if (!REGIONS[regionId]) {
    res.status(400).json({ error: 'ไม่พบแผนที่ที่เลือก' });
    return;
  }
  if (!MOB_TEMPLATES[templateId]) {
    res.status(400).json({ error: 'ไม่พบมอนสเตอร์ที่เลือก' });
    return;
  }

  const room = roomManager.findOrCreateAvailableRoom(regionId);
  const spawned: string[] = [];
  for (let i = 0; i < count; i++) {
    const mob = roomManager.buildMob(templateId, 520 + (i % 5) * 180 + Math.floor(Math.random() * 60));
    room.mobs.set(mob.id, mob);
    spawned.push(mob.nameTh);
  }
  roomManager.broadcast(`แอดมินเสก ${MOB_TEMPLATES[templateId].nameTh} x${count} ณ ${room.nameTh}!`, 'EVENT', regionId);

  await writeAudit({
    actorId: req.user!.userId,
    action: 'SPAWN_MOB',
    targetType: 'ROOM',
    targetId: room.roomId,
    newValue: { templateId, count, regionId },
    reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ ok: true, roomId: room.roomId, spawnedCount: spawned.length });
});

adminRouter.post('/events', requireRoles([Role.ADMIN, Role.SUPERADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลอีเวนต์ไม่ถูกต้อง' });
    return;
  }

  const oldEvents = { ...roomManager.events };
  if (typeof parsed.data.bloodMoonActive === 'boolean') {
    roomManager.events.bloodMoonActive = parsed.data.bloodMoonActive;
    roomManager.broadcast(
      parsed.data.bloodMoonActive ? 'คืนเดือนดับ (Blood Moon) เริ่มต้นแล้ว!' : 'คืนเดือนดับสิ้นสุดลงแล้ว',
      'EVENT'
    );
  }
  if (typeof parsed.data.lanternExpX2Active === 'boolean') {
    roomManager.events.lanternExpX2Active = parsed.data.lanternExpX2Active;
    roomManager.broadcast(
      parsed.data.lanternExpX2Active ? 'เทศกาลโคมลอย EXP x2 เปิดแล้ว!' : 'เทศกาลโคมลอยสิ้นสุดลงแล้ว',
      'EVENT'
    );
  }
  if (typeof parsed.data.maintenanceMode === 'boolean') {
    roomManager.events.maintenanceMode = parsed.data.maintenanceMode;
    roomManager.broadcast(
      parsed.data.maintenanceMode ? 'เข้าสู่โหมดปิดปรับปรุงเซิร์ฟเวอร์' : 'เปิดให้บริการตามปกติแล้ว',
      'MAINTENANCE'
    );
  }
  if (parsed.data.spawnWorldBossRegion) {
    if (!REGIONS[parsed.data.spawnWorldBossRegion]) {
      res.status(400).json({ error: 'ไม่พบแผนที่ที่เลือกเรียกบอส' });
      return;
    }
    roomManager.spawnWorldBoss(parsed.data.spawnWorldBossRegion);
  }

  await writeAudit({
    actorId: req.user!.userId,
    action: 'UPDATE_EVENTS',
    targetType: 'EVENT',
    oldValue: oldEvents,
    newValue: roomManager.events,
    reason: parsed.data.reason,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });

  res.json({ events: roomManager.events });
});

adminRouter.get('/reports', async (_req: Request, res: Response): Promise<void> => {
  const reports = await prisma.report.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: {
      reporter: { select: { username: true } },
      target: { select: { username: true } },
    },
  });
  res.json({ reports });
});

adminRouter.post('/reports/:reportId/status', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = adminReportStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'สถานะรายงานไม่ถูกต้อง' });
    return;
  }
  const status = parsed.data.status;
  let updated;
  try {
    updated = await prisma.report.update({
      where: { id: req.params.reportId },
      data: { status },
    });
  } catch {
    res.status(404).json({ error: 'ไม่พบรายงานที่ระบุ' });
    return;
  }
  await writeAudit({
    actorId: req.user!.userId,
    action: 'UPDATE_REPORT',
    targetType: 'REPORT',
    targetId: req.params.reportId,
    newValue: { status },
    reason: `Report status -> ${status}`,
    ipAddress: extractClientIp(req.headers['x-forwarded-for'], req.ip),
  });
  res.json({ report: updated });
});

adminRouter.get('/audit-logs', async (_req: Request, res: Response): Promise<void> => {
  const logs = await prisma.auditLog.findMany({
    take: 100,
    orderBy: { createdAt: 'desc' },
    include: { actor: { select: { username: true, role: true } } },
  });
  res.json({ logs: serializeJsonSafe(logs) });
});
