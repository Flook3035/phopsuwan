import crypto from 'crypto';
import bcrypt from 'bcryptjs';

// In-memory Prisma replacement for environments without PostgreSQL.
// All records live in memory and reset when the container restarts.

export const Role = {
  USER: 'USER',
  MOD: 'MOD',
  ADMIN: 'ADMIN',
  SUPERADMIN: 'SUPERADMIN',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const JobClass = {
  THAI_MARTIAL_ARTS: 'THAI_MARTIAL_ARTS',
  NECROMANCER_OCCULT: 'NECROMANCER_OCCULT',
  WILD_HUNTER: 'WILD_HUNTER',
  SPIRIT_SUMMONER: 'SPIRIT_SUMMONER',
  LEK_LAI_WARLORD: 'LEK_LAI_WARLORD',
  ARCANE_ENGINEER: 'ARCANE_ENGINEER',
  MYSTIC_MINSTREL: 'MYSTIC_MINSTREL',
  AYUTTHAYA_SHADOW: 'AYUTTHAYA_SHADOW',
} as const;
export type JobClass = (typeof JobClass)[keyof typeof JobClass];

export const BanType = {
  TEMPORARY: 'TEMPORARY',
  PERMANENT: 'PERMANENT',
  IP_BAN: 'IP_BAN',
} as const;
export type BanType = (typeof BanType)[keyof typeof BanType];

export namespace Prisma {
  export type InputJsonValue = string | number | boolean | Record<string, unknown> | unknown[] | null;
}

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: Role;
  lastIp: string | null;
  isMuted: boolean;
  muteUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionRecord {
  id: string;
  userId: string;
  refreshToken: string;
  ipAddress: string;
  userAgent: string | null;
  isActive: boolean;
  expiresAt: Date;
  createdAt: Date;
}

export interface BanRecord {
  id: string;
  userId: string | null;
  ipAddress: string | null;
  type: BanType;
  reason: string;
  issuedBy: string;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
}

export interface CharacterRecord {
  id: string;
  userId: string;
  name: string;
  jobClass: JobClass;
  subStyle: string | null;
  level: number;
  exp: bigint;
  rankTier: number;
  rebirths: number;
  gold: bigint;
  regionId: string;
  posX: number;
  posY: number;
  statStr: number;
  statAgi: number;
  statInt: number;
  statVit: number;
  statLuk: number;
  statSpirit: number;
  statPoints: number;
  preceptsLevel: number;
  khongKuenGauge: number;
  gachaTotalPulls: number;
  gachaPityCount: number;
  appearance: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryRecord {
  id: string;
  characterId: string;
  itemId: string;
  quantity: number;
  enhancement: number;
  reforgeData: unknown;
  isEquipped: boolean;
}

export interface SakYantRecord {
  id: string;
  characterId: string;
  slot: number;
  yantId: string;
  inkTier: number;
}

export interface TradeLogRecord {
  id: string;
  senderId: string;
  receiverId: string;
  senderGold: bigint;
  receiverGold: bigint;
  senderItems: unknown;
  receiverItems: unknown;
  status: string;
  createdAt: Date;
}

export interface GachaLogRecord {
  id: string;
  characterId: string;
  bannerId: string;
  itemId: string;
  rarity: number;
  pityAtPull: number;
  createdAt: Date;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetId: string;
  category: string;
  description: string;
  status: string;
  createdAt: Date;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string | null;
  oldValue: unknown;
  newValue: unknown;
  reason: string;
  ipAddress: string;
  createdAt: Date;
}

function cuid(): string {
  return 'c' + crypto.randomBytes(12).toString('hex');
}

const store = {
  users: [] as UserRecord[],
  sessions: [] as SessionRecord[],
  bans: [] as BanRecord[],
  characters: [] as CharacterRecord[],
  inventories: [] as InventoryRecord[],
  sakYants: [] as SakYantRecord[],
  tradeLogs: [] as TradeLogRecord[],
  gachaLogs: [] as GachaLogRecord[],
  reports: [] as ReportRecord[],
  auditLogs: [] as AuditLogRecord[],
};

// Seed default SUPERADMIN account (matches prisma/seed.ts)
function seedDefaultAdmin() {
  if (store.users.some((u) => u.username === 'superadmin')) return;
  const now = new Date();
  store.users.push({
    id: cuid(),
    username: 'superadmin',
    email: 'admin@phopsuwan.game',
    passwordHash: bcrypt.hashSync('SuperAdmin@PhopSuwan2026!', 10),
    role: Role.SUPERADMIN,
    lastIp: null,
    isMuted: false,
    muteUntil: null,
    createdAt: now,
    updatedAt: now,
  });
}

seedDefaultAdmin();

function matchesWhere(record: Record<string, any>, where?: Record<string, any>, relationResolver?: (key: string, row: any) => any): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === 'OR' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesWhere(record, sub, relationResolver))) return false;
      continue;
    }
    if (key === 'AND' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchesWhere(record, sub, relationResolver))) return false;
      continue;
    }
    const val = record[key];
    if (cond && typeof cond === 'object' && !(cond instanceof Date) && typeof cond !== 'bigint') {
      if ('some' in cond && relationResolver) {
        const rel = relationResolver(key, record);
        if (!Array.isArray(rel) || !rel.some((item) => matchesWhere(item, cond.some))) return false;
        continue;
      }
      if ('contains' in cond) {
        if (typeof val !== 'string') return false;
        const needle = String(cond.contains);
        if (cond.mode === 'insensitive') {
          if (!val.toLowerCase().includes(needle.toLowerCase())) return false;
        } else if (!val.includes(needle)) {
          return false;
        }
        continue;
      }
      if ('gt' in cond) {
        if (val == null) return false;
        if (val instanceof Date && cond.gt instanceof Date) {
          if (!(val.getTime() > cond.gt.getTime())) return false;
        } else if (!(val > cond.gt)) {
          return false;
        }
        continue;
      }
      if ('gte' in cond) {
        if (val == null) return false;
        if (val instanceof Date && cond.gte instanceof Date) {
          if (!(val.getTime() >= cond.gte.getTime())) return false;
        } else if (!(val >= cond.gte)) {
          return false;
        }
        continue;
      }
    }
    if (val instanceof Date && cond instanceof Date) {
      if (val.getTime() !== cond.getTime()) return false;
    } else if (val !== cond) {
      return false;
    }
  }
  return true;
}

function applySelect<T extends Record<string, any>>(row: T, select?: Record<string, boolean>): any {
  if (!select) return { ...row };
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(select)) {
    if (v) out[k] = row[k];
  }
  return out;
}

function sortRows<T extends Record<string, any>>(rows: T[], orderBy?: Record<string, 'asc' | 'desc'>): T[] {
  if (!orderBy) return rows;
  const entries = Object.entries(orderBy);
  if (entries.length === 0) return rows;
  const [field, dir] = entries[0];
  return [...rows].sort((a, b) => {
    const av = a[field];
    const bv = b[field];
    const an = av instanceof Date ? av.getTime() : av;
    const bn = bv instanceof Date ? bv.getTime() : bv;
    if (an < bn) return dir === 'asc' ? -1 : 1;
    if (an > bn) return dir === 'asc' ? 1 : -1;
    return 0;
  });
}

function hydrateCharacter(ch: CharacterRecord, include?: Record<string, any>): any {
  if (!include) return { ...ch };
  const out: Record<string, any> = { ...ch };
  if (include.sakYants) {
    out.sakYants = store.sakYants.filter((s) => s.characterId === ch.id).map((s) => ({ ...s }));
  }
  if (include.inventory) {
    out.inventory = store.inventories.filter((i) => i.characterId === ch.id).map((i) => ({ ...i }));
  }
  if (include.user) {
    const u = store.users.find((x) => x.id === ch.userId) || null;
    out.user = u ? (typeof include.user === 'object' && include.user.select ? applySelect(u, include.user.select) : { ...u }) : null;
  }
  if (include.gachaLogs) {
    let logs = store.gachaLogs.filter((g) => g.characterId === ch.id);
    if (typeof include.gachaLogs === 'object') {
      logs = sortRows(logs, include.gachaLogs.orderBy);
      if (include.gachaLogs.take) logs = logs.slice(0, include.gachaLogs.take);
    }
    out.gachaLogs = logs.map((g) => ({ ...g }));
  }
  if (include.tradesOut) {
    let trades = store.tradeLogs.filter((t) => t.senderId === ch.id);
    if (typeof include.tradesOut === 'object') {
      trades = sortRows(trades, include.tradesOut.orderBy);
      if (include.tradesOut.take) trades = trades.slice(0, include.tradesOut.take);
    }
    out.tradesOut = trades.map((t) => ({ ...t }));
  }
  return out;
}

function hydrateUser(u: UserRecord, include?: Record<string, any>): any {
  if (!include) return { ...u };
  const out: Record<string, any> = { ...u };
  if (include.bans) {
    const banWhere = typeof include.bans === 'object' ? include.bans.where : undefined;
    out.bans = store.bans
      .filter((b) => b.userId === u.id && matchesWhere(b, banWhere))
      .map((b) => ({ ...b }));
  }
  if (include.characters) {
    const chInclude = typeof include.characters === 'object' ? include.characters.include : undefined;
    out.characters = store.characters
      .filter((c) => c.userId === u.id)
      .map((c) => hydrateCharacter(c, chInclude));
  }
  return out;
}

function userRelationResolver(key: string, row: UserRecord) {
  if (key === 'characters') return store.characters.filter((c) => c.userId === row.id);
  return undefined;
}

const prismaModels = {
  user: {
    async findFirst(args: { where?: Record<string, any>; include?: Record<string, any>; select?: Record<string, boolean> } = {}) {
      const row = store.users.find((u) => matchesWhere(u, args.where, userRelationResolver));
      if (!row) return null;
      return args.select ? applySelect(row, args.select) : hydrateUser(row, args.include);
    },
    async findUnique(args: { where: { id?: string; username?: string; email?: string }; include?: Record<string, any>; select?: Record<string, boolean> }) {
      const row = store.users.find((u) => matchesWhere(u, args.where, userRelationResolver));
      if (!row) return null;
      return args.select ? applySelect(row, args.select) : hydrateUser(row, args.include);
    },
    async findMany(args: { where?: Record<string, any>; take?: number; orderBy?: Record<string, 'asc' | 'desc'>; include?: Record<string, any> } = {}) {
      let rows = store.users.filter((u) => matchesWhere(u, args.where, userRelationResolver));
      rows = sortRows(rows, args.orderBy);
      if (args.take) rows = rows.slice(0, args.take);
      return rows.map((u) => hydrateUser(u, args.include));
    },
    async create(args: { data: Partial<UserRecord> & { username: string; email: string; passwordHash: string }; select?: Record<string, boolean> }) {
      const now = new Date();
      const row: UserRecord = {
        id: cuid(),
        username: args.data.username,
        email: args.data.email,
        passwordHash: args.data.passwordHash,
        role: args.data.role ?? Role.USER,
        lastIp: args.data.lastIp ?? null,
        isMuted: args.data.isMuted ?? false,
        muteUntil: args.data.muteUntil ?? null,
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(row);
      return args.select ? applySelect(row, args.select) : { ...row };
    },
    async update(args: { where: { id: string }; data: Partial<UserRecord> }) {
      const row = store.users.find((u) => u.id === args.where.id);
      if (!row) throw new Error('User not found');
      Object.assign(row, args.data, { updatedAt: new Date() });
      return { ...row };
    },
    async count(args: { where?: Record<string, any> } = {}) {
      return store.users.filter((u) => matchesWhere(u, args.where, userRelationResolver)).length;
    },
  },

  session: {
    async findUnique(args: { where: { id?: string; refreshToken?: string }; include?: { user?: boolean } }) {
      const row = store.sessions.find((s) => matchesWhere(s, args.where));
      if (!row) return null;
      const out: any = { ...row };
      if (args.include?.user) {
        const u = store.users.find((x) => x.id === row.userId) || null;
        out.user = u ? { ...u } : null;
      }
      return out;
    },
    async create(args: { data: Omit<SessionRecord, 'id' | 'createdAt' | 'isActive'> & { isActive?: boolean } }) {
      const row: SessionRecord = {
        id: cuid(),
        userId: args.data.userId,
        refreshToken: args.data.refreshToken,
        ipAddress: args.data.ipAddress,
        userAgent: args.data.userAgent ?? null,
        isActive: args.data.isActive ?? true,
        expiresAt: args.data.expiresAt,
        createdAt: new Date(),
      };
      store.sessions.push(row);
      return { ...row };
    },
    async update(args: { where: { id: string }; data: Partial<SessionRecord> }) {
      const row = store.sessions.find((s) => s.id === args.where.id);
      if (!row) throw new Error('Session not found');
      Object.assign(row, args.data);
      return { ...row };
    },
    async updateMany(args: { where?: Record<string, any>; data: Partial<SessionRecord> }) {
      let count = 0;
      for (const s of store.sessions) {
        if (matchesWhere(s, args.where)) {
          Object.assign(s, args.data);
          count++;
        }
      }
      return { count };
    },
  },

  ban: {
    async findFirst(args: { where?: Record<string, any> } = {}) {
      const row = store.bans.find((b) => matchesWhere(b, args.where));
      return row ? { ...row } : null;
    },
    async findMany(args: { where?: Record<string, any>; orderBy?: Record<string, 'asc' | 'desc'>; take?: number } = {}) {
      let rows = store.bans.filter((b) => matchesWhere(b, args.where));
      rows = sortRows(rows, args.orderBy);
      if (args.take) rows = rows.slice(0, args.take);
      return rows.map((b) => ({ ...b }));
    },
    async create(args: { data: Omit<BanRecord, 'id' | 'createdAt'> }) {
      const row: BanRecord = {
        id: cuid(),
        userId: args.data.userId ?? null,
        ipAddress: args.data.ipAddress ?? null,
        type: args.data.type,
        reason: args.data.reason,
        issuedBy: args.data.issuedBy,
        expiresAt: args.data.expiresAt ?? null,
        isActive: args.data.isActive ?? true,
        createdAt: new Date(),
      };
      store.bans.push(row);
      return { ...row };
    },
    async update(args: { where: { id: string }; data: Partial<BanRecord> }) {
      const row = store.bans.find((b) => b.id === args.where.id);
      if (!row) throw new Error('Ban not found');
      Object.assign(row, args.data);
      return { ...row };
    },
    async updateMany(args: { where?: Record<string, any>; data: Partial<BanRecord> }) {
      let count = 0;
      for (const b of store.bans) {
        if (matchesWhere(b, args.where)) {
          Object.assign(b, args.data);
          count++;
        }
      }
      return { count };
    },
  },

  character: {
    async findFirst(args: { where?: Record<string, any>; include?: Record<string, any> } = {}) {
      const row = store.characters.find((c) => matchesWhere(c, args.where));
      return row ? hydrateCharacter(row, args.include) : null;
    },
    async findUnique(args: { where: { id?: string; name?: string }; include?: Record<string, any> }) {
      const row = store.characters.find((c) => matchesWhere(c, args.where));
      return row ? hydrateCharacter(row, args.include) : null;
    },
    async findMany(args: { where?: Record<string, any>; include?: Record<string, any>; orderBy?: Record<string, 'asc' | 'desc'> } = {}) {
      let rows = store.characters.filter((c) => matchesWhere(c, args.where));
      rows = sortRows(rows, args.orderBy);
      return rows.map((c) => hydrateCharacter(c, args.include));
    },
    async create(args: { data: Partial<CharacterRecord> & { userId: string; name: string; jobClass: JobClass } }) {
      const now = new Date();
      const row: CharacterRecord = {
        id: cuid(),
        userId: args.data.userId,
        name: args.data.name,
        jobClass: args.data.jobClass,
        subStyle: args.data.subStyle ?? null,
        level: args.data.level ?? 1,
        exp: args.data.exp ?? BigInt(0),
        rankTier: args.data.rankTier ?? 1,
        rebirths: args.data.rebirths ?? 0,
        gold: args.data.gold ?? BigInt(0),
        regionId: args.data.regionId ?? 'old_market',
        posX: args.data.posX ?? 100,
        posY: args.data.posY ?? 400,
        statStr: args.data.statStr ?? 5,
        statAgi: args.data.statAgi ?? 5,
        statInt: args.data.statInt ?? 5,
        statVit: args.data.statVit ?? 5,
        statLuk: args.data.statLuk ?? 5,
        statSpirit: args.data.statSpirit ?? 5,
        statPoints: args.data.statPoints ?? 0,
        preceptsLevel: args.data.preceptsLevel ?? 5,
        khongKuenGauge: args.data.khongKuenGauge ?? 0,
        gachaTotalPulls: args.data.gachaTotalPulls ?? 0,
        gachaPityCount: args.data.gachaPityCount ?? 0,
        appearance: args.data.appearance ?? null,
        createdAt: now,
        updatedAt: now,
      };
      store.characters.push(row);
      return { ...row };
    },
    async update(args: { where: { id: string }; data: Partial<CharacterRecord> }) {
      const row = store.characters.find((c) => c.id === args.where.id);
      if (!row) throw new Error('Character not found');
      Object.assign(row, args.data, { updatedAt: new Date() });
      return { ...row };
    },
    async count(args: { where?: Record<string, any> } = {}) {
      return store.characters.filter((c) => matchesWhere(c, args.where)).length;
    },
    async aggregate(args: { _sum?: { gold?: boolean } }) {
      const totalGold = store.characters.reduce((acc, c) => acc + c.gold, BigInt(0));
      return {
        _sum: {
          gold: args._sum?.gold ? totalGold : null,
        },
      };
    },
  },

  inventory: {
    async findFirst(args: { where?: Record<string, any> } = {}) {
      const row = store.inventories.find((i) => matchesWhere(i, args.where));
      return row ? { ...row } : null;
    },
    async findMany(args: { where?: Record<string, any> } = {}) {
      return store.inventories.filter((i) => matchesWhere(i, args.where)).map((i) => ({ ...i }));
    },
    async create(args: { data: Partial<InventoryRecord> & { characterId: string; itemId: string } }) {
      const row: InventoryRecord = {
        id: cuid(),
        characterId: args.data.characterId,
        itemId: args.data.itemId,
        quantity: args.data.quantity ?? 1,
        enhancement: args.data.enhancement ?? 0,
        reforgeData: args.data.reforgeData ?? null,
        isEquipped: args.data.isEquipped ?? false,
      };
      store.inventories.push(row);
      return { ...row };
    },
    async createMany(args: { data: Array<Partial<InventoryRecord> & { characterId: string; itemId: string }> }) {
      for (const item of args.data) {
        store.inventories.push({
          id: cuid(),
          characterId: item.characterId,
          itemId: item.itemId,
          quantity: item.quantity ?? 1,
          enhancement: item.enhancement ?? 0,
          reforgeData: item.reforgeData ?? null,
          isEquipped: item.isEquipped ?? false,
        });
      }
      return { count: args.data.length };
    },
    async update(args: { where: { id: string }; data: Partial<InventoryRecord> }) {
      const row = store.inventories.find((i) => i.id === args.where.id);
      if (!row) throw new Error('Inventory item not found');
      Object.assign(row, args.data);
      return { ...row };
    },
    async delete(args: { where: { id: string } }) {
      const idx = store.inventories.findIndex((i) => i.id === args.where.id);
      if (idx === -1) throw new Error('Inventory item not found');
      const [removed] = store.inventories.splice(idx, 1);
      return removed;
    },
  },

  sakYant: {
    async upsert(args: {
      where: { characterId_slot: { characterId: string; slot: number } };
      update: Partial<SakYantRecord>;
      create: Omit<SakYantRecord, 'id'>;
    }) {
      const { characterId, slot } = args.where.characterId_slot;
      const existing = store.sakYants.find((s) => s.characterId === characterId && s.slot === slot);
      if (existing) {
        Object.assign(existing, args.update);
        return { ...existing };
      }
      const created: SakYantRecord = { id: cuid(), ...args.create };
      store.sakYants.push(created);
      return { ...created };
    },
    async deleteMany(args: { where?: Record<string, any> } = {}) {
      const before = store.sakYants.length;
      store.sakYants = store.sakYants.filter((s) => !matchesWhere(s, args.where));
      return { count: before - store.sakYants.length };
    },
  },

  gachaLog: {
    async create(args: { data: Omit<GachaLogRecord, 'id' | 'createdAt'> }) {
      const row: GachaLogRecord = { id: cuid(), ...args.data, createdAt: new Date() };
      store.gachaLogs.push(row);
      return { ...row };
    },
  },

  tradeLog: {
    async create(args: { data: Omit<TradeLogRecord, 'id' | 'createdAt'> }) {
      const row: TradeLogRecord = { id: cuid(), ...args.data, createdAt: new Date() };
      store.tradeLogs.push(row);
      return { ...row };
    },
  },

  report: {
    async findMany(args: { take?: number; orderBy?: Record<string, 'asc' | 'desc'>; include?: Record<string, any> } = {}) {
      let rows = sortRows(store.reports, args.orderBy);
      if (args.take) rows = rows.slice(0, args.take);
      return rows.map((r) => {
        const out: any = { ...r };
        if (args.include?.reporter) {
          const u = store.users.find((x) => x.id === r.reporterId) || null;
          out.reporter = u ? (args.include.reporter.select ? applySelect(u, args.include.reporter.select) : { ...u }) : null;
        }
        if (args.include?.target) {
          const u = store.users.find((x) => x.id === r.targetId) || null;
          out.target = u ? (args.include.target.select ? applySelect(u, args.include.target.select) : { ...u }) : null;
        }
        return out;
      });
    },
    async create(args: { data: Omit<ReportRecord, 'id' | 'createdAt' | 'status'> & { status?: string } }) {
      const row: ReportRecord = {
        id: cuid(),
        reporterId: args.data.reporterId,
        targetId: args.data.targetId,
        category: args.data.category,
        description: args.data.description,
        status: args.data.status ?? 'OPEN',
        createdAt: new Date(),
      };
      store.reports.push(row);
      return { ...row };
    },
    async update(args: { where: { id: string }; data: Partial<ReportRecord> }) {
      const row = store.reports.find((r) => r.id === args.where.id);
      if (!row) throw new Error('Report not found');
      Object.assign(row, args.data);
      return { ...row };
    },
    async count(args: { where?: Record<string, any> } = {}) {
      return store.reports.filter((r) => matchesWhere(r, args.where)).length;
    },
  },

  auditLog: {
    async findMany(args: { take?: number; orderBy?: Record<string, 'asc' | 'desc'>; include?: Record<string, any> } = {}) {
      let rows = sortRows(store.auditLogs, args.orderBy);
      if (args.take) rows = rows.slice(0, args.take);
      return rows.map((l) => {
        const out: any = { ...l };
        if (args.include?.actor) {
          const u = store.users.find((x) => x.id === l.actorId) || null;
          out.actor = u ? (args.include.actor.select ? applySelect(u, args.include.actor.select) : { ...u }) : null;
        }
        return out;
      });
    },
    async create(args: { data: Omit<AuditLogRecord, 'id' | 'createdAt' | 'targetId' | 'oldValue' | 'newValue'> & { targetId?: string | null; oldValue?: unknown; newValue?: unknown } }) {
      const row: AuditLogRecord = {
        id: cuid(),
        actorId: args.data.actorId,
        action: args.data.action,
        targetType: args.data.targetType,
        targetId: args.data.targetId ?? null,
        oldValue: args.data.oldValue ?? null,
        newValue: args.data.newValue ?? null,
        reason: args.data.reason,
        ipAddress: args.data.ipAddress,
        createdAt: new Date(),
      };
      store.auditLogs.push(row);
      return { ...row };
    },
  },
};

export const prisma = {
  ...prismaModels,

  async $transaction<T>(fn: (tx: typeof prismaModels) => Promise<T>): Promise<T> {
    return fn(prismaModels);
  },

  async $disconnect(): Promise<void> {
    return;
  },
};
