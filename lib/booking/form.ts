// v130: the bookings screen — week times as short text ("08:30-09:30, 10:00-11:30"), and the first proposal.
import type {Block, BookingSettings, WeekBlock} from './core';

/** null = not readable. Empty text = closed. */
export function parseBlocks(text: string): Block[] | null {
  const out: Block[] = [];
  for (const part of text.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})$/);
    if (!m || +m[1] > 23 || +m[3] > 23 || +m[2] > 59 || +m[4] > 59) return null;
    const s = m[1].padStart(2, '0') + ':' + m[2], e = m[3].padStart(2, '0') + ':' + m[4];
    if (s >= e) return null;
    out.push({s, e});
  }
  out.sort((a, b) => a.s.localeCompare(b.s));
  return out.some((b, i) => i > 0 && b.s < out[i - 1].e) ? null : out;
}
export const showBlocks = (b: Block[]) => b.map(x => `${x.s}-${x.e}`).join(', ');
export const weekText = (week: WeekBlock[]) => [1, 2, 3, 4, 5, 6, 7].map(d => showBlocks(week.filter(w => w.d === d).sort((a, b) => a.s.localeCompare(b.s))));
/** null = one of the days is not readable. */
export function parseWeek(days: string[]): WeekBlock[] | null {
  const all = days.map(parseBlocks);
  return all.some(x => !x) ? null : all.flatMap((b, i) => b!.map(x => ({d: i + 1, ...x})));
}

/** First settings shown to a teacher who never saved any; the database row is the truth from the first save on. */
export const defaultSettings = (timezone: string): BookingSettings => ({slug: '', enabled: false, require_calendar: true, timezone, minutes: 25, buffer_minutes: 30, step_minutes: 30, min_notice_hours: 12, max_days: 30,
  pay_hours: 24, pay_before_hours: 3, change_hours: 24, price_cents: 1000, currency: 'EUR', payment_info: '', notify_email: null, week: [], exceptions: []});

/** The owner's own proposal (Monday … Sunday) for the first time this screen opens; only a starting point, never used
 *  by the website before it has been saved. */
const FIRST_WEEK = ['08:30-09:30, 10:00-11:30, 12:00-13:00, 13:30-14:30, 15:00-16:00, 18:00-19:00, 19:30-20:30',
  '08:30-09:30, 10:00-11:30, 12:00-13:00, 13:30-14:30, 15:00-16:00, 16:30-17:30, 18:00-19:00, 19:30-20:30',
  '08:30-09:30, 10:00-11:30, 12:00-13:00, 13:30-14:30, 15:30-16:30, 17:00-18:00, 18:30-19:30',
  '09:00-10:00, 10:30-12:00, 12:30-13:30, 14:00-15:30, 17:30-18:30, 19:00-20:00',
  '08:30-09:30, 10:00-11:30, 13:30-14:30, 15:00-16:00, 17:30-18:30, 19:00-20:00', '',
  '08:30-09:30, 10:30-12:00, 12:30-13:30, 14:00-14:30, 15:30-16:30'];
export const firstSettings = (): BookingSettings => ({...defaultSettings('America/Sao_Paulo'), slug: 'scipio', week: parseWeek(FIRST_WEEK)!,
  exceptions: [{from: '2026-12-25', to: '2026-12-26', blocks: []}, {from: '2027-01-01', to: '2027-01-01', blocks: []}]});
