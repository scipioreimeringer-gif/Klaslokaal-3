// v219: what the iPhone app reminds of. Pure and unit-tested. The phone plans these messages itself (no push server), so they are
// made again every time the app is opened or left. Whoever does not come back is left alone after two weeks.
export type NoticeSettings = {lesson: boolean; plan: boolean; practice: string | null};
export type Notice = {at: number; kind: 'day' | 'soon' | 'plan' | 'practice'; /** start of the lesson, or how many days ahead */ n: number; path: '/agenda' | '/oefenen'};
export const NO_NOTICES: NoticeSettings = {lesson: false, plan: false, practice: null};
export const FIRST_NOTICES: NoticeSettings = {lesson: true, plan: true, practice: '18:00'};

const MIN = 60e3, DAY = 86400e3, LESSONS = 15;
/** Every day, and less and less for somebody who does not come: a message each day about the same thing gets switched off. */
const PRACTICE = [0, 1, 2, 3, 6, 9, 13];
/** The iPhone keeps at most 64 planned messages. */ export const MAX = 60;
/** hh:mm on the clock of this phone, so many days after a moment (summer time: the same hour on the clock). */
const onClock = (from: number, days: number, time: string) => { const d = new Date(from), [h, m] = time.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, h, m).getTime(); };

export function planNotices(x: {
  now: number; settings: NoticeSettings;
  /** Starts of the coming lessons, as learner and as teacher. */ starts: string[];
  /** Per teacher (and language) of a learner: the end of the last lesson there is, given or planned. */ lastEnds: string[];
  /** Is there something to practise, and is today's done? */ learner: boolean; doneToday: boolean;
}): Notice[] {
  const {now, settings: s} = x, out: Notice[] = [];
  if (s.lesson) for (const start of [...new Set(x.starts.map(v => Date.parse(v)))].filter(v => v > now).sort((a, b) => a - b).slice(0, LESSONS))
    out.push({at: start - DAY, kind: 'day', n: start, path: '/agenda'}, {at: start - 30 * MIN, kind: 'soon', n: start, path: '/agenda'});
  // two days after the last lesson, and once more a week later; two teachers on one day give one message
  if (s.plan) for (const at of new Set(x.lastEnds.flatMap(e => [2, 9].map(d => onClock(Date.parse(e), d, '17:00'))))) out.push({at, kind: 'plan', n: 0, path: '/agenda'});
  if (s.practice && x.learner) for (const d of PRACTICE.filter(d => d > 0 || !x.doneToday)) out.push({at: onClock(now, d, s.practice), kind: 'practice', n: d, path: '/oefenen'});
  return out.filter(v => v.at > now + MIN).sort((a, b) => a.at - b.at).slice(0, MAX);
}
export function readSettings(raw: string | null): NoticeSettings | null {
  try { const v = JSON.parse(raw || 'null') as Partial<NoticeSettings> | null; return v ? {lesson: v.lesson === true, plan: v.plan === true, practice: typeof v.practice === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.practice) ? v.practice : null} : null; }
  catch { return null; }
}
