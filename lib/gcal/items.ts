// v57: calendar events for lessons I FOLLOW and PERSONAL appointments (pure, unit-tested; no secrets).
// Used for the one-way Google sync and for "Toevoegen aan agenda" (Google / Outlook / .ics) without any Google login.
// Privacy: only time, language, the other person's name, own title and the classroom link — never notes or analyses.
import {BUSY_TEXT, busyMarker, fp} from './map.ts';

const LANG: Record<string, string> = {nl: 'Nederlands', pt: 'Portugees', en: 'Engels', es: 'Spaans', fr: 'Frans', de: 'Duits', it: 'Italiaans'};
export const langLabel = (c: string | null | undefined) => c ? LANG[c] || c.toUpperCase() : '';

export type ExtraItem = {
  kind: 'learn' | 'personal' | 'teach'; item_id: string; starts_at: string; ends_at: string; timezone?: string | null;
  student_id?: string | null; language?: string | null; curriculum_subject?: string | null; lesson_language?: string | null;
  teacher_name?: string | null; student_name?: string | null; title?: string | null;
};

export const itemLanguage = (l: Pick<ExtraItem, 'language' | 'curriculum_subject' | 'lesson_language'>) =>
  [l.language, l.curriculum_subject, l.lesson_language].find(x => !!x && /^[a-z]{2}$/.test(x)) || null;

export const classroomUrl = (l: Pick<ExtraItem, 'item_id' | 'student_id' | 'kind'>, origin: string) =>
  `${origin}/klaslokaal/live?student=${encodeURIComponent(l.student_id || '')}&lesson=${encodeURIComponent(l.item_id)}&als=${l.kind === 'teach' ? 'docent' : 'leerling'}`;

export function itemSummary(l: ExtraItem) {
  if (l.kind === 'personal') return l.title || 'Afspraak';
  const lang = langLabel(itemLanguage(l)), other = l.kind === 'teach' ? l.student_name : l.teacher_name;
  return (lang ? `Les ${lang}` : 'Les') + (other ? ` · ${other}` : '') + ' (Lingavio)';
}
export function itemDescription(l: ExtraItem, origin: string) {
  if (l.kind === 'personal') return 'Persoonlijke afspraak in Lingavio.';
  const other = l.kind === 'teach' ? l.student_name : l.teacher_name;
  return `Lingavio-les${other ? ' met ' + other : ''}.\nKlaslokaal: ${classroomUrl(l, origin)}`;
}

/** Stable Google event ids (base32hex): one per item, never a duplicate; different prefix than given lessons ("tr"). */
export const extraEventId = (l: Pick<ExtraItem, 'kind' | 'item_id'>) => (l.kind === 'personal' ? 'trp' : 'trs') + l.item_id.toLowerCase().replace(/[^0-9a-f]/g, '');

/** v119/v120 busy: only "Bezet" and the time (no name, own title, description, link, kind or item id); PUT replaces
 *  the whole event. The hidden marker only carries an opaque booking id. */
export function extraEventBody(l: ExtraItem, origin: string, busy = false, bookingId = '') {
  const tz = l.timezone || 'Europe/Amsterdam';
  const start = {dateTime: new Date(l.starts_at).toISOString(), timeZone: tz}, end = {dateTime: new Date(l.ends_at).toISOString(), timeZone: tz};
  if (busy) return {summary: BUSY_TEXT, status: 'confirmed', visibility: 'private', transparency: 'opaque', start, end, extendedProperties: {private: busyMarker(bookingId)}};
  return {
    summary: itemSummary(l), description: itemDescription(l, origin), status: 'confirmed', visibility: 'private', start, end,
    extendedProperties: {private: {teachy: '1', teachyKind: l.kind, teachyItemId: l.item_id}},
  };
}
export const extraFingerprint = (l: ExtraItem, origin: string, busy = false, bookingId = '') => fp(JSON.stringify(extraEventBody(l, origin, busy, bookingId)));

/* ---------------- "Toevoegen aan agenda" without OAuth ---------------- */
const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function googleTemplateUrl(l: ExtraItem, origin: string) {
  const p = new URLSearchParams({action: 'TEMPLATE', text: itemSummary(l), dates: `${utc(l.starts_at)}/${utc(l.ends_at)}`, details: itemDescription(l, origin)});
  if (l.timezone) p.set('ctz', l.timezone);
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}
export function outlookUrl(l: ExtraItem, origin: string) {
  const p = new URLSearchParams({path: '/calendar/action/compose', rru: 'addevent', subject: itemSummary(l),
    startdt: new Date(l.starts_at).toISOString(), enddt: new Date(l.ends_at).toISOString(), body: itemDescription(l, origin)});
  return 'https://outlook.live.com/calendar/0/deeplink/compose?' + p.toString();
}
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** RFC 5545: lines folded at 75 octets. */
const fold = (line: string) => line.length <= 74 ? line : line.match(/.{1,74}/g)!.join('\r\n ');
const icsHead = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lingavio//Agenda//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
const icsEvent = (l: ExtraItem, origin: string, now: Date, details = true) => ['BEGIN:VEVENT',
  `UID:${l.item_id}@teachyrooms`, `DTSTAMP:${utc(now.toISOString())}`, `DTSTART:${utc(l.starts_at)}`, `DTEND:${utc(l.ends_at)}`,
  `SUMMARY:${icsText(itemSummary(l))}`, ...(details ? [`DESCRIPTION:${icsText(itemDescription(l, origin))}`] : []),
  ...(!details || l.kind === 'personal' ? [] : [`URL:${classroomUrl(l, origin)}`]), 'CLASS:PRIVATE', 'END:VEVENT'];
const icsJoin = (lines: string[]) => lines.map(fold).join('\r\n') + '\r\n';
export const icsFile = (l: ExtraItem, origin: string, now = new Date()) => icsJoin([...icsHead, ...icsEvent(l, origin, now), 'END:VCALENDAR']);
/** v202: all lessons in one file that a calendar app fetches again and again (Apple Calendar). Without names: only the
 *  time and the language, even if a name were in the data. */
export function feedFile(items: ExtraItem[], origin: string, names: boolean, now = new Date()) {
  return icsJoin([...icsHead, 'X-WR-CALNAME:Lingavio', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
    ...items.flatMap(l => icsEvent(names ? l : {...l, student_name: null, teacher_name: null}, origin, now, names)), 'END:VCALENDAR']);
}
