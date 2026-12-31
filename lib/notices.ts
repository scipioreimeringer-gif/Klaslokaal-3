// v219: what the iPhone app reminds of. Pure and unit-tested. The phone plans these messages itself (no push server), so they are
// made again every time the app is opened or left. Whoever does not come back is left alone after two weeks.
/** v256: lesson = how many minutes before a lesson, as many moments as somebody wants; none = no message. */
export type NoticeSettings = {lesson: number[]; plan: boolean; practice: string | null};
export type Notice = {at: number; kind: 'lesson' | 'plan' | 'practice'; /** start of the lesson, or how many days ahead */ n: number; /** minutes before the lesson */ lead?: number; path: '/agenda' | '/oefenen'};
export const NO_NOTICES: NoticeSettings = {lesson: [], plan: false, practice: null};
export const FIRST_NOTICES: NoticeSettings = {lesson: [30, 1440], plan: true, practice: '18:00'};

/** The moments to choose from, with the title of the message (translation key). */
export const LEADS: readonly {min: number; label: string; title: string}[] = [
  {min: 10, label: '10 minuten', title: 'Je les begint over 10 minuten'}, {min: 30, label: 'Half uur', title: 'Je les begint over een half uur'}, {min: 60, label: '1 uur', title: 'Je les begint over een uur'},
  {min: 180, label: '3 uur', title: 'Je les begint over 3 uur'}, {min: 1440, label: '1 dag', title: 'Morgen heb je les'}, {min: 2880, label: '2 dagen', title: 'Overmorgen heb je les'}];

const MIN = 60e3, LESSONS = 15;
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
  for (const start of [...new Set(x.starts.map(v => Date.parse(v)))].filter(v => v > now).sort((a, b) => a - b).slice(0, LESSONS))
    for (const lead of s.lesson) out.push({at: start - lead * MIN, kind: 'lesson', n: start, lead, path: '/agenda'});
  // two days after the last lesson, and once more a week later; two teachers on one day give one message
  if (s.plan) for (const at of new Set(x.lastEnds.flatMap(e => [2, 9].map(d => onClock(Date.parse(e), d, '17:00'))))) out.push({at, kind: 'plan', n: 0, path: '/agenda'});
  if (s.practice && x.learner) for (const d of PRACTICE.filter(d => d > 0 || !x.doneToday)) out.push({at: onClock(now, d, s.practice), kind: 'practice', n: d, path: '/oefenen'});
  return out.filter(v => v.at > now + MIN).sort((a, b) => a.at - b.at).slice(0, MAX);
}
/** Also what a phone kept before v256: lesson was on (a day and half an hour before) or off. */
export function readSettings(raw: string | null): NoticeSettings | null {
  try { const v = JSON.parse(raw || 'null') as {lesson?: unknown; plan?: unknown; practice?: unknown} | null; const old = v?.lesson; return v ? {lesson: old === true ? [...FIRST_NOTICES.lesson] : Array.isArray(old) ? LEADS.map(l => l.min).filter(m => old.includes(m)) : [], plan: v.plan === true, practice: typeof v.practice === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.practice) ? v.practice : null} : null; }
  catch { return null; }
}
