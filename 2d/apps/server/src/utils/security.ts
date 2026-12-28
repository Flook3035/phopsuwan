import { JobClass } from '@phop-suwan/database';

export function serializeJsonSafe<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (_key, value) =>
      typeof value === 'bigint' ? value.toString() : value
    )
  );
}

export function getExpectedMaxStatPoints(level: number, rebirths: number): number {
  const baseStats = 6 * 5;
  const perLevel = (level - 1) * 4;
  const rebirthBonus = rebirths * 15;
  return baseStats + perLevel + rebirthBonus;
}

export function sanitizeChatText(input: string): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
}

export function canClassUseSakYant(jobClass: JobClass | string): boolean {
  return jobClass === 'THAI_MARTIAL_ARTS';
}

export function extractClientIp(forwardedFor: string | string[] | undefined, fallback?: string): string {
  if (typeof forwardedFor === 'string') return forwardedFor.split(',')[0].trim();
  if (Array.isArray(forwardedFor) && forwardedFor.length > 0) return forwardedFor[0].trim();
  return fallback || 'unknown';
}
