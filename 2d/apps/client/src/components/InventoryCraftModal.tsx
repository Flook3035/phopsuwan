import { useState } from 'react';
import { ITEMS, WEAPON_COMBAT_SPECS } from '@phop-suwan/shared';
import { apiRequest } from '../lib/api';
import { thaiAudio } from '../game/ThaiChiptuneAudio';
import { ItemIcon, rarityClasses } from './ItemIcon';

interface Props {
  character: any;
  onClose: () => void;
  onRefresh: () => void;
  onEquippedChange?: () => void;
}

export function InventoryCraftModal({ character, onClose, onRefresh, onEquippedChange }: Props) {
  const [tab, setTab] = useState<'ALL' | 'WEAPON' | 'CONSUMABLE' | 'MATERIAL' | 'CRAFT'>('ALL');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const inventory: any[] = character.inventory || [];
  const equipped = inventory.find((r) => r.isEquipped && ITEMS[r.itemId]?.weaponKind);
  const equippedCfg = equipped ? ITEMS[equipped.itemId] : undefined;

  const qtyOf = (itemId: string) =>
    inventory.filter((r) => r.itemId === itemId).reduce((acc, r) => acc + (r.quantity || 0), 0);

  const filteredInv = inventory.filter((row) => {
    const cfg = ITEMS[row.itemId];
    if (!cfg) return false;
    if (tab === 'ALL') return true;
    if (tab === 'WEAPON') return cfg.type === 'WEAPON' || cfg.type === 'RELIC' || cfg.type === 'PET';
    return cfg.type === tab;
  });

  const craftableItems = Object.values(ITEMS).filter((it) => it.recipe && it.recipe.length > 0);

  async function doAction(id: string, fn: () => Promise<any>) {
    setMsg('');
    setErr('');
    setBusyId(id);
    try {
      const res = await fn();
      setMsg(res.message || 'สำเร็จ');
      thaiAudio.sfxParry();
      onRefresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl rounded-xl border-2 border-[#f5b841] bg-[#1f1333] overflow-hidden shadow-2xl text-amber-50 flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#2c1948] border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-amber-300">กระเป๋าเก็บของ & โรงคราฟต์อาคม</h2>
            <p className="text-xs text-amber-100/70">
              สวมใส่อาวุธเพื่อเปลี่ยนโมเดลและท่าโจมตี · เก็บของดรอปจากมอนสเตอร์เพื่อตีอาวุธระดับสูง
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-black/40 border border-amber-400/50 text-xs font-bold text-amber-300 tabular-nums">
              {Number(character.gold).toLocaleString()} เหรียญ
            </div>
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold">
              ปิด
            </button>
          </div>
        </div>

        {/* Equipped weapon strip */}
        <div className="px-5 py-2.5 bg-[#26163f] border-b border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            {equippedCfg ? (
              <>
                <ItemIcon itemId={equippedCfg.id} size={26} />
                <div>
                  <span className="text-amber-200/70">กำลังถือ: </span>
                  <span className="font-bold text-amber-300">{equippedCfg.nameTh}</span>
                  {equippedCfg.bonusStats && (
                    <span className="ml-2 text-[11px] text-emerald-300">
                      {Object.entries(equippedCfg.bonusStats)
                        .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                        .join(' · ')}
                    </span>
                  )}
                  {equippedCfg.weaponKind && WEAPON_COMBAT_SPECS[equippedCfg.weaponKind] && (
                    <span className="block text-[10px] text-sky-200/80">
                      ชนิด: {WEAPON_COMBAT_SPECS[equippedCfg.weaponKind].labelTh} · ระยะ {WEAPON_COMBAT_SPECS[equippedCfg.weaponKind].rangePx}px · เร็ว {(1000 / WEAPON_COMBAT_SPECS[equippedCfg.weaponKind].cooldownMs).toFixed(1)}/วิ · แรง {Math.round(WEAPON_COMBAT_SPECS[equippedCfg.weaponKind].dmgMultiplier * 100)}% · สูงสุด {WEAPON_COMBAT_SPECS[equippedCfg.weaponKind].maxTargets} เป้า
                    </span>
                  )}
                </div>
              </>
            ) : (
              <span className="text-amber-100/65">ยังไม่ได้สวมใส่อาวุธ (ใช้หมัดคาดเชือกเริ่มต้น)</span>
            )}
          </div>
          <span className="text-amber-200/65">ช่องกระเป๋า: {inventory.length} ชิ้น</span>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 py-3 bg-[#24153b] border-b border-amber-500/20">
          {([
            { id: 'ALL', label: 'ทั้งหมด' },
            { id: 'WEAPON', label: 'อาวุธ/เครื่องราง' },
            { id: 'CONSUMABLE', label: 'ยาและน้ำอบ' },
            { id: 'MATERIAL', label: 'วัตถุดิบดรอป' },
            { id: 'CRAFT', label: 'โรงคราฟต์อาคม' },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                tab === t.id
                  ? t.id === 'CRAFT'
                    ? 'bg-orange-400 text-[#2c1540]'
                    : 'bg-amber-400 text-[#2c1540]'
                  : 'bg-white/10 text-amber-100 hover:bg-white/20'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1">
          {tab !== 'CRAFT' ? (
            filteredInv.length === 0 ? (
              <div className="py-12 text-center text-sm text-amber-100/60">
                ไม่มีไอเทมในหมวดนี้ — ออกไปล่ามอนสเตอร์เพื่อเก็บของดรอปหรือแวะร้านค้าได้เลย!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredInv.map((row) => {
                  const cfg = ITEMS[row.itemId];
                  if (!cfg) return null;
                  const rar = rarityClasses(cfg.tier);
                  return (
                    <div
                      key={row.id}
                      className={`p-3 rounded-xl border ${rar.border} ${rar.bg} flex flex-col justify-between gap-2.5`}
                    >
                      <div className="flex gap-2.5 items-start">
                        <ItemIcon itemId={cfg.id} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <div className={`font-bold text-xs truncate ${rar.text}`}>{cfg.nameTh}</div>
                            <span className="text-[11px] font-bold text-amber-200 shrink-0">x{row.quantity}</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${rar.badge}`}>{rar.label}</span>
                            {row.isEquipped && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/25 text-emerald-300">
                                ถืออยู่
                              </span>
                            )}
                          </div>
                          {cfg.descriptionTh && (
                            <div className="text-[10px] text-amber-100/70 mt-1 line-clamp-2">{cfg.descriptionTh}</div>
                          )}
                          {cfg.bonusStats && (
                            <div className="text-[10px] text-emerald-300 mt-1">
                              {Object.entries(cfg.bonusStats)
                                .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                                .join(' · ')}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-1.5">
                        {(cfg.type === 'WEAPON' || cfg.type === 'RELIC') && !row.isEquipped && (
                          <button
                            disabled={busyId === row.id}
                            onClick={() =>
                              doAction(row.id, async () => {
                                const res = await apiRequest('/api/economy/inventory/equip', {
                                  method: 'POST',
                                  body: JSON.stringify({ characterId: character.id, inventoryId: row.id }),
                                });
                                onEquippedChange?.();
                                return res;
                              })
                            }
                            className="flex-1 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-[#2c1540] font-bold text-xs"
                          >
                            สวมใส่
                          </button>
                        )}
                        {cfg.type === 'CONSUMABLE' && (
                          <button
                            disabled={busyId === row.id}
                            onClick={() =>
                              doAction(row.id, () =>
                                apiRequest('/api/economy/inventory/use', {
                                  method: 'POST',
                                  body: JSON.stringify({ characterId: character.id, inventoryId: row.id }),
                                })
                              )
                            }
                            className="flex-1 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#10291a] font-bold text-xs"
                          >
                            ใช้งาน
                          </button>
                        )}
                        {!row.isEquipped && cfg.sellPrice > 0 && (
                          <button
                            disabled={busyId === row.id}
                            onClick={() =>
                              doAction(row.id, () =>
                                apiRequest('/api/economy/inventory/sell', {
                                  method: 'POST',
                                  body: JSON.stringify({ characterId: character.id, inventoryId: row.id, quantity: 1 }),
                                })
                              )
                            }
                            className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-rose-600/70 text-[11px] font-medium"
                          >
                            ขาย ({cfg.sellPrice})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {craftableItems.map((item) => {
                const rar = rarityClasses(item.tier);
                const canCraft = (item.recipe || []).every((ing) => qtyOf(ing.itemId) >= ing.quantity);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border ${canCraft ? 'border-emerald-400' : rar.border} ${rar.bg} flex flex-col justify-between gap-3`}
                  >
                    <div className="flex gap-3 items-start">
                      <ItemIcon itemId={item.id} size={36} />
                      <div className="flex-1 min-w-0">
                        <div className={`font-bold text-sm ${rar.text}`}>{item.nameTh}</div>
                        <div className="text-[11px] text-amber-100/75 mt-0.5">{item.descriptionTh}</div>
                        {item.bonusStats && (
                          <div className="text-[11px] text-emerald-300 mt-1">
                            {Object.entries(item.bonusStats)
                              .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                              .join(' · ')}
                          </div>
                        )}
                        <div className="mt-2 space-y-1">
                          {(item.recipe || []).map((ing) => {
                            const have = qtyOf(ing.itemId);
                            const ok = have >= ing.quantity;
                            return (
                              <div key={ing.itemId} className="flex items-center justify-between text-[11px]">
                                <span className="text-amber-100/85">• {ITEMS[ing.itemId]?.nameTh || ing.itemId}</span>
                                <span className={`font-bold tabular-nums ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                                  {have} / {ing.quantity}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <button
                      disabled={!canCraft || busyId === item.id}
                      onClick={() =>
                        doAction(item.id, () =>
                          apiRequest('/api/economy/craft', {
                            method: 'POST',
                            body: JSON.stringify({ characterId: character.id, targetItemId: item.id }),
                          })
                        )
                      }
                      className="w-full py-2 rounded-lg font-bold text-xs transition bg-amber-400 hover:bg-amber-300 text-[#2c1540] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {busyId === item.id ? 'กำลังหลอม...' : canCraft ? 'หลอมสร้างไอเทมนี้' : 'วัตถุดิบยังไม่พอ'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {(msg || err) && (
          <div className={`px-5 py-2.5 text-xs font-medium border-t ${err ? 'bg-rose-950/90 border-rose-500 text-rose-200' : 'bg-emerald-950/90 border-emerald-500 text-emerald-200'}`}>
            {err || msg}
          </div>
        )}
      </div>
    </div>
  );
}
