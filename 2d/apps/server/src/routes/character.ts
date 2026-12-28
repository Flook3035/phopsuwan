import { Router, type Response } from 'express';
import { prisma } from '@phop-suwan/database';
import {
  allocateStatsSchema,
  applySakYantSchema,
  createCharacterSchema,
  DEFAULT_APPEARANCE,
  INK_TIERS,
  REGIONS,
  SAK_YANTS,
  updateAppearanceSchema,
  warpSchema,
} from '@phop-suwan/shared';
import { requireAuth, type AuthRequest } from '../middleware/auth';
import { canClassUseSakYant, serializeJsonSafe } from '../utils/security';
import { roomManager } from '../game/RoomManager';

export const characterRouter = Router();
characterRouter.use(requireAuth);

characterRouter.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const characters = await prisma.character.findMany({
    where: { userId: req.user!.userId },
    include: { sakYants: true, inventory: true },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ characters: serializeJsonSafe(characters) });
});

characterRouter.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = createCharacterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ชื่อหรือข้อมูลตัวละครไม่ถูกต้อง', details: parsed.error.flatten() });
    return;
  }

  const count = await prisma.character.count({ where: { userId: req.user!.userId } });
  if (count >= 4) {
    res.status(400).json({ error: 'สร้างตัวละครได้สูงสุด 4 ตัวต่อบัญชี' });
    return;
  }

  const dup = await prisma.character.findUnique({ where: { name: parsed.data.name } });
  if (dup) {
    res.status(409).json({ error: 'ชื่อตัวละครนี้มีผู้ใช้งานแล้ว' });
    return;
  }

  const character = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.create({
      data: {
        userId: req.user!.userId,
        name: parsed.data.name,
        jobClass: parsed.data.jobClass,
        subStyle: parsed.data.jobClass === 'THAI_MARTIAL_ARTS' ? parsed.data.subStyle || 'ไชยา' : null,
        gold: BigInt(3000),
        statPoints: 10,
        regionId: 'sala_thai_plaza',
        posX: 420,
        appearance: parsed.data.appearance ?? DEFAULT_APPEARANCE,
      },
    });
    await tx.inventory.createMany({
      data: [
        { characterId: ch.id, itemId: 'potion_hp_sm', quantity: 5 },
        { characterId: ch.id, itemId: 'potion_mp_sm', quantity: 5 },
        { characterId: ch.id, itemId: 'rope_wraps_t1', quantity: 1, isEquipped: true },
      ],
    });
    return ch;
  });

  res.status(201).json({ character: serializeJsonSafe(character) });
});

characterRouter.post('/allocate-stats', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = allocateStatsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลสเตตัสไม่ถูกต้อง' });
    return;
  }

  const { characterId, str, agi, int, vit, luk, spirit } = parsed.data;
  const totalSpend = str + agi + int + vit + luk + spirit;

  const result = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');
    if (totalSpend <= 0) throw new Error('กรุณาเลือกสเตตัสที่ต้องการเพิ่ม');
    if (totalSpend > ch.statPoints) throw new Error('แต้มสเตตัสไม่เพียงพอ');

    return tx.character.update({
      where: { id: ch.id },
      data: {
        statStr: ch.statStr + str,
        statAgi: ch.statAgi + agi,
        statInt: ch.statInt + int,
        statVit: ch.statVit + vit,
        statLuk: ch.statLuk + luk,
        statSpirit: ch.statSpirit + spirit,
        statPoints: ch.statPoints - totalSpend,
      },
    });
  }).catch((err: Error) => err.message);

  if (typeof result === 'string') {
    res.status(400).json({ error: result });
    return;
  }
  const activeSid = roomManager.userToSocket.get(req.user!.userId);
  if (activeSid) {
    const rid = roomManager.socketToRoom.get(activeSid);
    const ent = rid ? roomManager.rooms.get(rid)?.players.get(activeSid) : undefined;
    if (ent && ent.characterId === characterId) {
      ent.str = result.statStr;
      ent.agi = result.statAgi;
      ent.int = result.statInt;
      ent.vit = result.statVit;
      ent.luk = result.statLuk;
      ent.spirit = result.statSpirit;
      ent.statPoints = result.statPoints;
      ent.maxHp = 220 + (ent.vit + (ent.weaponBonus?.vit || 0)) * 18 + ent.level * 25;
      ent.maxMp = 100 + (ent.int + (ent.weaponBonus?.int || 0)) * 10 + (ent.spirit + (ent.weaponBonus?.spirit || 0)) * 12;
      ent.hp = Math.min(ent.maxHp, ent.hp + vit * 18);
      ent.mp = Math.min(ent.maxMp, ent.mp + int * 10 + spirit * 12);
    }
  }
  res.json({ character: serializeJsonSafe(result) });
});

characterRouter.post('/sakyant', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = applySakYantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลการสักยันต์ไม่ถูกต้อง' });
    return;
  }

  const { characterId, slot, yantId, inkTier } = parsed.data;
  const yantCfg = SAK_YANTS[yantId];
  const inkCfg = INK_TIERS[inkTier];
  if (!yantCfg.allowedSlots.includes(slot)) {
    res.status(400).json({ error: `${yantCfg.nameTh} ไม่สามารถสักลงช่องที่ ${slot} ได้` });
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');
    if (!canClassUseSakYant(ch.jobClass)) {
      throw new Error('เฉพาะสายศิลปะการป้องกันตัวไทยเท่านั้นที่สามารถสักยันต์ได้');
    }
    const cost = BigInt(inkCfg.goldCost);
    if (ch.gold < cost) throw new Error(`เหรียญไม่พอ (ต้องการ ${inkCfg.goldCost})`);

    await tx.character.update({ where: { id: ch.id }, data: { gold: ch.gold - cost } });
    return tx.sakYant.upsert({
      where: { characterId_slot: { characterId: ch.id, slot } },
      update: { yantId, inkTier },
      create: { characterId: ch.id, slot, yantId, inkTier },
    });
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(403).json({ error: outcome });
    return;
  }
  const activeSid = roomManager.userToSocket.get(req.user!.userId);
  if (activeSid) {
    const rid = roomManager.socketToRoom.get(activeSid);
    const ent = rid ? roomManager.rooms.get(rid)?.players.get(activeSid) : undefined;
    if (ent && ent.characterId === characterId) {
      const idx = ent.sakYants.findIndex((s) => s.slot === slot);
      const nextSy = { slot, yantId, inkTier };
      if (idx >= 0) ent.sakYants[idx] = nextSy;
      else ent.sakYants.push(nextSy);
    }
  }
  res.json({ message: `สัก ${yantCfg.nameTh} (${inkCfg.nameTh}) สำเร็จ!`, sakYant: outcome });
});

characterRouter.post('/warp', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = warpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลวาร์ปไม่ถูกต้อง' });
    return;
  }

  const region = REGIONS[parsed.data.targetRegionId];
  if (!region) {
    res.status(404).json({ error: 'ไม่พบโซนนี้' });
    return;
  }

  const ch = await prisma.character.findFirst({
    where: { id: parsed.data.characterId, userId: req.user!.userId },
  });
  if (!ch) {
    res.status(404).json({ error: 'ไม่พบตัวละคร' });
    return;
  }
  if (ch.rankTier < region.minRank) {
    res.status(403).json({ error: `ประตูวาร์ปถูกล็อก! ต้องใช้ยศขั้น ${region.minRank}` });
    return;
  }

  const updated = await prisma.character.update({
    where: { id: ch.id },
    data: { regionId: region.id, posX: 160, posY: 460 },
  });
  res.json({ character: serializeJsonSafe(updated) });
});

characterRouter.post('/appearance', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = updateAppearanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลรูปลักษณ์ตัวละครไม่ถูกต้อง' });
    return;
  }
  const ch = await prisma.character.findFirst({
    where: { id: parsed.data.characterId, userId: req.user!.userId },
  });
  if (!ch) {
    res.status(404).json({ error: 'ไม่พบตัวละคร' });
    return;
  }
  const updated = await prisma.character.update({
    where: { id: ch.id },
    data: { appearance: parsed.data.appearance },
  });
  const activeSid = roomManager.userToSocket.get(req.user!.userId);
  if (activeSid) {
    const rid = roomManager.socketToRoom.get(activeSid);
    const ent = rid ? roomManager.rooms.get(rid)?.players.get(activeSid) : undefined;
    if (ent && ent.characterId === ch.id) {
      ent.appearance = parsed.data.appearance;
    }
  }
  res.json({ character: serializeJsonSafe(updated) });
});
