// v168: the counts on the dashboard (lesson hours, active students, planned lessons) with the lessons behind them, so the page
// that opens shows exactly the same number. Pure.
import {givenItems, type AgendaTime} from './stats.ts';
import {preplyStudent, type PreplyEvent} from './preply.ts';
import type {Source} from './finance.ts';

export type Item = {key: string; source: Source; student: string; name: string; starts_at: string; minutes: number; lesson?: string};
export type Active = {student: string; source: Source; name: string; lessons: number; last: string};
export type Activity = {given: Item[]; minutes: number; active: Active[]; planned: Item[]};
type Session = Parameters<typeof givenItems>[1][number];
const DAY = 86400e3;
export const monthStart = (now: number) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
/** Sessions are needed from here (a month of 31 days starts more than 30 days ago on its last day). */
export const activitySince = (now: number) => Math.min(monthStart(now), now - 30 * DAY);

export function activity(d: {lessons: AgendaTime[]; sessions: Session[]; events: (PreplyEvent & {id: string})[]; names: Map<string, string>}, now = Date.now(), month = monthStart(now)): Activity {
  const min = (e: {starts_at: string; ends_at: string}) => (Date.parse(e.ends_at) - Date.parse(e.starts_at)) / 60e3, newest = (a: Item, b: Item) => b.starts_at.localeCompare(a.starts_at);
  const own = (from: number): Item[] => givenItems(d.lessons, d.sessions, from, now).map(i => ({key: i.key, source: 'lingavio', student: i.student_id, name: d.names.get(i.student_id) || '', starts_at: i.starts_at, minutes: i.seconds / 60, lesson: i.lesson}));
  const pre = (e: PreplyEvent & {id: string}): Item => { const name = preplyStudent(e.title); return {key: 'e' + e.id, source: 'preply', student: 'preply:' + name.toLowerCase(), name, starts_at: e.starts_at, minutes: min(e)}; };
  const since = (from: number) => [...own(from), ...d.events.filter(e => Date.parse(e.ends_at) <= now && Date.parse(e.starts_at) >= from).map(pre)].sort(newest);
  const given = since(month), who = new Map<string, Active>();
  for (const i of since(now - 30 * DAY)) { const a = who.get(i.student); if (a) a.lessons++; else who.set(i.student, {student: i.student, source: i.source, name: i.name, lessons: 1, last: i.starts_at}); }
  const soon = (at: string) => Date.parse(at) >= now && Date.parse(at) < now + 14 * DAY;
  const planned = [...d.lessons.filter(l => l.status !== 'cancelled' && soon(l.starts_at)).map((l): Item => ({key: 'l' + l.id, source: 'lingavio', student: l.student_id, name: d.names.get(l.student_id) || '', starts_at: l.starts_at, minutes: min(l), lesson: l.id})),
    ...d.events.filter(e => soon(e.starts_at)).map(pre)].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return {given, minutes: Math.round(given.reduce((n, i) => n + i.minutes, 0)), active: [...who.values()], planned};
}
