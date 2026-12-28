import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import {
  CLASS_SKILLS,
  ITEMS,
  JOB_CLASSES,
  REGIONS,
  type CharacterAppearance,
  type JobClassId,
  type MapNpcConfig,
} from '@phop-suwan/shared';
import { PhopSuwanScene } from '../game/PhopSuwanScene';
import { thaiAudio } from '../game/ThaiChiptuneAudio';
import { apiRequest } from '../lib/api';
import { getGameSocket } from '../lib/socket';
import { normalizeAppearance } from '../game/ChibiSpriteRenderer';
import { CharacterCreatorModal } from './CharacterCreatorModal';
import { ChibiPreviewCanvas } from './ChibiPreviewCanvas';
import { GachaSiamSiModal, MinigameModal, SakYantModal, WorldMapModal } from './GameHudModals';
import { InventoryCraftModal } from './InventoryCraftModal';
import { ItemIcon, rarityClasses } from './ItemIcon';
import { ShopModal } from './ShopModal';
import { StatsModal } from './StatsModal';

interface Props {
  character: any;
  roomId: string;
  regionId: string;
  roomName: string;
  initialSpawnX?: number;
  userRole?: string;
  onOpenAdmin?: () => void;
  onExitLobby: () => void;
  onSwitchRegion: (next: { character: any; roomId: string; regionId: string; roomName: string; spawnX: number }) => void;
  onForcedDisconnect: (reason: string) => void;
}

export function GameView({
  character: initialChar,
  regionId,
  roomName,
  initialSpawnX,
  userRole,
  onOpenAdmin,
  onExitLobby,
  onSwitchRegion,
  onForcedDisconnect,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<PhopSuwanScene | null>(null);
  const [character, setCharacter] = useState(initialChar);
  const [selfSnap, setSelfSnap] = useState<any>(null);
  const [activeBoss, setActiveBoss] = useState<any>(null);
  const [chatMsgs, setChatMsgs] = useState<any[]>([]);
  const [lootToasts, setLootToasts] = useState<Array<{ id: number; text: string; tier: number }>>([]);
  const [chatText, setChatText] = useState('');
  const [broadcast, setBroadcast] = useState<string>('');
  const [muted, setMuted] = useState<boolean>(thaiAudio.muted);
  const [cooldowns, setCooldowns] = useState<Record<string, { readyAt: number; totalMs: number }>>({});
  const [nowTick, setNowTick] = useState(Date.now());
  const [activeModal, setActiveModal] = useState<
    null | 'shop' | 'bag' | 'stats' | 'wardrobe' | 'sakyant' | 'gacha' | 'map' | 'mini' | 'spells'
  >(null);

  const [fadeState, setFadeState] = useState<{
    active: boolean;
    title: string;
    subtitle: string;
  }>({ active: true, title: REGIONS[regionId]?.nameTh || roomName, subtitle: REGIONS[regionId]?.subtitleTh || '' });

  const skills = Object.values(CLASS_SKILLS).filter((s) => s.jobClass === character.jobClass);
  const currentRegion = REGIONS[regionId];

  const [spellSlots, setSpellSlots] = useState<string[]>(() => {
    const defaults = skills.slice(0, 4).map((s) => s.id);
    try {
      const saved = localStorage.getItem(`ps_slots_${initialChar.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.slice(0, 4).map((id) => (id && CLASS_SKILLS[id]?.jobClass === initialChar.jobClass ? id : ''));
          if (valid.some(Boolean)) return [...valid, ...Array(Math.max(0, 4 - valid.length)).fill('')].slice(0, 4);
        }
      }
    } catch {
      // ignore storage errors
    }
    return [...defaults, ...Array(Math.max(0, 4 - defaults.length)).fill('')].slice(0, 4);
  });
  const [editingSlotIdx, setEditingSlotIdx] = useState<number>(0);

  useEffect(() => {
    sceneRef.current?.setSpellSlots(spellSlots);
    try {
      localStorage.setItem(`ps_slots_${character.id}`, JSON.stringify(spellSlots));
    } catch {
      // ignore storage errors
    }
  }, [spellSlots, character.id]);

  const liveLevel = selfSnap?.level ?? character.level ?? 1;
  const liveExp = selfSnap?.exp ?? Number(character.exp || 0);
  const liveExpNeeded = selfSnap?.expNeeded ?? liveLevel * 120;
  const expPct = Math.min(100, Math.round((liveExp / Math.max(1, liveExpNeeded)) * 100));
  const liveHp = selfSnap?.hp ?? 220;
  const liveMaxHp = selfSnap?.maxHp ?? 220;
  const hpPct = Math.max(0, Math.min(100, (liveHp / Math.max(1, liveMaxHp)) * 100));
  const liveMp = selfSnap?.mp ?? 100;
  const liveMaxMp = selfSnap?.maxMp ?? 100;
  const mpPct = Math.max(0, Math.min(100, (liveMp / Math.max(1, liveMaxMp)) * 100));
  const liveGold = selfSnap?.gold ?? Number(character.gold || 0);
  const liveStatPoints = selfSnap?.statPoints ?? character.statPoints ?? 0;
  const eqId = selfSnap?.equippedWeaponId || character.inventory?.find((r: any) => r.isEquipped && ITEMS[r.itemId]?.weaponKind)?.itemId;
  const eqCfg = eqId ? ITEMS[eqId] : null;

  const hpPotionRow = (character.inventory || []).find((r: any) => ITEMS[r.itemId]?.healHp && r.quantity > 0);
  const mpPotionRow = (character.inventory || []).find((r: any) => ITEMS[r.itemId]?.healMp && r.quantity > 0);

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 80);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === 'b') setActiveModal((m) => (m === 'bag' ? null : 'bag'));
      else if (k === 'c') setActiveModal((m) => (m === 'stats' ? null : 'stats'));
      else if (k === 'm') setActiveModal((m) => (m === 'map' ? null : 'map'));
      else if (k === 'escape') setActiveModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  async function refreshChar() {
    try {
      const res = await apiRequest('/api/characters');
      const latest = res.characters.find((c: any) => c.id === character.id);
      if (latest) setCharacter(latest);
    } catch {
      // ignore transient error
    }
  }

  async function quickUsePotion(row: any) {
    if (!row) return;
    try {
      const res = await apiRequest('/api/economy/inventory/use', {
        method: 'POST',
        body: JSON.stringify({ characterId: character.id, inventoryId: row.id }),
      });
      thaiAudio.sfxParry();
      pushToast(res.message, 2);
      void refreshChar();
    } catch (e) {
      pushToast((e as Error).message, 1);
    }
  }

  function pushToast(text: string, tier: number) {
    const id = Date.now() + Math.random();
    setLootToasts((prev) => [...prev.slice(-3), { id, text, tier }]);
    setTimeout(() => {
      setLootToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }

  function performMapTransition(targetRegionId: string, spawnSide?: 'left' | 'right') {
    const dest = REGIONS[targetRegionId];
    if (!dest) return;
    if (character.rankTier < dest.minRank) {
      setChatMsgs((prev) => [
        ...prev.slice(-24),
        { sender: 'ระบบ', message: `ทางไป${dest.nameTh} ถูกล็อกไว้ (ต้องมียศขั้น ${dest.minRank})` },
      ]);
      return;
    }

    setFadeState({ active: true, title: dest.nameTh, subtitle: dest.subtitleTh });

    setTimeout(() => {
      const sock = getGameSocket();
      if (!sock || !sock.connected) {
        setFadeState((f) => ({ ...f, active: false }));
        setChatMsgs((prev) => [...prev.slice(-24), { sender: 'ระบบ', message: 'การเชื่อมต่อขัดข้องชั่วคราว กรุณาลองเดินข้ามแมพอีกครั้ง' }]);
        return;
      }
      let done = false;
      const safety = setTimeout(() => {
        if (!done) {
          done = true;
          setFadeState((f) => ({ ...f, active: false }));
          setChatMsgs((prev) => [...prev.slice(-24), { sender: 'ระบบ', message: 'ย้ายแมพช้ากว่าปกติ กรุณาลองอีกครั้ง' }]);
        }
      }, 6000);

      sock.emit(
        'room:join',
        { characterId: character.id, regionId: targetRegionId, spawnSide },
        (res: any) => {
          if (done) return;
          done = true;
          clearTimeout(safety);
          if (!res?.ok) {
            setFadeState((f) => ({ ...f, active: false }));
            setChatMsgs((prev) => [...prev.slice(-24), { sender: 'ระบบ', message: res?.error || 'ย้ายแมพไม่สำเร็จ' }]);
            return;
          }
          onSwitchRegion({
            character: { ...character, regionId: res.regionId, posX: res.spawnX || 320 },
            roomId: res.roomId,
            regionId: res.regionId,
            roomName: res.roomName,
            spawnX: res.spawnX || 320,
          });
        }
      );
    }, 320);
  }

  function handleNpcInteract(npc: MapNpcConfig) {
    if (npc.role === 'SHOP') setActiveModal('shop');
    else if (npc.role === 'SAKYANT') setActiveModal('sakyant');
    else if (npc.role === 'SIAMSI') setActiveModal('gacha');
  }

  useEffect(() => {
    if (!containerRef.current) return;

    setFadeState({ active: true, title: REGIONS[regionId]?.nameTh || roomName, subtitle: REGIONS[regionId]?.subtitleTh || '' });
    const fadeTimer = setTimeout(() => {
      setFadeState((f) => ({ ...f, active: false }));
    }, 450);

    const initData = {
      regionId,
      characterId: character.id,
      jobClass: character.jobClass as JobClassId,
      name: character.name,
      appearance: normalizeAppearance(character.appearance, character.jobClass as JobClassId),
      initialX: initialSpawnX || character.posX || 320,
      spellSlots,
      onHudUpdate: (snap: any) => {
        const sockId = getGameSocket()?.id;
        const me = snap.players.find((p: any) => p.socketId === sockId);
        if (me) setSelfSnap(me);
        const boss = (snap.mobs || []).find((m: any) => m.isBoss || m.isWorldBoss);
        setActiveBoss(boss || null);
      },
      onEdgeTransition: (targetRegionId: string, spawnSide: 'left' | 'right') => {
        performMapTransition(targetRegionId, spawnSide);
      },
      onNpcInteract: (npc: MapNpcConfig) => {
        handleNpcInteract(npc);
      },
      onLootPicked: (loot: { itemId: string; nameTh: string; tier: number }) => {
        pushToast(`ได้รับ ${loot.nameTh} x1`, loot.tier);
        void refreshChar();
      },
      onSkillCast: (skillId: string, cooldownMs: number) => {
        setCooldowns((prev) => ({
          ...prev,
          [skillId]: { readyAt: Date.now() + cooldownMs, totalMs: Math.max(100, cooldownMs) },
        }));
      },
    };

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 1280,
      height: 580,
      pixelArt: true,
      roundPixels: true,
      backgroundColor: '#1f1333',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [],
      callbacks: {
        postBoot: (g) => {
          const added = g.scene.add('PhopSuwanScene', PhopSuwanScene, true, initData);
          if (added) sceneRef.current = added as PhopSuwanScene;
        },
      },
    });

    const sock = getGameSocket();
    const onChat = (msg: any) => setChatMsgs((prev) => [...prev.slice(-24), msg]);
    const onBroadcast = (b: any) => setBroadcast(b.message);
    const onNotice = (n: any) => {
      setChatMsgs((prev) => [...prev.slice(-24), { sender: 'ระบบ', message: n.message }]);
      if (typeof n.message === 'string' && n.message.includes('เลเวลอัป')) {
        pushToast('เลเวลอัป! ได้รับแต้มสเตตัส +4', 4);
        void refreshChar();
      }
    };
    const onKicked = (p: any) => onForcedDisconnect(`ถูกเตะออกจากเซิร์ฟเวอร์: ${p.reason}`);
    const onBanned = (p: any) => onForcedDisconnect(`บัญชีถูกระงับ: ${p.reason}`);

    if (sock) {
      sock.on('chat:message', onChat);
      sock.on('system:broadcast', onBroadcast);
      sock.on('system:notice', onNotice);
      sock.on('account:kicked', onKicked);
      sock.on('account:banned', onBanned);
    }

    return () => {
      clearTimeout(fadeTimer);
      if (sock) {
        sock.off('chat:message', onChat);
        sock.off('system:broadcast', onBroadcast);
        sock.off('system:notice', onNotice);
        sock.off('account:kicked', onKicked);
        sock.off('account:banned', onBanned);
      }
      sceneRef.current = null;
      thaiAudio.stopBgm();
      game.destroy(true);
    };
  }, [regionId]);

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatText.trim()) return;
    getGameSocket()?.emit('chat:send', { channel: 'ROOM', message: chatText });
    setChatText('');
  }

  const formatCd = (ms: number) => (ms >= 1000 ? (ms / 1000).toFixed(1) : (ms / 1000).toFixed(1));
  const atkCd = cooldowns.__basic_attack;
  const atkRemain = atkCd ? Math.max(0, atkCd.readyAt - nowTick) : 0;
  const atkPct = atkCd && atkRemain > 0 ? Math.min(100, (atkRemain / atkCd.totalMs) * 100) : 0;
  const parryCd = cooldowns.__parry;
  const parryRemain = parryCd ? Math.max(0, parryCd.readyAt - nowTick) : 0;
  const parryPct = parryCd && parryRemain > 0 ? Math.min(100, (parryRemain / parryCd.totalMs) * 100) : 0;

  return (
    <div className="relative h-screen w-screen bg-[#1f1333] overflow-hidden flex flex-col">
      {broadcast && (
        <div className="bg-rose-900/95 border-b border-amber-300 text-amber-100 text-xs py-1 overflow-hidden whitespace-nowrap z-30">
          <span className="inline-block animate-marquee font-bold">ประกาศ: {broadcast}</span>
        </div>
      )}

      {/* Upgraded Thai-Fantasy Top HUD Bar */}
      <div className="flex flex-wrap justify-between items-center gap-2 px-3 py-1.5 bg-[#231438]/96 border-b-2 border-[#f5b841]/75 text-xs z-20">
        {/* Left: Portrait + Level + HP/MP/EXP bars */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0 w-12 h-12 rounded-xl border-2 border-amber-400 bg-[#321b52] overflow-hidden flex items-end justify-center shadow-inner">
            <ChibiPreviewCanvas
              appearance={normalizeAppearance(character.appearance, character.jobClass as JobClassId)}
              scale={1.45}
              pose="idle"
            />
            <span className="absolute -bottom-0.5 -right-0.5 px-1.5 py-0.2 rounded-tl-md bg-amber-400 text-[#2c1540] font-extrabold text-[10px] leading-tight">
              Lv.{liveLevel}
            </span>
          </div>

          <div className="flex flex-col gap-1 min-w-[210px]">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-bold text-amber-300 text-sm">{character.name}</span>
              <span className="text-[10px] text-amber-100/70">{JOB_CLASSES[character.jobClass as JobClassId]?.nameTh}</span>
              <span className="text-[11px] font-bold text-amber-300 tabular-nums ml-auto">
                {Number(liveGold).toLocaleString()} เหรียญ
              </span>
            </div>

            {/* HP bar with numeric readout */}
            <div className="relative h-3.5 w-full rounded-md bg-black/60 border border-rose-400/70 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-amber-200/60 transition-all duration-300"
                style={{ width: `${hpPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-600 via-rose-500 to-pink-400 transition-all duration-150"
                style={{ width: `${hpPct}%` }}
              />
              <span className="relative z-10 block text-center text-[9px] font-bold text-white drop-shadow leading-[13px] tabular-nums">
                HP {Math.round(liveHp)} / {Math.round(liveMaxHp)}
              </span>
            </div>

            {/* MP & EXP side-by-side */}
            <div className="grid grid-cols-2 gap-1.5">
              <div className="relative h-3 rounded-md bg-black/60 border border-sky-400/70 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-150"
                  style={{ width: `${mpPct}%` }}
                />
                <span className="relative z-10 block text-center text-[8.5px] font-bold text-white drop-shadow leading-[11px] tabular-nums">
                  MP {Math.round(liveMp)}/{Math.round(liveMaxMp)}
                </span>
              </div>
              <div className="relative h-3 rounded-md bg-black/60 border border-amber-400/70 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
                  style={{ width: `${expPct}%` }}
                />
                <span className="relative z-10 block text-center text-[8.5px] font-bold text-[#2c1540] leading-[11px] tabular-nums">
                  EXP {expPct}%
                </span>
              </div>
            </div>
          </div>

          {/* Current Location, Weapon & NPC Hint Chip */}
          <div className="hidden lg:flex flex-col gap-0.5 pl-2 border-l border-amber-500/30 max-w-[230px]">
            <span className="text-sky-200 font-bold text-xs truncate">{currentRegion?.nameTh || roomName}</span>
            <span className="text-[10px] text-amber-200/80 flex items-center gap-1 truncate">
              อาวุธ: <b className="text-amber-300">{eqCfg?.nameTh || 'เชือกคาดมือ'}</b>
            </span>
            <span className="text-[9.5px] text-emerald-200/85 truncate">
              {currentRegion?.npcs && currentRegion.npcs.length > 0
                ? `NPC [E]: ${currentRegion.npcs.map((n) => (n.role === 'SAKYANT' ? 'พระสักยันต์' : n.role === 'SHOP' ? 'ร้านค้า' : 'เซียมซี')).join(' · ')}`
                : 'เดินเข้าเมืองเพื่อพบพระ/ร้านค้า'}
            </span>
          </div>
        </div>

        {/* Right: Quick Action Buttons (Shop / Sak Yant / Siam-Si moved to world NPCs) */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <button
            onClick={() => {
              void refreshChar();
              setActiveModal('bag');
            }}
            className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 rounded-md font-bold text-[#2c1540] whitespace-nowrap"
          >
            กระเป๋า [B]
          </button>
          <button
            onClick={() => {
              void refreshChar();
              setActiveModal('stats');
            }}
            className="relative px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 rounded-md font-bold text-white whitespace-nowrap"
          >
            สตัท [C]
            {liveStatPoints > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 rounded-full bg-yellow-300 text-[#2c1540] font-extrabold text-[9px] animate-bounce">
                +{liveStatPoints}
              </span>
            )}
          </button>
          <button onClick={() => setActiveModal('wardrobe')} className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 rounded-md font-bold text-white whitespace-nowrap">แต่งตัว</button>
          <button onClick={() => setActiveModal('map')} className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-md font-bold text-white whitespace-nowrap">แผนที่ [M]</button>
          <button onClick={() => setActiveModal('mini')} className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-md font-bold text-white whitespace-nowrap">กิจกรรม</button>
          {userRole && userRole !== 'USER' && onOpenAdmin && (
            <button onClick={onOpenAdmin} className="px-2.5 py-1.5 bg-amber-300 hover:bg-amber-200 rounded-md font-extrabold text-[#2c1540] whitespace-nowrap">
              แอดมิน
            </button>
          )}
          <button
            onClick={() => {
              const next = !muted;
              thaiAudio.muted = next;
              setMuted(next);
              if (next) thaiAudio.stopBgm();
              else thaiAudio.startBgm();
            }}
            className="px-2 py-1.5 bg-white/10 hover:bg-white/20 rounded-md whitespace-nowrap"
          >
            {muted ? 'ปิดเสียง' : 'เปิดเสียง'}
          </button>
          <button onClick={onExitLobby} className="px-2 py-1.5 bg-rose-700 hover:bg-rose-600 rounded-md font-bold whitespace-nowrap">ออก</button>
        </div>
      </div>

      {/* Main Game Viewport */}
      <div className="relative flex-1 flex items-center justify-center bg-[#180f28] overflow-hidden">
        <div ref={containerRef} className="w-full h-full flex items-center justify-center" />

        {/* Dramatic Boss HP Bar */}
        {activeBoss && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-[90%] max-w-xl z-30">
            <div className="rounded-xl border-2 border-amber-400 bg-[#1f1333]/92 px-4 py-2 shadow-2xl">
              <div className="flex justify-between items-center text-xs mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-amber-300">{activeBoss.nameTh}</span>
                  {activeBoss.phase === 2 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-600 text-[10px] font-black text-amber-100 animate-pulse">
                      เฟส 2 · คลั่ง
                    </span>
                  )}
                </div>
                <span className="font-bold text-rose-200 tabular-nums">
                  {activeBoss.hp.toLocaleString()} / {activeBoss.maxHp.toLocaleString()}
                </span>
              </div>
              <div className="h-3.5 rounded-md bg-black/70 overflow-hidden border border-rose-500/70">
                <div
                  className={`h-full transition-all duration-150 ${
                    activeBoss.phase === 2
                      ? 'bg-gradient-to-r from-fuchsia-700 via-rose-500 to-amber-300'
                      : 'bg-gradient-to-r from-red-700 via-orange-500 to-amber-300'
                  }`}
                  style={{ width: `${Math.max(0, (activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Loot & Level-up Toast Feed */}
        {lootToasts.length > 0 && (
          <div className="pointer-events-none absolute top-3 right-3 z-30 space-y-1.5 max-w-xs">
            {lootToasts.map((t) => {
              const rar = rarityClasses(t.tier);
              return (
                <div
                  key={t.id}
                  className={`px-3 py-1.5 rounded-lg border ${rar.border} bg-[#1f1333]/92 text-xs font-bold ${rar.text} shadow-lg`}
                >
                  {t.text}
                </div>
              );
            })}
          </div>
        )}

        {/* Classic Black Fade Scene Transition Overlay */}
        <div
          className={`pointer-events-none absolute inset-0 bg-black flex flex-col items-center justify-center transition-opacity duration-500 z-40 ${
            fadeState.active ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="text-center px-6 space-y-2">
            <div className="text-3xl font-bold text-amber-300 tracking-wide">{fadeState.title}</div>
            {fadeState.subtitle && <div className="text-sm text-amber-100/75">{fadeState.subtitle}</div>}
          </div>
        </div>
      </div>

      {/* Bottom Chat, Quick Potions & Cooldown Skill Hotbar */}
      <div className="grid grid-cols-12 gap-3 px-3 py-2 bg-[#231438]/96 border-t-2 border-[#f5b841]/75 z-20">
        <div className="col-span-12 md:col-span-4 flex flex-col h-20">
          <div className="flex-1 overflow-y-auto text-[11px] space-y-0.5 text-amber-100 pr-1">
            {chatMsgs.map((m, i) => (
              <div key={i}>
                <span className="text-amber-300 font-bold">[{m.sender}]</span> {m.message}
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="flex gap-1.5 mt-1">
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="พิมพ์แชท... (เดินสุดซ้าย/ขวาเปลี่ยนแมพ)"
              className="flex-1 px-2.5 py-1 bg-black/40 border border-amber-500/40 rounded-md text-xs text-white focus:outline-none focus:border-amber-300"
            />
            <button className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-[#2c1540] text-xs font-bold rounded-md">ส่ง</button>
          </form>
        </div>

        <div className="col-span-12 md:col-span-8 flex items-center justify-end gap-2 flex-wrap">
          {/* Quick HP / MP Potions */}
          <div className="flex flex-col gap-1 mr-1">
            <button
              disabled={!hpPotionRow}
              onClick={() => quickUsePotion(hpPotionRow)}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/90 border border-rose-400/70 disabled:opacity-35 hover:bg-rose-900 text-[10px] font-bold text-rose-100"
            >
              <ItemIcon itemId={hpPotionRow?.itemId || 'potion_hp_sm'} size={14} />
              <span className="tabular-nums">{hpPotionRow?.quantity || 0}</span>
            </button>
            <button
              disabled={!mpPotionRow}
              onClick={() => quickUsePotion(mpPotionRow)}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-sky-950/90 border border-sky-400/70 disabled:opacity-35 hover:bg-sky-900 text-[10px] font-bold text-sky-100"
            >
              <ItemIcon itemId={mpPotionRow?.itemId || 'potion_mp_sm'} size={14} />
              <span className="tabular-nums">{mpPotionRow?.quantity || 0}</span>
            </button>
          </div>

          {/* Primary Combat Controls: ตี [J] + กัน [K] */}
          <button
            onClick={() => sceneRef.current?.triggerBasicAttack()}
            className="relative overflow-hidden w-16 h-14 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 border-2 border-yellow-100 shadow-lg flex flex-col items-center justify-center text-[#2c1540] select-none"
          >
            <span className="text-[10px] font-extrabold opacity-80 leading-none">[J]</span>
            <span className="text-base font-black leading-tight">ตี</span>
            <span className="text-[9px] font-bold leading-none opacity-75">0 MP</span>
            {atkRemain > 0 && (
              <>
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#140a24]/75"
                  style={{ height: `${atkPct}%` }}
                />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] tabular-nums">
                  {formatCd(atkRemain)}
                </span>
              </>
            )}
          </button>

          <button
            onClick={() => sceneRef.current?.triggerParry()}
            className="relative overflow-hidden w-16 h-14 rounded-xl bg-gradient-to-b from-sky-400 to-sky-600 hover:from-sky-300 hover:to-sky-500 border-2 border-sky-200 shadow-lg flex flex-col items-center justify-center text-white select-none"
          >
            <span className="text-[10px] font-extrabold opacity-90 leading-none">[K]</span>
            <span className="text-base font-black leading-tight">กัน</span>
            <span className="text-[9px] font-bold leading-none opacity-80">ปัดป้อง</span>
            {parryRemain > 0 && (
              <>
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#0b1528]/78"
                  style={{ height: `${parryPct}%` }}
                />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-black text-sky-100 drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] tabular-nums">
                  {formatCd(parryRemain)}
                </span>
              </>
            )}
          </button>

          <div className="h-10 w-px bg-amber-400/40 mx-0.5 hidden sm:block" />

          {/* 4 Customizable Spell Slots [1] [2] [3] [4] */}
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3].map((slotIdx) => {
              const sid = spellSlots[slotIdx];
              const s = sid ? CLASS_SKILLS[sid] : null;
              const cdEntry = s ? cooldowns[s.id] : undefined;
              const remainMs = cdEntry ? Math.max(0, cdEntry.readyAt - nowTick) : 0;
              const onCd = remainMs > 0;
              const cdPct = cdEntry && onCd ? Math.min(100, (remainMs / cdEntry.totalMs) * 100) : 0;
              const noMp = s ? liveMp < s.mpCost : false;
              const hexBorder = s ? `#${s.vfxColor.toString(16).padStart(6, '0')}` : '#64748b';

              if (!s) {
                return (
                  <button
                    key={slotIdx}
                    onClick={() => {
                      setEditingSlotIdx(slotIdx);
                      setActiveModal('spells');
                    }}
                    className="w-[74px] h-14 rounded-xl bg-black/45 hover:bg-purple-950/70 border-2 border-dashed border-amber-400/40 flex flex-col items-center justify-center text-amber-200/60 transition"
                  >
                    <span className="text-[10px] font-bold">[{slotIdx + 1}]</span>
                    <span className="text-[10px] font-bold">+ ใส่เวท</span>
                  </button>
                );
              }

              return (
                <button
                  key={slotIdx}
                  disabled={onCd}
                  onClick={() => sceneRef.current?.triggerSkill(s.id)}
                  style={{ borderColor: onCd ? '#52525b' : noMp ? '#78350f' : hexBorder }}
                  className={`relative overflow-hidden w-[82px] h-14 rounded-xl border-2 px-1 py-1 flex flex-col items-center justify-between text-center shadow-lg transition select-none ${
                    onCd
                      ? 'bg-[#1a1228] text-zinc-400 cursor-wait'
                      : noMp
                      ? 'bg-[#2c1914] text-amber-300/60'
                      : 'bg-gradient-to-b from-[#3d2363] to-[#231438] hover:brightness-125 text-amber-50'
                  }`}
                >
                  <div className="w-full flex items-center justify-between px-0.5 text-[9px] font-extrabold leading-none">
                    <span className="text-amber-300">[{slotIdx + 1}]</span>
                    <span className={noMp ? 'text-rose-400' : 'text-sky-300'}>{s.mpCost}MP</span>
                  </div>
                  <span className="text-[10.5px] font-bold leading-tight line-clamp-2 px-0.5">
                    {s.nameTh}
                  </span>
                  {onCd ? (
                    <>
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/78"
                        style={{ height: `${cdPct}%` }}
                      />
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/35">
                        <span className="text-lg font-black text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,1)] leading-none tabular-nums">
                          {formatCd(remainMs)}
                        </span>
                        <span className="text-[8px] font-bold text-amber-100/80 leading-none mt-0.5">วิ</span>
                      </div>
                    </>
                  ) : (
                    !noMp && (
                      <span
                        className="pointer-events-none absolute inset-x-2 bottom-0 h-0.5 rounded-full opacity-90"
                        style={{ backgroundColor: hexBorder }}
                      />
                    )
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setActiveModal('spells')}
            className="px-2.5 h-14 rounded-xl bg-purple-700/90 hover:bg-purple-600 border border-purple-300/70 text-[10.5px] font-bold text-white leading-tight shadow"
          >
            จัดช่อง<br />เวท
          </button>
        </div>
      </div>

      {/* Modals */}
      {activeModal === 'bag' && (
        <InventoryCraftModal
          character={character}
          onClose={() => setActiveModal(null)}
          onRefresh={refreshChar}
          onEquippedChange={() => void refreshChar()}
        />
      )}
      {activeModal === 'stats' && (
        <StatsModal character={character} onClose={() => setActiveModal(null)} onRefresh={refreshChar} />
      )}
      {activeModal === 'shop' && <ShopModal character={character} onClose={() => setActiveModal(null)} onRefresh={refreshChar} />}
      {activeModal === 'wardrobe' && (
        <CharacterCreatorModal
          mode="customize"
          initialJob={character.jobClass as JobClassId}
          initialAppearance={normalizeAppearance(character.appearance, character.jobClass as JobClassId)}
          onClose={() => setActiveModal(null)}
          onSubmit={async ({ appearance }: { appearance: CharacterAppearance }) => {
            const res = await apiRequest('/api/characters/appearance', {
              method: 'POST',
              body: JSON.stringify({ characterId: character.id, appearance }),
            });
            setCharacter(res.character);
            pushToast('เปลี่ยนชุดและรูปลักษณ์เรียบร้อยแล้ว!', 3);
          }}
        />
      )}
      {activeModal === 'sakyant' && <SakYantModal character={character} onClose={() => setActiveModal(null)} onRefresh={refreshChar} />}
      {activeModal === 'gacha' && <GachaSiamSiModal character={character} onClose={() => setActiveModal(null)} onRefresh={refreshChar} />}
      {activeModal === 'map' && (
        <WorldMapModal
          character={character}
          onClose={() => setActiveModal(null)}
          onWarp={(targetRegionId) => {
            setActiveModal(null);
            performMapTransition(targetRegionId, 'left');
          }}
        />
      )}
      {activeModal === 'mini' && <MinigameModal character={character} onClose={() => setActiveModal(null)} onRefresh={refreshChar} />}

      {/* Spell Slot Loadout Picker Modal */}
      {activeModal === 'spells' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border-2 border-amber-400 bg-[#231438] p-5 text-amber-50 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-extrabold text-amber-300">จัดช่องเวทมนต์ [1–4]</h2>
                <p className="text-xs text-amber-100/70">เลือกช่องด้านล่าง แล้วกดสกิลที่ต้องการบรรจุลงช่อง</p>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="px-3 py-1 rounded-lg bg-rose-700 hover:bg-rose-600 text-xs font-bold"
              >
                ปิด
              </button>
            </div>

            {/* Active 4 Slots */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[0, 1, 2, 3].map((idx) => {
                const s = spellSlots[idx] ? CLASS_SKILLS[spellSlots[idx]] : null;
                const selected = editingSlotIdx === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => setEditingSlotIdx(idx)}
                    className={`rounded-xl p-2 border-2 text-center transition ${
                      selected
                        ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                        : 'border-purple-500/50 bg-black/35 hover:border-amber-400/60'
                    }`}
                  >
                    <div className="text-[10px] font-extrabold text-amber-300">ช่อง [{idx + 1}]</div>
                    <div className="text-xs font-bold mt-1 truncate">{s ? s.nameTh : 'ว่าง'}</div>
                    {s && (
                      <div className="text-[9.5px] text-sky-300 mt-0.5">
                        {s.mpCost}MP · {(s.cooldownMs / 1000).toFixed(1)}วิ
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Skill Pool */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {skills.map((s) => {
                const inSlot = spellSlots.indexOf(s.id);
                const hex = `#${s.vfxColor.toString(16).padStart(6, '0')}`;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSpellSlots((prev) => {
                        const next = [...prev];
                        const existing = next.indexOf(s.id);
                        if (existing !== -1) next[existing] = next[editingSlotIdx] || '';
                        next[editingSlotIdx] = s.id;
                        return next;
                      });
                    }}
                    className="flex flex-col items-start p-2.5 rounded-xl bg-black/40 hover:bg-purple-900/50 border border-white/15 text-left transition"
                  >
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="font-bold text-xs flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: hex }} />
                        {s.nameTh}
                      </span>
                      {inSlot !== -1 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#2c1540] text-[9px] font-extrabold">
                          ช่อง {inSlot + 1}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-amber-100/75 mt-1">
                      ใช้ {s.mpCost} MP · คูลดาวน์ {(s.cooldownMs / 1000).toFixed(1)} วินาที · ระยะ {s.rangePx}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-between mt-4 pt-3 border-t border-white/10">
              <button
                onClick={() => {
                  setSpellSlots((prev) => {
                    const next = [...prev];
                    next[editingSlotIdx] = '';
                    return next;
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-xs font-bold"
              >
                ล้างช่อง [{editingSlotIdx + 1}]
              </button>
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#2c1540] text-xs font-extrabold"
              >
                บันทึกและปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
