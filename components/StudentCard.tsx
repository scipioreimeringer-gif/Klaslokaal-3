'use client';
// v181 (owner: smaller, easier to scan, a colour per level): one student in the list. The colour is the level, everywhere the same.
import Link from 'next/link';
import {CalendarDays,FileText,UserX,Video} from 'lucide-react';
import {Avatar} from './Avatar';
import {Flag} from './Flag';
import {Select} from './Select';
import {DoneTag} from './DailyDone';
import type {StudentRecord} from '../lib/data';
import {LEVELS,languageName} from '../lib/languages';
import {subjectOf} from '../lib/learning';
import {isTrial} from '../lib/invite';
import {levelClass,levelOf} from '../lib/tone';
import {t,locale} from '../lib/i18n';

export function StudentCard({s,next,done,onLevel}:{s:StudentRecord;next?:string;done?:boolean;onLevel:(level:string)=>void}){
 const id=encodeURIComponent(s.id),trial=isTrial(s.email),level=levelOf(s.level);
 return <div className={'profile-student sc '+levelClass(s.level)+(s.archived_at?' archived':'')}>
  <div className="sc-top"><Link className="sc-head" href={'/leerlingen?student='+encodeURIComponent(s.id)}><Avatar className="avatar" userId={s.user_id} name={s.name} size={34}/><span className="grow"><strong>{s.name}</strong><small><Flag code={subjectOf(s)} size={15}/> {languageName(subjectOf(s))}{!s.curriculum_subject&&<em className="lang-unset"> · {t('taal niet vastgezet')}</em>}</small></span></Link>
   <Select<string> size="sm" className="lvl-pick" label={t('Niveau van {0}',s.name)} placeholder={t('Niveau')} value={level||null} options={[...LEVELS.map(l=>({value:l as string,label:l as string})),{value:'',label:t('Niveau nog onbekend')}]} onChange={onLevel}/></div>
  {!s.archived_at&&<><div className="sc-meta">{next&&<span><CalendarDays size={13} aria-hidden/> {new Date(next).toLocaleString(locale(),{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span>}
    {trial?<b className="trial-tag">{t('Proefles')}</b>:!s.user_id?<span><UserX size={13} aria-hidden/> {t('niet gekoppeld')}</span>:done!==undefined&&<DoneTag done={done} short/>}</div>
   {/* v115: the two things you do most, always visible on the card */}
   <div className="sc-quick"><Link className="sc-q room" href={'/klaslokaal/live?student='+id}><Video size={14}/> {t('Klaslokaal')}</Link><Link className="sc-q" href={'/klaslokaal/live?student='+id+'&modus=canvas'}><FileText size={14}/> {t('Canvas')}</Link></div></>}
 </div>}

/** The levels in the list with their colour and number: the key to the colours and the filter in one. */
export function LevelBar({levels,value,onChange}:{levels:string[];value:string;onChange:(v:string)=>void}){
 const n=(l:string)=>levels.filter(x=>x===l).length,shown=[...LEVELS as readonly string[],''].filter(l=>n(l));
 return shown.length<2?null:<div className="chipbar lvl-bar" role="group" aria-label={t('Niveau')}><button type="button" aria-pressed={value==='all'} onClick={()=>onChange('all')}>{t('Alle ({0})',levels.length)}</button>
  {shown.map(l=><button type="button" key={l} className={levelClass(l)} aria-pressed={value===l} onClick={()=>onChange(value===l?'all':l)}><i className="dot" aria-hidden/>{l||t('Nog geen niveau')} ({n(l)})</button>)}</div>}
