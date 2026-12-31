'use client';
// v249: proposals for a lesson. The teacher says yes or no on the agenda; the learner sees what is still waiting and can take it back.
import {useCallback,useEffect,useState} from 'react';
import {CalendarClock,Check,Repeat,X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {fmtWhen,minutesOf,planningError} from '../lib/lessons';
import {openRequests,type LessonRequest} from '../lib/requests';
import {Avatar} from './Avatar';
import {Flag} from './Flag';
import {tasksChanged} from './Tasks';
import {useArrived,useSeen} from './useNotes';

type Who={name:string;userId?:string|null;lang?:string};
function Row({r,who,learner,tz,busy,onDo}:{r:LessonRequest;who:Who;learner:boolean;tz:string;busy:boolean;onDo:(r:LessonRequest,a:'yes'|'no'|'back')=>void}){
 useSeen({student:r.student_id,kinds:[learner?'lesson_request_declined':'lesson_request'],ref:r.id});
 return <li className={r.status}><Avatar size={38} userId={who.userId} name={who.name}/>
  <span className="grow"><b>{who.name} {who.lang&&<Flag code={who.lang} size={15}/>}</b><small>{fmtWhen(r,tz)} · {t('{0} min',minutesOf(r))}{r.weeks>1&&<> · <Repeat size={12} aria-hidden/> {t('{0} weken achter elkaar',r.weeks)}</>}</small></span>
  {r.status==='declined'?<span className="pay-chip">{t('Niet doorgegaan')}</span>:learner?<><span className="pay-chip p-reported">{t('Wacht op je docent')}</span><button type="button" className="linklike small" disabled={busy} onClick={()=>onDo(r,'back')}>{t('Intrekken')}</button></>
   :<span className="row"><button type="button" className="button small" disabled={busy} onClick={()=>onDo(r,'yes')}><Check size={14}/> {t('Goedkeuren')}</button><button type="button" className="button small secondary" disabled={busy} onClick={()=>onDo(r,'no')}><X size={14}/> {t('Afwijzen')}</button></span>}
 </li>
}

/** refresh: a new number = read again. who: the student (for the teacher) or the teacher (for the learner). */
export function LessonRequests({learnerIds,who,tz,refresh,onPlanned}:{learnerIds:Set<string>;who:(student:string,learner:boolean)=>Who;tz:string;refresh:number;onPlanned:()=>void}){
 const [rows,setRows]=useState<LessonRequest[]|null>(null),[busy,setBusy]=useState(''),[msg,setMsg]=useState('');
 const load=useCallback(async()=>{const {data,error}=await supabase()!.from('lesson_requests').select('id,student_id,starts_at,ends_at,timezone,weeks,status,decided_at').in('status',['pending','declined']).gt('starts_at',new Date().toISOString()).order('starts_at').limit(100);
  setRows(error?[]:(data||[]) as LessonRequest[])},[]);                                      // before v249.sql: nothing to show
 useEffect(()=>{void load();const look=()=>{if(document.visibilityState==='visible')void load()};document.addEventListener('visibilitychange',look);return()=>document.removeEventListener('visibilitychange',look)},[load,refresh]);
 useArrived(!!rows);
 async function act(r:LessonRequest,a:'yes'|'no'|'back'){setBusy(r.id);setMsg('');const db=supabase()!;
  const {error}=a==='back'?await db.rpc('withdraw_lesson_request',{p_id:r.id}):await db.rpc('decide_lesson_request',{p_id:r.id,p_accept:a==='yes'});
  setBusy('');setMsg(error?planningError(error.message):a==='yes'?(r.weeks>1?t('Goedgekeurd. De lessen staan in de agenda.'):t('Goedgekeurd. De les staat in de agenda.')):a==='no'?t('Afgewezen. Je leerling krijgt een melding.'):t('Je voorstel is ingetrokken.'));
  if(!error){setRows(l=>l&&l.filter(x=>x.id!==r.id));tasksChanged();if(a==='yes')onPlanned()}await load()}
 const now=Date.now(),{teach,learn}=openRequests(rows||[],learnerIds,now);
 if(!teach.length&&!learn.length)return msg?<p className="notice" role="status">{msg}</p>:null;
 const group=(list:LessonRequest[],learner:boolean)=>!!list.length&&<section className="card lesson-reqs"><h2><CalendarClock size={18} aria-hidden/> {learner?t('Je voorstellen'):t('Voorstellen van leerlingen')} <small>{list.length}</small></h2>
  <ul>{list.map(r=><Row key={r.id} r={r} learner={learner} who={who(r.student_id,learner)} tz={tz} busy={!!busy} onDo={(x,a)=>void act(x,a)}/>)}</ul></section>;
 return <>{group(teach,false)}{group(learn,true)}{msg&&<p className="notice" role="status">{msg}</p>}</>;
}
