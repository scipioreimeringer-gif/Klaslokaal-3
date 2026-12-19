// v131: the separate Preply account (Google account A). Every action runs with the teacher's own session; the token stays
// on the server. The browser only gets: which account, which calendars are read, and whether it works.
import {authUser, HttpError, jsonError} from '../../../../../lib/server/ai';
import {authUrl, gcalConfigured, signState} from '../../../../../lib/server/gcal';
import {chooseShield, disconnectShield, NAMES_SCOPE, SHIELD_SCOPES, shieldCalendars, syncShield} from '../../../../../lib/server/shield';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

async function teacher(req: Request) {
  const {db, user} = await authUser(req);
  if (!(await db.rpc('is_teacher')).data) throw new HttpError(403, 'Alleen voor docenten.');
  return {db, user};
}
export async function GET(req: Request, {params}: {params: Promise<{action: string}>}) {
  try {
    const {action} = await params, {db} = await teacher(req);
    if (action === 'status') {
      const {data, error} = await db.rpc('shield_status');
      return Response.json({configured: gcalConfigured(), migration: !error, connected: false, ...(error ? {} : data as object)});
    }
    if (action === 'calendars') return Response.json({calendars: await shieldCalendars(db)});
    throw new HttpError(404, 'Onbekende actie');
  } catch (e) { return jsonError(e); }
}
export async function POST(req: Request, {params}: {params: Promise<{action: string}>}) {
  try {
    const {action} = await params, {db, user} = await teacher(req);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    if (action === 'connect') {
      const names = body.names === true;
      return Response.json({url: authUrl(new URL(req.url).origin + '/agenda/google', signState(user.id, names ? 'preply-names' : 'preply'), names ? [...SHIELD_SCOPES, NAMES_SCOPE] : SHIELD_SCOPES)});
    }
    if (action === 'sync') return Response.json(await syncShield(db) || {});
    if (action === 'read') { await chooseShield(db, Array.isArray(body.ids) ? body.ids.map(String) : []); return Response.json(await syncShield(db) || {}); }
    if (action === 'disconnect') return Response.json(await disconnectShield(db));
    throw new HttpError(404, 'Onbekende actie');
  } catch (e) { return jsonError(e); }
}
