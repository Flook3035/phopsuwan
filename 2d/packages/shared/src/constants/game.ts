import type { JobClassId } from './classes';

export type ElementType = 'EARTH' | 'WATER' | 'WIND' | 'FIRE' | 'ARCANE' | 'ABYSS';

export const ELEMENT_ADVANTAGE: Record<ElementType, ElementType | null> = {
  EARTH: 'WATER',
  WATER: 'FIRE',
  FIRE: 'WIND',
  WIND: 'EARTH',
  ARCANE: 'ABYSS',
  ABYSS: 'ARCANE',
};

export interface SkillConfig {
  id: string;
  nameTh: string;
  jobClass: JobClassId;
  cooldownMs: number;
  mpCost: number;
  rangePx: number;
  damageMultiplier: number;
  element: ElementType;
  requiresPrecepts?: number;
  grantsSuperArmorMs?: number;
  stealthMs?: number;
  summonType?: 'KWAI_THANU' | 'HUN_PHAYON' | 'NOK_HASADILING' | 'TURRET';
  vfxType: 'SLASH' | 'SIGIL' | 'SMOKE' | 'SHOT' | 'WAVE' | 'BURST' | 'SONG';
  vfxColor: number;
}

export const CLASS_SKILLS: Record<string, SkillConfig> = {
  // Thai Martial Arts (สายเดียวที่สักยันต์ได้)
  tma_mae_mai: { id: 'tma_mae_mai', nameTh: 'แม่ไม้มวยไทย: หนุมานถวายแหวน', jobClass: 'THAI_MARTIAL_ARTS', cooldownMs: 1200, mpCost: 8, rangePx: 115, damageMultiplier: 1.45, element: 'FIRE', vfxType: 'SLASH', vfxColor: 0xffb347 },
  tma_jorake: { id: 'tma_jorake', nameTh: 'จระเข้ฟาดหาง', jobClass: 'THAI_MARTIAL_ARTS', cooldownMs: 4200, mpCost: 18, rangePx: 135, damageMultiplier: 2.35, element: 'EARTH', vfxType: 'SLASH', vfxColor: 0xff6b35 },
  tma_krabi: { id: 'tma_krabi', nameTh: 'ดาบคู่กระบี่กระบอง', jobClass: 'THAI_MARTIAL_ARTS', cooldownMs: 6000, mpCost: 22, rangePx: 155, damageMultiplier: 2.6, element: 'WIND', vfxType: 'SLASH', vfxColor: 0xfef08a },
  tma_khong_kuen: { id: 'tma_khong_kuen', nameTh: 'ปลุกของขึ้น (สักยันต์)', jobClass: 'THAI_MARTIAL_ARTS', cooldownMs: 12000, mpCost: 25, rangePx: 180, damageMultiplier: 3.1, element: 'ARCANE', requiresPrecepts: 1, vfxType: 'BURST', vfxColor: 0xf59e0b },

  // Occult Master (สมุดข่อย 6 หน้า / สายสิญจน์ / คาถาพระร่วง)
  occ_khoy_bolt: { id: 'occ_khoy_bolt', nameTh: 'หน้าข่อยที่ 1: ยันต์อัคคี', jobClass: 'NECROMANCER_OCCULT', cooldownMs: 1100, mpCost: 10, rangePx: 290, damageMultiplier: 1.35, element: 'FIRE', vfxType: 'SIGIL', vfxColor: 0xef4444 },
  occ_saisin: { id: 'occ_saisin', nameTh: 'วงสายสิญจน์ตรึงมาร', jobClass: 'NECROMANCER_OCCULT', cooldownMs: 6500, mpCost: 24, rangePx: 240, damageMultiplier: 2.0, element: 'ARCANE', vfxType: 'SIGIL', vfxColor: 0xf8fafc },
  occ_phra_ruang: { id: 'occ_phra_ruang', nameTh: 'คาถาพระร่วง: วาจาสิทธิ์', jobClass: 'NECROMANCER_OCCULT', cooldownMs: 9500, mpCost: 34, rangePx: 320, damageMultiplier: 2.95, element: 'ABYSS', vfxType: 'BURST', vfxColor: 0xa855f7 },

  // Wild Hunter
  hun_shot: { id: 'hun_shot', nameTh: 'กระสุนอาคมเจาะเกราะ', jobClass: 'WILD_HUNTER', cooldownMs: 900, mpCost: 7, rangePx: 360, damageMultiplier: 1.3, element: 'EARTH', vfxType: 'SHOT', vfxColor: 0xd97706 },
  hun_trap: { id: 'hun_trap', nameTh: 'กับดักหลุมขวากพิษ', jobClass: 'WILD_HUNTER', cooldownMs: 5500, mpCost: 18, rangePx: 200, damageMultiplier: 2.15, element: 'WATER', vfxType: 'SIGIL', vfxColor: 0x22c55e },
  hun_herb: { id: 'hun_herb', nameTh: 'ปรุงว่านพญาเสือโคร่ง', jobClass: 'WILD_HUNTER', cooldownMs: 10000, mpCost: 20, rangePx: 80, damageMultiplier: 0, element: 'EARTH', vfxType: 'WAVE', vfxColor: 0x4ade80 },

  // Spirit Summoner (ควายธนู / หุ่นพยนต์ / นกหัสดีลิงค์)
  sum_kwai: { id: 'sum_kwai', nameTh: 'อัญเชิญควายธนู', jobClass: 'SPIRIT_SUMMONER', cooldownMs: 5000, mpCost: 22, rangePx: 260, damageMultiplier: 1.65, element: 'EARTH', summonType: 'KWAI_THANU', vfxType: 'SMOKE', vfxColor: 0xf97316 },
  sum_hun: { id: 'sum_hun', nameTh: 'ปลุกหุ่นพยนต์คุ้มภัย', jobClass: 'SPIRIT_SUMMONER', cooldownMs: 7500, mpCost: 26, rangePx: 200, damageMultiplier: 1.85, element: 'ARCANE', summonType: 'HUN_PHAYON', vfxType: 'SIGIL', vfxColor: 0xeab308 },
  sum_nok: { id: 'sum_nok', nameTh: 'เรียกนกหัสดีลิงค์', jobClass: 'SPIRIT_SUMMONER', cooldownMs: 11000, mpCost: 35, rangePx: 300, damageMultiplier: 2.4, element: 'WIND', summonType: 'NOK_HASADILING', vfxType: 'WAVE', vfxColor: 0x38bdf8 },

  // Lek Lai Warlord
  war_strike: { id: 'war_strike', nameTh: 'ง้าวผ่าไพรี', jobClass: 'LEK_LAI_WARLORD', cooldownMs: 1300, mpCost: 8, rangePx: 140, damageMultiplier: 1.5, element: 'EARTH', vfxType: 'SLASH', vfxColor: 0x94a3b8 },
  war_leklai: { id: 'war_leklai', nameTh: 'เหล็กไหลคงกระพัน', jobClass: 'LEK_LAI_WARLORD', cooldownMs: 11000, mpCost: 24, rangePx: 90, damageMultiplier: 1.2, element: 'ARCANE', grantsSuperArmorMs: 5000, vfxType: 'BURST', vfxColor: 0x60a5fa },

  // Arcane Engineer
  eng_turret: { id: 'eng_turret', nameTh: 'ติดตั้งป้อมปืนอาคม', jobClass: 'ARCANE_ENGINEER', cooldownMs: 6500, mpCost: 25, rangePx: 220, damageMultiplier: 1.5, element: 'FIRE', summonType: 'TURRET', vfxType: 'SHOT', vfxColor: 0x38bdf8 },
  eng_mine: { id: 'eng_mine', nameTh: 'กับดักระเบิดยันต์', jobClass: 'ARCANE_ENGINEER', cooldownMs: 4500, mpCost: 20, rangePx: 250, damageMultiplier: 2.45, element: 'FIRE', vfxType: 'BURST', vfxColor: 0xfb923c },

  // Mystic Minstrel (5 บทเพลง)
  min_song_1: { id: 'min_song_1', nameTh: 'เพลงโหมโรงอัคคี (เพิ่มพลังโจมตี)', jobClass: 'MYSTIC_MINSTREL', cooldownMs: 4000, mpCost: 16, rangePx: 280, damageMultiplier: 1.3, element: 'FIRE', vfxType: 'SONG', vfxColor: 0xf472b6 },
  min_song_2: { id: 'min_song_2', nameTh: 'เพลงกราวนอก (เพิ่มความเร็ว/หลบ)', jobClass: 'MYSTIC_MINSTREL', cooldownMs: 6000, mpCost: 18, rangePx: 280, damageMultiplier: 1.4, element: 'WIND', vfxType: 'SONG', vfxColor: 0x2dd4bf },
  min_song_3: { id: 'min_song_3', nameTh: 'เพลงเชิดฉิ่ง (ลดเกราะศัตรู)', jobClass: 'MYSTIC_MINSTREL', cooldownMs: 7000, mpCost: 22, rangePx: 300, damageMultiplier: 1.9, element: 'ARCANE', vfxType: 'SONG', vfxColor: 0xc084fc },
  min_song_4: { id: 'min_song_4', nameTh: 'เพลงธรณีกรรแสง (ฟื้นฟูหมู่)', jobClass: 'MYSTIC_MINSTREL', cooldownMs: 9500, mpCost: 28, rangePx: 300, damageMultiplier: 0, element: 'WATER', vfxType: 'SONG', vfxColor: 0x4ade80 },
  min_song_5: { id: 'min_song_5', nameTh: 'เพลงมหาฤกษ์ (บัฟคริติคอลสูงสุด)', jobClass: 'MYSTIC_MINSTREL', cooldownMs: 14000, mpCost: 35, rangePx: 340, damageMultiplier: 2.3, element: 'ARCANE', vfxType: 'SONG', vfxColor: 0xfacc15 },

  // Ayutthaya Shadow
  sha_slash: { id: 'sha_slash', nameTh: 'คมมีดกริชคู่', jobClass: 'AYUTTHAYA_SHADOW', cooldownMs: 850, mpCost: 7, rangePx: 110, damageMultiplier: 1.38, element: 'ABYSS', vfxType: 'SLASH', vfxColor: 0x818cf8 },
  sha_smoke: { id: 'sha_smoke', nameTh: 'ควันธูปพรางกาย', jobClass: 'AYUTTHAYA_SHADOW', cooldownMs: 9000, mpCost: 22, rangePx: 100, damageMultiplier: 0, element: 'ABYSS', stealthMs: 4500, vfxType: 'SMOKE', vfxColor: 0x94a3b8 },
  sha_backstab: { id: 'sha_backstab', nameTh: 'แทงเงาศรีอยุธยา', jobClass: 'AYUTTHAYA_SHADOW', cooldownMs: 5200, mpCost: 20, rangePx: 140, damageMultiplier: 2.85, element: 'ABYSS', vfxType: 'SLASH', vfxColor: 0xc084fc },
};

export type WeaponKind =
  | 'rope_wraps'
  | 'krabi'
  | 'greatsword'
  | 'halberd'
  | 'staff'
  | 'bow'
  | 'spear'
  | 'lute'
  | 'daggers'
  | 'hammer'
  | 'relic_sword';

export interface WeaponCombatSpec {
  labelTh: string;
  cooldownMs: number;
  rangePx: number;
  dmgMultiplier: number;
  maxTargets: number;
  attackStyle: 'punch' | 'kick' | 'slash' | 'cast' | 'ranged';
  vfxType: SkillConfig['vfxType'];
  vfxColor: number;
  swingDurationMs: number;
}

export const WEAPON_COMBAT_SPECS: Record<WeaponKind, WeaponCombatSpec> = {
  rope_wraps: {
    labelTh: 'หมัดคาดเชือก',
    cooldownMs: 320,
    rangePx: 112,
    dmgMultiplier: 1.0,
    maxTargets: 1,
    attackStyle: 'punch',
    vfxType: 'WAVE',
    vfxColor: 0xfbbf24,
    swingDurationMs: 240,
  },
  daggers: {
    labelTh: 'กริชคู่',
    cooldownMs: 290,
    rangePx: 108,
    dmgMultiplier: 0.96,
    maxTargets: 1,
    attackStyle: 'slash',
    vfxType: 'SLASH',
    vfxColor: 0xc084fc,
    swingDurationMs: 210,
  },
  krabi: {
    labelTh: 'กระบี่',
    cooldownMs: 380,
    rangePx: 135,
    dmgMultiplier: 1.08,
    maxTargets: 2,
    attackStyle: 'slash',
    vfxType: 'SLASH',
    vfxColor: 0xfbbf24,
    swingDurationMs: 280,
  },
  greatsword: {
    labelTh: 'ดาบสองมือ',
    cooldownMs: 480,
    rangePx: 158,
    dmgMultiplier: 1.28,
    maxTargets: 2,
    attackStyle: 'slash',
    vfxType: 'SLASH',
    vfxColor: 0xfde047,
    swingDurationMs: 360,
  },
  halberd: {
    labelTh: 'ง้าว',
    cooldownMs: 440,
    rangePx: 186,
    dmgMultiplier: 1.16,
    maxTargets: 3,
    attackStyle: 'slash',
    vfxType: 'SLASH',
    vfxColor: 0x38bdf8,
    swingDurationMs: 340,
  },
  spear: {
    labelTh: 'หอก',
    cooldownMs: 420,
    rangePx: 172,
    dmgMultiplier: 1.1,
    maxTargets: 2,
    attackStyle: 'ranged',
    vfxType: 'SLASH',
    vfxColor: 0x2dd4bf,
    swingDurationMs: 290,
  },
  hammer: {
    labelTh: 'กระบอง',
    cooldownMs: 600,
    rangePx: 138,
    dmgMultiplier: 1.45,
    maxTargets: 3,
    attackStyle: 'slash',
    vfxType: 'WAVE',
    vfxColor: 0xf97316,
    swingDurationMs: 430,
  },
  bow: {
    labelTh: 'ธนู',
    cooldownMs: 360,
    rangePx: 390,
    dmgMultiplier: 0.94,
    maxTargets: 1,
    attackStyle: 'ranged',
    vfxType: 'SHOT',
    vfxColor: 0x4ade80,
    swingDurationMs: 270,
  },
  staff: {
    labelTh: 'ไม้เท้าอาคม',
    cooldownMs: 460,
    rangePx: 260,
    dmgMultiplier: 1.05,
    maxTargets: 1,
    attackStyle: 'cast',
    vfxType: 'SIGIL',
    vfxColor: 0xc084fc,
    swingDurationMs: 360,
  },
  lute: {
    labelTh: 'พิณมนตรา',
    cooldownMs: 450,
    rangePx: 260,
    dmgMultiplier: 1.02,
    maxTargets: 2,
    attackStyle: 'ranged',
    vfxType: 'SONG',
    vfxColor: 0xf472b6,
    swingDurationMs: 340,
  },
  relic_sword: {
    labelTh: 'พระขรรค์ตำนาน',
    cooldownMs: 360,
    rangePx: 162,
    dmgMultiplier: 1.32,
    maxTargets: 3,
    attackStyle: 'slash',
    vfxType: 'SLASH',
    vfxColor: 0xfde047,
    swingDurationMs: 300,
  },
};

export interface ItemConfig {
  id: string;
  nameTh: string;
  descriptionTh?: string;
  type: 'WEAPON' | 'ARMOR' | 'CONSUMABLE' | 'MATERIAL' | 'RELIC' | 'PET';
  weaponKind?: WeaponKind;
  tier: 1 | 2 | 3 | 4;
  buyPrice: number;
  sellPrice: number;
  healHp?: number;
  healMp?: number;
  bonusStats?: {
    str?: number;
    agi?: number;
    int?: number;
    vit?: number;
    luk?: number;
    spirit?: number;
  };
  recipe?: Array<{ itemId: string; quantity: number }>;
}

export const ITEMS: Record<string, ItemConfig> = {
  // Crafting & Monster Drop Materials
  herb_wan: { id: 'herb_wan', nameTh: 'ว่านเสน่ห์จันทร์', descriptionTh: 'สมุนไพรศักดิ์สิทธิ์สำหรับปรุงยาและคราฟต์', type: 'MATERIAL', tier: 1, buyPrice: 80, sellPrice: 40 },
  iron_laterite: { id: 'iron_laterite', nameTh: 'แร่ศิลาแลงดิบ', descriptionTh: 'ศิลาแลงอาคมจากวัดร้างและเหมืองโบราณ', type: 'MATERIAL', tier: 1, buyPrice: 120, sellPrice: 60 },
  krasue_ember: { id: 'krasue_ember', nameTh: 'ลูกไฟกระสือ', descriptionTh: 'ดรอปจากผีกระสือ ใช้ตีอาวุธธาตุไฟและอาคม', type: 'MATERIAL', tier: 1, buyPrice: 0, sellPrice: 95 },
  pop_fang: { id: 'pop_fang', nameTh: 'เขี้ยวผีปอบ', descriptionTh: 'ดรอปจากผีปอบลุ่มน้ำ ใช้ตีธนูและกริชเงา', type: 'MATERIAL', tier: 2, buyPrice: 0, sellPrice: 150 },
  holy_thread: { id: 'holy_thread', nameTh: 'ด้ายสายสิญจน์เสก', descriptionTh: 'ด้ายปลุกเสกจากศาลาวัด ใช้มัดเชือกและลงอักขระ', type: 'MATERIAL', tier: 2, buyPrice: 450, sellPrice: 225 },
  pret_ash: { id: 'pret_ash', nameTh: 'เถ้ากระดูกเปรต', descriptionTh: 'ดรอปจากเปรตวัดร้าง ใช้คราฟต์ไม้เท้าและพิณอาคม', type: 'MATERIAL', tier: 2, buyPrice: 0, sellPrice: 210 },
  naga_scale: { id: 'naga_scale', nameTh: 'เกล็ดพญานาค', descriptionTh: 'ดรอปจากนาคพิทักษ์บาดาล ใช้ตีหอกและศาสตราระดับสูง', type: 'MATERIAL', tier: 3, buyPrice: 0, sellPrice: 520 },
  lek_lai_shard: { id: 'lek_lai_shard', nameTh: 'สะเก็ดเหล็กไหล', descriptionTh: 'แร่วิเศษหายากจากบอสและเหมืองลึก', type: 'MATERIAL', tier: 3, buyPrice: 2500, sellPrice: 1250 },
  yaksha_horn: { id: 'yaksha_horn', nameTh: 'เขาทศกัณฐ์จำแลง', descriptionTh: 'ดรอปจากเวิลด์บอส ใช้หลอมอาวุธตำนาน', type: 'MATERIAL', tier: 4, buyPrice: 0, sellPrice: 4500 },
  gold_leaf: { id: 'gold_leaf', nameTh: 'แผ่นทองคำเปลวแท้', descriptionTh: 'ทองคำบริสุทธิ์สำหรับลงอาคมและสร้างพระขรรค์', type: 'MATERIAL', tier: 4, buyPrice: 8000, sellPrice: 4000 },

  // Consumables
  potion_hp_sm: { id: 'potion_hp_sm', nameTh: 'ยาต้มสมุนไพรเล็ก', descriptionTh: 'ฟื้นฟูเลือด (HP) +120 ทันที', type: 'CONSUMABLE', tier: 1, buyPrice: 100, sellPrice: 50, healHp: 120 },
  potion_hp_lg: { id: 'potion_hp_lg', nameTh: 'ยาต้มว่านพญาเสือ', descriptionTh: 'ฟื้นฟูเลือด (HP) +320 ทันที', type: 'CONSUMABLE', tier: 2, buyPrice: 280, sellPrice: 140, healHp: 320, recipe: [{ itemId: 'herb_wan', quantity: 2 }, { itemId: 'krasue_ember', quantity: 1 }] },
  potion_mp_sm: { id: 'potion_mp_sm', nameTh: 'น้ำอบทิพย์เล็ก', descriptionTh: 'ฟื้นฟูปราณ (MP) +60 ทันที', type: 'CONSUMABLE', tier: 1, buyPrice: 100, sellPrice: 50, healMp: 60 },
  potion_mp_lg: { id: 'potion_mp_lg', nameTh: 'น้ำมนต์จันทรา', descriptionTh: 'ฟื้นฟูปราณ (MP) +140 ทันที', type: 'CONSUMABLE', tier: 2, buyPrice: 280, sellPrice: 140, healMp: 140, recipe: [{ itemId: 'holy_thread', quantity: 1 }, { itemId: 'pret_ash', quantity: 1 }] },

  // Weapons (with distinct pixel models & attack animations!)
  rope_wraps_t1: {
    id: 'rope_wraps_t1',
    nameTh: 'ด้ายคาดเชือกฝึกหัด',
    descriptionTh: 'หมัดคาดเชือกอาคมสำหรับนักมวยไทยเริ่มต้น',
    type: 'WEAPON',
    weaponKind: 'rope_wraps',
    tier: 1,
    buyPrice: 400,
    sellPrice: 200,
    bonusStats: { str: 5, agi: 3 },
  },
  rope_wraps_t2: {
    id: 'rope_wraps_t2',
    nameTh: 'คาดเชือกลงอักขระ',
    descriptionTh: 'เชือกคาดมือเสกยันต์ หมัดปล่อยประกายทองคำ',
    type: 'WEAPON',
    weaponKind: 'rope_wraps',
    tier: 2,
    buyPrice: 1800,
    sellPrice: 900,
    bonusStats: { str: 12, agi: 6 },
    recipe: [{ itemId: 'rope_wraps_t1', quantity: 1 }, { itemId: 'holy_thread', quantity: 3 }, { itemId: 'krasue_ember', quantity: 2 }],
  },
  ayutthaya_krabi: {
    id: 'ayutthaya_krabi',
    nameTh: 'ดาบกระบี่อยุธยา',
    descriptionTh: 'ดาบโค้งด้ามทอง ฟาดฟันเป็นวงโค้งสีอำพัน',
    type: 'WEAPON',
    weaponKind: 'krabi',
    tier: 2,
    buyPrice: 2200,
    sellPrice: 1100,
    bonusStats: { str: 14, agi: 7 },
    recipe: [{ itemId: 'iron_laterite', quantity: 4 }, { itemId: 'krasue_ember', quantity: 3 }],
  },
  khoy_staff: {
    id: 'khoy_staff',
    nameTh: 'ไม้เท้าข่อยอาคม',
    descriptionTh: 'ไม้เท้าผูกยันต์เหลือง ยิงคลื่นคาถาไฟและอาคม',
    type: 'WEAPON',
    weaponKind: 'staff',
    tier: 2,
    buyPrice: 2200,
    sellPrice: 1100,
    bonusStats: { int: 15, spirit: 10 },
    recipe: [{ itemId: 'holy_thread', quantity: 2 }, { itemId: 'pret_ash', quantity: 2 }],
  },
  himmapan_bow: {
    id: 'himmapan_bow',
    nameTh: 'ธนูพรานหิมพานต์',
    descriptionTh: 'คันธนูไม้ไผ่เสก ยิงลูกศรแสงพุ่งระยะไกล',
    type: 'WEAPON',
    weaponKind: 'bow',
    tier: 2,
    buyPrice: 2100,
    sellPrice: 1050,
    bonusStats: { agi: 15, luk: 6 },
    recipe: [{ itemId: 'herb_wan', quantity: 3 }, { itemId: 'pop_fang', quantity: 3 }],
  },
  shadow_kris: {
    id: 'shadow_kris',
    nameTh: 'กริชเงาคู่',
    descriptionTh: 'มีดสั้นคดลงอาคม ฟันไขว้ความเร็วสูงคริติคอลแรง',
    type: 'WEAPON',
    weaponKind: 'daggers',
    tier: 2,
    buyPrice: 2400,
    sellPrice: 1200,
    bonusStats: { agi: 12, luk: 12 },
    recipe: [{ itemId: 'pop_fang', quantity: 3 }, { itemId: 'iron_laterite', quantity: 3 }],
  },
  celestial_lute: {
    id: 'celestial_lute',
    nameTh: 'พิณทิพย์มนตรา',
    descriptionTh: 'พิณทองคำบรรเลงคลื่นเสียงโจมตีและบัฟหมู่',
    type: 'WEAPON',
    weaponKind: 'lute',
    tier: 3,
    buyPrice: 6800,
    sellPrice: 3400,
    bonusStats: { spirit: 20, int: 12 },
    recipe: [{ itemId: 'pret_ash', quantity: 3 }, { itemId: 'holy_thread', quantity: 3 }, { itemId: 'naga_scale', quantity: 1 }],
  },
  naga_spear: {
    id: 'naga_spear',
    nameTh: 'หอกนาคราช',
    descriptionTh: 'หอกเกล็ดนาคสีมรกตทอง แทงทะลวงระยะไกล',
    type: 'WEAPON',
    weaponKind: 'spear',
    tier: 3,
    buyPrice: 8200,
    sellPrice: 4100,
    bonusStats: { str: 20, vit: 12 },
    recipe: [{ itemId: 'naga_scale', quantity: 3 }, { itemId: 'iron_laterite', quantity: 4 }],
  },
  ayutthaya_greatsword: {
    id: 'ayutthaya_greatsword',
    nameTh: 'ดาบสองมืออยุธยา',
    descriptionTh: 'ดาบใหญ่สองมือ ฟาดโค้งกว้างทรงพลัง (ระยะกลาง · ช้า · แรงมาก)',
    type: 'WEAPON',
    weaponKind: 'greatsword',
    tier: 2,
    buyPrice: 2400,
    sellPrice: 1200,
    bonusStats: { str: 18, vit: 6 },
    recipe: [{ itemId: 'iron_laterite', quantity: 5 }, { itemId: 'krasue_ember', quantity: 2 }],
  },
  suphan_halberd: {
    id: 'suphan_halberd',
    nameTh: 'ง้าวศึกสุพรรณ',
    descriptionTh: 'ง้าวใบจันทร์ยาว ฟาดกวาดวงกว้างถึง 3 เป้าหมาย (ระยะไกลมาก · ปานกลาง)',
    type: 'WEAPON',
    weaponKind: 'halberd',
    tier: 3,
    buyPrice: 7200,
    sellPrice: 3600,
    bonusStats: { str: 22, agi: 10 },
    recipe: [{ itemId: 'naga_scale', quantity: 2 }, { itemId: 'iron_laterite', quantity: 5 }],
  },
  leklai_hammer: {
    id: 'leklai_hammer',
    nameTh: 'กระบองเหล็กไหล',
    descriptionTh: 'กระบองยักษ์เหล็กไหล ทุบพื้นสะเทือนสูงสุด 3 ตัว (ระยะสั้น · ช้ามาก · แรงสุด)',
    type: 'WEAPON',
    weaponKind: 'hammer',
    tier: 3,
    buyPrice: 8800,
    sellPrice: 4400,
    bonusStats: { str: 24, vit: 16 },
    recipe: [{ itemId: 'lek_lai_shard', quantity: 2 }, { itemId: 'iron_laterite', quantity: 5 }],
  },
  khoy_blade_t3: {
    id: 'khoy_blade_t3',
    nameTh: 'กริชศิลาแลงอาคม',
    descriptionTh: 'กริชอาคมตีจากเหล็กไหล เรืองแสงม่วงทอง',
    type: 'WEAPON',
    weaponKind: 'daggers',
    tier: 3,
    buyPrice: 9500,
    sellPrice: 4750,
    bonusStats: { str: 18, int: 14, luk: 8 },
    recipe: [{ itemId: 'iron_laterite', quantity: 6 }, { itemId: 'lek_lai_shard', quantity: 2 }],
  },
  suwan_relic_t4: {
    id: 'suwan_relic_t4',
    nameTh: 'พระขรรค์ภพสุวรรณ',
    descriptionTh: 'ศาสตราตำนานทองคำ ปล่อยแสงสุวรรณทลายมาร',
    type: 'RELIC',
    weaponKind: 'relic_sword',
    tier: 4,
    buyPrice: 65000,
    sellPrice: 32500,
    bonusStats: { str: 30, agi: 20, int: 25, spirit: 20 },
    recipe: [{ itemId: 'lek_lai_shard', quantity: 5 }, { itemId: 'gold_leaf', quantity: 4 }, { itemId: 'yaksha_horn', quantity: 1 }],
  },
  yaksha_ring_5star: {
    id: 'yaksha_ring_5star',
    nameTh: 'แหวนท้าวเวสสุวรรณ (5★)',
    descriptionTh: 'เครื่องรางมหาอำนาจ เพิ่มพลังกายและจิตวิญญาณ',
    type: 'RELIC',
    tier: 4,
    buyPrice: 0,
    sellPrice: 25000,
    bonusStats: { str: 25, vit: 25, spirit: 25 },
  },
  naga_mount_5star: {
    id: 'naga_mount_5star',
    nameTh: 'สัตว์ขี่พญานาคราช (5★)',
    descriptionTh: 'พญานาคคู่ใจ เพิ่มความเร็วและโชคลาภ',
    type: 'PET',
    tier: 4,
    buyPrice: 0,
    sellPrice: 30000,
    bonusStats: { agi: 30, luk: 20 },
  },
  kuman_loot_pet_4star: {
    id: 'kuman_loot_pet_4star',
    nameTh: 'ภูตเก็บของกุมารทอง (4★)',
    descriptionTh: 'ภูตจิ๋วช่วยเพิ่มโชคในการดรอปวัตถุดิบ',
    type: 'PET',
    tier: 3,
    buyPrice: 0,
    sellPrice: 9000,
    bonusStats: { luk: 18 },
  },
};

export interface MobTemplate {
  id: string;
  nameTh: string;
  spriteKey:
    | 'phi_krasue'
    | 'phi_krahang'
    | 'phi_pop'
    | 'pret_giant'
    | 'nang_takhian'
    | 'naga_warrior'
    | 'yaksha_boss'
    | 'phaya_naga_boss';
  maxHp: number;
  attack: number;
  expReward: number;
  goldReward: number;
  element: ElementType;
  isBoss?: boolean;
  isWorldBoss?: boolean;
  width: number;
  height: number;
  dropTable: Array<{ itemId: string; chance: number }>;
}

export const MOB_TEMPLATES: Record<string, MobTemplate> = {
  phi_krasue: {
    id: 'phi_krasue',
    nameTh: 'ผีกระสือ',
    spriteKey: 'phi_krasue',
    maxHp: 140,
    attack: 14,
    expReward: 48,
    goldReward: 35,
    element: 'ABYSS',
    width: 36,
    height: 44,
    dropTable: [
      { itemId: 'krasue_ember', chance: 0.62 },
      { itemId: 'herb_wan', chance: 0.35 },
      { itemId: 'potion_hp_sm', chance: 0.18 },
    ],
  },
  phi_krahang: {
    id: 'phi_krahang',
    nameTh: 'ผีกระหัง',
    spriteKey: 'phi_krahang',
    maxHp: 185,
    attack: 19,
    expReward: 65,
    goldReward: 48,
    element: 'WIND',
    width: 44,
    height: 48,
    dropTable: [
      { itemId: 'holy_thread', chance: 0.42 },
      { itemId: 'herb_wan', chance: 0.35 },
      { itemId: 'krasue_ember', chance: 0.25 },
    ],
  },
  phi_pop: {
    id: 'phi_pop',
    nameTh: 'ผีปอบลุ่มน้ำ',
    spriteKey: 'phi_pop',
    maxHp: 210,
    attack: 22,
    expReward: 75,
    goldReward: 55,
    element: 'EARTH',
    width: 36,
    height: 44,
    dropTable: [
      { itemId: 'pop_fang', chance: 0.58 },
      { itemId: 'herb_wan', chance: 0.35 },
      { itemId: 'holy_thread', chance: 0.2 },
    ],
  },
  pret_giant: {
    id: 'pret_giant',
    nameTh: 'เปรตวัดร้าง',
    spriteKey: 'pret_giant',
    maxHp: 460,
    attack: 38,
    expReward: 160,
    goldReward: 120,
    element: 'WIND',
    width: 44,
    height: 76,
    dropTable: [
      { itemId: 'pret_ash', chance: 0.65 },
      { itemId: 'iron_laterite', chance: 0.45 },
      { itemId: 'holy_thread', chance: 0.28 },
    ],
  },
  nang_takhian: {
    id: 'nang_takhian',
    nameTh: 'นางตะเคียน',
    spriteKey: 'nang_takhian',
    maxHp: 390,
    attack: 34,
    expReward: 145,
    goldReward: 115,
    element: 'EARTH',
    width: 42,
    height: 54,
    dropTable: [
      { itemId: 'herb_wan', chance: 0.65 },
      { itemId: 'holy_thread', chance: 0.42 },
      { itemId: 'gold_leaf', chance: 0.12 },
    ],
  },
  naga_warrior: {
    id: 'naga_warrior',
    nameTh: 'นาคพิทักษ์บาดาล',
    spriteKey: 'naga_warrior',
    maxHp: 820,
    attack: 55,
    expReward: 310,
    goldReward: 240,
    element: 'WATER',
    width: 48,
    height: 56,
    dropTable: [
      { itemId: 'naga_scale', chance: 0.58 },
      { itemId: 'lek_lai_shard', chance: 0.24 },
      { itemId: 'iron_laterite', chance: 0.4 },
    ],
  },
  yaksha_boss: {
    id: 'yaksha_boss',
    nameTh: 'ทศกัณฐ์จำแลง (ยักษ์ถือกระบอง)',
    spriteKey: 'yaksha_boss',
    maxHp: 6500,
    attack: 88,
    expReward: 2500,
    goldReward: 3000,
    element: 'FIRE',
    isBoss: true,
    isWorldBoss: true,
    width: 96,
    height: 110,
    dropTable: [
      { itemId: 'yaksha_horn', chance: 1.0 },
      { itemId: 'lek_lai_shard', chance: 1.0 },
      { itemId: 'gold_leaf', chance: 0.7 },
    ],
  },
  phaya_naga_boss: {
    id: 'phaya_naga_boss',
    nameTh: 'พญานาคราช (เจ้าบาดาล)',
    spriteKey: 'phaya_naga_boss',
    maxHp: 5800,
    attack: 78,
    expReward: 2200,
    goldReward: 2600,
    element: 'WATER',
    isBoss: true,
    isWorldBoss: true,
    width: 112,
    height: 102,
    dropTable: [
      { itemId: 'naga_scale', chance: 1.0 },
      { itemId: 'lek_lai_shard', chance: 0.85 },
      { itemId: 'gold_leaf', chance: 0.65 },
    ],
  },
};

export const REGION_SPAWNS: Record<string, string[]> = {
  temple_courtyard: [],
  sala_thai_plaza: [],
  old_market: [],
  night_street_food: [],
  sakura_shrine: [],
  lantern_market: ['phi_krasue', 'phi_krahang'],
  rice_fields: ['phi_krasue', 'phi_krahang', 'phi_pop'],
  himmapan_forest: ['nang_takhian', 'pret_giant', 'phi_krahang'],
  laterite_mine: ['pret_giant', 'naga_warrior'],
  ghost_shipyard: ['phi_krahang', 'pret_giant', 'nang_takhian'],
  naga_abyss: ['naga_warrior', 'phaya_naga_boss'],
  laplae_city: ['nang_takhian', 'naga_warrior'],
  lanka_tower: ['yaksha_boss', 'pret_giant', 'naga_warrior'],
  abyss_rift: ['yaksha_boss', 'phaya_naga_boss'],
};

export const GACHA_CONFIG = {
  COST_PER_PULL: 500,
  SOFT_PITY_START: 65,
  HARD_PITY: 80,
  BASE_5STAR_RATE: 0.008,
  SOFT_PITY_STEP: 0.06,
  BASE_4STAR_RATE: 0.085,
  POOL_5STAR: ['suwan_relic_t4', 'yaksha_ring_5star', 'naga_mount_5star'],
  POOL_4STAR: ['khoy_blade_t3', 'kuman_loot_pet_4star', 'lek_lai_shard'],
  POOL_3STAR: ['potion_hp_sm', 'potion_mp_sm', 'herb_wan', 'iron_laterite', 'holy_thread'],
} as const;

export const WORLD_BOSS_CONFIG = {
  INTERVAL_MS: 2 * 60 * 60 * 1000,
  PITY_MAX_RUNS: 15,
  DEFAULT_REGION: 'abyss_rift',
} as const;

export const STORY_ACTS = [
  { act: 1, title: 'องก์ที่ 1: รอยแยกแรก ณ ตลาดเก่า', regionId: 'old_market', minRank: 1 },
  { act: 2, title: 'องก์ที่ 2: เงาเดือนดับแห่งทุ่งนาลุ่มน้ำ', regionId: 'lantern_market', minRank: 2 },
  { act: 3, title: 'องก์ที่ 3: ความลับป่าหิมพานต์และเหมืองศิลาแลง', regionId: 'himmapan_forest', minRank: 3 },
  { act: 4, title: 'องก์ที่ 4: คำสาปบาดาลนาคราชและเมืองลับแล', regionId: 'naga_abyss', minRank: 4 },
  { act: 5, title: 'องก์ที่ 5: หอคอยลงกาและรอยแยกอเวจี', regionId: 'abyss_rift', minRank: 6 },
] as const;

export const GAME_WORLD = {
  STAGE_WIDTH: 1920,
  GROUND_Y: 460,
  PLAYER_SPEED: 235,
  MAX_SPEED_TOLERANCE: 320,
  JUMP_VELOCITY: -430,
  GRAVITY: 980,
  MAX_CLIENTS_PER_ROOM: 15,
} as const;
