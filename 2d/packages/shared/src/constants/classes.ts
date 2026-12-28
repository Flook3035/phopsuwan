export type JobClassId =
  | 'THAI_MARTIAL_ARTS'
  | 'NECROMANCER_OCCULT'
  | 'WILD_HUNTER'
  | 'SPIRIT_SUMMONER'
  | 'LEK_LAI_WARLORD'
  | 'ARCANE_ENGINEER'
  | 'MYSTIC_MINSTREL'
  | 'AYUTTHAYA_SHADOW';

export interface ClassConfig {
  id: JobClassId;
  nameTh: string;
  nameEn: string;
  canSakYant: boolean;
  primaryStat: 'STR' | 'AGI' | 'INT' | 'VIT' | 'LUK' | 'SPIRIT';
  subStyles?: string[];
  description: string;
}

export const JOB_CLASSES: Record<JobClassId, ClassConfig> = {
  THAI_MARTIAL_ARTS: {
    id: 'THAI_MARTIAL_ARTS',
    nameTh: 'ศิลปะการป้องกันตัวไทย',
    nameEn: 'Thai Martial Arts',
    canSakYant: true,
    primaryStat: 'STR',
    subStyles: ['ไชยา', 'โคราช', 'ท่าเสา', 'ลพบุรี', 'กระบี่กระบอง'],
    description: 'เจ้าแห่งแม่ไม้มวยไทยและสายเดียวที่สามารถสักยันต์ 5 ช่องเพื่อปลุกพลังของขึ้นได้',
  },
  NECROMANCER_OCCULT: {
    id: 'NECROMANCER_OCCULT',
    nameTh: 'จอมขมังเวท',
    nameEn: 'Occult Master',
    canSakYant: false,
    primaryStat: 'INT',
    description: 'ผู้ใช้สมุดข่อย 6 หน้า วงสายสิญจน์ และคาถาพระร่วง',
  },
  WILD_HUNTER: {
    id: 'WILD_HUNTER',
    nameTh: 'พรานไพรแดนเถื่อน',
    nameEn: 'Wild Hunter',
    canSakYant: false,
    primaryStat: 'AGI',
    description: 'เชี่ยวชาญการปรุงว่านยา กระสุนอาคม และกับดักหลุมขวาก',
  },
  SPIRIT_SUMMONER: {
    id: 'SPIRIT_SUMMONER',
    nameTh: 'หมอผีอัญเชิญ',
    nameEn: 'Spirit Summoner',
    canSakYant: false,
    primaryStat: 'SPIRIT',
    description: 'อัญเชิญควายธนู หุ่นพยนต์ และนกหัสดีลิงค์สูงสุด 3 ตัว',
  },
  LEK_LAI_WARLORD: {
    id: 'LEK_LAI_WARLORD',
    nameTh: 'ขุนศึกเหล็กไหล',
    nameEn: 'Lek Lai Warlord',
    canSakYant: false,
    primaryStat: 'VIT',
    description: 'ฝังเหล็กไหลในกาย ลูกประคำคุ้มภัย และมี Super Armor',
  },
  ARCANE_ENGINEER: {
    id: 'ARCANE_ENGINEER',
    nameTh: 'ช่างกลอาคม',
    nameEn: 'Arcane Engineer',
    canSakYant: false,
    primaryStat: 'INT',
    description: 'ประดิษฐ์ป้อมปืนอัตโนมัติและกับดักระเบิดยันต์',
  },
  MYSTIC_MINSTREL: {
    id: 'MYSTIC_MINSTREL',
    nameTh: 'ครูเพลงมนตรา',
    nameEn: 'Mystic Minstrel',
    canSakYant: false,
    primaryStat: 'SPIRIT',
    description: 'บรรเลง 5 บทเพลงเพื่อบัฟหมู่และลดเกราะศัตรู',
  },
  AYUTTHAYA_SHADOW: {
    id: 'AYUTTHAYA_SHADOW',
    nameTh: 'เงาลับศรีอยุธยา',
    nameEn: 'Ayutthaya Shadow',
    canSakYant: false,
    primaryStat: 'LUK',
    description: 'ใช้ควันธูปพรางกายและโจมตีคริติคอลจากด้านหลัง',
  },
};
