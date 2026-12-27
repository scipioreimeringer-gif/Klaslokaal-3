'use client';
// v173: one list of notifications for the whole app. Every page renders its own <Nav>, so the bell, the page with all
// notifications and the pages that show the content share this store: what is marked as read is gone everywhere at once,
// also in other tabs. Another device sees it when it opens or comes back, and otherwise within a minute.
import {useCallback, useEffect, useSyncExternalStore} from 'react';
import {supabase} from '../lib/supabase';
import {useQueryParam} from '../lib/useQuery';
import {NOTE_KINDS, type NoteKind, type Notification} from '../lib/notifications';

export const NOTE_COLS = 'id,student_id,kind,ref_id,data,created_at,read_at';
const EVERY = 60e3, DAYS = 30;
type State = {uid: string; notes: Notification[] | null; failed: boolean; at: number};
const EMPTY: State = {uid: '', notes: null, failed: false, at: 0};
let state = EMPTY; const subs = new Set<() => void>();
/** Read here. A list that was asked for before that moment can never bring them back (a read notification stays read). */
const read = new Set<string>();
const set = (s: Partial<State>) => { state = {...state, ...s}; subs.forEach(f => f()); };
const asRead = <T extends Notification>(list: T[]): T[] => list.map(n => (!n.read_at && read.has(n.id) ? {...n, read_at: new Date().toISOString()} : n));
export const withRead = asRead;

let tabs: BroadcastChannel | null = null;
function channel() { if (!tabs && typeof BroadcastChannel !== 'undefined') { tabs = new BroadcastChannel('lingavio-notes'); tabs.onmessage = () => void loadNotes(true); } return tabs; }

export async function loadNotes(force = false) {
  const uid = state.uid; if (!uid || (!force && Date.now() - state.at < EVERY - 1e3)) return;
  const at = Date.now(); state = {...state, at};
  const base = () => supabase()!.from('notifications').select(NOTE_COLS).gte('created_at', new Date(at - DAYS * 86400e3).toISOString()).in('kind', NOTE_KINDS as string[]).order('created_at', {ascending: false});
  const [a, b] = await Promise.all([base().is('read_at', null).limit(200), base().not('read_at', 'is', null).limit(20)]);
  if (state.uid !== uid || state.at !== at) return;                    // another account, or a newer request
  if (a.error || b.error) { set({failed: true}); return; }
  const all = new Map([...(a.data || []), ...(b.data || [])].map(n => [n.id, n as Notification]));
  set({notes: asRead([...all.values()]).sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at)), failed: false});
}
function marked(ids: string[]) {
  if (!ids.length) return; ids.forEach(id => read.add(id));
  if (state.notes) set({notes: asRead(state.notes)});
  channel()?.postMessage(1);
}

/** What was opened: notifications of these kinds about this content. Only ever changes "read", nothing about the work itself. */
export type Seen = {student: string; kinds: NoteKind[]; ref?: string; /** how new the content on the screen is */ until?: string; match?: Record<string, string>};
export async function noteSeen(q: Seen) {
  const {data, error} = await supabase()!.rpc('notifications_seen', {p_student: q.student, p_kinds: q.kinds, p_ref: q.ref ?? null, p_until: q.until ?? null, p_match: q.match ?? null});
  if (!error) marked((data || []) as string[]);
}
/** Call with the content that is on the screen, or null while there is none (loading, closed, failed). */
export function useSeen(q: Seen | null) {
  const key = q ? JSON.stringify(q) : '';
  useEffect(() => { if (key) void noteSeen(JSON.parse(key) as Seen); }, [key]);
}
/** The page behind a clicked notification (?melding=…) is there, or it is certain that the content no longer exists. */
export function useArrived(done: boolean) {
  const id = useQueryParam('melding');
  useEffect(() => { if (done && id && /^[0-9a-f-]{36}$/i.test(id)) void supabase()!.rpc('notification_read', {p_id: id}).then(({error}) => { if (!error) marked([id]); }); }, [done, id]);
}
/** "Alles als gelezen markeren": the unread ones of this profile that are on the screen. False = not saved. */
export async function readAll(unread: Notification[], learner: boolean): Promise<boolean> {
  if (!unread.length) return true;
  const {error} = await supabase()!.rpc('notifications_read_all', {p_learner: learner, p_until: unread[0].created_at});
  if (error) return false; marked(unread.map(n => n.id)); return true;
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useNotes(uid: string | undefined) {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(() => {
    if (!uid) return; if (state.uid !== uid) { read.clear(); set({...EMPTY, uid}); } channel(); void loadNotes();
    const tick = () => { if (document.visibilityState === 'visible') void loadNotes(); };
    const back = () => { if (document.visibilityState === 'visible' && Date.now() - state.at > 3e3) void loadNotes(true); };   // read on the phone, back on the laptop
    const i = setInterval(tick, EVERY); document.addEventListener('visibilitychange', back); window.addEventListener('focus', back);
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back); };
  }, [uid]);
  return {notes: s.uid === uid ? s.notes : null, failed: s.failed, reload: useCallback(() => void loadNotes(true), [])};
}
