// v124: what Lingavio takes over from the calendar with Preply lessons (pure, unit-tested): the time and the title.
// Never descriptions, links, guests or e-mail addresses.
export type ImportEvent = {id: string; title: string; start: string; end: string; tz: string | null};
type Raw = {id?: string; status?: string; summary?: string; transparency?: string; start?: {dateTime?: string; timeZone?: string}; end?: {dateTime?: string};
  extendedProperties?: {private?: Record<string, string>}};
/** Only real, timed, busy appointments; never Lingavio's own events (they would come back as a "Preply lesson"). */
export function importEvents(items: Raw[]): ImportEvent[] {
  return items.flatMap(e => {
    const p = e.extendedProperties?.private || {};
    if (!e.id || e.status === 'cancelled' || e.transparency === 'transparent' || p.teachy === '1' || p.bron === 'lingavio') return [];
    const s = Date.parse(e.start?.dateTime || ''), n = Date.parse(e.end?.dateTime || '');                 // all-day events have no dateTime
    if (!(n > s) || n - s > 86400e3) return [];
    return [{id: e.id, title: (e.summary || '').trim().slice(0, 200) || 'Preply', start: new Date(s).toISOString(), end: new Date(n).toISOString(), tz: e.start?.timeZone || null}];
  });
}
/** Lessons given or followed in Lingavio that overlap an imported Preply lesson (booked before either side knew). */
export function preplyClashes<T extends {kind: string; starts_at: string; ends_at: string; lesson?: {status: string}; event?: {kind?: string}}>(items: T[], now: number) {
  const preply = items.filter(i => i.kind === 'personal' && i.event?.kind === 'preply');
  return items.filter(i => i.kind !== 'personal' && i.lesson?.status !== 'cancelled' && Date.parse(i.ends_at) > now
    && preply.some(p => Date.parse(p.starts_at) < Date.parse(i.ends_at) && Date.parse(p.ends_at) > Date.parse(i.starts_at)));
}
