// v256: the database calls this with the id of a new notification (trigger note_push in supabase/v256.sql). No secret is needed: an id
// that is unknown, already sent or older than a quarter of an hour does nothing, and the answer never says anything about it.
import {bookingConfigured, serviceDb} from '../../../lib/server/booking';
import {pushConfigured, sendPush} from '../../../lib/server/apns';
import {isLang, loadMessages, tIn} from '../../../lib/i18n';
import {noteLink, NOTE_KINDS, pushText, type Notification} from '../../../lib/notifications';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

type Claim = {note: Notification; learner: boolean; devices: {token: string; lang: string}[]};
export async function POST(req: Request) {
  if (!pushConfigured() || !bookingConfigured()) return Response.json({skipped: 'not configured'}, {status: 503});
  const id = ((await req.json().catch(() => null)) as {id?: unknown} | null)?.id;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return Response.json({error: 'invalid'}, {status: 400});
  const db = serviceDb(), {data, error} = await db.rpc('push_claim', {p_id: id});
  if (error) { console.error('push: database', error.code); return Response.json({error: 'database'}, {status: 500}); }
  const c = data as Claim | null;
  if (c?.devices.length && NOTE_KINDS.includes(c.note.kind)) {
    await loadMessages();
    const [k, ...v] = pushText(c.note), extra = {path: noteLink(c.note), mode: c.learner ? 'student' : 'teacher'};
    const r = await sendPush(c.devices.map(d => ({token: d.token, id: c.note.id, text: tIn(isLang(d.lang) ? d.lang : 'nl', k, ...v), data: extra})));
    await Promise.all(c.devices.filter((_, i) => r[i] === 'gone').map(d => db.rpc('push_forget', {p_token: d.token})));
  }
  return Response.json({ok: true});
}
