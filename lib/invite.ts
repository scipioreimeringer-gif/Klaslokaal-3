// v135: an invitation link lets a NEW student in without making an account first. The link is the key and keeps working,
// but it only ever opens an account that was made by such a link of the same teacher and that nobody has taken over with
// their own login yet. Every other account (Google, e-mail login, a teacher, another teacher's student) logs in as usual:
// otherwise anyone could type somebody's e-mail address and enter their account.
import type {SupabaseClient, User} from '@supabase/supabase-js';

export type Look = {state: 'ask'; student: string; name: string; teacher: string; mail: string} | {state: 'gone'};
export type Entry = {state: 'in'; hash: string; student: string} | {state: 'login'; student: string} | {state: 'gone'};
type Row = {id: string; name: string; teacher_id: string; email: string; user_id: string | null; archived_at: string | null; cut?: string};
type Marked = Pick<User, 'app_metadata' | 'identities'>;

/** Links made before this moment were promised to work once and for 7 days; that stays so. */
export const OPEN_FROM = Date.parse('2026-12-22T00:00:00Z');
/** Made by a link and not yet connected to the student's own Google or e-mail login. */
export const isDirect = (u: Marked | null | undefined) => !!u?.app_metadata?.teachy_invite && (u.identities || []).every(i => i.provider === 'email');
/** lars@gmail.com → l…@gmail.com: enough to recognise, not enough to learn. */
export const maskMail = (m: string) => m.replace(/^(.)[^@]*/, '$1…');
/** May a link of this teacher open this existing account? */
export const mayEnter = (u: Marked & Pick<User, 'email'>, role: string | undefined, email: string, teacher: string) =>
  isDirect(u) && u.app_metadata.teachy_invite === teacher && role === 'student' && (u.email || '').toLowerCase() === email;

// v136: a trial student has no e-mail address: an address on a domain that can never exist (RFC 2606), so nobody can log in
// with it or receive mail on it. Such a link works for one day and only for that one student.
const TRIAL_HOST = '@proefles.invalid';
export const DAY = 86400e3;
export const trialMail = () => 'proefles-' + crypto.randomUUID().replace(/-/g, '') + TRIAL_HOST;
export const isTrial = (email: string | null | undefined) => !!email && email.toLowerCase().endsWith(TRIAL_HOST);
/** The trial login itself ends as well; 6 hours of slack, so a lesson within the day of the link is never cut off. */
export const trialOver = (u: Pick<User, 'email' | 'last_sign_in_at' | 'created_at'> | null | undefined, now = Date.now()) =>
  !!u && isTrial(u.email) && now - Date.parse(u.last_sign_in_at || u.created_at) > 1.25 * DAY;

const read = <T>(r: {data: T; error: {message: string} | null}) => { if (r.error) throw new Error('read'); return r.data; };
async function find(db: SupabaseClient, hash: string, now: number): Promise<Row | null> {
  const inv = read(await db.from('student_invitations').select('student_id,teacher_id,created_at,expires_at,claimed_at').eq('token_hash', hash).maybeSingle());
  if (!inv || (Date.parse(inv.created_at) < OPEN_FROM && (inv.claimed_at || Date.parse(inv.expires_at) <= now))) return null;
  const st = read(await db.from('students').select('id,name,teacher_id,email,user_id,archived_at').eq('id', inv.student_id).maybeSingle()) as Row | null;
  // v136: a one-day link, also after the student got a real address (then it is over at once)
  const made = Date.parse(inv.created_at), ends = Date.parse(inv.expires_at), trial = isTrial(st?.email);
  if (trial ? now >= Math.min(ends, made + DAY) : ends - made < 2 * DAY) return null;
  // archived, or used before and disconnected since: the teacher closed this door
  return !st || st.teacher_id !== inv.teacher_id || st.archived_at || (inv.claimed_at && !st.user_id) ? null : {...st, email: st.email.trim().toLowerCase(), cut: trial && ends > made + DAY ? new Date(made + DAY).toISOString() : ''};
}
/** What the "Ben jij dit?" screen shows. Changes nothing, except that a trial link gets its one-day end date. */
export async function lookAtInvitation(db: SupabaseClient, hash: string, now = Date.now()): Promise<Look> {
  const st = await find(db, hash, now); if (!st) return {state: 'gone'};
  if (st.cut) read(await db.from('student_invitations').update({expires_at: st.cut}).eq('token_hash', hash).select('id'));
  const t = read(await db.from('profiles').select('full_name').eq('id', st.teacher_id).maybeSingle());
  return {state: 'ask', student: st.id, name: st.name, teacher: t?.full_name || '', mail: isTrial(st.email) ? '' : maskMail(st.email)};
}
/** db = the service client; hash = sha256 of the link's token. */
export async function enterByInvitation(db: SupabaseClient, hash: string, now = Date.now()): Promise<Entry> {
  const st = await find(db, hash, now); if (!st) return {state: 'gone'};
  const {email, teacher_id: teacher} = st, login: Entry = {state: 'login', student: st.id};
  // the address is also known to another teacher: that person proves who they are by logging in
  if ((read(await db.from('students').select('teacher_id').eq('email', email)) as {teacher_id: string}[]).some(s => s.teacher_id !== teacher)) return login;
  let uid = st.user_id;
  if (!uid) {
    const made = await db.auth.admin.createUser({email, email_confirm: true, app_metadata: {teachy_invite: teacher}});
    if (!made.error) uid = made.data.user!.id;
    else {
      const p = read(await db.from('profiles').select('id').eq('email', email).limit(2)) as {id: string}[];
      if (p.length !== 1) return login;
      uid = p[0].id;
    }
  }
  const [u, p, linked] = await Promise.all([db.auth.admin.getUserById(uid!), db.from('profiles').select('role').eq('id', uid!).maybeSingle(),
    db.from('students').select('teacher_id').eq('user_id', uid!)]);
  if (u.error || !u.data.user || !mayEnter(u.data.user, read(p)?.role, email, teacher)) return login;
  if ((read(linked) as {teacher_id: string}[]).some(s => s.teacher_id !== teacher)) return login;
  const link = await db.auth.admin.generateLink({type: 'magiclink', email});
  if (link.error || !link.data.properties?.hashed_token || link.data.user?.id !== uid) return login;
  if (!st.user_id) read(await db.from('students').update({user_id: uid, updated_at: new Date(now).toISOString()}).eq('id', st.id).is('user_id', null).select('id'));
  read(await db.from('student_invitations').update({claimed_at: new Date(now).toISOString()}).eq('token_hash', hash).is('claimed_at', null).select('id'));
  return {state: 'in', hash: link.data.properties.hashed_token, student: st.id};
}
