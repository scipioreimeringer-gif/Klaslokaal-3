'use client';
// v256: one place for every notification (Instellingen, also from the bell): how long before a lesson, the reminders of the iPhone app,
// and per kind of news on or off. What is off is not made at all (supabase/v256.sql): not on the phone and not in the bell.
import {useEffect, useRef, useState} from 'react';
import {BellRing, Check} from 'lucide-react';
import {nativeApp} from '../lib/native';
import {FIRST_NOTICES, LEADS, NO_NOTICES, type NoticeSettings} from '../lib/notices';
import {NOTE_CHOICES} from '../lib/notifications';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {useAuth} from './Auth';
import {DENIED, keepNotices, loadNotices} from './AppNotices';

const FAILED = 'Opslaan is niet gelukt. Probeer het opnieuw.';
function Switch({on, text, onFlip}: {on: boolean; text: string; onFlip: () => void}) {
  return <label className="note-switch"><span>{text}</span><input type="checkbox" role="switch" checked={on} onChange={onFlip}/></label>;
}

export function NoteSettingsCard() {
  const {user, mode} = useAuth(), uid = user?.id, ref = useRef<HTMLElement>(null);
  // from the bell: the cards above this one load later and push it down, so it is brought into view again after a moment
  useEffect(() => { if (location.hash !== '#meldingen') return; const go = () => ref.current?.scrollIntoView({block: 'start'}); go(); const i = setTimeout(go, 600); return () => clearTimeout(i); }, []);
  if (!uid || !mode) return null;
  return <section className="card note-set" id="meldingen" ref={ref}><h3><BellRing size={17}/> {t('Meldingen')}</h3>
    <OnPhone key={uid} uid={uid} learner={mode === 'student'}/><News key={uid + mode} uid={uid} side={mode === 'student' ? 'student' : 'teacher'}/></section>;
}

/** Kept on this phone: iOS shows these by itself. */
function OnPhone({uid, learner}: {uid: string; learner: boolean}) {
  const [s, setS] = useState<NoticeSettings | null>(null), [allowed, setAllowed] = useState(true), [web, setWeb] = useState(false), [time, setTime] = useState('18:00'), [msg, setMsg] = useState('');
  useEffect(() => { const app = nativeApp(); if (!app) { setWeb(true); return; }
    void app.notices.allowed(false).catch(() => false).then(ok => { const v = (ok && loadNotices(uid)) || NO_NOTICES; setAllowed(ok); setS(v); if (v.practice) setTime(v.practice); }); }, [uid]);
  if (web) return <p className="muted">{t('In de iPhone-app kies je ook hoe lang voor je les je een melding krijgt.')}</p>;
  if (!s) return null;
  async function allow() { setMsg(''); const ok = await nativeApp()!.notices.allowed(true).catch(() => false); setAllowed(ok); if (!ok) setMsg(t(DENIED)); return ok; }
  async function save(next: NoticeSettings) { if ((next.lesson.length || next.plan || next.practice) && !await allow()) return; setS(next); keepNotices(uid, next); }
  /** Switched on again: the choices of before, or the usual ones when there were none. */
  async function turnOn() { if (!await allow()) return; const old = loadNotices(uid), v = old && (old.lesson.length || old.plan || old.practice) ? old : {...FIRST_NOTICES, ...(learner ? {} : {plan: false, practice: null})}; setS(v); if (v.practice) setTime(v.practice); keepNotices(uid, v); }
  const flip = (min: number) => void save({...s, lesson: s.lesson.includes(min) ? s.lesson.filter(m => m !== min) : [...s.lesson, min].sort((a, b) => a - b)});
  return <>
    {!allowed && <button type="button" className="button" onClick={() => void turnOn()}><BellRing size={16}/> {t('Meldingen op deze telefoon aanzetten')}</button>}
    {msg && <p role="alert">{msg}</p>}
    <h4>{t('Hoe lang voor je les?')}</h4><p className="muted small">{t('Kies er zoveel je wilt. Kies je niets, dan krijg je geen melding voor je les.')}</p>
    <div className="lead-pick" role="group" aria-label={t('Hoe lang voor je les?')}>{LEADS.map(l => { const on = s.lesson.includes(l.min); return <button key={l.min} type="button" aria-pressed={on} onClick={() => flip(l.min)}>{on && <Check size={15} aria-hidden/>}{t(l.label)}</button>; })}</div>
    {learner && <><h4>{t('Herinneringen')}</h4>
      <Switch on={!!s.practice} text={t('Elke dag om te oefenen, als je dat nog niet gedaan hebt')} onFlip={() => void save({...s, practice: s.practice ? null : time})}/>
      {s.practice && <label className="app-time">{t('Hoe laat?')} <input type="time" value={time} onChange={e => { if (!e.target.value) return; setTime(e.target.value); void save({...s, practice: e.target.value}); }}/></label>}
      <Switch on={s.plan} text={t('Als er na je les geen nieuwe les gepland is')} onFlip={() => void save({...s, plan: !s.plan})}/></>}
  </>;
}

type Prefs = {daily: boolean; homework: boolean; practice: boolean; /** missing before v256.sql */ off?: string[]};
const OWN = ['daily', 'homework', 'practice'] as const, isOwn = (g: string): g is typeof OWN[number] => (OWN as readonly string[]).includes(g);
/** Kept with the account: the same on the phone and on the website. */
function News({uid, side}: {uid: string; side: 'teacher' | 'student'}) {
  const [p, setP] = useState<Prefs | null>(null), [msg, setMsg] = useState(''), saving = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => { let gone = false; void (async () => {
    const ask = (cols: string) => supabase()!.from('notification_prefs').select(cols).eq('user_id', uid).maybeSingle(), all = {daily: true, homework: true, practice: true};
    const r = await ask('daily,homework,practice,off'), old = r.error ? await ask('daily,homework,practice') : null; if (gone) return;
    if (old?.error) setMsg(t('Meldingen laden lukt nu niet. Probeer het zo opnieuw.')); else setP(old ? (old.data as Prefs | null) || all : (r.data as Prefs | null) || {...all, off: []});
  })(); return () => { gone = true; }; }, [uid]);
  const list = NOTE_CHOICES[side].filter(([g]) => isOwn(g) || p?.off);
  if (msg && !p) return <p className="muted" role="status">{msg}</p>;
  if (!p || !list.length) return null;
  const isOn = (x: Prefs, g: string) => (isOwn(g) ? x[g] : !x.off?.includes(g));
  const turn = (x: Prefs, g: string, on: boolean): Prefs => (isOwn(g) ? {...x, [g]: on} : {...x, off: [...(x.off || []).filter(o => o !== g), ...(on ? [] : [g])]});
  function flip(g: string) {
    const on = !isOn(p!, g), next = turn(p!, g, on); setP(next); setMsg('');
    // one after the other, so that two quick taps cannot arrive in the wrong order
    saving.current = saving.current.then(async () => { const {error} = await supabase()!.from('notification_prefs').upsert({user_id: uid, ...next, updated_at: new Date().toISOString()}, {onConflict: 'user_id'});
      if (error) { setP(x => x && turn(x, g, !on)); setMsg(t(FAILED)); } }).catch(() => { setP(x => x && turn(x, g, !on)); setMsg(t(FAILED)); });
  }
  return <><h4>{t('Geef een melding als')}</h4>{list.map(([g, text]) => <Switch key={g} on={isOn(p, g)} text={t(text)} onFlip={() => flip(g)}/>)}
    <p className="muted small">{t('Wat je uitzet, zie je ook niet meer bij de bel.')}</p>{msg && <p role="alert">{msg}</p>}</>;
}
