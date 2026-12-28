import { ITEMS } from '@phop-suwan/shared';

interface Props {
  itemId: string;
  size?: number;
}

export function rarityClasses(tier: number) {
  switch (tier) {
    case 4:
      return { border: 'border-amber-400', bg: 'bg-amber-950/50', text: 'text-amber-300', badge: 'bg-amber-500/25 text-amber-200', label: 'ตำนาน' };
    case 3:
      return { border: 'border-purple-400', bg: 'bg-purple-950/45', text: 'text-purple-200', badge: 'bg-purple-500/25 text-purple-200', label: 'หายาก' };
    case 2:
      return { border: 'border-sky-400', bg: 'bg-sky-950/40', text: 'text-sky-200', badge: 'bg-sky-500/25 text-sky-200', label: 'อาคม' };
    default:
      return { border: 'border-amber-200/30', bg: 'bg-[#2a1a46]/80', text: 'text-amber-50', badge: 'bg-white/10 text-amber-100/80', label: 'ทั่วไป' };
  }
}

export function ItemIcon({ itemId, size = 34 }: Props) {
  const item = ITEMS[itemId];
  const color =
    item?.tier === 4 ? '#facc15' : item?.tier === 3 ? '#c084fc' : item?.tier === 2 ? '#38bdf8' : '#e2e8f0';

  const draw = () => {
    if (itemId.includes('potion_hp')) {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <rect x="9" y="3" width="6" height="4" fill="#d97706" stroke="#2c1540" strokeWidth="1.5" />
          <path d="M9 7 L5 13 A6 6 0 0 0 19 13 L15 7 Z" fill="#ef4444" stroke="#2c1540" strokeWidth="1.8" />
          <rect x="8" y="13" width="4" height="3" rx="1" fill="#fca5a5" />
        </svg>
      );
    }
    if (itemId.includes('potion_mp')) {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <rect x="9" y="3" width="6" height="4" fill="#fbbf24" stroke="#2c1540" strokeWidth="1.5" />
          <path d="M9 7 L5 13 A6 6 0 0 0 19 13 L15 7 Z" fill="#38bdf8" stroke="#2c1540" strokeWidth="1.8" />
          <rect x="8" y="13" width="4" height="3" rx="1" fill="#bae6fd" />
        </svg>
      );
    }
    if (item?.weaponKind === 'rope_wraps') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <rect x="5" y="6" width="14" height="12" rx="3" fill="#f5efe2" stroke="#2c1540" strokeWidth="1.8" />
          <rect x="5" y="10" width="14" height="3" fill="#dc2626" />
          <rect x="6" y="7" width="12" height="2" fill="#fbbf24" />
        </svg>
      );
    }
    if (item?.weaponKind === 'krabi' || item?.weaponKind === 'relic_sword') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M5 19 L17 7 L20 4 L18 9 L7 20 Z" fill={item.weaponKind === 'relic_sword' ? '#fde047' : '#e2e8f0'} stroke="#2c1540" strokeWidth="1.6" />
          <rect x="4" y="14" width="6" height="2.5" transform="rotate(-45 7 15)" fill="#fbbf24" stroke="#2c1540" strokeWidth="1" />
        </svg>
      );
    }
    if (item?.weaponKind === 'greatsword') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M8 16 L17 4 L21 3 L19 7 L10 18 Z" fill="#cbd5e1" stroke="#2c1540" strokeWidth="1.6" />
          <line x1="10" y1="15" x2="18" y2="6" stroke="#fde047" strokeWidth="1.2" />
          <path d="M5 12 L13 20" stroke="#f59e0b" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="4" y1="20" x2="9" y2="15" stroke="#991b1b" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    }
    if (item?.weaponKind === 'halberd') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <line x1="4" y1="20" x2="18" y2="6" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M13 7 Q16 2 21 5 Q18 9 14 10 Z" fill="#38bdf8" stroke="#2c1540" strokeWidth="1.4" />
          <polygon points="16,8 21,3 18,9" fill="#f8fafc" stroke="#2c1540" strokeWidth="1" />
          <line x1="13" y1="11" x2="11" y2="15" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    if (item?.weaponKind === 'staff') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <line x1="6" y1="20" x2="17" y2="6" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="17.5" cy="6" r="4" fill="#a855f7" stroke="#2c1540" strokeWidth="1.5" />
          <circle cx="16.5" cy="5" r="1.4" fill="#f3e8ff" />
        </svg>
      );
    }
    if (item?.weaponKind === 'bow') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M8 4 Q19 12 8 20" fill="none" stroke="#15803d" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="8" y1="4" x2="8" y2="20" stroke="#fef3c7" strokeWidth="1.4" />
          <line x1="5" y1="12" x2="19" y2="12" stroke="#facc15" strokeWidth="1.8" />
        </svg>
      );
    }
    if (item?.weaponKind === 'spear') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <line x1="4" y1="20" x2="16" y2="8" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="14,10 21,3 17,11" fill="#10b981" stroke="#2c1540" strokeWidth="1.4" />
        </svg>
      );
    }
    if (item?.weaponKind === 'lute') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <circle cx="9" cy="15" r="5" fill="#d97706" stroke="#2c1540" strokeWidth="1.6" />
          <line x1="12" y1="12" x2="19" y2="5" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
          <circle cx="9" cy="15" r="1.6" fill="#fef08a" />
        </svg>
      );
    }
    if (item?.weaponKind === 'daggers') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M6 18 L12 12 L15 7 L11 11 L7 14 Z" fill="#c084fc" stroke="#2c1540" strokeWidth="1.5" />
          <path d="M18 18 L12 12 L9 7 L13 11 L17 14 Z" fill="#e9d5ff" stroke="#2c1540" strokeWidth="1.5" />
        </svg>
      );
    }
    if (item?.weaponKind === 'hammer') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <line x1="5" y1="19" x2="15" y2="9" stroke="#475569" strokeWidth="3" />
          <rect x="11" y="3" width="10" height="8" rx="1.5" transform="rotate(45 16 7)" fill="#334155" stroke="#fbbf24" strokeWidth="1.5" />
          <circle cx="16" cy="7" r="2" fill="#38bdf8" />
        </svg>
      );
    }
    if (itemId === 'krasue_ember') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M12 3 Q19 10 17 16 A5 5 0 0 1 7 16 Q5 11 12 3 Z" fill="#f97316" stroke="#2c1540" strokeWidth="1.6" />
          <circle cx="12" cy="15" r="3" fill="#fef08a" />
        </svg>
      );
    }
    if (itemId === 'naga_scale') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M12 3 L20 11 L12 21 L4 11 Z" fill="#10b981" stroke="#2c1540" strokeWidth="1.6" />
          <path d="M12 6 L16 11 L12 17 L8 11 Z" fill="#5eead4" />
        </svg>
      );
    }
    if (itemId === 'yaksha_horn') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M7 19 Q9 9 19 4 Q16 12 14 20 Z" fill="#f59e0b" stroke="#2c1540" strokeWidth="1.6" />
          <path d="M11 15 L15 8" stroke="#fef08a" strokeWidth="1.5" />
        </svg>
      );
    }
    if (itemId === 'herb_wan') {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <path d="M12 20 Q5 12 8 5 Q14 5 17 11 Q16 17 12 20 Z" fill="#22c55e" stroke="#2c1540" strokeWidth="1.6" />
          <line x1="12" y1="20" x2="12" y2="8" stroke="#bbf7d0" strokeWidth="1.5" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" width={size} height={size}>
        <polygon points="12,3 20,9 17,20 7,20 4,9" fill={color} stroke="#2c1540" strokeWidth="1.8" />
        <polygon points="12,6 16,10 14,16 10,16 8,10" fill="rgba(255,255,255,0.45)" />
      </svg>
    );
  };

  return (
    <div
      className="shrink-0 rounded-lg bg-[#1a0f2e]/90 border border-white/15 flex items-center justify-center"
      style={{ width: size + 10, height: size + 10 }}
    >
      {draw()}
    </div>
  );
}
