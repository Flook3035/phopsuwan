import { Router, type Response } from 'express';
import { prisma } from '@phop-suwan/database';
import {
  craftSchema,
  GACHA_CONFIG,
  gachaPullSchema,
  inventoryEquipSchema,
  inventorySellSchema,
  inventoryUseSchema,
  ITEMS,
  minigameRewardSchema,
  reforgeSchema,
  reportCreateSchema,
  shopBuySchema,
  tradeRequestSchema,
} from '@phop-suwan/shared';
import { requireAuth, type AuthRequest } from '../middleware/auth';
import { serializeJsonSafe } from '../utils/security';
import { roomManager } from '../game/RoomManager';

export const economyRouter = Router();
economyRouter.use(requireAuth);

economyRouter.post('/gacha/pull', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = gachaPullSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลสุ่มเซียมซีไม่ถูกต้อง' });
    return;
  }

  const { characterId, bannerId, pulls } = parsed.data;
  const totalCost = BigInt(GACHA_CONFIG.COST_PER_PULL * pulls);

  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');
    if (ch.gold < totalCost) throw new Error(`เงินไม่พอ (ต้องการ ${totalCost.toString()} เหรียญ)`);

    let pity = ch.gachaPityCount;
    let totalPulls = ch.gachaTotalPulls;
    const results: Array<{ itemId: string; nameTh: string; rarity: number; pityAtPull: number }> = [];

    for (let i = 0; i < pulls; i++) {
      pity += 1;
      totalPulls += 1;
      const rate5 =
        pity >= GACHA_CONFIG.HARD_PITY
          ? 1.0
          : pity >= GACHA_CONFIG.SOFT_PITY_START
          ? GACHA_CONFIG.BASE_5STAR_RATE + (pity - GACHA_CONFIG.SOFT_PITY_START + 1) * GACHA_CONFIG.SOFT_PITY_STEP
          : GACHA_CONFIG.BASE_5STAR_RATE;

      const roll = Math.random();
      let rarity = 3;
      let itemId: string;

      if (roll < rate5) {
        rarity = 5;
        itemId = GACHA_CONFIG.POOL_5STAR[Math.floor(Math.random() * GACHA_CONFIG.POOL_5STAR.length)];
        pity = 0;
      } else if (roll < rate5 + GACHA_CONFIG.BASE_4STAR_RATE) {
        rarity = 4;
        itemId = GACHA_CONFIG.POOL_4STAR[Math.floor(Math.random() * GACHA_CONFIG.POOL_4STAR.length)];
      } else {
        itemId = GACHA_CONFIG.POOL_3STAR[Math.floor(Math.random() * GACHA_CONFIG.POOL_3STAR.length)];
      }

      results.push({ itemId, nameTh: ITEMS[itemId]?.nameTh || itemId, rarity, pityAtPull: pity });

      await tx.gachaLog.create({
        data: { characterId: ch.id, bannerId, itemId, rarity, pityAtPull: pity },
      });

      const inv = await tx.inventory.findFirst({ where: { characterId: ch.id, itemId } });
      if (inv) {
        await tx.inventory.update({ where: { id: inv.id }, data: { quantity: inv.quantity + 1 } });
      } else {
        await tx.inventory.create({ data: { characterId: ch.id, itemId, quantity: 1 } });
      }
    }

    const updated = await tx.character.update({
      where: { id: ch.id },
      data: {
        gold: ch.gold - totalCost,
        gachaPityCount: pity,
        gachaTotalPulls: totalPulls,
      },
    });

    return { results, gachaPityCount: updated.gachaPityCount, gold: updated.gold.toString() };
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }
  res.json(outcome);
});

economyRouter.post('/craft', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = craftSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลคราฟต์ไม่ถูกต้อง' });
    return;
  }

  const item = ITEMS[parsed.data.targetItemId];
  const recipe = item?.recipe;
  if (!item || !recipe) {
    res.status(400).json({ error: 'ไอเทมนี้ไม่สามารถคราฟต์ได้' });
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: parsed.data.characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');

    for (const ing of recipe) {
      const inv = await tx.inventory.findFirst({ where: { characterId: ch.id, itemId: ing.itemId } });
      if (!inv || inv.quantity < ing.quantity) {
        throw new Error(`วัตถุดิบไม่พอ: ${ITEMS[ing.itemId]?.nameTh || ing.itemId}`);
      }
      if (inv.quantity === ing.quantity) {
        await tx.inventory.delete({ where: { id: inv.id } });
      } else {
        await tx.inventory.update({ where: { id: inv.id }, data: { quantity: inv.quantity - ing.quantity } });
      }
    }

    return tx.inventory.create({ data: { characterId: ch.id, itemId: item.id, quantity: 1 } });
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }
  res.json({ message: `คราฟต์ ${item.nameTh} สำเร็จ`, inventory: outcome });
});

economyRouter.post('/reforge', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = reforgeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูล Reforge ไม่ถูกต้อง' });
    return;
  }

  const affixes = ['พยัคฆ์คำราม', 'คงกระพันชาตรี', 'สายลมหิมพานต์', 'อาคมจันทรา', 'ประกายทองคำ'];
  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: parsed.data.characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');
    if (ch.gold < BigInt(600)) throw new Error('ต้องใช้ 600 เหรียญในการ Reforge');

    const inv = await tx.inventory.findFirst({ where: { id: parsed.data.inventoryId, characterId: ch.id } });
    if (!inv) throw new Error('ไม่พบไอเทม');

    await tx.character.update({ where: { id: ch.id }, data: { gold: ch.gold - BigInt(600) } });
    const affix = affixes[Math.floor(Math.random() * affixes.length)];
    const bonusPct = 5 + Math.floor(Math.random() * 16);
    return tx.inventory.update({
      where: { id: inv.id },
      data: { enhancement: Math.min(12, inv.enhancement + 1), reforgeData: { affix, bonusPct } },
    });
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }
  res.json({ inventory: outcome });
});

economyRouter.post('/trade', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = tradeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลแลกเปลี่ยนไม่ถูกต้อง' });
    return;
  }

  const { senderId, receiverId, senderGold, receiverGold, senderItems, receiverItems } = parsed.data;
  if (senderId === receiverId) {
    res.status(400).json({ error: 'ไม่สามารถเทรดกับตัวเองได้' });
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const sender = await tx.character.findFirst({ where: { id: senderId, userId: req.user!.userId } });
    const receiver = await tx.character.findUnique({ where: { id: receiverId } });
    if (!sender || !receiver) throw new Error('ไม่พบตัวละครคู่เทรด');
    if (sender.gold < BigInt(senderGold) || receiver.gold < BigInt(receiverGold)) {
      throw new Error('ยอดเงินของฝ่ายใดฝ่ายหนึ่งไม่เพียงพอ');
    }

    await tx.character.update({
      where: { id: sender.id },
      data: { gold: sender.gold - BigInt(senderGold) + BigInt(receiverGold) },
    });
    await tx.character.update({
      where: { id: receiver.id },
      data: { gold: receiver.gold - BigInt(receiverGold) + BigInt(senderGold) },
    });

    for (const sItem of senderItems) {
      const inv = await tx.inventory.findFirst({ where: { id: sItem.inventoryId, characterId: sender.id } });
      if (!inv || inv.quantity < sItem.quantity) throw new Error('ไอเทมผู้ส่งไม่เพียงพอ');
      await tx.inventory.update({ where: { id: inv.id }, data: { characterId: receiver.id, isEquipped: false } });
    }
    for (const rItem of receiverItems) {
      const inv = await tx.inventory.findFirst({ where: { id: rItem.inventoryId, characterId: receiver.id } });
      if (!inv || inv.quantity < rItem.quantity) throw new Error('ไอเทมผู้รับไม่เพียงพอ');
      await tx.inventory.update({ where: { id: inv.id }, data: { characterId: sender.id, isEquipped: false } });
    }

    return tx.tradeLog.create({
      data: {
        senderId: sender.id,
        receiverId: receiver.id,
        senderGold: BigInt(senderGold),
        receiverGold: BigInt(receiverGold),
        senderItems,
        receiverItems,
        status: 'COMPLETED',
      },
    });
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }
  res.json({ message: 'แลกเปลี่ยนสำเร็จ (Transaction Locked)', trade: serializeJsonSafe(outcome) });
});

economyRouter.post('/minigame/complete', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = minigameRewardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลมินิเกมไม่ถูกต้อง' });
    return;
  }

  const goldReward = BigInt(50 + Math.round(parsed.data.score * 2.5));
  const rewardItem =
    parsed.data.type === 'MINING'
      ? 'iron_laterite'
      : parsed.data.type === 'HERB_FARM'
      ? 'herb_wan'
      : 'holy_thread';

  const result = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: parsed.data.characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');
    await tx.character.update({ where: { id: ch.id }, data: { gold: ch.gold + goldReward } });
    const inv = await tx.inventory.findFirst({ where: { characterId: ch.id, itemId: rewardItem } });
    if (inv) {
      await tx.inventory.update({ where: { id: inv.id }, data: { quantity: inv.quantity + 1 } });
    } else {
      await tx.inventory.create({ data: { characterId: ch.id, itemId: rewardItem, quantity: 1 } });
    }
    return { goldReward: goldReward.toString(), itemId: rewardItem };
  }).catch((err: Error) => err.message);

  if (typeof result === 'string') {
    res.status(400).json({ error: result });
    return;
  }
  res.json(result);
});

economyRouter.post('/report', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = reportCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลรายงานไม่ถูกต้อง' });
    return;
  }

  const target = await prisma.user.findUnique({ where: { username: parsed.data.targetUsername } });
  if (!target) {
    res.status(404).json({ error: 'ไม่พบบัญชีที่ถูกรายงาน' });
    return;
  }

  const report = await prisma.report.create({
    data: {
      reporterId: req.user!.userId,
      targetId: target.id,
      category: parsed.data.category,
      description: parsed.data.description,
    },
  });
  res.status(201).json({ report });
});

economyRouter.post('/shop/buy', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = shopBuySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลการซื้อสินค้าไม่ถูกต้อง' });
    return;
  }
  const item = ITEMS[parsed.data.itemId];
  if (!item || item.buyPrice <= 0) {
    res.status(404).json({ error: 'สินค้านี้ไม่มีวางจำหน่ายในร้าน' });
    return;
  }
  const totalCost = BigInt(item.buyPrice * parsed.data.quantity);
  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: parsed.data.characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');
    if (ch.gold < totalCost) throw new Error(`เหรียญไม่พอ (ต้องการ ${totalCost.toString()} เหรียญ)`);

    const updatedChar = await tx.character.update({
      where: { id: ch.id },
      data: { gold: ch.gold - totalCost },
    });
    const inv = await tx.inventory.findFirst({ where: { characterId: ch.id, itemId: item.id } });
    if (inv) {
      await tx.inventory.update({ where: { id: inv.id }, data: { quantity: inv.quantity + parsed.data.quantity } });
    } else {
      await tx.inventory.create({ data: { characterId: ch.id, itemId: item.id, quantity: parsed.data.quantity } });
    }
    return { message: `ซื้อ ${item.nameTh} x${parsed.data.quantity} สำเร็จ!`, gold: updatedChar.gold.toString() };
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }
  const activeSid = roomManager.userToSocket.get(req.user!.userId);
  if (activeSid) {
    const rid = roomManager.socketToRoom.get(activeSid);
    const ent = rid ? roomManager.rooms.get(rid)?.players.get(activeSid) : undefined;
    if (ent && ent.characterId === parsed.data.characterId) {
      ent.gold = Number(outcome.gold);
    }
  }
  res.json(outcome);
});

economyRouter.post('/inventory/equip', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = inventoryEquipSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลสวมใส่อุปกรณ์ไม่ถูกต้อง' });
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: parsed.data.characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');

    const inv = await tx.inventory.findFirst({ where: { id: parsed.data.inventoryId, characterId: ch.id } });
    if (!inv) throw new Error('ไม่พบไอเทมในกระเป๋า');

    const cfg = ITEMS[inv.itemId];
    if (!cfg || (cfg.type !== 'WEAPON' && cfg.type !== 'RELIC')) {
      throw new Error('ไอเทมนี้ไม่สามารถสวมใส่เป็นอาวุธได้');
    }

    const allInv = await tx.inventory.findMany({ where: { characterId: ch.id } });
    for (const row of allInv) {
      const rCfg = ITEMS[row.itemId];
      if (row.isEquipped && rCfg && (rCfg.type === 'WEAPON' || rCfg.type === 'RELIC')) {
        await tx.inventory.update({ where: { id: row.id }, data: { isEquipped: false } });
      }
    }

    const updated = await tx.inventory.update({ where: { id: inv.id }, data: { isEquipped: true } });
    return { item: cfg, inventory: updated, ch };
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }

  const activeSid = roomManager.userToSocket.get(req.user!.userId);
  if (activeSid) {
    const rid = roomManager.socketToRoom.get(activeSid);
    const ent = rid ? roomManager.rooms.get(rid)?.players.get(activeSid) : undefined;
    if (ent && ent.characterId === parsed.data.characterId) {
      ent.equippedWeaponId = outcome.item.id;
      if (outcome.item.weaponKind) ent.equippedWeaponKind = outcome.item.weaponKind;
      ent.weaponBonus = {
        str: outcome.item.bonusStats?.str || 0,
        agi: outcome.item.bonusStats?.agi || 0,
        int: outcome.item.bonusStats?.int || 0,
        vit: outcome.item.bonusStats?.vit || 0,
        luk: outcome.item.bonusStats?.luk || 0,
        spirit: outcome.item.bonusStats?.spirit || 0,
      };
      ent.maxHp = 220 + (ent.vit + ent.weaponBonus.vit) * 18 + ent.level * 25;
      ent.maxMp = 100 + (ent.int + ent.weaponBonus.int) * 10 + (ent.spirit + ent.weaponBonus.spirit) * 12;
      ent.hp = Math.min(ent.maxHp, ent.hp);
      ent.mp = Math.min(ent.maxMp, ent.mp);
    }
  }

  res.json({ message: `สวมใส่ ${outcome.item.nameTh} แล้ว!`, itemId: outcome.item.id });
});

economyRouter.post('/inventory/use', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = inventoryUseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลการใช้ไอเทมไม่ถูกต้อง' });
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: parsed.data.characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');

    const inv = await tx.inventory.findFirst({ where: { id: parsed.data.inventoryId, characterId: ch.id } });
    if (!inv || inv.quantity <= 0) throw new Error('ไม่พบไอเทมในกระเป๋า');

    const cfg = ITEMS[inv.itemId];
    if (!cfg || cfg.type !== 'CONSUMABLE') throw new Error('ไอเทมนี้ไม่สามารถกดใช้งานได้');

    if (inv.quantity === 1) {
      await tx.inventory.delete({ where: { id: inv.id } });
    } else {
      await tx.inventory.update({ where: { id: inv.id }, data: { quantity: inv.quantity - 1 } });
    }
    return cfg;
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }

  const activeSid = roomManager.userToSocket.get(req.user!.userId);
  if (activeSid) {
    const rid = roomManager.socketToRoom.get(activeSid);
    const ent = rid ? roomManager.rooms.get(rid)?.players.get(activeSid) : undefined;
    if (ent && ent.characterId === parsed.data.characterId) {
      if (outcome.healHp) ent.hp = Math.min(ent.maxHp, ent.hp + outcome.healHp);
      if (outcome.healMp) ent.mp = Math.min(ent.maxMp, ent.mp + outcome.healMp);
    }
  }

  res.json({ message: `ใช้ ${outcome.nameTh} สำเร็จ!`, healHp: outcome.healHp || 0, healMp: outcome.healMp || 0 });
});

economyRouter.post('/inventory/sell', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = inventorySellSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ข้อมูลการขายไม่ถูกต้อง' });
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const ch = await tx.character.findFirst({ where: { id: parsed.data.characterId, userId: req.user!.userId } });
    if (!ch) throw new Error('ไม่พบตัวละคร');

    const inv = await tx.inventory.findFirst({ where: { id: parsed.data.inventoryId, characterId: ch.id } });
    if (!inv || inv.quantity < parsed.data.quantity) throw new Error('จำนวนไอเทมไม่พอ');
    if (inv.isEquipped) throw new Error('กรุณาถอดอาวุธก่อนขาย');

    const cfg = ITEMS[inv.itemId];
    if (!cfg || cfg.sellPrice <= 0) throw new Error('ไอเทมนี้ไม่สามารถขายได้');

    const gained = BigInt(cfg.sellPrice * parsed.data.quantity);
    if (inv.quantity === parsed.data.quantity) {
      await tx.inventory.delete({ where: { id: inv.id } });
    } else {
      await tx.inventory.update({ where: { id: inv.id }, data: { quantity: inv.quantity - parsed.data.quantity } });
    }
    const updated = await tx.character.update({ where: { id: ch.id }, data: { gold: ch.gold + gained } });
    return { message: `ขาย ${cfg.nameTh} x${parsed.data.quantity} ได้รับ ${gained.toString()} เหรียญ`, gold: updated.gold.toString() };
  }).catch((err: Error) => err.message);

  if (typeof outcome === 'string') {
    res.status(400).json({ error: outcome });
    return;
  }
  const activeSid = roomManager.userToSocket.get(req.user!.userId);
  if (activeSid) {
    const rid = roomManager.socketToRoom.get(activeSid);
    const ent = rid ? roomManager.rooms.get(rid)?.players.get(activeSid) : undefined;
    if (ent && ent.characterId === parsed.data.characterId) {
      ent.gold = Number(outcome.gold);
    }
  }
  res.json(outcome);
});
