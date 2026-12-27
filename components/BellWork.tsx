'use client';
// v170: two small parts of the bell for the teacher: who did not practise today (one quiet line, never counted as unread)
// and the switch per kind of notification.
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {Moon, Settings2} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {isTrial} from '../lib/invite';
import {t} from '../lib/i18n';
import {useDoneToday} from './DailyDone';
import {KindIcon} from './WorkBits';

type S = {id: string; name: string; email: string | null};
export function NotToday({uid, onGo}: {uid: string; onGo: () => void}) {
  const [list, setList] = useState<S[]>([]), done = useDoneToday(list.map(s => s.id));
  useEffect(() => { let off = false; void supabase()!.from('students').select('id,name,email').eq('teacher_id', uid).is('archived_at', null).not('user_id', 'is', null).order('name').limit(200).then(r => { if (!off) setList(((r.data || []) as S[]).filter(s => !isTrial(s.email))); }); return () => { off = true; }; }, [uid]);
  const miss = done ? list.filter(s => !done.has(s.id)) : []; if (!miss.length) return null;
  return <details className="bell-quiet"><summary><span className="bell-ic"><Moon size={17} aria-hidden/></span><span className="grow">{miss.length === 1 ? t('1 leerling heeft vandaag niet geoefend') : t('{0} leerlingen hebben vandaag niet geoefend', miss.length)}<small>{t('Bekijk wie')}</small></span></summary>
    <ul>{miss.map(s => <li key={s.id}><Link href={'/leerlingen?student=' + encodeURIComponent(s.id) + '&tab=huiswerk'} onClick={onGo}>{s.name}</Link></li>)}</ul></details>;
}

type Prefs = {daily: boolean; homework: boolean; practice: boolean};
const KINDS = [['daily', 'daily', 'Dagelijkse oefeningen'], ['homework', 'homework', 'Huiswerk'], ['practice', 'self', 'Zelf geoefend']] as const;
export function NotePrefs({uid}: {uid: string}) {
  const [p, setP] = useState<Prefs | null>(null), [msg, setMsg] = useState('');
  async function open() { if (p) return; const r = await supabase()!.from('notification_prefs').select('daily,homework,practice').eq('user_id', uid).maybeSingle(); if (r.error) setMsg(t('Voer eerst supabase/v170.sql uit.')); else setP((r.data as Prefs | null) || {daily: true, homework: true, practice: true}); }
  async function flip(k: keyof Prefs) { const old = p!, next = {...old, [k]: !old[k]}; setP(next); setMsg(''); const {error} = await supabase()!.from('notification_prefs').upsert({user_id: uid, ...next, updated_at: new Date().toISOString()}, {onConflict: 'user_id'}); if (error) { setP(old); setMsg(t('Opslaan is niet gelukt. Probeer het opnieuw.')); } }
  return <details className="bell-prefs" onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open) void open(); }}><summary><Settings2 size={15} aria-hidden/> {t('Welke meldingen wil je krijgen?')}</summary>
    {p && KINDS.map(([k, icon, label]) => <label key={k}><KindIcon kind={icon} size={16}/><span className="grow">{t(label)}</span><input type="checkbox" role="switch" checked={p[k]} onChange={() => void flip(k)}/></label>)}
    {msg && <p className="muted small" role="status">{msg}</p>}</details>;
}
