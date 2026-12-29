'use client';
// v175: all notifications, also the ones that were read: unread first, then earlier ones. 40 at a time.
import {useCallback, useEffect, useState} from 'react';
import {Bell, CheckCheck, CheckCircle2} from 'lucide-react';
import {PageIcon} from './PageIcon';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {NOTE_KINDS, notesFor, type Notification} from '../lib/notifications';
import {useAuth} from './Auth';
import {NOTE_COLS, readAll, useNotes, withRead} from './useNotes';
import {NoteRow, useWho} from './NoteRow';

const PAGE = 40;
export function NotesPage() {
  const {user, mode, studentLinks} = useAuth(), uid = user?.id, {notes: live} = useNotes(uid);   // a change in the bell shows here too
  const [rows, setRows] = useState<Notification[] | null>(null), [size, setSize] = useState(PAGE), [more, setMore] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const newest = live?.[0] ? live[0].id + live[0].created_at : '';
  const load = useCallback(async () => {
    const {data, error} = await supabase()!.from('notifications').select(NOTE_COLS).in('kind', NOTE_KINDS as string[]).order('created_at', {ascending: false}).limit(size + 1);
    if (error) { setErr(t('Meldingen laden lukt nu niet. Probeer het zo opnieuw.')); return; }
    setErr(''); setMore((data || []).length > size); setRows((data || []).slice(0, size) as Notification[]);
  }, [size]);
  useEffect(() => { if (uid) void load(); }, [uid, load, newest]);
  const list = withRead(notesFor(rows || [], mode, new Set(studentLinks.map(l => l.id)))), fresh = list.filter(n => !n.read_at), old = list.filter(n => n.read_at), who = useWho(list), now = Date.now();
  async function markAll() { setBusy(true); const ok = await readAll(fresh, mode === 'student'); setBusy(false); setErr(ok ? '' : t('Opslaan is niet gelukt. Probeer het opnieuw.')); }
  const part = (l: Notification[]) => <ul className="notes-list">{l.map(n => <li key={n.id}><NoteRow n={n} who={who(n)} now={now}/></li>)}</ul>;
  return <section className="notes-page"><header className="notes-top page-head ph tone-violet"><PageIcon icon={Bell}/><h1>{t('Meldingen')}</h1>{fresh.length > 0 && <button type="button" className="button secondary" disabled={busy} onClick={() => void markAll()}><CheckCheck size={16} aria-hidden/> {t('Alles als gelezen markeren')}</button>}</header>
    {err && <p className="notice" role="alert">{err}</p>}
    {!rows ? !err && <div className="loader small"/> : <>
      <section className="card"><h2>{t('Ongelezen')}{fresh.length > 0 && <span className="chip-count">{fresh.length}</span>}</h2>{fresh.length ? part(fresh) : <p className="bell-calm" role="status"><CheckCircle2 size={20} aria-hidden/> {t('Je bent helemaal bij!')}</p>}</section>
      {old.length > 0 && <section className="card"><h2>{t('Eerder gelezen')}</h2>{part(old)}</section>}
      {more && <button type="button" className="button secondary" onClick={() => setSize(s => s + PAGE)}>{t('Meer tonen')}</button>}</>}
  </section>;
}
