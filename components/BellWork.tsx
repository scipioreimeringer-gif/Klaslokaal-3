'use client';
// v170: a small part of the bell for the teacher: who did not practise today (one quiet line, never counted as unread).
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {Moon} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {isTrial} from '../lib/invite';
import {t} from '../lib/i18n';
import {useDoneToday} from './DailyDone';

type S = {id: string; name: string; email: string | null};
export function NotToday({uid, onGo}: {uid: string; onGo: () => void}) {
  const [list, setList] = useState<S[]>([]), done = useDoneToday(list.map(s => s.id));
  useEffect(() => { let off = false; void supabase()!.from('students').select('id,name,email').eq('teacher_id', uid).is('archived_at', null).not('user_id', 'is', null).order('name').limit(200).then(r => { if (!off) setList(((r.data || []) as S[]).filter(s => !isTrial(s.email))); }); return () => { off = true; }; }, [uid]);
  const miss = done ? list.filter(s => !done.has(s.id)) : []; if (!miss.length) return null;
  return <details className="bell-quiet"><summary><span className="bell-ic"><Moon size={17} aria-hidden/></span><span className="grow">{miss.length === 1 ? t('1 leerling heeft vandaag niet geoefend') : t('{0} leerlingen hebben vandaag niet geoefend', miss.length)}<small>{t('Bekijk wie')}</small></span></summary>
    <ul>{miss.map(s => <li key={s.id}><Link href={'/leerlingen?student=' + encodeURIComponent(s.id) + '&tab=huiswerk'} onClick={onGo}>{s.name}</Link></li>)}</ul></details>;
}
