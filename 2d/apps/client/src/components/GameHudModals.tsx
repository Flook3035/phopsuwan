import { useState } from 'react';
import { INK_TIERS, REGIONS, SAK_YANTS, STORY_ACTS } from '@phop-suwan/shared';
import { apiRequest } from '../lib/api';
import { thaiAudio } from '../game/ThaiChiptuneAudio';

export function SakYantModal({ character, onClose, onRefresh }: { character: any; onClose: () => void; onRefresh: () => void }) {
  const [slot, setSlot] = useState(1);
  const [yantId, setYantId] = useState('gao_yord');
  const [inkTier, setInkTier] = useState<1 | 2 | 3 | 4>(1);
  const [msg, setMsg] = useState('');

  const allowed = character.jobClass === 'THAI_MARTIAL_ARTS';

  async function apply() {
    try {
      const res = await apiRequest('/api/characters/sakyant', {
        method: 'POST',
        body: JSON.stringify({ characterId: character.id, slot, yantId, inkTier }),
      });
      setMsg(res.message);
      thaiAudio.sfxKhongKuen();
      onRefresh();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
      <div className="pixel-panel w-full max-w-lg p-5 rounded space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-bold text-amber-300 text-base">อาศรมหลวงพ่อสักยันต์ (5 ช่อง)</h2>
            <p className="text-[11px] text-amber-100/70">กราบนมัสการหลวงพ่อเพื่อลงอักขระปลุกพลังของขึ้น</p>
          </div>
          <button onClick={onClose} className="text-xs px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded">ปิด</button>
        </div>

        {!allowed ? (
          <div className="p-4 bg-red-950 border border-red-500 rounded text-sm text-red-200">
            กฎเหล็กแห่งภพสุวรรณ: เฉพาะสาย <b>ศิลปะการป้องกันตัวไทย</b> เท่านั้นที่สามารถสักยันต์และรับบัฟของขึ้นได้
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((s) => {
                const existing = character.sakYants?.find((sy: any) => sy.slot === s);
                return (
                  <button
                    key={s}
                    onClick={() => setSlot(s)}
                    className={`p-2 border rounded text-xs ${slot === s ? 'border-amber-400 bg-amber-900/50' : 'border-zinc-600 bg-black/50'}`}
                  >
                    ช่อง {s}
                    <div className="text-[10px] text-amber-300">{existing ? SAK_YANTS[existing.yantId]?.nameTh : 'ว่าง'}</div>
                  </button>
                );
              })}
            </div>

            <select value={yantId} onChange={(e) => setYantId(e.target.value)} className="w-full p-2 bg-black/60 border border-amber-700 rounded">
              {Object.values(SAK_YANTS).map((y) => (
                <option key={y.id} value={y.id}>{y.nameTh} (ช่อง {y.allowedSlots.join(',')})</option>
              ))}
            </select>

            <select value={inkTier} onChange={(e) => setInkTier(Number(e.target.value) as 1 | 2 | 3 | 4)} className="w-full p-2 bg-black/60 border border-amber-700 rounded">
              {[1, 2, 3, 4].map((t) => (
                <option key={t} value={t}>{INK_TIERS[t as 1 | 2 | 3 | 4].nameTh} — {INK_TIERS[t as 1 | 2 | 3 | 4].goldCost} เหรียญ</option>
              ))}
            </select>

            <button onClick={apply} className="w-full py-2 bg-amber-600 text-black font-bold rounded">ลงเข็มสักยันต์</button>
          </div>
        )}
        {msg && <p className="text-xs text-amber-200">{msg}</p>}
      </div>
    </div>
  );
}

export function GachaSiamSiModal({ character, onClose, onRefresh }: { character: any; onClose: () => void; onRefresh: () => void }) {
  const [results, setResults] = useState<any[]>([]);
  const [pity, setPity] = useState<number>(character.gachaPityCount || 0);
  const [err, setErr] = useState('');

  async function pull(pulls: 1 | 10) {
    setErr('');
    thaiAudio.sfxSiamSiShake();
    try {
      const res = await apiRequest('/api/economy/gacha/pull', {
        method: 'POST',
        body: JSON.stringify({ characterId: character.id, pulls }),
      });
      setResults(res.results);
      setPity(res.gachaPityCount);
      onRefresh();
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
      <div className="pixel-panel w-full max-w-lg p-5 rounded space-y-4">
        <div className="flex justify-between">
          <h2 className="font-bold text-amber-400">กาชาเซียมซีเสี่ยงทาย (Soft Pity 65 / Hard Pity 80)</h2>
          <button onClick={onClose} className="text-xs px-2 py-1 bg-zinc-700 rounded">ปิด</button>
        </div>
        <div className="text-xs text-amber-200">สะสม Pity ปัจจุบัน: {pity} / 80</div>
        <div className="flex gap-3">
          <button onClick={() => pull(1)} className="flex-1 py-2 bg-amber-600 text-black font-bold rounded">เขย่า 1 ครั้ง (500)</button>
          <button onClick={() => pull(10)} className="flex-1 py-2 bg-orange-500 text-black font-bold rounded">เขย่า 10 ครั้ง (5,000)</button>
        </div>
        {err && <div className="text-xs text-red-400">{err}</div>}
        <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto">
          {results.map((r, i) => (
            <div key={i} className={`p-2 rounded border text-xs ${r.rarity === 5 ? 'border-yellow-400 bg-yellow-900/40' : r.rarity === 4 ? 'border-purple-400 bg-purple-900/30' : 'border-zinc-700 bg-black/40'}`}>
              {'★'.repeat(r.rarity)} {r.nameTh}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WorldMapModal({ character, onWarp, onClose }: { character: any; onWarp: (regionId: string) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-xl border-2 border-[#f5b841] bg-[#1f1333] p-5 space-y-4 shadow-2xl">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-bold text-amber-300 text-lg">แผนที่ 14 ดินแดนภพสุวรรณ</h2>
            <p className="text-xs text-amber-100/70">เดินสุดขอบซ้าย/ขวาเพื่อเปลี่ยนฉาก หรือกดวาร์ปไปยังสถานที่ที่ต้องการ</p>
          </div>
          <button onClick={onClose} className="text-xs px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg">ปิด</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
          {Object.values(REGIONS).map((reg) => {
            const locked = character.rankTier < reg.minRank;
            return (
              <button
                key={reg.id}
                disabled={locked}
                onClick={() => onWarp(reg.id)}
                className="relative overflow-hidden p-3.5 text-left rounded-xl border border-amber-500/40 bg-[#2a1a46] disabled:opacity-45 hover:border-amber-300 transition min-h-[76px]"
              >
                {reg.bgImage && (
                  <div
                    className="absolute inset-0 bg-cover bg-center opacity-45"
                    style={{ backgroundImage: `url('${reg.bgImage}')` }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-[#1f1333]/92 via-[#1f1333]/70 to-transparent" />
                <div className="relative z-10">
                  <div className="font-bold text-sm text-amber-100">{reg.nameTh}</div>
                  <div className="text-[11px] text-amber-100/75 truncate">{reg.subtitleTh}</div>
                  <div className="text-[10px] text-sky-200 mt-0.5">
                    {reg.isSafeTown ? 'เมืองปลอดภัย · ร้านค้า' : `Lv.${reg.recommendedLevel[0]}-${reg.recommendedLevel[1]}`} · ยศขั้น {reg.minRank}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="border-t border-amber-500/20 pt-2 text-[11px] text-amber-100/75 space-y-0.5">
          {STORY_ACTS.map((a) => (
            <div key={a.act}>• {a.title} (ยศ {a.minRank}+)</div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MinigameModal({ character, onClose, onRefresh }: { character: any; onClose: () => void; onRefresh: () => void }) {
  const [msg, setMsg] = useState('');
  const [gauge, setGauge] = useState(50);

  async function submit(type: 'FISHING' | 'MINING' | 'HERB_FARM' | 'SWORD_RHYTHM' | 'CHESS_BETTA') {
    try {
      const score = 100 - Math.abs(50 - gauge);
      const res = await apiRequest('/api/economy/minigame/complete', {
        method: 'POST',
        body: JSON.stringify({ characterId: character.id, type, score }),
      });
      setMsg(`สำเร็จ! คะแนน ${score} | ได้รับ ${res.goldReward} เหรียญ + วัตถุดิบ ${res.itemId}`);
      onRefresh();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
      <div className="pixel-panel w-full max-w-md p-5 rounded space-y-3">
        <div className="flex justify-between">
          <h2 className="font-bold text-amber-400">กิจกรรมวิถีไทย</h2>
          <button onClick={onClose} className="text-xs px-2 py-1 bg-zinc-700 rounded">ปิด</button>
        </div>
        <input type="range" min={0} max={100} value={gauge} onChange={(e) => setGauge(Number(e.target.value))} className="w-full" />
        <p className="text-[11px] text-amber-200">ปรับจังหวะใกล้ 50 ที่สุดเพื่อตีดาบ/ตกปลา Perfect!</p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button onClick={() => submit('FISHING')} className="p-2 bg-cyan-700 rounded">ตกปลาแม่น้ำ</button>
          <button onClick={() => submit('MINING')} className="p-2 bg-stone-600 rounded">ขุดแร่ศิลาแลง</button>
          <button onClick={() => submit('HERB_FARM')} className="p-2 bg-green-700 rounded">ปลูกว่านยา</button>
          <button onClick={() => submit('SWORD_RHYTHM')} className="p-2 bg-orange-700 rounded">ตีดาบตามจังหวะ</button>
          <button onClick={() => submit('CHESS_BETTA')} className="col-span-2 p-2 bg-purple-700 rounded">หมากรุกไทย / ปลากัด</button>
        </div>
        {msg && <p className="text-xs text-emerald-300">{msg}</p>}
      </div>
    </div>
  );
}
