import 'server-only';
// v130: trial lessons from the teacher's website. Only this server code can reach the booking functions: it uses the
// Supabase secret key (SUPABASE_SECRET_KEY, never in the browser). Nothing about a visitor or a token is ever logged.
import {createHash, createHmac} from 'node:crypto';
import {cleanKey} from '../keyCheck';
import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import {mailFor, ownerMailOnly, type BookingMessage} from '../booking/core';
import {decrypt, encrypt, gcalConfigured, type Ctx} from './gcal';
import {importCtx, syncImport} from './gcalImport';
import {shieldCtx, shieldReady, syncBusy, syncMain, syncShield} from './shield';

export const serverKey = () => cleanKey(process.env.SUPABASE_SECRET_KEY);
export const bookingConfigured = () => !!(serverKey() && process.env.NEXT_PUBLIC_SUPABASE_URL);
export const mailConfigured = () => !!(process.env.MAIL_API_KEY && process.env.MAIL_FROM);
/** false = off · 'owner' = only the teacher gets mail · true = students too */
export const mailMode = () => !mailConfigured() ? false : ownerMailOnly(process.env.MAIL_FROM!) ? 'owner' as const : true;
export const serviceDb = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serverKey(), {auth: {persistSession: false, autoRefreshToken: false}});
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
/** The manage link is also needed in later e-mails; without GCAL_TOKEN_KEY those simply have no link. */
export const sealToken = (t: string) => { try { return process.env.GCAL_TOKEN_KEY ? encrypt(t) : null; } catch { return null; } };
const openToken = (e: string | null) => { try { return e ? decrypt(e) : ''; } catch { return ''; } };
/** Visitors are counted by a keyed hash of their address, never by the address itself. */
export const visitorKey = (req: Request) => createHmac('sha256', process.env.SUPABASE_SECRET_KEY || '').update(req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown').digest('hex').slice(0, 24);

/** The teacher's own calendar functions without the teacher being online (whitelisted in booking_srv_gcal). */
export const teacherDb = (db: SupabaseClient, teacher: string) => ({rpc: (fn: string, args: Record<string, unknown> = {}) => db.rpc('booking_srv_gcal', {p_teacher: teacher, p_fn: fn, a: args})}) as unknown as SupabaseClient;
const webhook = (origin: string) => { const u = process.env.GCAL_WEBHOOK_URL || origin + '/api/calendar/webhook'; return /^https:\/\//.test(u) ? u : null; };

/** Is the calendar with Preply lessons known well enough to offer times? Read again when older than maxAgeMs. A linked
 *  calendar that cannot be read always means "no"; without any linked calendar the teacher's own choice decides. */
export async function calendarReady(db: SupabaseClient, teacher: string, required: boolean, origin: string, maxAgeMs: number): Promise<boolean> {
  const t = teacherDb(db, teacher), {data, error} = await t.rpc('gcal_context');
  if (error) return false;
  if (gcalConfigured() && !await syncBusy(t, maxAgeMs)) return false;                    // v132: other appointments of the business account
  const shield = await shieldCtx(t).catch(() => undefined);
  if (shield === undefined) return false;
  if (shield) return gcalConfigured() && shieldReady(t, shield, maxAgeMs);               // v132: the separate Preply account decides
  const ctx = data as Ctx | null, imp = ctx ? await importCtx(t) : null;
  if (!ctx || !imp?.calendar_id) return !required;
  if (ctx.status === 'revoked' || !gcalConfigured()) return false;
  if (imp.at && !imp.error && Date.now() - Date.parse(imp.at) < maxAgeMs) return true;
  const r = await syncImport(t, ctx, webhook(origin));
  return r.imported !== undefined;
}
/** Sends the new / moved / cancelled lesson to Google right away (also blocks the time on Preply). A failure stays
 *  queued in calendar_outbox and is visible in the agenda; the booking itself never depends on it. */
export async function pushCalendar(db: SupabaseClient, teacher: string, origin: string) {
  if (!gcalConfigured()) return;
  const t = teacherDb(db, teacher);
  // v132: two independent accounts; a problem with one never stops the other
  const r = await Promise.allSettled([syncShield(t, false), (async () => { if ((await t.rpc('gcal_context')).data) await syncMain(t, origin, webhook(origin)); })()]);
  if (r.some(x => x.status === 'rejected')) console.error('booking: calendar sync failed');
}

const pageUrl = () => process.env.BOOKING_PAGE_URL || 'https://www.learnwithscip.com/book';
/** E-mail through Resend's HTTP API (no package). Without MAIL_API_KEY / MAIL_FROM nothing is sent or used up. */
export async function sendMessages(db: SupabaseClient, origin: string): Promise<{sent: number; failed: number}> {
  let sent = 0, failed = 0;
  if (!mailConfigured()) return {sent, failed};
  const {data, error} = await db.rpc('booking_srv_messages');
  if (error) { console.error('booking: messages unavailable'); return {sent, failed}; }
  const all = mailMode() === true;
  for (const m of (data || []) as (BookingMessage & {token_enc: string | null})[]) {
    if (!all && !m.kind.startsWith('owner_')) continue;                                  // not possible yet: no error, stays unsent
    const secret = openToken(m.token_enc), mail = mailFor(m, secret ? `${pageUrl()}#b=${secret}` : '', origin + '/agenda/proeflessen');
    let problem: string | null = null;
    if (mail) try {
      const r = await fetch('https://api.resend.com/emails', {method: 'POST', headers: {Authorization: 'Bearer ' + process.env.MAIL_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'booking-' + m.id},
        body: JSON.stringify({from: process.env.MAIL_FROM, to: [mail.to], reply_to: mail.replyTo, subject: mail.subject, text: mail.text}), signal: AbortSignal.timeout(10000)});
      if (!r.ok) problem = 'mail ' + r.status;
    } catch { problem = 'mail unreachable'; }
    await db.rpc('booking_srv_message_done', {p_id: m.id, p_error: problem});
    if (problem) failed++; else sent++;
  }
  return {sent, failed};
}
