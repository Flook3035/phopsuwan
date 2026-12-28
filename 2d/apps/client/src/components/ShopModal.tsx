import { useState } from 'react';
import { ITEMS } from '@phop-suwan/shared';
import { apiRequest } from '../lib/api';
import { thaiAudio } from '../game/ThaiChiptuneAudio';
import { ChibiPreviewCanvas } from './ChibiPreviewCanvas';
import { ItemIcon, rarityClasses } from './ItemIcon';

interface Props {
  character: any;
  onClose: () => void;
  onRefresh: () => void;
}

const SHOPKEEPER_LOOK = {
  skin: '#f5cfa8',
  hairStyle: 'twin_buns' as const,
  hairColor: '#3a2220',
  eyeStyle: 'happy' as const,
  eyeColor: '#f59e0b',
  mouthStyle: 'smile' as const,
  outfitStyle: 'thai_chut' as const,
  outfitColor: '#9f1239',
  accessory: 'dok_pin' as const,
  backItem: 'none' as const,
  blush: true,
};

export function ShopModal({ character, onClose, onRefresh }: Props) {
  const [filter, setFilter] = useState<'ALL' | 'CONSUMABLE' | 'MATERIAL' | 'WEAPON'>('ALL');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const shopItems = Object.values(ITEMS).filter((it) => it.buyPrice > 0);
  const filtered = shopItems.filter((it) => {
    if (filter === 'ALL') return true;
    if (filter === 'WEAPON') return it.type === 'WEAPON' || it.type === 'RELIC';
    return it.type === filter;
  });

  async function buy(itemId: string) {
    setMsg('');
    setErr('');
    setBuyingId(itemId);
    try {
      const res = await apiRequest('/api/economy/shop/buy', {
        method: 'POST',
        body: JSON.stringify({ characterId: character.id, itemId, quantity: 1 }),
      });
      setMsg(res.message);
      thaiAudio.sfxParry();
      onRefresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBuyingId(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl rounded-xl border-2 border-[#f5b841] bg-[#1f1333] overflow-hidden shadow-2xl text-amber-50">
        {/* Anime pixel-art shop interior header banner */}
        <div
          className="relative h-48 bg-cover bg-center flex items-end justify-between p-5"
          style={{ backgroundImage: `url('/assets/maps/shop_interior.jpg')` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#1f1333] via-[#1f1333]/35 to-transparent" />
          <div className="relative z-10 flex items-end gap-4">
            <div className="drop-shadow-[0_4px_12px_rgba(44,21,64,0.9)]">
              <ChibiPreviewCanvas appearance={SHOPKEEPER_LOOK} scale={3.5} pose="idle" />
            </div>
            <div className="pb-1">
              <h2 className="text-xl font-bold text-amber-300 drop-shadow">ร้านค้าสารพัดนึกภพสุวรรณ</h2>
              <p className="text-xs text-amber-100/90 drop-shadow">
                ยินดีต้อนรับค่ะ! เลือกซื้อยาสมุนไพร วัตถุดิบ และอาวุธอาคมได้เลย
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-col items-end gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1 rounded-lg bg-[#2c1540]/85 hover:bg-[#3d1e57] border border-amber-400/50 text-xs font-bold"
            >
              ปิดร้าน
            </button>
            <div className="px-3 py-1.5 rounded-lg bg-[#2c1540]/90 border border-amber-400/60 text-xs font-bold text-amber-300 tabular-nums">
              เหรียญของคุณ: {Number(character.gold).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-2 px-5 py-3 bg-[#281842] border-b border-amber-500/20">
          {([
            { id: 'ALL', label: 'ทั้งหมด' },
            { id: 'CONSUMABLE', label: 'ยาและน้ำอบ' },
            { id: 'MATERIAL', label: 'วัตถุดิบ' },
            { id: 'WEAPON', label: 'อาวุธและเครื่องราง' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === tab.id ? 'bg-amber-400 text-[#2c1540] font-bold' : 'bg-white/10 text-amber-100 hover:bg-white/20'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Items grid */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto">
          {filtered.map((item) => {
            const cantAfford = Number(character.gold) < item.buyPrice;
            const rar = rarityClasses(item.tier);
            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border ${rar.border} ${rar.bg} flex flex-col justify-between gap-2.5`}
              >
                <div className="flex gap-2.5 items-start">
                  <ItemIcon itemId={item.id} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className={`font-bold text-xs ${rar.text}`}>{item.nameTh}</div>
                    {item.descriptionTh && (
                      <div className="text-[10px] text-amber-100/70 mt-0.5 line-clamp-2">{item.descriptionTh}</div>
                    )}
                    {item.bonusStats && (
                      <div className="mt-1 text-[10px] text-emerald-300">
                        {Object.entries(item.bonusStats)
                          .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-xs font-bold text-amber-300 tabular-nums">
                    {item.buyPrice.toLocaleString()} เหรียญ
                  </span>
                  <button
                    disabled={cantAfford || buyingId === item.id}
                    onClick={() => buy(item.id)}
                    className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-600 disabled:text-zinc-300 text-[#2c1540] font-bold text-xs transition"
                  >
                    {buyingId === item.id ? 'กำลังซื้อ...' : cantAfford ? 'เหรียญไม่พอ' : 'ซื้อเลย'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {(msg || err) && (
          <div
            className={`mx-5 mb-4 px-3 py-2 rounded-lg text-xs border ${
              msg
                ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                : 'bg-red-950/90 border-red-400 text-red-200'
            }`}
          >
            {msg || err}
          </div>
        )}
      </div>
    </div>
  );
}
