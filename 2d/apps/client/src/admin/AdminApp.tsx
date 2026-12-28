import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ITEMS, JOB_CLASSES, MOB_TEMPLATES, REGIONS, type JobClassId } from '@phop-suwan/shared';
import { apiRequest } from '../lib/api';
import { ItemIcon } from '../components/ItemIcon';

interface Props {
  user: { id: string; username: string; role: string };
  onBack: () => void;
}

type Tab = 'overview' | 'rooms' | 'players' | 'bans' | 'events' | 'audit';

const ALL_ITEMS = Object.values(ITEMS);
const ALL_REGIONS = Object.values(REGIONS);
const ALL_MOBS = Object.values(MOB_TEMPLATES);

export default function AdminApp({ user, onBack }: Props) {
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  const [bans, setBans] = useState<any[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Broadcast
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastSeverity, setBroadcastSeverity] = useState<'INFO' | 'WARNING' | 'EVENT' | 'MAINTENANCE'>('WARNING');
  const [broadcastRegion, setBroadcastRegion] = useState('');

  // Moderation & Character Editor
  const [reason, setReason] = useState('ดำเนินการโดยทีมงาน');
  const [banMinutes, setBanMinutes] = useState(60);
  const [goldDelta, setGoldDelta] = useState(10000);
  const [itemFilter, setItemFilter] = useState('');
  const [grantItemId, setGrantItemId] = useState('suwan_relic_t4');
  const [grantItemQty, setGrantItemQty] = useState(1);
  const [editLevel, setEditLevel] = useState(1);
  const [editRank, setEditRank] = useState(1);
  const [editStatPts, setEditStatPts] = useState(20);
  const [teleportRegion, setTeleportRegion] = useState('sala_thai_plaza');
  const [roleChoice, setRoleChoice] = useState<'USER' | 'MOD' | 'ADMIN' | 'SUPERADMIN'>('USER');

  // Event & Mob Spawner
  const [spawnRegion, setSpawnRegion] = useState('sala_thai_plaza');
  const [spawnMobId, setSpawnMobId] = useState('yaksha_boss');
  const [spawnCount, setSpawnCount] = useState(1);

  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const selectedUser = players.find((p) => p.id === selectedUserId) || null;

  useEffect(() => {
    if (selectedUser) {
      setRoleChoice(selectedUser.role);
      const firstChar = selectedUser.characters?.[0];
      if (firstChar) {
        setEditLevel(firstChar.level || 1);
        setEditRank(firstChar.rankTier || 1);
      }
    }
  }, [selectedUserId]);

  async function refresh() {
    try {
      const [ov, rm, rp, au, bn] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/rooms'),
        apiRequest('/api/admin/reports'),
        apiRequest('/api/admin/audit-logs'),
        apiRequest('/api/admin/bans'),
      ]);
      setOverview(ov);
      setRooms(rm.rooms || []);
      setReports(rp.reports || []);
      setAuditLogs(au.logs || []);
      setBans(bn.bans || []);
    } catch (err) {
      setNotice({ text: (err as Error).message, isError: true });
    }
  }

  async function searchPlayers(q = searchQ) {
    try {
      const res = await apiRequest(`/api/admin/players?q=${encodeURIComponent(q)}`);
      const list = res.players || [];
      setPlayers(list);
      if (!selectedUserId && list.length > 0) setSelectedUserId(list[0].id);
    } catch (err) {
      setNotice({ text: `ค้นหาผู้เล่นผิดพลาด: ${(err as Error).message}`, isError: true });
    }
  }

  useEffect(() => {
    if (user.role === 'USER') return;
    void refresh();
    void searchPlayers('');
    const t = setInterval(() => void refresh(), 8000);
    return () => clearInterval(t);
  }, [user.role]);

  if (user.role === 'USER') {
    return (
      <div className="min-h-screen bg-[#1f1333] flex items-center justify-center p-4">
        <div className="rounded-xl border-2 border-amber-400 bg-[#2c1948] p-6 text-center space-y-3 text-amber-50">
          <h1 className="text-xl font-bold text-rose-400">ไม่มีสิทธิ์เข้าถึงระบบแอดมิน</h1>
          <button onClick={onBack} className="px-4 py-2 bg-amber-400 text-[#2c1540] font-bold rounded-lg">
            กลับสู่หน้าล็อบบี้
          </button>
        </div>
      </div>
    );
  }

  async function sendBroadcast() {
    if (!broadcastText.trim()) return;
    try {
      await apiRequest('/api/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          message: broadcastText.trim(),
          severity: broadcastSeverity,
          regionId: broadcastRegion || undefined,
        }),
      });
      setBroadcastText('');
      setNotice({ text: 'ส่งประกาศ Broadcast สำเร็จ!' });
      void refresh();
    } catch (e) {
      setNotice({ text: `ส่งประกาศไม่สำเร็จ: ${(e as Error).message}`, isError: true });
    }
  }

  async function doAction(path: string, body: Record<string, unknown>, label: string) {
    try {
      await apiRequest(path, { method: 'POST', body: JSON.stringify(body) });
      setNotice({ text: `${label} สำเร็จ!` });
      await Promise.all([searchPlayers(), refresh()]);
    } catch (e) {
      setNotice({ text: `ผิดพลาด: ${(e as Error).message}`, isError: true });
    }
  }

  const filteredItems = ALL_ITEMS.filter((it) => {
    const q = itemFilter.trim().toLowerCase();
    if (!q) return true;
    return it.id.toLowerCase().includes(q) || it.nameTh.toLowerCase().includes(q) || it.type.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-[#150c24] text-amber-50 flex flex-col overflow-y-auto">
      {/* Header */}
      <header className="px-6 py-3 bg-[#24133a] border-b-2 border-[#f5b841]/80 flex flex-wrap justify-between items-center gap-3 sticky top-0 z-30">
        <div>
          <h1 className="font-bold text-lg text-amber-300">ศูนย์ควบคุมแอดมินภพสุวรรณ</h1>
          <p className="text-xs text-amber-100/75">
            ผู้ดูแล: <b className="text-amber-300">{user.username}</b> · สิทธิ์: <b className="text-emerald-300">{user.role}</b>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => void Promise.all([refresh(), searchPlayers()])}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold"
          >
            รีเฟรชข้อมูล
          </button>
          <button
            onClick={onBack}
            className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-[#2c1540] rounded-lg text-xs font-bold"
          >
            กลับสู่เกม
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex gap-2 px-6 py-2.5 bg-[#1b0f2e] border-b border-amber-500/30 overflow-x-auto text-xs font-bold">
        {([
          ['overview', 'ภาพรวมสด'],
          ['rooms', `ห้อง & ประกาศ (${rooms.length})`],
          ['players', 'เสกของ · ผู้เล่น · แบน'],
          ['bans', `รายการแบน (${bans.length})`],
          ['events', 'เสกบอส · อีเวนต์ · รายงาน'],
          ['audit', 'Audit Log (ห้ามลบ)'],
        ] as Array<[Tab, string]>).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg whitespace-nowrap transition ${
              tab === id ? 'bg-amber-400 text-[#2c1540]' : 'bg-white/10 text-amber-100 hover:bg-white/20'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          className={`mx-6 mt-3 px-4 py-2 rounded-lg border text-xs font-bold flex justify-between items-center ${
            notice.isError
              ? 'bg-rose-950/90 border-rose-400 text-rose-100'
              : 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-[11px] underline ml-4">ปิด</button>
        </div>
      )}

      <main className="p-5 max-w-7xl w-full mx-auto space-y-5">
        {/* TAB: OVERVIEW */}
        {tab === 'overview' && overview && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4">
                <div className="text-xs text-amber-100/70">ผู้เล่นออนไลน์รวม</div>
                <div className="text-2xl font-bold text-emerald-300 tabular-nums">{overview.onlinePlayers}</div>
              </div>
              <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4">
                <div className="text-xs text-amber-100/70">ห้องเปิดใช้งาน / ทั้งหมด</div>
                <div className="text-2xl font-bold text-amber-300 tabular-nums">
                  {overview.activeRooms} / {overview.totalRooms}
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4">
                <div className="text-xs text-amber-100/70">บัญชีที่ถูกแบนอยู่ / รายงานค้าง</div>
                <div className="text-2xl font-bold text-rose-300 tabular-nums">
                  {overview.activeBansCount ?? 0} / {overview.openReports}
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4">
                <div className="text-xs text-amber-100/70">เงินรวมระบบ / CPU & RAM</div>
                <div className="text-base font-bold text-yellow-300 tabular-nums">
                  {Number(overview.economyGoldTotal).toLocaleString()}
                </div>
                <div className="text-[11px] text-sky-300">CPU {overview.cpuLoad1m} · RAM {overview.ramUsedPercent}%</div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4 h-72">
              <h2 className="text-sm font-bold text-amber-300 mb-3">จำนวนผู้เล่นต่อห้อง (สูงสุด 15 คน/ห้อง)</h2>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={rooms}>
                  <XAxis dataKey="roomId" stroke="#e5c87e" fontSize={9} interval={0} angle={-20} textAnchor="end" height={50} />
                  <YAxis domain={[0, 15]} stroke="#e5c87e" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#1f1333', borderColor: '#f5b841', color: '#fef3c7' }} />
                  <Bar dataKey="playerCount" fill="#f5b841" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* TAB: ROOMS & BROADCAST */}
        {tab === 'rooms' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-500/40 bg-[#231438] p-4 space-y-2.5">
              <div className="text-sm font-bold text-amber-300">ประกาศวิ่ง (Broadcast)</div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={broadcastSeverity}
                  onChange={(e) => setBroadcastSeverity(e.target.value as any)}
                  className="px-3 py-2 bg-black/50 border border-amber-500/40 rounded-lg text-xs"
                >
                  <option value="INFO">ทั่วไป (INFO)</option>
                  <option value="WARNING">แจ้งเตือน (WARNING)</option>
                  <option value="EVENT">อีเวนต์ (EVENT)</option>
                  <option value="MAINTENANCE">ปิดปรับปรุง (MAINTENANCE)</option>
                </select>
                <select
                  value={broadcastRegion}
                  onChange={(e) => setBroadcastRegion(e.target.value)}
                  className="px-3 py-2 bg-black/50 border border-amber-500/40 rounded-lg text-xs"
                >
                  <option value="">ทุกแผนที่ (ทั้งเซิร์ฟเวอร์)</option>
                  {ALL_REGIONS.map((reg) => (
                    <option key={reg.id} value={reg.id}>{reg.nameTh}</option>
                  ))}
                </select>
                <input
                  value={broadcastText}
                  onChange={(e) => setBroadcastText(e.target.value)}
                  placeholder="พิมพ์ข้อความประกาศ เช่น บอสทศกัณฐ์เกิดแล้ว!"
                  className="flex-1 min-w-[220px] px-3 py-2 bg-black/50 border border-amber-500/40 rounded-lg text-sm text-white"
                />
                <button
                  onClick={() => void sendBroadcast()}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-[#2c1540] font-bold rounded-lg text-xs"
                >
                  ส่งประกาศ
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {rooms.map((r) => (
                <div key={r.roomId} className="rounded-xl border border-amber-500/30 bg-[#231438] p-4 space-y-2 text-xs">
                  <div className="flex justify-between items-center gap-2">
                    <div>
                      <span className="font-bold text-amber-300">{r.nameTh}</span>
                      <span className="ml-2 text-amber-100/70">
                        ผู้เล่น {r.playerCount}/{r.maxClients} · มอนสเตอร์ {r.mobCount ?? 0}
                      </span>
                    </div>
                    <button
                      onClick={() => void doAction(`/api/admin/rooms/${encodeURIComponent(r.roomId)}/restart`, { reason }, 'รีสตาร์ตห้อง')}
                      className="px-2.5 py-1 bg-rose-700 hover:bg-rose-600 rounded font-bold"
                    >
                      Restart
                    </button>
                  </div>
                  {r.players.length === 0 ? (
                    <div className="text-amber-100/40">ไม่มีผู้เล่นในห้องนี้</div>
                  ) : (
                    <div className="space-y-1">
                      {r.players.map((p: any) => (
                        <div key={p.characterId} className="flex items-center justify-between bg-black/35 px-2.5 py-1.5 rounded">
                          <span>
                            <b className="text-amber-200">{p.name}</b> (Lv.{p.level}) · HP {p.hp}/{p.maxHp} · IP {p.ipAddress}
                          </span>
                          <button
                            onClick={() => void doAction(`/api/admin/players/${p.userId}/kick`, { reason }, `เตะ ${p.name}`)}
                            className="px-2 py-0.5 bg-amber-600 hover:bg-amber-500 text-black rounded font-bold"
                          >
                            เตะ
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: PLAYERS, ITEM SPAWN & BAN */}
        {tab === 'players' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Player Search List */}
            <div className="lg:col-span-4 rounded-xl border border-amber-500/35 bg-[#231438] p-4 space-y-3">
              <div className="flex gap-2">
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="ค้นหาบัญชี / ตัวละคร / IP"
                  className="flex-1 px-2.5 py-1.5 bg-black/50 border border-amber-500/40 rounded-lg text-xs"
                />
                <button
                  onClick={() => void searchPlayers()}
                  className="px-3 py-1.5 bg-amber-400 text-[#2c1540] font-bold rounded-lg text-xs"
                >
                  ค้นหา
                </button>
              </div>
              <div className="space-y-1.5 max-h-[560px] overflow-y-auto text-xs pr-1">
                {players.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUserId(u.id)}
                    className={`w-full text-left p-2.5 rounded-lg border transition ${
                      selectedUserId === u.id
                        ? 'border-amber-300 bg-amber-400/20'
                        : 'border-white/10 bg-black/30 hover:border-amber-400/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-100">
                        {u.username}{' '}
                        <span className="text-[10px] text-amber-300">[{u.role}]</span>
                      </span>
                      <span className={`text-[10px] font-bold ${u.isOnline ? 'text-emerald-300' : 'text-zinc-400'}`}>
                        {u.isOnline ? 'ออนไลน์' : 'ออฟไลน์'}
                      </span>
                    </div>
                    <div className="text-[10px] text-amber-100/65 mt-0.5">
                      ตัวละคร: {u.characters?.map((c: any) => c.name).join(', ') || '-'}
                    </div>
                    <div className="text-[10px] text-amber-100/55">
                      IP: {u.lastIp || '-'} · แบน: {u.bans?.length || 0} {u.isMuted ? '· ปิดเสียง' : ''}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Player Controls */}
            <div className="lg:col-span-8 rounded-xl border border-amber-500/35 bg-[#231438] p-4 space-y-4 text-xs">
              {!selectedUser ? (
                <div className="text-amber-100/60 py-8 text-center">เลือกผู้เล่นด้านซ้ายเพื่อเสกของ แบน หรือจัดการตัวละคร</div>
              ) : (
                <>
                  {/* Account Header & Moderation */}
                  <div className="border-b border-amber-500/30 pb-3 space-y-3">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div>
                        <h3 className="font-bold text-lg text-amber-300">{selectedUser.username}</h3>
                        <p className="text-amber-100/70">
                          ID: {selectedUser.id} · IP: {selectedUser.lastIp || '-'} · สิทธิ์: {selectedUser.role}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        {selectedUser.bans?.length > 0 && (
                          <span className="px-2 py-1 bg-rose-700 rounded font-bold">ถูกแบนอยู่</span>
                        )}
                        {selectedUser.isMuted && (
                          <span className="px-2 py-1 bg-indigo-700 rounded font-bold">ถูกปิดเสียง</span>
                        )}
                        <span className={`px-2 py-1 rounded font-bold ${selectedUser.isOnline ? 'bg-emerald-700' : 'bg-zinc-700'}`}>
                          {selectedUser.isOnline ? 'ออนไลน์' : 'ออฟไลน์'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="เหตุผลการดำเนินการ"
                        className="sm:col-span-2 px-2.5 py-1.5 bg-black/50 border border-amber-500/40 rounded-lg"
                      />
                      <input
                        type="number"
                        min={1}
                        value={banMinutes}
                        onChange={(e) => setBanMinutes(Number(e.target.value))}
                        placeholder="นาทีที่แบน"
                        className="px-2.5 py-1.5 bg-black/50 border border-amber-500/40 rounded-lg"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => void doAction(`/api/admin/players/${selectedUser.id}/kick`, { reason }, 'เตะผู้เล่น')}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#2c1540] font-bold rounded-lg"
                      >
                        เตะ (Kick)
                      </button>
                      <button
                        onClick={() =>
                          void doAction(
                            '/api/admin/bans',
                            { userId: selectedUser.id, type: 'TEMPORARY', durationMinutes: Math.max(1, banMinutes), reason },
                            `แบนชั่วคราว ${banMinutes} นาที`
                          )
                        }
                        className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 rounded-lg font-bold"
                      >
                        แบนชั่วคราว ({banMinutes} น.)
                      </button>
                      <button
                        onClick={() =>
                          void doAction('/api/admin/bans', { userId: selectedUser.id, type: 'PERMANENT', reason }, 'แบนถาวร')
                        }
                        className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 rounded-lg font-bold"
                      >
                        แบนถาวร
                      </button>
                      <button
                        disabled={!selectedUser.lastIp}
                        onClick={() =>
                          void doAction(
                            '/api/admin/bans',
                            { userId: selectedUser.id, ipAddress: selectedUser.lastIp, type: 'IP_BAN', reason },
                            'แบน IP'
                          )
                        }
                        className="px-3 py-1.5 bg-red-900 border border-red-400 disabled:opacity-40 rounded-lg font-bold"
                      >
                        แบน IP
                      </button>
                      <button
                        onClick={() => void doAction(`/api/admin/bans/${selectedUser.id}/unban`, { reason }, 'ปลดแบน')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-bold"
                      >
                        ปลดแบนทั้งหมด
                      </button>
                      <button
                        onClick={() =>
                          void doAction(
                            '/api/admin/mute',
                            { userId: selectedUser.id, isMuted: !selectedUser.isMuted, durationMinutes: 60, reason },
                            selectedUser.isMuted ? 'เปิดเสียงแชท' : 'ปิดเสียงแชท 60 นาที'
                          )
                        }
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-bold"
                      >
                        {selectedUser.isMuted ? 'เปิดเสียงแชท' : 'ปิดเสียงแชท 60 น.'}
                      </button>
                    </div>

                    {user.role === 'SUPERADMIN' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-amber-200 font-bold">ปรับสิทธิ์บัญชี:</span>
                        <select
                          value={roleChoice}
                          onChange={(e) => setRoleChoice(e.target.value as any)}
                          className="px-2 py-1 bg-black/50 border border-amber-500/40 rounded"
                        >
                          <option value="USER">USER (ผู้เล่น)</option>
                          <option value="MOD">MOD (ผู้ดูแลแชท)</option>
                          <option value="ADMIN">ADMIN (แอดมิน)</option>
                          <option value="SUPERADMIN">SUPERADMIN (สูงสุด)</option>
                        </select>
                        <button
                          onClick={() =>
                            void doAction(`/api/admin/players/${selectedUser.id}/role`, { role: roleChoice, reason }, 'เปลี่ยนสิทธิ์บัญชี')
                          }
                          className="px-3 py-1 bg-purple-600 hover:bg-purple-500 rounded font-bold"
                        >
                          บันทึกสิทธิ์
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Characters, Spawner & Inventory */}
                  {(!selectedUser.characters || selectedUser.characters.length === 0) && (
                    <div className="text-amber-100/60 py-4 text-center">บัญชีนี้ยังไม่ได้สร้างตัวละคร</div>
                  )}

                  {selectedUser.characters?.map((ch: any) => (
                    <div key={ch.id} className="p-4 bg-black/35 border border-amber-500/35 rounded-xl space-y-3">
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <div>
                          <span className="text-sm font-bold text-amber-300">{ch.name}</span>{' '}
                          <span className="text-sky-200">({JOB_CLASSES[ch.jobClass as JobClassId]?.nameTh || ch.jobClass})</span>
                          <div className="text-[11px] text-amber-100/75">
                            Lv.{ch.level} · ยศ {ch.rankTier} · แต้มสตัท {ch.statPoints} · ศีล {ch.preceptsLevel}/5 · เหรียญ{' '}
                            <b className="text-yellow-300">{Number(ch.gold).toLocaleString()}</b> · แมพ {REGIONS[ch.regionId]?.nameTh || ch.regionId}
                          </div>
                        </div>
                        <button
                          onClick={() => void doAction('/api/admin/characters/edit', { characterId: ch.id, healFull: true, reason }, `ฟื้นฟู ${ch.name}`)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 rounded font-bold"
                        >
                          ฮีล HP/MP เต็ม
                        </button>
                      </div>

                      {/* Item Spawner */}
                      <div className="p-3 rounded-lg bg-[#231438] border border-amber-400/30 space-y-2">
                        <div className="font-bold text-amber-300">เสกไอเทมเข้ากระเป๋า</div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <input
                            value={itemFilter}
                            onChange={(e) => setItemFilter(e.target.value)}
                            placeholder="กรองชื่อ/ประเภทไอเทม..."
                            className="sm:col-span-3 px-2 py-1.5 bg-black/50 border border-amber-500/30 rounded"
                          />
                          <select
                            value={grantItemId}
                            onChange={(e) => setGrantItemId(e.target.value)}
                            className="sm:col-span-5 px-2 py-1.5 bg-black/50 border border-amber-500/30 rounded"
                          >
                            {filteredItems.map((it) => (
                              <option key={it.id} value={it.id}>
                                [{it.type} T{it.tier}] {it.nameTh} ({it.id})
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={grantItemQty}
                            onChange={(e) => setGrantItemQty(Math.max(1, Math.min(999, Number(e.target.value) || 1)))}
                            className="sm:col-span-2 px-2 py-1.5 bg-black/50 border border-amber-500/30 rounded text-center"
                          />
                          <button
                            onClick={() =>
                              void doAction(
                                '/api/admin/characters/edit',
                                { characterId: ch.id, grantItemId, grantItemQty, reason },
                                `เสก ${ITEMS[grantItemId]?.nameTh || grantItemId} x${grantItemQty}`
                              )
                            }
                            className="sm:col-span-2 px-2 py-1.5 bg-amber-400 hover:bg-amber-300 text-[#2c1540] font-bold rounded"
                          >
                            เสกของ
                          </button>
                        </div>

                        {/* Quick Cheat / Admin Presets */}
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() =>
                              void doAction('/api/admin/characters/edit', { characterId: ch.id, grantStarterPack: true, reason }, 'เสกชุดเสบียง & แร่คราฟต์')
                            }
                            className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 rounded font-bold"
                          >
                            เสกแพ็กยา+แร่คราฟต์
                          </button>
                          <button
                            onClick={() =>
                              void doAction('/api/admin/characters/edit', { characterId: ch.id, grantItemId: 'suwan_relic_t4', grantItemQty: 1, reason }, 'เสกพระขรรค์ภพสุวรรณ')
                            }
                            className="px-2.5 py-1 bg-yellow-500 hover:bg-yellow-400 text-[#2c1540] rounded font-bold"
                          >
                            เสกพระขรรค์ภพสุวรรณ
                          </button>
                          <button
                            onClick={() =>
                              void doAction('/api/admin/characters/edit', { characterId: ch.id, goldDelta: 10000, reason }, '+10,000 เหรียญ')
                            }
                            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 rounded font-bold"
                          >
                            +10,000 เหรียญ
                          </button>
                          <button
                            onClick={() =>
                              void doAction('/api/admin/characters/edit', { characterId: ch.id, goldDelta: 100000, reason }, '+100,000 เหรียญ')
                            }
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 rounded font-bold"
                          >
                            +100,000 เหรียญ
                          </button>
                        </div>
                      </div>

                      {/* Gold / Level / Rank / Stat Points / Teleport */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="flex flex-wrap gap-1.5 items-center bg-black/25 p-2 rounded-lg">
                          <input
                            type="number"
                            value={goldDelta}
                            onChange={(e) => setGoldDelta(Number(e.target.value))}
                            className="w-24 px-2 py-1 bg-black/60 border border-amber-500/30 rounded"
                          />
                          <button
                            onClick={() =>
                              void doAction('/api/admin/characters/edit', { characterId: ch.id, goldDelta, reason }, 'ปรับเหรียญ')
                            }
                            className="px-2.5 py-1 bg-amber-500 text-[#2c1540] font-bold rounded"
                          >
                            ปรับ +/- เหรียญ
                          </button>
                          <input
                            type="number"
                            value={editStatPts}
                            onChange={(e) => setEditStatPts(Number(e.target.value))}
                            className="w-16 px-2 py-1 bg-black/60 border border-amber-500/30 rounded"
                          />
                          <button
                            onClick={() =>
                              void doAction('/api/admin/characters/edit', { characterId: ch.id, statPointsDelta: editStatPts, reason }, 'เพิ่มแต้มสตัท')
                            }
                            className="px-2.5 py-1 bg-sky-600 rounded font-bold"
                          >
                            +แต้มสตัท
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5 items-center bg-black/25 p-2 rounded-lg">
                          <span className="text-[10px]">Lv:</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={editLevel}
                            onChange={(e) => setEditLevel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                            className="w-14 px-1.5 py-1 bg-black/60 border border-amber-500/30 rounded"
                          />
                          <span className="text-[10px]">ยศ:</span>
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={editRank}
                            onChange={(e) => setEditRank(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
                            className="w-12 px-1.5 py-1 bg-black/60 border border-amber-500/30 rounded"
                          />
                          <button
                            onClick={() =>
                              void doAction('/api/admin/characters/edit', { characterId: ch.id, setLevel: editLevel, setRankTier: editRank, reason }, 'ปรับเลเวล/ยศ')
                            }
                            className="px-2.5 py-1 bg-indigo-600 rounded font-bold"
                          >
                            ตั้ง Lv/ยศ
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 items-center">
                        <select
                          value={teleportRegion}
                          onChange={(e) => setTeleportRegion(e.target.value)}
                          className="px-2 py-1 bg-black/60 border border-amber-500/30 rounded"
                        >
                          {ALL_REGIONS.map((reg) => (
                            <option key={reg.id} value={reg.id}>{reg.nameTh}</option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            void doAction('/api/admin/characters/edit', { characterId: ch.id, teleportRegionId: teleportRegion, reason }, 'วาร์ปผู้เล่น')
                          }
                          className="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 rounded font-bold"
                        >
                          วาร์ปไปแมพนี้
                        </button>
                        <button
                          onClick={() =>
                            void doAction('/api/admin/characters/edit', { characterId: ch.id, resetStats: true, reason }, 'รีเซ็ตสเตตัส')
                          }
                          className="px-2.5 py-1 bg-sky-700 hover:bg-sky-600 rounded font-bold"
                        >
                          รีเซ็ตสเตตัส
                        </button>
                        <button
                          onClick={() =>
                            void doAction('/api/admin/characters/edit', { characterId: ch.id, clearSakYants: true, reason }, 'ล้างรอยสักยันต์')
                          }
                          className="px-2.5 py-1 bg-orange-700 hover:bg-orange-600 rounded font-bold"
                        >
                          ล้างสักยันต์ ({ch.sakYants?.length || 0})
                        </button>
                      </div>

                      {/* Inventory inspection */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-amber-200">ของในกระเป๋า ({ch.inventory?.length || 0} ช่อง)</div>
                        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                          {(ch.inventory || []).map((inv: any) => (
                            <div
                              key={inv.id}
                              className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#231438] border border-amber-500/25 text-[11px]"
                            >
                              <ItemIcon itemId={inv.itemId} size={16} />
                              <span>
                                {ITEMS[inv.itemId]?.nameTh || inv.itemId} x{inv.quantity}
                                {inv.isEquipped ? ' [ใส่]' : ''}
                              </span>
                              <button
                                onClick={() =>
                                  void doAction('/api/admin/characters/edit', { characterId: ch.id, removeInventoryId: inv.id, reason }, 'ลบไอเทม')
                                }
                                className="text-rose-400 hover:text-rose-300 font-bold ml-1"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB: ACTIVE BANS */}
        {tab === 'bans' && (
          <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4 space-y-3 text-xs overflow-x-auto">
            <h2 className="font-bold text-amber-300 text-sm">รายการแบนที่ยังบังคับใช้อยู่ ({bans.length})</h2>
            {bans.length === 0 ? (
              <div className="text-amber-100/60 py-6 text-center">ยังไม่มีบัญชีหรือ IP ที่ถูกแบนในขณะนี้</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-amber-500/40 text-amber-300">
                    <th className="p-2">ประเภท</th>
                    <th className="p-2">บัญชี / IP</th>
                    <th className="p-2">เหตุผล</th>
                    <th className="p-2">หมดอายุ</th>
                    <th className="p-2">ผู้แบน</th>
                    <th className="p-2 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {bans.map((b) => (
                    <tr key={b.id} className="border-b border-white/10">
                      <td className="p-2 font-bold text-rose-300">{b.type}</td>
                      <td className="p-2">{b.username || '-'} {b.ipAddress ? `(${b.ipAddress})` : ''}</td>
                      <td className="p-2">{b.reason}</td>
                      <td className="p-2">{b.expiresAt ? new Date(b.expiresAt).toLocaleString('th-TH') : 'ถาวร'}</td>
                      <td className="p-2">{b.issuerName}</td>
                      <td className="p-2 text-right">
                        <button
                          onClick={() => void doAction(`/api/admin/bans/record/${b.id}/unban`, { reason }, 'ปลดแบนรายการนี้')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 rounded font-bold"
                        >
                          ปลดแบน
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB: EVENTS, MOB SPAWNER & REPORTS */}
        {tab === 'events' && overview && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4 space-y-2.5 text-xs">
                <h2 className="font-bold text-amber-300 text-sm">ควบคุมอีเวนต์ทั้งเซิร์ฟเวอร์</h2>
                <button
                  onClick={() => void doAction('/api/admin/events', { bloodMoonActive: !overview.events.bloodMoonActive, reason: 'Toggle Blood Moon' }, 'คืนเดือนดับ')}
                  className={`w-full py-2.5 rounded-lg font-bold ${overview.events.bloodMoonActive ? 'bg-rose-600' : 'bg-rose-900/70 border border-rose-500/40'}`}
                >
                  คืนเดือนดับ (Blood Moon): {overview.events.bloodMoonActive ? 'เปิดอยู่ (กดปิด)' : 'ปิดอยู่ (กดเปิด)'}
                </button>
                <button
                  onClick={() => void doAction('/api/admin/events', { lanternExpX2Active: !overview.events.lanternExpX2Active, reason: 'Toggle Lantern EXP x2' }, 'โคมลอย EXP x2')}
                  className={`w-full py-2.5 rounded-lg font-bold ${overview.events.lanternExpX2Active ? 'bg-amber-500 text-[#2c1540]' : 'bg-amber-800/70 border border-amber-500/40'}`}
                >
                  เทศกาลโคมลอย EXP x2: {overview.events.lanternExpX2Active ? 'เปิดอยู่ (กดปิด)' : 'ปิดอยู่ (กดเปิด)'}
                </button>
                <button
                  onClick={() => void doAction('/api/admin/events', { maintenanceMode: !overview.events.maintenanceMode, reason: 'Toggle Maintenance' }, 'Maintenance')}
                  className="w-full py-2.5 bg-zinc-700 hover:bg-zinc-600 rounded-lg font-bold"
                >
                  โหมดปิดปรับปรุง (Maintenance): {overview.events.maintenanceMode ? 'เปิดอยู่' : 'ปิดอยู่'}
                </button>
              </div>

              <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4 space-y-2.5 text-xs">
                <h2 className="font-bold text-amber-300 text-sm">เสกมอนสเตอร์ / บอสลงแผนที่</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={spawnRegion}
                    onChange={(e) => setSpawnRegion(e.target.value)}
                    className="px-2.5 py-2 bg-black/50 border border-amber-500/40 rounded-lg"
                  >
                    {ALL_REGIONS.map((reg) => (
                      <option key={reg.id} value={reg.id}>{reg.nameTh}</option>
                    ))}
                  </select>
                  <select
                    value={spawnMobId}
                    onChange={(e) => setSpawnMobId(e.target.value)}
                    className="px-2.5 py-2 bg-black/50 border border-amber-500/40 rounded-lg"
                  >
                    {ALL_MOBS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nameTh} {m.isWorldBoss ? '(บอส)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={spawnCount}
                    onChange={(e) => setSpawnCount(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                    className="w-20 px-2 py-2 bg-black/50 border border-amber-500/40 rounded-lg text-center"
                  />
                  <button
                    onClick={() =>
                      void doAction('/api/admin/spawn-mob', { regionId: spawnRegion, templateId: spawnMobId, count: spawnCount, reason }, 'เสกมอนสเตอร์/บอส')
                    }
                    className="flex-1 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg font-bold"
                  >
                    เสกลงแมพทันที
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4 space-y-2 text-xs">
              <h2 className="font-bold text-amber-300 text-sm">กล่องแจ้งปัญหา / รายงานผู้เล่น ({reports.length})</h2>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {reports.length === 0 ? (
                  <div className="text-amber-100/50 py-6 text-center">ไม่มีรายงานค้าง</div>
                ) : (
                  reports.map((rep) => (
                    <div key={rep.id} className="p-3 bg-black/40 border border-amber-500/25 rounded-lg space-y-1.5">
                      <div className="font-bold text-amber-200">
                        [{rep.category}] {rep.reporter?.username} → {rep.target?.username} ·{' '}
                        <span className="text-sky-300">{rep.status}</span>
                      </div>
                      <p className="text-amber-100/80">{rep.description}</p>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => void doAction(`/api/admin/reports/${rep.id}/status`, { status: 'INVESTIGATING' }, 'รับเรื่องตรวจสอบ')}
                          className="px-2 py-0.5 bg-sky-700 rounded font-bold"
                        >
                          กำลังตรวจ
                        </button>
                        <button
                          onClick={() => void doAction(`/api/admin/reports/${rep.id}/status`, { status: 'RESOLVED' }, 'แก้ไขแล้ว')}
                          className="px-2 py-0.5 bg-emerald-700 rounded font-bold"
                        >
                          แก้ไขแล้ว
                        </button>
                        <button
                          onClick={() => void doAction(`/api/admin/reports/${rep.id}/status`, { status: 'DISMISSED' }, 'ยกเลิกเคส')}
                          className="px-2 py-0.5 bg-zinc-700 rounded font-bold"
                        >
                          ปิดเคส
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: AUDIT */}
        {tab === 'audit' && (
          <div className="rounded-xl border border-amber-500/35 bg-[#231438] p-4 space-y-2 text-xs overflow-x-auto">
            <h2 className="font-bold text-amber-300 text-sm">Audit Log (บันทึกถาวร — ไม่สามารถลบได้)</h2>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-amber-500/40 text-amber-300">
                  <th className="p-2">เวลา</th>
                  <th className="p-2">แอดมิน</th>
                  <th className="p-2">การกระทำ</th>
                  <th className="p-2">เป้าหมาย</th>
                  <th className="p-2">เหตุผล</th>
                  <th className="p-2">IP</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((l) => (
                  <tr key={l.id} className="border-b border-white/10">
                    <td className="p-2 whitespace-nowrap">{new Date(l.createdAt).toLocaleString('th-TH')}</td>
                    <td className="p-2">{l.actor?.username} ({l.actor?.role})</td>
                    <td className="p-2 text-amber-300 font-bold">{l.action}</td>
                    <td className="p-2">{l.targetType}:{l.targetId || '-'}</td>
                    <td className="p-2">{l.reason}</td>
                    <td className="p-2">{l.ipAddress}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
