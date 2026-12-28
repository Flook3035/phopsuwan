import { z } from 'zod';

export const jobClassEnum = z.enum([
  'THAI_MARTIAL_ARTS',
  'NECROMANCER_OCCULT',
  'WILD_HUNTER',
  'SPIRIT_SUMMONER',
  'LEK_LAI_WARLORD',
  'ARCANE_ENGINEER',
  'MYSTIC_MINSTREL',
  'AYUTTHAYA_SHADOW',
]);

export const characterAppearanceSchema = z.object({
  skin: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#f5cfa8'),
  hairStyle: z.enum([
    'spiky',
    'bob',
    'ponytail',
    'twin_buns',
    'messy',
    'long',
    'warrior_topknot',
    'braided_long',
    'side_sweep',
    'short_monk',
  ]).default('spiky'),
  hairColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#2a203b'),
  eyeStyle: z.enum([
    'anime',
    'happy',
    'cool',
    'cat',
    'sparkle',
    'determined',
    'sleepy',
    'mystic',
  ]).default('anime'),
  eyeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#f59e0b'),
  mouthStyle: z.enum(['smile', 'grin', 'cat', 'serious', 'o']).default('smile'),
  outfitStyle: z.enum([
    'mor_hom',
    'thai_chut',
    'muay_thai',
    'occult_robe',
    'ranger',
    'royal_coat',
    'siam_armor',
    'lanna_silk',
    'hermit_cloth',
    'festival_tunic',
  ]).default('muay_thai'),
  outfitColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#b91c1c'),
  accessory: z.enum([
    'pha_khao_ma',
    'mongkhon',
    'dok_pin',
    'bamboo_hat',
    'chada_crown',
    'hanuman_ears',
    'yaksha_mask',
    'lotus_crown',
    'feather_band',
    'spirit_beads',
    'naga_crest',
    'none',
  ]).default('mongkhon'),
  backItem: z.enum([
    'none',
    'red_cape',
    'gold_sash',
    'spirit_orbs',
    'khoy_scroll',
    'bamboo_quiver',
    'golden_halo',
  ]).default('none'),
  blush: z.boolean().default(true),
});

export type CharacterAppearance = z.infer<typeof characterAppearanceSchema>;

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  skin: '#f5cfa8',
  hairStyle: 'spiky',
  hairColor: '#2a203b',
  eyeStyle: 'anime',
  eyeColor: '#f59e0b',
  mouthStyle: 'smile',
  outfitStyle: 'muay_thai',
  outfitColor: '#b91c1c',
  accessory: 'mongkhon',
  backItem: 'none',
  blush: true,
};

export const createCharacterSchema = z.object({
  name: z.string().min(3).max(16).regex(/^[a-zA-Z0-9ก-๙_]+$/),
  jobClass: jobClassEnum,
  subStyle: z.string().max(40).optional(),
  appearance: characterAppearanceSchema.optional(),
});

export const updateAppearanceSchema = z.object({
  characterId: z.string().min(1),
  appearance: characterAppearanceSchema,
});

export const shopBuySchema = z.object({
  characterId: z.string().min(1),
  itemId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const allocateStatsSchema = z.object({
  characterId: z.string().min(1),
  str: z.number().int().min(0).max(500).default(0),
  agi: z.number().int().min(0).max(500).default(0),
  int: z.number().int().min(0).max(500).default(0),
  vit: z.number().int().min(0).max(500).default(0),
  luk: z.number().int().min(0).max(500).default(0),
  spirit: z.number().int().min(0).max(500).default(0),
});

export const applySakYantSchema = z.object({
  characterId: z.string().min(1),
  slot: z.number().int().min(1).max(5),
  yantId: z.enum(['gao_yord', 'ha_taew', 'suea_khu']),
  inkTier: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
});

export const warpSchema = z.object({
  characterId: z.string().min(1),
  targetRegionId: z.string().min(1),
});

export const socketMoveSchema = z.object({
  x: z.number().finite().min(0).max(2000),
  y: z.number().finite().min(0).max(720),
  vx: z.number().finite().min(-500).max(500),
  vy: z.number().finite().min(-700).max(900),
  facing: z.union([z.literal(1), z.literal(-1)]),
  animState: z.enum(['idle', 'run', 'jump', 'attack', 'parry', 'hit']).optional(),
});

export const socketSkillSchema = z.object({
  skillId: z.string().min(1).max(40),
  targetId: z.string().optional(),
  aimFacing: z.union([z.literal(1), z.literal(-1)]).default(1),
});

export const socketChatSchema = z.object({
  channel: z.enum(['ROOM', 'WORLD', 'GUILD', 'PARTY']).default('ROOM'),
  message: z.string().trim().min(1).max(200),
});

export const tradeRequestSchema = z.object({
  senderId: z.string().min(1),
  receiverId: z.string().min(1),
  senderGold: z.number().int().min(0).max(1_000_000_000),
  receiverGold: z.number().int().min(0).max(1_000_000_000),
  senderItems: z.array(z.object({ inventoryId: z.string(), quantity: z.number().int().min(1) })).max(10),
  receiverItems: z.array(z.object({ inventoryId: z.string(), quantity: z.number().int().min(1) })).max(10),
});

export const craftSchema = z.object({
  characterId: z.string().min(1),
  targetItemId: z.string().min(1),
});

export const reforgeSchema = z.object({
  characterId: z.string().min(1),
  inventoryId: z.string().min(1),
});

export const inventoryEquipSchema = z.object({
  characterId: z.string().min(1),
  inventoryId: z.string().min(1),
});

export const inventoryUseSchema = z.object({
  characterId: z.string().min(1),
  inventoryId: z.string().min(1),
});

export const inventorySellSchema = z.object({
  characterId: z.string().min(1),
  inventoryId: z.string().min(1),
  quantity: z.number().int().min(1).max(999).default(1),
});

export const gachaPullSchema = z.object({
  characterId: z.string().min(1),
  bannerId: z.string().default('siamsi_standard'),
  pulls: z.union([z.literal(1), z.literal(10)]),
});

export const minigameRewardSchema = z.object({
  characterId: z.string().min(1),
  type: z.enum(['FISHING', 'MINING', 'HERB_FARM', 'SWORD_RHYTHM', 'CHESS_BETTA']),
  score: z.number().int().min(0).max(100),
});

export const reportCreateSchema = z.object({
  targetUsername: z.string().min(1),
  category: z.enum(['CHEAT', 'SCAM', 'TOXIC', 'BUG']),
  description: z.string().min(5).max(500),
});

export const adminBanSchema = z.object({
  userId: z.string().optional(),
  ipAddress: z.string().optional(),
  type: z.enum(['TEMPORARY', 'PERMANENT', 'IP_BAN']),
  durationMinutes: z.number().int().min(1).max(5256000).optional(),
  reason: z.string().min(3).max(300),
});

export const adminMuteSchema = z.object({
  userId: z.string().min(1),
  isMuted: z.boolean(),
  durationMinutes: z.number().int().min(1).max(43200).optional(),
  reason: z.string().min(2).max(200),
});

export const adminBroadcastSchema = z.object({
  message: z.string().min(2).max(240),
  severity: z.enum(['INFO', 'WARNING', 'EVENT', 'MAINTENANCE']).default('INFO'),
  regionId: z.string().optional(),
});

export const adminEditCharacterSchema = z.object({
  characterId: z.string().min(1),
  goldDelta: z.number().int().min(-1_000_000_000).max(1_000_000_000).optional(),
  setGold: z.number().int().min(0).max(1_000_000_000).optional(),
  grantItemId: z.string().min(1).max(60).optional(),
  grantItemQty: z.number().int().min(1).max(999).optional(),
  grantStarterPack: z.boolean().optional(),
  removeInventoryId: z.string().min(1).optional(),
  resetStats: z.boolean().optional(),
  statPointsDelta: z.number().int().min(-500).max(500).optional(),
  setLevel: z.number().int().min(1).max(100).optional(),
  setRankTier: z.number().int().min(1).max(6).optional(),
  setPreceptsLevel: z.number().int().min(0).max(5).optional(),
  clearSakYants: z.boolean().optional(),
  healFull: z.boolean().optional(),
  unstuckToHub: z.boolean().optional(),
  teleportRegionId: z.string().min(1).max(60).optional(),
  reason: z.string().min(2).max(250),
});

export const adminRoleSchema = z.object({
  role: z.enum(['USER', 'MOD', 'ADMIN', 'SUPERADMIN']),
  reason: z.string().min(2).max(250),
});

export const adminSpawnMobSchema = z.object({
  regionId: z.string().min(1).max(60),
  templateId: z.string().min(1).max(60),
  count: z.number().int().min(1).max(10).default(1),
  reason: z.string().min(2).max(250).default('เสกมอนสเตอร์โดยแอดมิน'),
});

export const adminReportStatusSchema = z.object({
  status: z.enum(['OPEN', 'INVESTIGATING', 'RESOLVED', 'DISMISSED']),
});

export const adminEventSchema = z.object({
  bloodMoonActive: z.boolean().optional(),
  lanternExpX2Active: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
  spawnWorldBossRegion: z.string().optional(),
  reason: z.string().min(2).max(250),
});
