// v163: did the learner do the daily exercises? (pure, unit-tested) Only what was stored when a round was finished counts.
export type DailySession = {created_at: string; score: number; total: number; details?: {day?: string} | null};
const local = (d: Date) => d.toLocaleDateString('en-CA');
/** The learner's own calendar day; older rows without it: the day it was saved. */
export const sessionDay = (s: Pick<DailySession, 'created_at' | 'details'>) => s.details?.day || local(new Date(s.created_at));
export type DoneDay = {day: string; done: boolean; score: number; total: number};
/** The last n days, today last. */
export function doneDays(sessions: DailySession[], today: string, n = 7): DoneDay[] {
  return Array.from({length: n}, (_, i) => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() - (n - 1 - i)); const day = local(d), s = sessions.find(x => sessionDay(x) === day); return {day, done: !!s, score: s?.score || 0, total: s?.total || 0}; });
}
/** The last day with a finished round, or null. */
export const lastDone = (sessions: DailySession[]) => sessions.map(sessionDay).sort().pop() || null;
