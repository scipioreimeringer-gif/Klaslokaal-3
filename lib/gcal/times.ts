// v132: busy times between two separated Google accounts (pure, unit-tested). Only start and end; never a name,
// description, guest or link. v137: the owner may choose to see the titles of the own Google appointments (ownBusyTimes);
// nothing that goes to the Preply account can hold one (blockBody).
export type Range = {start: string; end: string};
export type BusyTime = Range & {id: string};
const DAY = 86400e3;
const iso = (t: number) => new Date(t).toISOString();

/** Pieces of at most 24 hours (the agenda keeps appointments per day). */
const pieces = (s: number, e: number) => Array.from({length: Math.ceil((e - s) / DAY)}, (_, i) => ({start: iso(s + i * DAY), end: iso(Math.min(e, s + (i + 1) * DAY))}));

/** FreeBusy answers (several calendars and periods) → separate times; the same or an overlapping time counts once. */
export function busyTimes(ranges: Range[]): BusyTime[] {
  const out: [number, number][] = [];
  for (const [s, e] of ranges.map(r => [Date.parse(r.start), Date.parse(r.end)] as [number, number]).filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const last = out[out.length - 1];
    if (last && s < last[1]) last[1] = Math.max(last[1], e); else out.push([s, e]);
  }
  return out.flatMap(([s, e]) => pieces(s, e)).map(p => ({id: `fb:${p.start}/${p.end}`, ...p}));
}

/** Midnight of a calendar day in a time zone, as UTC (summer and winter time included). */
export function dayStart(day: string, tz: string) {
  const want = Date.parse(day + 'T00:00:00Z');
  const fmt = new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'});
  const wall = (t: number) => { const p = Object.fromEntries(fmt.formatToParts(t).map(x => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute); };
  let t = want;
  for (let i = 0; i < 2; i++) t += want - wall(t);
  return t;
}
export type RawBusy = {id?: string; summary?: string; status?: string; transparency?: string; start?: {dateTime?: string; date?: string}; end?: {dateTime?: string; date?: string};
  extendedProperties?: {private?: Record<string, string>}; attendees?: {self?: boolean; responseStatus?: string}[]};
/** Busy appointments of the business account, without Lingavio's own (those are lessons already) and without invitations
 *  the owner declined. `idOf` turns the Google id into a meaningless one. */
export function ownBusyTimes(items: RawBusy[], tz: string, idOf: (id: string) => string, titles = false): (BusyTime & {title?: string})[] {
  return items.flatMap(e => {
    const p = e.extendedProperties?.private || {};
    if (!e.id || e.status === 'cancelled' || e.transparency === 'transparent' || p.teachy === '1' || p.bron === 'lingavio' || e.attendees?.some(a => a.self && a.responseStatus === 'declined')) return [];
    const at = (x?: {dateTime?: string; date?: string}) => x?.dateTime ? Date.parse(x.dateTime) : x?.date ? dayStart(x.date, tz) : NaN;
    const s = at(e.start), n = at(e.end);
    return n > s ? pieces(s, n).map((r, i) => ({id: `${idOf(e.id!)}:${i}`, ...r, ...(titles && e.summary?.trim() ? {title: e.summary.trim().slice(0, 200)} : {})})) : [];
  });
}

/** The COMPLETE event that goes into the Preply account. Nothing may ever be added here. */
export const blockBody = (r: Range) => ({summary: 'Busy', status: 'confirmed', transparency: 'opaque', start: {dateTime: iso(Date.parse(r.start))}, end: {dateTime: iso(Date.parse(r.end))}});
export type RawBlock = {id: string; status?: string; summary?: string; description?: string; location?: string; transparency?: string; attendees?: unknown[]; extendedProperties?: unknown;
  start?: {dateTime?: string}; end?: {dateTime?: string}};
/** What must be written and removed so that Lingavio's own calendar holds exactly the wanted blocks. */
export function blockDiff(want: BusyTime[], have: RawBlock[]) {
  const now = new Map(have.filter(e => e.status !== 'cancelled').map(e => [e.id, e])), ids = new Set(want.map(w => w.id));
  const same = (w: BusyTime, e?: RawBlock) => !!e && e.summary === 'Busy' && !e.description && !e.location && !e.attendees?.length && !e.extendedProperties && e.transparency !== 'transparent'
    && Date.parse(e.start?.dateTime || '') === Date.parse(w.start) && Date.parse(e.end?.dateTime || '') === Date.parse(w.end);
  return {write: want.filter(w => !same(w, now.get(w.id))), remove: [...now.keys()].filter(id => !ids.has(id))};
}
