// v131: the lesson lengths used last (pure, unit-tested); kept on the device.
export const RECENT_KEY = 'teachy-durations';
export const RECENT_MAX = 5;
const clean = (l: unknown[]) => [...new Set(l.filter((n): n is number => Number.isInteger(n) && (n as number) >= 10 && (n as number) <= 480))].slice(0, RECENT_MAX);
/** null = nothing stored yet; an empty list means the teacher removed them all. */
export function readRecent(json: string | null): number[] | null {
  try { const x = JSON.parse(json || 'null'); return Array.isArray(x) ? clean(x) : null; } catch { return null; }
}
export const addRecent = (list: number[], m: number) => clean([m, ...list]);
export const seedRecent = (lessons: number[]) => clean(lessons);
