// v166: deletes an account. The database decides who may do this (own account, or the admin) and does it completely or not
// at all; this route adds what the database cannot do: remove the files and withdraw the Google permission.
// Names, addresses and tokens are never logged.
import {authUser, jsonError, HttpError} from '../../../lib/server/ai';
import {bookingConfigured, pushCalendar, serviceDb, teacherDb} from '../../../lib/server/booking';
import {gcalConfigured, revoke} from '../../../lib/server/gcal';
import {removeAccountFiles} from '../../../lib/accountFiles';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const {db} = await authUser(req), raw = await req.text();
    const b = (raw.length < 1000 ? JSON.parse(raw || '{}') : {}) as {id?: unknown; confirm?: unknown};
    if (typeof b.id !== 'string' || !/^[0-9a-f-]{36}$/.test(b.id) || typeof b.confirm !== 'string') throw new HttpError(400, 'ACCOUNT_CONFIRM');
    if (!bookingConfigured()) throw new HttpError(503, 'ACCOUNT_SERVER');               // without the key files would stay behind: do nothing
    const srv = serviceDb();
    // allowed? (the same check as the deletion itself) — before anything is read with the server key
    const may = await db.rpc('account_delete_preview', {p_target: b.id});
    if (may.error) throw new HttpError(/ACCOUNT_GONE/.test(may.error.message) ? 404 : 403, code(may.error.message));
    const own = teacherDb(srv, b.id), tokens: string[] = [];
    if (gcalConfigured()) for (const fn of ['gcal_context', 'shield_context']) {
      const {data} = await own.rpc(fn); if (data?.refresh_enc) tokens.push(data.refresh_enc);
    }
    const {data, error} = await db.rpc('delete_account', {p_target: b.id, p_confirm: b.confirm});
    if (error) throw new HttpError(400, code(error.message));
    // From here on the account is gone; what fails now is tried again later and never undoes the deletion.
    const teachers = ((data as {teachers?: string[]} | null)?.teachers || []).slice(0, 5), origin = new URL(req.url).origin;
    await Promise.allSettled([...tokens.map(revoke), ...teachers.map(x => pushCalendar(srv, x, origin))]);
    const waiting = await removeAccountFiles(srv).catch(() => -1);
    if (waiting) console.error('account: files waiting for the daily clean-up');
    return Response.json({ok: true}, {headers: {'Cache-Control': 'no-store'}});
  } catch (e) { return jsonError(e); }
}
const code = (m: string) => /ACCOUNT_[A-Z_]+/.exec(m)?.[0] || (/Not authorized/.test(m) ? 'ACCOUNT_DENIED' : 'ACCOUNT_FAILED');
