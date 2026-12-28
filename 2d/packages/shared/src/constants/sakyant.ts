export interface SakYantConfig {
  id: string;
  nameTh: string;
  allowedSlots: number[];
  bonusStats: {
    str?: number;
    agi?: number;
    vit?: number;
    critRate?: number;
    parryWindowMs?: number;
  };
}

export const INK_TIERS = {
  1: { nameTh: 'หมึกเขม่า', multiplier: 1.0, goldCost: 500 },
  2: { nameTh: 'หมึกน้ำมัน', multiplier: 1.35, goldCost: 2500 },
  3: { nameTh: 'หมึกว่านแดง', multiplier: 1.75, goldCost: 12000 },
  4: { nameTh: 'หมึกทองคำ', multiplier: 2.3, goldCost: 50000 },
} as const;

export const SAK_YANTS: Record<string, SakYantConfig> = {
  gao_yord: {
    id: 'gao_yord',
    nameTh: 'ยันต์เก้ายอด',
    allowedSlots: [1],
    bonusStats: { vit: 10, parryWindowMs: 50 },
  },
  ha_taew: {
    id: 'ha_taew',
    nameTh: 'ยันต์ห้าแถว',
    allowedSlots: [2, 3],
    bonusStats: { agi: 8, critRate: 0.05 },
  },
  suea_khu: {
    id: 'suea_khu',
    nameTh: 'ยันต์เสือคู่',
    allowedSlots: [4, 5],
    bonusStats: { str: 15, critRate: 0.08 },
  },
};
