import { JobClassId } from './classes';

export interface RankTierConfig {
  tier: number;
  requiredLevel: number;
  titles: Record<JobClassId, string>;
}

export const RANK_CONFIGS: RankTierConfig[] = [
  {
    tier: 1,
    requiredLevel: 1,
    titles: {
      THAI_MARTIAL_ARTS: 'ศิษย์มีครู',
      NECROMANCER_OCCULT: 'เณรน้อยเรียนเวท',
      WILD_HUNTER: 'เด็กเดินป่า',
      SPIRIT_SUMMONER: 'คนเลี้ยงผีฝึกหัด',
      LEK_LAI_WARLORD: 'ทหารเลว',
      ARCANE_ENGINEER: 'ลูกมือช่าง',
      MYSTIC_MINSTREL: 'คนตีฉิ่ง',
      AYUTTHAYA_SHADOW: 'สายข่าวตลาดเก่า',
    },
  },
  {
    tier: 2,
    requiredLevel: 15,
    titles: {
      THAI_MARTIAL_ARTS: 'นักมวยภูธร',
      NECROMANCER_OCCULT: 'หมอธรรม',
      WILD_HUNTER: 'พรานล่าเนื้อ',
      SPIRIT_SUMMONER: 'หมอผีบ้านนอก',
      LEK_LAI_WARLORD: 'ขุนด่าน',
      ARCANE_ENGINEER: 'ช่างกลไฟ',
      MYSTIC_MINSTREL: 'นักดนตรีวงปี่พาทย์',
      AYUTTHAYA_SHADOW: 'เงาราตรี',
    },
  },
  {
    tier: 3,
    requiredLevel: 30,
    titles: {
      THAI_MARTIAL_ARTS: 'ครูมวยไชยา-โคราช',
      NECROMANCER_OCCULT: 'อาจารย์สักข่อย',
      WILD_HUNTER: 'พรานฉมัง',
      SPIRIT_SUMMONER: 'จ้าวพยนต์',
      LEK_LAI_WARLORD: 'ขุนพลเหล็กไหล',
      ARCANE_ENGINEER: 'วิศวกรอาคม',
      MYSTIC_MINSTREL: 'ครูระนาดเอก',
      AYUTTHAYA_SHADOW: 'มือสังหารวังหลวง',
    },
  },
  {
    tier: 4,
    requiredLevel: 50,
    titles: {
      THAI_MARTIAL_ARTS: 'ยอดมวยคาดเชือก',
      NECROMANCER_OCCULT: 'จอมขมังเวทอาคมแก่กล้า',
      WILD_HUNTER: 'จ้าวแห่งพงไพร',
      SPIRIT_SUMMONER: 'หมอผีหลวง',
      LEK_LAI_WARLORD: 'พระยาเหล็กไหล',
      ARCANE_ENGINEER: 'เจ้ากรมช่างกล',
      MYSTIC_MINSTREL: 'คีตกวีมนตรา',
      AYUTTHAYA_SHADOW: 'เขี้ยวพยัคฆ์ศรีอยุธยา',
    },
  },
  {
    tier: 5,
    requiredLevel: 70,
    titles: {
      THAI_MARTIAL_ARTS: 'ปรมาจารย์แม่ไม้',
      NECROMANCER_OCCULT: 'มหาเวทสุวรรณภูมิ',
      WILD_HUNTER: 'เทวพรานหิมพานต์',
      SPIRIT_SUMMONER: 'ราชันย์ภูตผี',
      LEK_LAI_WARLORD: 'จตุรพักตร์อมตะ',
      ARCANE_ENGINEER: 'อัครช่างกลจักรวาล',
      MYSTIC_MINSTREL: 'มหาครูเพลงสวรรค์',
      AYUTTHAYA_SHADOW: 'เงาอสูรไร้ลักษณ์',
    },
  },
  {
    tier: 6,
    requiredLevel: 90,
    titles: {
      THAI_MARTIAL_ARTS: 'ราชันย์หมัดเทวะ',
      NECROMANCER_OCCULT: 'จอมขมังเวทนิรันดร์กาล',
      WILD_HUNTER: 'ผู้พิทักษ์รอยแยก',
      SPIRIT_SUMMONER: 'จ้าวแห่งวัฏสงสาร',
      LEK_LAI_WARLORD: 'กำแพงเหล็กแห่งสุวรรณภูมิ',
      ARCANE_ENGINEER: 'สถาปนิกแห่งภพ',
      MYSTIC_MINSTREL: 'เสียงสังข์แห่งสวรรค์',
      AYUTTHAYA_SHADOW: 'ตำนานเงาแผ่นดิน',
    },
  },
];
