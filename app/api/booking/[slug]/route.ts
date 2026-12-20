// v130: public booking API for the teacher's website. Visitors only ever get free start times and their OWN booking
// (secret link). No cookies or sessions are used, so any origin may call it; all rules are checked in the database.
import {after} from 'next/server';
import {BookingInput, REFUSAL} from '../../../../lib/booking/core';
import {bookingConfigured, calendarReady, hashToken, pushCalendar, sealToken, sendMessages, serviceDb, visitorKey} from '../../../../lib/server/booking';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store'};
const out = (body: unknown, status = 200) => Response.json(body, {status, headers: CORS});
class Refused extends Error {}
const refuse = (e: unknown) => {
  const code = e instanceof Error ? e.message : '';
  if (REFUSAL[code]) return out({code}, REFUSAL[code]);
  console.error('booking: internal error');
  return out({code: 'ERROR'}, 500);
};
type Teacher = {teacher_id: string; enabled: boolean; require_calendar: boolean; minutes: number; price_cents: number; currency: string; max_days: number; pay_hours: number; change_hours: number};
type Db = ReturnType<typeof serviceDb>;
async function call<T>(db: Db, fn: string, args: Record<string, unknown>): Promise<T> {
  const {data, error} = await db.rpc(fn, args);
  if (error) throw new Refused(error.message);
  return data as T;
}
async function teacherOf(db: Db, slug: string) {
  const t = /^[a-z0-9-]{3,40}$/.test(slug) ? await call<Teacher | null>(db, 'booking_pub_teacher', {p_slug: slug}) : null;
  if (!t) throw new Refused('NOT_FOUND');
  return t;
}
async function limit(db: Db, req: Request, kind: string, max: number) {
  if (!await call<boolean>(db, 'booking_pub_limit', {p_bucket: kind + ':' + visitorKey(req), p_max: max})) throw new Refused('LIMIT');
}

export const OPTIONS = () => new Response(null, {status: 204, headers: CORS});

/** Price, duration and the free start times (UTC). `unavailable`: a calendar cannot be read → no times at all. */
export async function GET(req: Request, {params}: {params: Promise<{slug: string}>}) {
  try {
    if (!bookingConfigured()) return out({code: 'OFF'}, 503);
    const {slug} = await params, db = serviceDb(), t = await teacherOf(db, slug);
    if (!t.enabled) return out({code: 'OFF'}, 503);
    await limit(db, req, 'get', 240);
    const ready = await calendarReady(db, t.teacher_id, t.require_calendar, new URL(req.url).origin, 60e3);
    const slots = ready ? await call<string[]>(db, 'booking_pub_slots', {p_slug: slug}) : [];
    return out({minutes: t.minutes, price_cents: t.price_cents, currency: t.currency, max_days: t.max_days, pay_hours: t.pay_hours, change_hours: t.change_hours, unavailable: !ready, slots});
  } catch (e) { return refuse(e); }
}

export async function POST(req: Request, {params}: {params: Promise<{slug: string}>}) {
  try {
    if (!bookingConfigured()) return out({code: 'OFF'}, 503);
    const raw = await req.text();
    if (raw.length > 8000) throw new Refused('INVALID');
    let json: unknown; try { json = JSON.parse(raw); } catch { throw new Refused('INVALID'); }
    const parsed = BookingInput.safeParse(json);
    if (!parsed.success) throw new Refused('INVALID');
    const body = parsed.data, {slug} = await params, db = serviceDb(), t = await teacherOf(db, slug), origin = new URL(req.url).origin, hash = hashToken(body.token);
    await limit(db, req, body.action === 'book' ? 'book' : 'own', body.action === 'book' ? 10 : 120);
    if (body.action === 'book' && body.website) throw new Refused('INVALID');            // hidden field: only bots fill it in
    if (body.action === 'slots') {
      const ready = t.enabled && await calendarReady(db, t.teacher_id, t.require_calendar, origin, 60e3);
      return out({unavailable: !ready, slots: ready ? await call<string[]>(db, 'booking_pub_slots', {p_slug: slug, p_except_token: hash}) : []});
    }
    // right before a time is claimed the calendar is read again, live
    if ((body.action === 'book' || body.action === 'move') && !await calendarReady(db, t.teacher_id, t.require_calendar, origin, 0)) return out({code: 'UNAVAILABLE'}, 503);
    const result = body.action === 'book'
      ? await call<Record<string, unknown>>(db, 'booking_pub_book', {p_slug: slug, p_token_hash: hash, p_token_enc: sealToken(body.token), p_start: body.start, p_first: body.first_name, p_last: body.last_name, p_email: body.email,
        p_level: body.level, p_goal: body.goal, p_tz: body.timezone, p_language: body.language})
      : await call<Record<string, unknown>>(db, 'booking_pub_manage', {p_slug: slug, p_token_hash: hash, p_action: body.action, p_start: body.action === 'move' ? body.start : null});
    if (body.action === 'join') return out({url: result.invitation ? `${origin}/uitnodiging?token=${result.invitation}` : `${origin}/agenda`});
    // the booking is safely stored: Google and e-mail follow after the answer and can fail without losing it
    if (body.action !== 'view') after(async () => { if (body.action !== 'paid') await pushCalendar(db, t.teacher_id, origin); await sendMessages(db, origin); });
    return out(result);
  } catch (e) { return refuse(e); }
}
