import { useState } from 'react';
import { ITEMS, JOB_CLASSES, type JobClassId } from '@phop-suwan/shared';
import { apiRequest } from '../lib/api';
import { thaiAudio } from '../game/ThaiChiptuneAudio';

interface Props {
  character: any;
  onClose: () => void;
  onRefresh: () => void;
}

const STAT_META = [
  { key: 'str', dbKey: 'statStr', label: 'STR · พละกำลัง', color: 'text-rose-300' },
  { key: 'agi', dbKey: 'statAgi', label: 'AGI · ความคล่องแคล่ว', color: 'text-emerald-300' },
  { key: 'int', dbKey: 'statInt', label: 'INT · ปัญญาอาคม', color: 'text-sky-300' },
  { key: 'vit', dbKey: 'statVit', label: 'VIT · ความคงกระพัน', color: 'text-amber-300' },
  { key: 'luk', dbKey: 'statLuk', label: 'LUK · โชควาสนา', color: 'text-pink-300' },
  { key: 'spirit', dbKey: 'statSpirit', label: 'SPIRIT · จิตวิญญาณ', color: 'text-purple-300' },
] as const;

type StatKey = (typeof STAT_META)[number]['key'];

interface ClassGuide {
  primary: StatKey;
  secondary: StatKey;
  summary: string;
  atkFormulaLabel: string;
  statNotes: Record<StatKey, string>;
}

const CLASS_STAT_GUIDES: Record<JobClassId, ClassGuide> = {
  THAI_MARTIAL_ARTS: {
    primary: 'str',
    secondary: 'vit',
    summary: 'เน้น STR เป็นหลักเพื่อเร่งพลังหมัดศอกเข่า และเสริม VIT เพื่อยืนแลกได้นาน',
    atkFormulaLabel: 'พลังโจมตีคิดจาก STR (+โบนัสสักยันต์)',
    statNotes: {
      str: 'หลัก · เพิ่มดาเมจแม่ไม้มวยไทยโดยตรง',
      agi: 'ช่วยเคลื่อนไหว/ปัดป้องคล่องตัวขึ้น',
      int: 'เพิ่ม MP สูงสุดเล็กน้อย',
      vit: 'รอง · เพิ่ม HP และความอึดเวลาเข้าคลุกวงใน',
      luk: 'เพิ่มโอกาสคริติคอลและโอกาสดรอปของ',
      spirit: 'เพิ่ม MP สำหรับออกท่าต่อเนื่อง',
    },
  },
  NECROMANCER_OCCULT: {
    primary: 'int',
    secondary: 'spirit',
    summary: 'เน้น INT เป็นหลักเพื่อเร่งพลังคาถา และเสริม SPIRIT เพื่อให้ร่ายสมุดข่อยได้ต่อเนื่อง',
    atkFormulaLabel: 'พลังโจมตีคิดจาก INT',
    statNotes: {
      str: 'ไม่มีผลต่อพลังโจมตีหลักของสายคาถา',
      agi: 'ช่วยขยับหลบศัตรู',
      int: 'หลัก · เพิ่มดาเมจคาถาอาคมและ MP',
      vit: 'เพิ่ม HP กันถูกโจมตีชุดเดียวตาย',
      luk: 'เพิ่มคริติคอลเวทและโอกาสดรอปแร่',
      spirit: 'รอง · เพิ่ม MP สูงสุดจำนวนมาก',
    },
  },
  WILD_HUNTER: {
    primary: 'agi',
    secondary: 'luk',
    summary: 'เน้น AGI เป็นหลักเพื่อเพิ่มพลังยิงธนู/กับดัก และเสริม LUK เพื่อยิงติดคริรัว ๆ',
    atkFormulaLabel: 'พลังโจมตีคิดจาก AGI',
    statNotes: {
      str: 'ไม่มีผลต่อพลังโจมตีหลักของสายพราน',
      agi: 'หลัก · เพิ่มดาเมจธนูและกับดักโดยตรง',
      int: 'เพิ่ม MP เล็กน้อย',
      vit: 'เพิ่ม HP สำรองเวลาถูกประชิด',
      luk: 'รอง · เพิ่มโอกาสคริติคอลและดรอปวัตถุดิบป่า',
      spirit: 'เพิ่ม MP และแรงฮีลจากว่านยา',
    },
  },
  SPIRIT_SUMMONER: {
    primary: 'spirit',
    secondary: 'int',
    summary: 'เน้น SPIRIT เป็นหลักเพื่อเพิ่มพลังควายธนู/หุ่นพยนต์ และเสริม INT เพื่อ MP ล้นเหลือ',
    atkFormulaLabel: 'พลังโจมตีและการอัญเชิญคิดจาก SPIRIT',
    statNotes: {
      str: 'ไม่มีผลต่อพลังโจมตีของอัญเชิญ',
      agi: 'ช่วยหลบหลีกศัตรู',
      int: 'รอง · เสริมพลังซัมมอนและเพิ่ม MP',
      vit: 'เพิ่ม HP ให้ยืนคุมวิญญาณได้มั่นคง',
      luk: 'เพิ่มโอกาสคริติคอลและดรอปของหายาก',
      spirit: 'หลัก · เพิ่มดาเมจหลัก, แรงอัญเชิญ และ MP',
    },
  },
  LEK_LAI_WARLORD: {
    primary: 'vit',
    secondary: 'str',
    summary: 'เน้น VIT เพื่อพลังชีวิตมหาศาลและดาเมจเหล็กไหล เสริม STR เพื่อเพิ่มแรงปะทะสูงสุด',
    atkFormulaLabel: 'พลังโจมตีคิดจาก VIT (65%) + STR (55%)',
    statNotes: {
      str: 'รอง · เสริมพลังโจมตีสายขุนศึกให้แรงขึ้น',
      agi: 'ช่วยเคลื่อนไหวเล็กน้อย',
      int: 'เพิ่ม MP เล็กน้อย',
      vit: 'หลัก · เพิ่มทั้ง HP มหาศาลและดาเมจหลัก',
      luk: 'เพิ่มคริติคอลและดรอปของ',
      spirit: 'เพิ่ม MP สำหรับเปิด Super Armor',
    },
  },
  ARCANE_ENGINEER: {
    primary: 'int',
    secondary: 'vit',
    summary: 'เน้น INT เพื่อเพิ่มความแรงป้อมปืน/ระเบิดยันต์ เสริม VIT เพื่อยืนคุมแนวหน้า',
    atkFormulaLabel: 'พลังโจมตีและป้อมปืนคิดจาก INT',
    statNotes: {
      str: 'ไม่มีผลต่อพลังโจมตีของป้อมปืน',
      agi: 'ช่วยเคลื่อนที่วางกับดัก',
      int: 'หลัก · เพิ่มดาเมจป้อมปืน ระเบิดยันต์ และ MP',
      vit: 'รอง · เพิ่ม HP ให้ทนทานขณะวางป้อม',
      luk: 'เพิ่มโอกาสคริติคอลและดรอปแร่ช่าง',
      spirit: 'เพิ่ม MP สำหรับตั้งป้อมต่อเนื่อง',
    },
  },
  MYSTIC_MINSTREL: {
    primary: 'spirit',
    secondary: 'vit',
    summary: 'เน้น SPIRIT เพื่อพลังบทเพลงและการฮีล เสริม VIT เพื่อให้ยืนบัฟทีมได้ปลอดภัย',
    atkFormulaLabel: 'พลังโจมตีและแรงฮีลคิดจาก SPIRIT',
    statNotes: {
      str: 'ไม่มีผลต่อพลังบทเพลง',
      agi: 'ช่วยรักษาระยะจากบอส',
      int: 'เพิ่ม MP สูงสุด',
      vit: 'รอง · เพิ่ม HP เพื่อยืนบรรเลงเพลงไม่ล้ม',
      luk: 'เพิ่มโอกาสคริติคอลและโอกาสดรอปของ',
      spirit: 'หลัก · เพิ่มดาเมจเพลง, แรงฮีล และ MP',
    },
  },
  AYUTTHAYA_SHADOW: {
    primary: 'luk',
    secondary: 'agi',
    summary: 'เน้น LUK เพื่อเพิ่มทั้งดาเมจเงา คริติคอล และดรอปของ เสริม AGI เพื่อความเฉียบคม',
    atkFormulaLabel: 'พลังโจมตีคิดจาก LUK (75%) + AGI (35%)',
    statNotes: {
      str: 'ไม่มีผลต่อพลังโจมตีหลักของสายเงา',
      agi: 'รอง · เสริมพลังโจมตีหลักและความคล่องตัว',
      int: 'เพิ่ม MP เล็กน้อย',
      vit: 'เพิ่ม HP กันพลาดตอนออกจากเงา',
      luk: 'หลัก · เพิ่มดาเมจหลัก คริติคอล และดรอปของ',
      spirit: 'เพิ่ม MP สำหรับพรางกายต่อเนื่อง',
    },
  },
};

export function StatsModal({ character, onClose, onRefresh }: Props) {
  const [pending, setPending] = useState<Record<StatKey, number>>({
    str: 0, agi: 0, int: 0, vit: 0, luk: 0, spirit: 0,
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const jobId = character.jobClass as JobClassId;
  const jobCfg = JOB_CLASSES[jobId];
  const guide = CLASS_STAT_GUIDES[jobId] || CLASS_STAT_GUIDES.THAI_MARTIAL_ARTS;

  const spent = Object.values(pending).reduce((a, b) => a + b, 0);
  const remaining = Math.max(0, (character.statPoints || 0) - spent);

  const eqInv = (character.inventory || []).find((i: any) => i.isEquipped && ITEMS[i.itemId]?.weaponKind);
  const wb: Record<string, number> = ITEMS[eqInv?.itemId]?.bonusStats || {};

  const totalStat = (k: StatKey, dbKey: string) =>
    (character[dbKey] || 0) + pending[k] + (wb[k] || 0);

  const attackStat =
    jobId === 'NECROMANCER_OCCULT' || jobId === 'ARCANE_ENGINEER'
      ? totalStat('int', 'statInt')
      : jobId === 'WILD_HUNTER'
      ? totalStat('agi', 'statAgi')
      : jobId === 'SPIRIT_SUMMONER' || jobId === 'MYSTIC_MINSTREL'
      ? totalStat('spirit', 'statSpirit')
      : jobId === 'LEK_LAI_WARLORD'
      ? totalStat('vit', 'statVit') * 0.65 + totalStat('str', 'statStr') * 0.55
      : jobId === 'AYUTTHAYA_SHADOW'
      ? totalStat('luk', 'statLuk') * 0.75 + totalStat('agi', 'statAgi') * 0.35
      : totalStat('str', 'statStr');

  const previewHp = 220 + totalStat('vit', 'statVit') * 18 + character.level * 25;
  const previewMp = 100 + totalStat('int', 'statInt') * 10 + totalStat('spirit', 'statSpirit') * 12;
  const previewCrit = Math.min(85, Math.round(10 + totalStat('luk', 'statLuk') * 0.5));
  const previewAtk = Math.round(20 + attackStat * 2.6 + character.level * 3.5);

  const adjust = (k: StatKey, delta: number) => {
    setPending((prev) => {
      const nextVal = prev[k] + delta;
      if (nextVal < 0) return prev;
      if (delta > 0 && delta > remaining) {
        if (remaining <= 0) return prev;
        return { ...prev, [k]: prev[k] + remaining };
      }
      return { ...prev, [k]: nextVal };
    });
  };

  const applyRecommendedBuild = () => {
    const avail = character.statPoints || 0;
    if (avail <= 0) return;
    const primaryShare = Math.ceil(avail * 0.7);
    const secondaryShare = avail - primaryShare;
    const next: Record<StatKey, number> = { str: 0, agi: 0, int: 0, vit: 0, luk: 0, spirit: 0 };
    next[guide.primary] = primaryShare;
    next[guide.secondary] = secondaryShare;
    setPending(next);
  };

  async function save() {
    if (spent <= 0) return;
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      await apiRequest('/api/characters/allocate-stats', {
        method: 'POST',
        body: JSON.stringify({ characterId: character.id, ...pending }),
      });
      thaiAudio.sfxKhongKuen();
      setPending({ str: 0, agi: 0, int: 0, vit: 0, luk: 0, spirit: 0 });
      setMsg('อัปสเตตัสสำเร็จ! พลังของคุณเพิ่มขึ้นทันที');
      onRefresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-xl border-2 border-[#f5b841] bg-[#1f1333] overflow-hidden shadow-2xl text-amber-50">
        <div className="px-5 py-4 bg-[#2c1948] border-b border-amber-500/30 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-amber-300">พัฒนาพลัง & อัพสเตตัส ({character.name})</h2>
            <p className="text-xs text-amber-100/75">
              สาย <b className="text-amber-300">{jobCfg?.nameTh}</b> · เลเวล {character.level} · {guide.atkFormulaLabel}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1 rounded-lg bg-amber-400/20 border border-amber-400 text-xs font-bold text-amber-300">
              แต้มคงเหลือ: {remaining}
            </span>
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold">
              ปิด
            </button>
          </div>
        </div>

        {/* Class recommendation bar */}
        <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-amber-100/90">{guide.summary}</p>
          <button
            type="button"
            disabled={(character.statPoints || 0) <= 0}
            onClick={applyRecommendedBuild}
            className="px-3 py-1 rounded-md bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#2c1540] text-[11px] font-extrabold shrink-0"
          >
            อัพอัตโนมัติตามสาย (70/30)
          </button>
        </div>

        {/* Live derived combat preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 bg-[#26163f] border-b border-amber-500/20 text-center">
          <div className="rounded-lg bg-black/30 py-2">
            <div className="text-[10px] text-amber-200/70">พลังโจมตีพื้นฐาน</div>
            <div className="text-base font-bold text-rose-300 tabular-nums">{previewAtk}</div>
          </div>
          <div className="rounded-lg bg-black/30 py-2">
            <div className="text-[10px] text-amber-200/70">HP สูงสุด</div>
            <div className="text-base font-bold text-emerald-300 tabular-nums">{previewHp}</div>
          </div>
          <div className="rounded-lg bg-black/30 py-2">
            <div className="text-[10px] text-amber-200/70">MP สูงสุด</div>
            <div className="text-base font-bold text-sky-300 tabular-nums">{previewMp}</div>
          </div>
          <div className="rounded-lg bg-black/30 py-2">
            <div className="text-[10px] text-amber-200/70">โอกาสคริติคอล</div>
            <div className="text-base font-bold text-pink-300 tabular-nums">{previewCrit}%</div>
          </div>
        </div>

        <div className="p-5 space-y-2.5 max-h-[370px] overflow-y-auto">
          {STAT_META.map((s) => {
            const base = character[s.dbKey] || 0;
            const bonus = wb[s.key] || 0;
            const add = pending[s.key];
            const isPrimary = s.key === guide.primary;
            const isSecondary = s.key === guide.secondary;

            return (
              <div
                key={s.key}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition ${
                  isPrimary
                    ? 'border-amber-300 bg-amber-400/12'
                    : isSecondary
                    ? 'border-sky-400/60 bg-sky-400/8'
                    : 'border-amber-500/20 bg-[#2a1a46]/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-sm font-bold ${s.color}`}>{s.label}</span>
                    {isPrimary && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#2c1540] text-[10px] font-extrabold">
                        แนะนำหลัก
                      </span>
                    )}
                    {isSecondary && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-400/80 text-[#0c2338] text-[10px] font-extrabold">
                        แนะนำรอง
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-amber-100/70">{guide.statNotes[s.key]}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right min-w-[78px] tabular-nums">
                    <span className="text-base font-bold text-white">{base + add}</span>
                    {add > 0 && <span className="text-xs text-emerald-300 ml-1">(+{add})</span>}
                    {bonus > 0 && <span className="text-[10px] text-amber-300 block">อาวุธ +{bonus}</span>}
                  </div>
                  <button
                    type="button"
                    disabled={add <= 0}
                    onClick={() => adjust(s.key, -1)}
                    className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-30 font-bold"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => adjust(s.key, 1)}
                    className="w-7 h-7 rounded-md bg-amber-400 hover:bg-amber-300 disabled:opacity-30 text-[#2c1540] font-bold"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => adjust(s.key, 5)}
                    className="px-2 h-7 rounded-md bg-amber-500/30 hover:bg-amber-400/50 disabled:opacity-30 text-xs font-bold text-amber-200"
                  >
                    +5
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {(msg || err) && (
          <div className={`mx-5 mb-3 px-3 py-2 rounded-lg text-xs ${err ? 'bg-rose-950/90 text-rose-200' : 'bg-emerald-950/90 text-emerald-200'}`}>
            {err || msg}
          </div>
        )}

        <div className="px-5 py-3.5 bg-[#2c1948] border-t border-amber-500/30 flex justify-between items-center gap-3">
          <button
            type="button"
            disabled={spent <= 0}
            onClick={() => setPending({ str: 0, agi: 0, int: 0, vit: 0, luk: 0, spirit: 0 })}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-bold"
          >
            รีเซ็ต
          </button>
          <button
            type="button"
            disabled={spent <= 0 || saving}
            onClick={save}
            className="px-6 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#2c1540] font-bold text-sm"
          >
            {saving ? 'กำลังบันทึก...' : `ยืนยันการอัพ (+${spent})`}
          </button>
        </div>
      </div>
    </div>
  );
}
