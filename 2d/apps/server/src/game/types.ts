import type { JobClass } from '@phop-suwan/database';
import type { ElementType, WeaponKind } from '@phop-suwan/shared';

export interface ActivePlayerEntity {
  socketId: string;
  userId: string;
  username: string;
  ipAddress: string;
  role: string;
  characterId: string;
  name: string;
  jobClass: JobClass;
  subStyle: string | null;
  appearance: unknown;
  level: number;
  exp: number;
  gold: number;
  statPoints: number;
  rankTier: number;
  equippedWeaponId: string | null;
  equippedWeaponKind: WeaponKind;
  weaponBonus: { str: number; agi: number; int: number; vit: number; luk: number; spirit: number };
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  animState: 'idle' | 'run' | 'jump' | 'attack' | 'parry' | 'hit';
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  str: number;
  agi: number;
  int: number;
  vit: number;
  luk: number;
  spirit: number;
  preceptsLevel: number;
  khongKuenGauge: number;
  sakYants: Array<{ slot: number; yantId: string; inkTier: number }>;
  parryWindowUntil: number;
  superArmorUntil: number;
  stealthUntil: number;
  attackBuffUntil: number;
  lastMovePacketAt: number;
  skillCooldowns: Map<string, number>;
  isMuted: boolean;
  muteUntil: Date | null;
  worldBossRuns: number;
  summonsCount: number;
}

export type MobAiState = 'idle' | 'walk' | 'windup' | 'attack' | 'hit' | 'dead';

export interface MobTelegraphZone {
  kind: 'ground_zone' | 'pillar' | 'wave' | 'slam';
  x: number;
  y: number;
  width: number;
  height: number;
  labelTh: string;
  color: number;
  startedAt: number;
  expiresAt: number;
  attackKey: string;
}

export interface MobPendingAttack {
  attackKey: string;
  labelTh: string;
  triggerAt: number;
  damageMult: number;
  color: number;
  vfxType: 'SLASH' | 'SIGIL' | 'SMOKE' | 'SHOT' | 'WAVE' | 'BURST' | 'SONG';
  zones: Array<{ x: number; y: number; width: number; height: number; kind: 'ground_zone' | 'pillar' | 'wave' | 'slam' }>;
}

export interface MobEntity {
  id: string;
  templateId: string;
  nameTh: string;
  spriteKey: string;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  attack: number;
  expReward: number;
  goldReward: number;
  element: ElementType;
  isBoss: boolean;
  isWorldBoss: boolean;
  width: number;
  height: number;
  armorShredUntil: number;
  lastAttackAt: number;
  respawnAt: number | null;
  aiState: MobAiState;
  aiStateUntil: number;
  hitUntil: number;
  deadUntil: number;
  phase: 1 | 2;
  attackPatternIdx: number;
  pendingAttack: MobPendingAttack | null;
  telegraphs: MobTelegraphZone[];
}

export interface SummonEntity {
  id: string;
  ownerSocketId: string;
  type: 'KWAI_THANU' | 'HUN_PHAYON' | 'NOK_HASADILING' | 'TURRET';
  x: number;
  y: number;
  expiresAt: number;
  lastShotAt: number;
  damage: number;
}

export interface LootDropEntity {
  id: string;
  itemId: string;
  nameTh: string;
  tier: 1 | 2 | 3 | 4;
  itemType: 'WEAPON' | 'ARMOR' | 'CONSUMABLE' | 'MATERIAL' | 'RELIC' | 'PET';
  x: number;
  y: number;
  ownerSocketId?: string;
  expiresAt: number;
}

export interface GameRoomState {
  roomId: string;
  regionId: string;
  shardNumber: number;
  nameTh: string;
  minRank: number;
  isPvp: boolean;
  maxClients: number;
  maintenance: boolean;
  players: Map<string, ActivePlayerEntity>;
  mobs: Map<string, MobEntity>;
  summons: Map<string, SummonEntity>;
  lootDrops: Map<string, LootDropEntity>;
}

export interface GlobalEventState {
  bloodMoonActive: boolean;
  lanternExpX2Active: boolean;
  maintenanceMode: boolean;
  nextWorldBossAt: number;
  recentBroadcasts: Array<{ id: string; message: string; severity: string; createdAt: number }>;
}
