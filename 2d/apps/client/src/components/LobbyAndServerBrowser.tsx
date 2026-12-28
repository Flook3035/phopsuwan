import { useEffect, useState } from 'react';
import { JOB_CLASSES, RANK_CONFIGS, REGIONS, type CharacterAppearance, type JobClassId } from '@phop-suwan/shared';
import { apiRequest } from '../lib/api';
import { connectGameSocket } from '../lib/socket';
import { normalizeAppearance } from '../game/ChibiSpriteRenderer';
import { CharacterCreatorModal } from './CharacterCreatorModal';
import { ChibiPreviewCanvas } from './ChibiPreviewCanvas';

interface Props {
  user: { id: string; username: string; role: string };
  onEnterGame: (payload: { character: any; roomId: string; regionId: string; roomName: string; spawnX?: number }) => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

export function LobbyAndServerBrowser({ user, onEnterGame, onOpenAdmin, onLogout }: Props) {
  const [characters, setCharacters] = useState<any[]>([]);
  const [selectedChar, setSelectedChar] = useState<any | null>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [pingMs, setPingMs] = useState<number>(24);
  const [showCreator, setShowCreator] = useState(false);
  const [error, setError] = useState('');

  async function loadAll() {
    try {
      const [charRes, roomRes] = await Promise.all([
        apiRequest('/api/characters'),
        apiRequest('/api/rooms'),
      ]);
      const chars = charRes.characters || [];
      setCharacters(chars);
      if (!selectedChar && chars.length) setSelectedChar(chars[0]);
      setRooms(roomRes.rooms || []);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    void loadAll();
    const sock = connectGameSocket();
    const start = Date.now();
    sock.emit('ping:probe', () => setPingMs(Math.max(5, Date.now() - start)));
    const timer = setInterval(() => {
      void apiRequest('/api/rooms')
        .then((r) => setRooms(r.rooms || []))
        .catch(() => null);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  async function handleCreateChar(payload: {
    name: string;
    jobClass: JobClassId;
    subStyle?: string;
    appearance: CharacterAppearance;
  }) {
    const res = await apiRequest('/api/characters', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await loadAll();
    setSelectedChar(res.character);
  }

  function joinRoom(roomId?: string, regionId?: string) {
    if (!selectedChar) {
      setError('กรุณากดสร้างตัวละครก่อนเข้าเล่น');
      return;
    }
    setError('');
    const sock = connectGameSocket();
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        setError('เชื่อมต่อห้องไม่ทันเวลา กรุณาลองกดเข้าเล่นอีกครั้ง');
      }
    }, 8000);

    const doJoin = () => {
      sock.emit('room:join', { characterId: selectedChar.id, roomId, regionId }, (res: any) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (!res?.ok) {
          setError(res?.error || 'เข้าห้องไม่สำเร็จ');
          return;
        }
        onEnterGame({
          character: selectedChar,
          roomId: res.roomId,
          regionId: res.regionId,
          roomName: res.roomName,
          spawnX: res.spawnX,
        });
      });
    };

    if (sock.connected) {
      doJoin();
    } else {
      const onConnect = () => {
        sock.off('connect_error', onConnectErr);
        doJoin();
      };
      const onConnectErr = (err: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        sock.off('connect', onConnect);
        if (err.message === 'SESSION_INVALID' || err.message === 'INVALID_TOKEN' || err.message === 'AUTH_REQUIRED') {
          window.dispatchEvent(new CustomEvent('ps:auth-expired'));
          return;
        }
        setError(`ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เกมได้: ${err.message}`);
      };
      sock.once('connect', onConnect);
      sock.once('connect_error', onConnectErr);
      sock.connect();
    }
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-fixed p-6 overflow-y-auto relative"
      style={{ backgroundImage: `url('/assets/maps/sala_thai.jpg')` }}
    >
      <div className="fixed inset-0 bg-[#1a0f2e]/72 pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="rounded-xl border-2 border-[#f5b841]/80 bg-[#231438]/90 px-5 py-4 flex flex-wrap justify-between items-center gap-3 shadow-xl">
          <div>
            <h1 className="text-xl font-bold text-amber-300">ภพสุวรรณ: ลานศาลาไทย</h1>
            <p className="text-xs text-amber-100/75">
              ผู้เล่น {user.username} · {user.role} · Ping {pingMs} ms
            </p>
          </div>
          <div className="flex gap-2">
            {user.role !== 'USER' && (
              <button onClick={onOpenAdmin} className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 rounded-lg text-xs font-bold text-white">
                ระบบแอดมิน
              </button>
            )}
            <button onClick={onLogout} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs text-amber-100">
              ออกจากระบบ
            </button>
          </div>
        </div>

        {error && <div className="p-3 bg-red-950/90 border border-red-400 rounded-lg text-sm text-red-200">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Characters Column */}
          <div className="lg:col-span-4 rounded-xl border-2 border-[#f5b841]/70 bg-[#231438]/90 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-amber-300">ตัวละคร ({characters.length}/4)</h2>
              <button
                onClick={() => setShowCreator(true)}
                disabled={characters.length >= 4}
                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#2c1540] font-bold text-xs transition"
              >
                + สร้างตัวละครใหม่
              </button>
            </div>

            {characters.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-amber-400/40 bg-black/25 text-center space-y-3">
                <p className="text-sm text-amber-100/90">ยังไม่มีตัวละคร</p>
                <button
                  onClick={() => setShowCreator(true)}
                  className="px-4 py-2 rounded-lg bg-pink-500 hover:bg-pink-400 text-white font-bold text-xs"
                >
                  ออกแบบหน้าตา & ชุดเลย!
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {characters.map((ch) => {
                  const rankTitle = RANK_CONFIGS.find((r) => r.tier === ch.rankTier)?.titles[ch.jobClass as JobClassId];
                  const app = normalizeAppearance(ch.appearance, ch.jobClass as JobClassId);
                  const isSel = selectedChar?.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => setSelectedChar(ch)}
                      className={`w-full text-left p-3 rounded-xl border-2 flex items-center gap-3 transition ${
                        isSel
                          ? 'border-amber-300 bg-amber-400/15 shadow-lg'
                          : 'border-white/10 bg-black/30 hover:border-amber-300/50'
                      }`}
                    >
                      <div className="shrink-0 bg-[#1a0f2e]/70 rounded-lg p-1 border border-white/10">
                        <ChibiPreviewCanvas appearance={app} scale={1.7} pose={isSel ? 'run' : 'idle'} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-amber-100 truncate">
                          {ch.name} <span className="text-xs text-amber-300">Lv.{ch.level}</span>
                        </div>
                        <div className="text-xs text-sky-200 truncate">{JOB_CLASSES[ch.jobClass as JobClassId]?.nameTh}</div>
                        <div className="text-[11px] text-amber-200/75 truncate">ยศ {ch.rankTier} · {rankTitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedChar && (
              <button
                onClick={() => joinRoom(undefined, selectedChar.regionId || 'sala_thai_plaza')}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#2c1540] font-bold text-sm shadow-lg"
              >
                เข้าสู่เกมทันที ({REGIONS[selectedChar.regionId]?.nameTh || 'ศาลาไทยริมน้ำ'})
              </button>
            )}
          </div>

          {/* Maps / Server Browser */}
          <div className="lg:col-span-8 rounded-xl border-2 border-[#f5b841]/70 bg-[#231438]/90 p-5 space-y-4 shadow-xl">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h2 className="font-bold text-amber-300">เลือกแผนที่ & แชนแนล</h2>
                <p className="text-xs text-amber-100/70">เดินสุดซ้ายหรือขวาของแมพเพื่อข้ามไปสถานที่ถัดไปได้ทันที</p>
              </div>
              <button
                onClick={async () => {
                  try {
                    const auto = await apiRequest('/api/rooms/auto-join', {
                      method: 'POST',
                      body: JSON.stringify({ regionId: selectedChar?.regionId || 'sala_thai_plaza' }),
                    });
                    joinRoom(auto.roomId);
                  } catch (err) {
                    setError((err as Error).message);
                  }
                }}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#12261e] text-xs font-bold rounded-lg shadow"
              >
                เข้าห้องว่างอัตโนมัติ
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
              {rooms.map((r) => {
                const reg = REGIONS[r.regionId];
                const locked = selectedChar && selectedChar.rankTier < r.minRank;
                return (
                  <div
                    key={r.roomId}
                    className="group relative rounded-xl border border-amber-400/30 overflow-hidden bg-[#1a0f2e]/85 flex flex-col justify-between min-h-[108px]"
                  >
                    {reg?.bgImage && (
                      <div
                        className="absolute inset-0 bg-cover bg-center opacity-45 group-hover:opacity-60 transition"
                        style={{ backgroundImage: `url('${reg.bgImage}')` }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f2e]/95 via-[#1a0f2e]/75 to-transparent" />
                    <div className="relative z-10 p-3.5 flex justify-between items-center gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-amber-100 truncate">
                          {r.nameTh}
                        </div>
                        <div className="text-[11px] text-amber-100/75 truncate">
                          {reg?.isSafeTown ? 'เมืองปลอดภัย · มีร้านค้า' : `Lv.${reg?.recommendedLevel?.[0]}-${reg?.recommendedLevel?.[1]}`}
                        </div>
                        <div className="text-[11px] text-amber-200/80 mt-1 tabular-nums">
                          ผู้เล่น {r.playerCount}/{r.maxClients} · ยศ {r.minRank}+
                        </div>
                      </div>
                      <button
                        disabled={locked || r.status !== 'NORMAL'}
                        onClick={() => joinRoom(r.roomId)}
                        className="shrink-0 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-600 disabled:text-zinc-300 text-[#2c1540] font-bold text-xs rounded-lg shadow"
                      >
                        {locked ? `ยศ ${r.minRank}` : 'เข้าเล่น'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {showCreator && (
        <CharacterCreatorModal
          mode="create"
          onClose={() => setShowCreator(false)}
          onSubmit={handleCreateChar}
        />
      )}
    </div>
  );
}
