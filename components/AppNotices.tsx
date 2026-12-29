'use client';
// v219: only in the iPhone app: messages about lessons and practice, planned on the phone itself (lib/notices.ts). No server is
// involved and the messages carry no names: they can be on a locked screen.
import {useEffect, useState} from 'react';
import {BellRing} from 'lucide-react';
import {nativeApp, type AppNotice} from '../lib/native';
import {FIRST_NOTICES, NO_NOTICES, planNotices, readSettings, type Notice, type NoticeSettings} from '../lib/notices';
import {supabase} from '../lib/supabase';
import {loadStudents} from '../lib/data';
import {perKid} from '../lib/family';
import {LESSON_COLUMNS, type Lesson} from '../lib/lessons';
import {locale, t} from '../lib/i18n';
import {useAuth} from './Auth';

const key = (uid: string) => 'lingavio-notices-' + uid, CHANGED = 'lingavio-notices';
const load = (uid: string) => { try { return readSettings(localStorage.getItem(key(uid))); } catch { return null; } };
function keep(uid: string, s: NoticeSettings) { try { localStorage.setItem(key(uid), JSON.stringify(s)); } catch { /* private mode */ } window.dispatchEvent(new Event(CHANGED)); }

function words(n: Notice): AppNotice {
  const time = new Date(n.n).toLocaleTimeString(locale(), {hour: '2-digit', minute: '2-digit'});
  const [title, body] = n.kind === 'day' ? [t('Morgen heb je les'), t('Je les begint om {0}.', time)]
    : n.kind === 'soon' ? [t('Je les begint over een half uur'), t('Je les begint om {0}.', time)]
    : n.kind === 'plan' ? [t('Plan je volgende les'), t('Heb je al een nieuwe les afgesproken met je docent?')]
    : [t('Tijd om te oefenen'), n.n < 3 ? t('Je dagelijkse oefeningen staan klaar.') : t('Even niet geoefend? Een korte ronde is al genoeg.')];
  return {at: n.at, title, body, path: n.path};
}

async function collect(uid: string, settings: NoticeSettings) {
  const db = supabase()!, now = Date.now(), iso = (d: number) => new Date(now + d * 86400e3).toISOString();
  const st = await loadStudents(db, {userId: uid}); if (st.error) throw new Error(st.error);
  const rows = st.data.filter(s => s.user_id === uid && !s.archived_at), ids = rows.map(r => r.id);
  const [mine, given, last, run] = await Promise.all([
    ids.length ? db.from('lessons').select(LESSON_COLUMNS).in('student_id', ids).eq('status', 'scheduled').gt('starts_at', iso(0)).order('starts_at').limit(40) : null,
    db.from('lessons').select('starts_at').eq('teacher_id', uid).eq('status', 'scheduled').gt('starts_at', iso(0)).order('starts_at').limit(40),
    // the last lesson per teacher; no lesson in two weeks and none planned = nothing to remind of
    ids.length ? db.from('lessons').select(LESSON_COLUMNS).in('student_id', ids).neq('status', 'cancelled').gt('ends_at', iso(-14)).order('ends_at', {ascending: false}).limit(500) : null,
    ids.length ? db.from('daily_runs').select('student_id').in('student_id', ids).eq('day', new Date(now).toLocaleDateString('en-CA')).not('finished_at', 'is', null).limit(1) : null]);
  for (const r of [mine, given, last, run]) if (r?.error) throw new Error(r.error.message);
  const ends = new Map<string, string>();
  for (const l of perKid((last?.data || []) as Lesson[], rows)) if (!ends.has(l.student_id)) ends.set(l.student_id, l.ends_at);
  return planNotices({now, settings, starts: [...(mine?.data || []) as Lesson[], ...(given.data || []) as {starts_at: string}[]].map(l => l.starts_at), lastEnds: [...ends.values()], learner: ids.length > 0, doneToday: !!run?.data?.length});
}

/** Keeps the planned messages right: at the start, when the app is opened or left, and after a change of the settings. */
export function NoticeSync() {
  const {user, loading} = useAuth(), uid = user?.id;
  useEffect(() => {
    const app = nativeApp(); if (!app || loading) return;
    if (!uid) { void app.notices.plan([]).catch(() => {}); return; }   // signed out: nothing about this account stays behind
    let off = false, turn = 0;
    const run = () => { const me = ++turn, s = load(uid) || NO_NOTICES;
      void (s.lesson || s.plan || s.practice ? collect(uid, s) : Promise.resolve([])).then(l => { if (!off && me === turn) return app.notices.plan(l.map(words)); }).catch(() => { /* no connection: what was planned stays */ }); };
    run(); document.addEventListener('visibilitychange', run); window.addEventListener(CHANGED, run);
    return () => { off = true; document.removeEventListener('visibilitychange', run); window.removeEventListener(CHANGED, run); };
  }, [uid, loading]);
  return null;
}

const DENIED = 'Sta meldingen toe voor Lingavio in de instellingen van je telefoon.';
/** Instellingen: which messages, and when to practise. */
export function NoticeSettingsCard() {
  const {user, studentLinks} = useAuth(), uid = user?.id, learner = studentLinks.length > 0;
  const [s, setS] = useState<NoticeSettings | null>(null), [time, setTime] = useState('18:00'), [msg, setMsg] = useState('');
  useEffect(() => { const app = nativeApp(); if (!app || !uid) return;
    void app.notices.allowed(false).catch(() => false).then(ok => { const v = (ok && load(uid)) || NO_NOTICES; setS(v); if (v.practice) setTime(v.practice); }); }, [uid]);
  if (!s || !uid) return null;
  async function save(next: NoticeSettings) { setMsg('');
    if ((next.lesson || next.plan || next.practice) && !await nativeApp()!.notices.allowed(true).catch(() => false)) { setMsg(t(DENIED)); return; }
    setS(next); keep(uid!, next); }
  const box = (on: boolean, text: string, next: NoticeSettings) => <label className="choice-check"><input type="checkbox" checked={on} onChange={() => void save(next)}/><span>{text}</span></label>;
  return <section className="card"><h3><BellRing size={17}/> {t('Meldingen')}</h3>
    {box(s.lesson, t('Een dag en een half uur voor een les'), {...s, lesson: !s.lesson})}
    {learner && box(s.plan, t('Als er na je les geen nieuwe les gepland is'), {...s, plan: !s.plan})}
    {learner && box(!!s.practice, t('Elke dag om te oefenen, als je dat nog niet gedaan hebt'), {...s, practice: s.practice ? null : time})}
    {learner && s.practice && <label className="app-time">{t('Hoe laat?')} <input type="time" value={time} onChange={e => { if (!e.target.value) return; setTime(e.target.value); void save({...s, practice: e.target.value}); }}/></label>}
    {msg && <p role="alert">{msg}</p>}</section>;
}

/** Home: asks once. The question of iOS itself comes only after "Ja", because that one can be asked a single time. */
export function NoticeInvite() {
  const {user, studentLinks} = useAuth(), uid = user?.id, [ask, setAsk] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => { if (nativeApp() && uid) setAsk(!load(uid)); }, [uid]);
  if (!uid || (!ask && !msg)) return null;
  async function answer(yes: boolean) { const ok = yes && await nativeApp()!.notices.allowed(true).catch(() => false);
    keep(uid!, ok ? {...FIRST_NOTICES, ...(studentLinks.length ? {} : {plan: false, practice: null})} : NO_NOTICES); setAsk(false); if (yes && !ok) setMsg(t(DENIED)); }
  return <section className="card notice-ask">{msg ? <p role="alert">{msg}</p> : <><h3><BellRing size={17}/> {t('Zal ik je een seintje geven?')}</h3>
    <p className="muted">{studentLinks.length ? t('Je krijgt een melding voor je les en als je oefeningen klaarstaan. Bij Instellingen kies je welke.') : t('Je krijgt een melding voor je les. Bij Instellingen zet je dat weer uit.')}</p>
    <div className="row wrap"><button type="button" className="button small" onClick={() => void answer(true)}>{t('Ja, graag')}</button>
      <button type="button" className="button small secondary" onClick={() => void answer(false)}>{t('Nee, bedankt')}</button></div></>}</section>;
}
