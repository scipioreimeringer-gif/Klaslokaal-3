'use client';
// Lesson agenda (v30): planned lessons per teacher–student relation, shown in each viewer's own time zone.
import {useArrived,useSeen} from './useNotes';
import {Fragment,useCallback,useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {Sel} from './Dropdown';
import {Select,Initials} from './Select';
import Link from 'next/link';
import {LessonTopics} from './LessonTopics';
import {Package,Check,CalendarClock,CalendarDays,CalendarPlus,ChevronLeft,ChevronRight,Clock,Video,X,Repeat,Sparkles,Mic,FileText,ClipboardList,Pencil,Ban,Presentation,GraduationCap,UserRound,Plus,Trash2} from 'lucide-react';
import {LessonRequests} from './LessonRequests';
import {bookingMode,creditText} from '../lib/requests';
import {mergeAgenda,applyFilter,readFilter,overlaps,spreadByDay,dragInfo,movedStart,isShort,FILTERS,PERSONAL_COLUMNS,type AgendaItem,type AgendaKind,type AgendaFilter,type PersonalEvent} from '../lib/agenda';
import {preplyClashes} from '../lib/gcal/import';
import {googleTemplateUrl,outlookUrl,icsFile,type ExtraItem} from '../lib/gcal/items';
import {siteOrigin} from '../lib/native';
import {keep,keptOf} from '../lib/keep';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {dayValue,fmtMoney,withTariff,type BillLesson,type Tariff} from '../lib/billing';
import {preplyBill,preplyMoney,preplyStudent,type PreplyPrice} from '../lib/preply';
import {PreplyLessonPrice,PreplyPrices} from './PreplyMoney';
import {isForKid,lessonKids,lessonName,lessonTeacher,linkName} from '../lib/family';
import {DurationPicker,recentDurations,rememberDuration} from './DurationPicker';
import {MoneyAmount} from './MoneyAmount';
import {isOver,isTrialLesson,lessonTone} from '../lib/lessonTone';
import {PeriodCards,WeekLine} from './PeriodMoney';
import {useAuth} from './Auth';
import {Avatar} from './Avatar';
import {UpcomingList,type UpRow} from './UpcomingList';
import {EarlierLessons,LessonBook,type Learned} from './StudentLessons';
import {StudentLesson} from './StudentLesson';
import {homeworkOf,type DoneLesson} from '../lib/lessonBook';
import {reportHref} from '../lib/notifications';
import {Flag} from './Flag';
import {AppleCalendar} from './AppleCalendar';
import {AgendaFold} from './AgendaFold';
import type {LinkState} from '../lib/agendaLinks';
import {calendarApi,GoogleCalendarPanel,requestCalendarSync} from './GoogleCalendar';
import {PreplyShield} from './PreplyShield';
import {PayIcon,LessonPayment,useBillingEnabled} from './Payments';
import {PAY_LABEL} from '../lib/billing';
import {loadStudents,type StudentRecord} from '../lib/data';
import {languageName,relationLanguage} from '../lib/languages';
import {LESSON_COLUMNS,type Lesson,type LessonState,type View,lessonState,stateLabel,browserTimeZone,dayKey,addDays,clock,fmtDay,fmtWhen,minutesOf,gridDays,weekStart,shift,byDay,nextLesson,upcoming,type PreplyLesson,countdown,planningError,classroomHref,timeZones} from '../lib/lessons';

/* ---------------- data ---------------- */
type Ctx={lessons:Lesson[];relations:Map<string,StudentRecord>;ready:boolean;error:string;loaded:boolean;reload:()=>void};
/** Lessons in [from,to) for the logged-in user in the current profile (teacher: own lessons; student: lessons of own relations). */
export function useLessons(range:{from:string;to:string}|null,mode:'teacher'|'student'):Ctx{
 const {user}=useAuth();const kk=`lessons:${user?.id}:${mode}`;const [st,setSt]=useState<Omit<Ctx,'reload'>>(()=>keptOf<Omit<Ctx,'reload'>>(kk)||{lessons:[],relations:new Map(),ready:true,error:'',loaded:false});const [tick,setTick]=useState(0);
 const key=range?range.from+range.to:'';
 useEffect(()=>{if(!user||!range)return;let off=false;void(async()=>{const db=supabase()!;
  const r=await loadStudents(db,mode==='teacher'?{teacherId:user.id}:{userId:user.id});const rel=new Map(r.data.map(s=>[s.id,s]));
  let q=db.from('lessons').select(LESSON_COLUMNS).gte('ends_at',range.from).lt('starts_at',range.to).order('starts_at');
  q=mode==='teacher'?q.eq('teacher_id',user.id):q.in('student_id',r.data.length?r.data.map(s=>s.id):['00000000-0000-0000-0000-000000000000']);
  const {data,error}=await q;if(off)return;
  if(error){const missing=/lessons|schema cache|does not exist/i.test(error.message);setSt({lessons:[],relations:rel,ready:!missing,error:missing?'':error.message,loaded:true});return}
  setSt(keep(kk,{lessons:(data||[]) as Lesson[],relations:rel,ready:true,error:'',loaded:true}))})();return()=>{off=true}},[user?.id,key,mode,tick]);// eslint-disable-line react-hooks/exhaustive-deps
 return {...st,reload:useCallback(()=>setTick(x=>x+1),[])};
}
/** Saves the browser time zone in the profile once per session (so the other side can see your local time). */
export function useSyncTimeZone(){
 const {user}=useAuth();
 useEffect(()=>{if(!user)return;const k='teachy-tz-synced-'+user.id;const tz=browserTimeZone();try{if(sessionStorage.getItem(k)===tz)return;sessionStorage.setItem(k,tz)}catch{}void supabase()?.rpc('set_my_timezone',{tz}).then(()=>{},()=>{})},[user?.id]);
}
function usePeopleTz(){const {user}=useAuth();const [m,setM]=useState<Map<string,string>>(new Map());
 useEffect(()=>{if(!user)return;void supabase()?.rpc('people_timezones').then(({data})=>setM(new Map(((data||[]) as {user_id:string;timezone:string|null}[]).filter(x=>x.timezone).map(x=>[x.user_id,x.timezone!]))))},[user?.id]);return m}
function useNow(ms=30000){const [n,setN]=useState(()=>Date.now());useEffect(()=>{const i=setInterval(()=>setN(Date.now()),ms);return()=>clearInterval(i)},[ms]);return n}

/* ---------------- small pieces ---------------- */
export function StatusChip({state}:{state:LessonState}){return <span className={'lstate '+state}>{stateLabel(state)}</span>}
/** v183: the student of a lesson, with the name(s) it is for: "Valerie & Lars" */
const relOf=(l:Lesson,all:Map<string,StudentRecord>):StudentRecord|undefined=>{const r=all.get(l.student_id);return r&&{...r,name:lessonName(l,all.values())}};
const langOf=(l:Lesson,rel?:StudentRecord)=>l.language||(rel?relationLanguage(rel):'');
type TeacherOf=(sid:string,l?:Lesson)=>string;
function Who({l,rel,mode,teacherName,size=36}:{l:Lesson;rel?:StudentRecord;mode:'teacher'|'student';teacherName:TeacherOf;size?:number}){
 const name=mode==='teacher'?(rel?.name||t('Leerling')):(teacherName(l.student_id,l)||t('Docent'));
 return <><Avatar userId={mode==='teacher'?rel?.user_id:l.teacher_id} name={name} size={size}/><span className="who-name">{name}</span></>
}
/** v45: the existing profile of the relation (teacher: student profile; student: own lessons with this teacher). */
export const profileHref=(l:Pick<Lesson,'student_id'|'only_student'>,mode:'teacher'|'student')=>(mode==='teacher'?'/leerlingen?student=':'/mijn-profiel?student=')+encodeURIComponent(l.only_student||l.student_id);
/** v45: the existing lesson details (agenda dialog) for one lesson. */
export const lessonHref=(l:Pick<Lesson,'id'>)=>'/agenda?les='+encodeURIComponent(l.id);

/* ---------------- dashboard: next lesson + today + this week ---------------- */
/** v161: my imported Preply lessons in this range; null = still loading. */
function useNextPreply(on:boolean,range:{from:string;to:string}):PreplyLesson[]|null{const {user}=useAuth();const kk='preply:'+user?.id;const [p,setP]=useState<PreplyLesson[]|null>(()=>on?keptOf<PreplyLesson[]>(kk)??null:[]);
 useEffect(()=>{if(!on||!user)return;let off=false;void supabase()!.from('personal_events').select('id,title,starts_at,ends_at').eq('owner_id',user.id).eq('kind','preply').gte('ends_at',new Date().toISOString()).lt('starts_at',range.to).order('starts_at').limit(300).then(r=>{if(!off)setP(r.error?[]:keep(kk,(r.data||[]) as PreplyLesson[]))},()=>{if(!off)setP([])});return()=>{off=true}},[on,user?.id,range.to]);// eslint-disable-line react-hooks/exhaustive-deps
 return p}
/** How far the start page looks ahead (one request for the next lesson and the whole list). */
const AHEAD=60;
const PreplyWho=({e,size}:{e:PreplyLesson;size:number})=>{const name=preplyStudent(e.title);return <><Avatar name={name} size={size}/><span className="who-name">{name}</span></>};
/** v174: only = the relations of one language (the language page); without it the next lesson of all languages. */
export function NextLessonPanel({mode,compact=false,only}:{mode:'teacher'|'student';compact?:boolean;only?:string[]}){
 const {studentLinks}=useAuth();useSyncTimeZone();const now=useNow();const tz=browserTimeZone();
 const range=useMemo(()=>({from:new Date(Date.now()-12*3600e3).toISOString(),to:new Date(Date.now()+AHEAD*86400e3).toISOString()}),[]);
 const {lessons:all,relations,ready,loaded,error}=useLessons(range,mode);const lessons=only?all.filter(l=>only.some(id=>isForKid(l,id,relations.values()))):all;
 const teacherName:TeacherOf=(sid,l)=>{const n=linkName(studentLinks.find(x=>x.id===sid));return l?lessonTeacher(l,relations.values(),n):n};
 const next=nextLesson(lessons,now);
 // v161 (owner): the teacher's Preply lessons count as next lessons too (they are given on Preply: no classroom button)
 const pre=useNextPreply(mode==='teacher',range);const ups=upcoming(lessons,pre||[],now,l=>relOf(l,relations)?.name||'');const first=ups[0];
 // v172: "DAARNA" = every lesson after the next one; the list shows three and unfolds the rest
 const after=ups.slice(1).map((u):UpRow=>{const base={key:u.key,starts_at:u.starts_at,ends_at:u.ends_at};if(u.preply)return {...base,name:preplyStudent(u.preply.title),lang:''};
  const l=u.lesson,r=relOf(l,relations),profile=profileHref(l,mode);
  return {...base,name:mode==='teacher'?(r?.name||t('Leerling')):(teacherName(l.student_id,l)||t('Docent')),userId:mode==='teacher'?r?.user_id:l.teacher_id,lang:langOf(l,r),links:{classroom:classroomHref(l,mode),profile,notes:profile+'&tab=lessen',homework:profile+'&tab=huiswerk',manage:lessonHref(l)}}});
 if(!ready)return <section className="panel next-lesson"><p className="muted">{t('De agenda is nog niet ingesteld: voer supabase/v30.sql uit.')}</p></section>;
 if(!loaded||!pre)return <section className="panel next-lesson"><div className="loader small"/></section>;
 const rel=next?relOf(next,relations):undefined;const lang=next?langOf(next,rel):'';
 // v76: compact card for the student dashboard — photo + full name on top, one line with language/date/time, countdown,
 // planned topics, the classroom button at the bottom (later lessons live in the agenda)
 if(compact)return <section className="panel next-lesson compact nl2" aria-label={t('Volgende les')}>
  {!next?<div className="nl2-empty"><CalendarDays size={22}/><div><b>{t('Geen lessen gepland')}</b><p className="muted small">{mode==='teacher'?t('Plan een les in de agenda.'):t('Plan zelf een les of wacht op je docent.')}</p></div>
   {mode==='student'&&<Link className="button small" href="/agenda?boeken=1"><CalendarPlus size={15}/> {t('Les boeken')}</Link>}</div>
  :<><div className="nl2-top"><span className="eyebrow-dark">{t('VOLGENDE LES')}</span><StatusChip state={lessonState(next,now)}/></div>
   <Link className="nl2-who who-link" href={profileHref(next,mode)}><Who l={next} rel={rel} mode={mode} teacherName={teacherName} size={44}/></Link>
   <Link className="nl2-when" href={lessonHref(next)}>{lang&&<Flag code={lang} size={16}/>}<span>{lang?languageName(lang):''}{rel?.level?' · '+rel.level:''} · {fmtWhen(next,tz)}</span></Link>
   <div className="nl2-count"><Clock size={14}/> {countdown(next.starts_at,now)}</div>
   <PlannedTopics studentId={next.student_id} day={dayKey(next.starts_at,tz)}/>
   <Link className="button nl2-open" href={classroomHref(next,mode)}><Video size={16}/> {t('Klaslokaal openen')}</Link></>}
 </section>;
 return <section className={'panel next-lesson'+(compact?' compact':'')} aria-label={t('Volgende les')}>
  {error&&<p className="notice">{error}</p>}
  {!first?<div className="next-empty"><CalendarDays size={28}/><div><strong>{t('Geen lessen gepland')}</strong><p className="muted">{mode==='teacher'?t('Plan een les in de agenda; je leerling ziet hem dan meteen in de eigen tijdzone.'):t('Zodra je docent een les inplant, zie je die hier.')}</p></div>{mode==='teacher'?<Link className="button" href="/agenda?nieuw=1"><CalendarPlus size={16}/> {t('Les inplannen')}</Link>:<Link className="button small" href="/agenda?boeken=1"><CalendarPlus size={15}/> {t('Les boeken')}</Link>}</div>:
  first.preply?<div className="next-main is-preply">
   <div className="next-head"><p className="eyebrow-dark">{t('VOLGENDE LES')}</p><span className="preply-pill">{'Preply'}</span></div>
   <div className="next-body">
    <span className="next-who"><PreplyWho e={first.preply} size={64}/></span>
    <div className="next-info">
     <span className="next-when"><Clock size={15}/> {fmtWhen(first,tz)}</span>
     <div className="next-count">{countdown(first.starts_at,now)} · {t('{0} min',minutesOf(first))}</div>
    </div>
    <Link className="button next-open" href="/agenda"><CalendarDays size={16}/> {t('Agenda')}</Link>
   </div>
  </div>:next&&<div className="next-main">
   <div className="next-head"><p className="eyebrow-dark">{t('VOLGENDE LES')}</p><StatusChip state={lessonState(next,now)}/></div>
   <div className="next-body">
    <Link className="next-who who-link" href={profileHref(next,mode)} title={mode==='teacher'?t('Leerlingprofiel openen'):t('Mijn taal openen')}><Who l={next} rel={rel} mode={mode} teacherName={teacherName} size={64}/></Link>
    <div className="next-info">
     <div className="next-lang">{lang&&<Flag code={lang} size={20}/>} <span className="nl-txt">{lang?languageName(lang):''}{rel?.level?' · '+rel.level:''}</span></div>
     <Link className="next-when when-link" href={lessonHref(next)} title={t('Lesdetails openen')}><Clock size={15}/> {fmtWhen(next,tz)}</Link>
     <div className="next-count">{countdown(next.starts_at,now)} · {t('{0} min',Math.round((Date.parse(next.ends_at)-Date.parse(next.starts_at))/60000))}</div>
     <PlannedTopics studentId={next.student_id} day={dayKey(next.starts_at,tz)}/>
    </div>
    <Link className="button next-open" href={classroomHref(next,mode)}><Video size={18}/> {t('Klaslokaal openen')}</Link>
   </div>
  </div>}
  {first&&<UpcomingList rows={after} tz={tz} now={now} days={AHEAD}/>}
 </section>
}

/* ---------------- central agenda (v57): every lesson I give or follow + my personal appointments ---------------- */
/** preply = own prices for Preply lessons (v126); null = v126.sql not run or not a teacher → no amounts */
type AgendaCtx={items:AgendaItem[];preply:PreplyPrice[]|null;relations:Map<string,StudentRecord>;learnerIds:Set<string>;ready:boolean;personalReady:boolean;error:string;loaded:boolean;reload:()=>void};
/** One query per role, always restricted to MY involvement (teacher_id = me / my learner profiles / my appointments):
 *  an admin's wider read rights never put other people's lessons in this agenda. */
export function useAgenda(range:{from:string;to:string}|null):AgendaCtx{
 const {user,canTeach}=useAuth();const key=range?range.from+range.to:'';const kk=`agenda:${user?.id}:${canTeach}:${key}`;const [st,setSt]=useState<Omit<AgendaCtx,'reload'>>(()=>keptOf<Omit<AgendaCtx,'reload'>>(kk)||{items:[],preply:null,relations:new Map(),learnerIds:new Set(),ready:true,personalReady:true,error:'',loaded:false});const [tick,setTick]=useState(0);
 useEffect(()=>{if(!user||!range)return;let off=false;const was=keptOf<Omit<AgendaCtx,'reload'>>(kk);if(was)setSt(was);void(async()=>{const db=supabase()!;
  const [teachRel,learnRel]=await Promise.all([canTeach?loadStudents(db,{teacherId:user.id}):Promise.resolve({data:[] as StudentRecord[]}),loadStudents(db,{userId:user.id})]);
  const mine=learnRel.data.filter(s=>s.user_id===user.id);const learnerIds=new Set(mine.map(s=>s.id));
  const rel=new Map<string,StudentRecord>([...teachRel.data,...mine].map(s=>[s.id,s]));
  const base=()=>db.from('lessons').select(LESSON_COLUMNS).gte('ends_at',range.from).lt('starts_at',range.to).order('starts_at');
  const [a,b,p,bill,pp]=await Promise.all([canTeach?base().eq('teacher_id',user.id):Promise.resolve({data:[],error:null}),learnerIds.size?base().in('student_id',[...learnerIds]):Promise.resolve({data:[],error:null}),
   db.from('personal_events').select(PERSONAL_COLUMNS).eq('owner_id',user.id).gte('ends_at',range.from).lt('starts_at',range.to).order('starts_at'),
   /* v115: standard price per student, shown for lessons without their own price */
   canTeach?db.from('student_billing').select('student_id,price_cents,currency').then(r=>r,()=>({data:[]})):Promise.resolve({data:[]}),
   canTeach?db.from('preply_prices').select('*').eq('owner_id',user.id).order('updated_at',{ascending:false}).then(r=>r.error?null:(r.data||[]) as PreplyPrice[],()=>null):Promise.resolve(null)]);
  if(off)return;const tariffs:Record<string,Tariff>={};for(const x of ((bill as {data:unknown}).data||[]) as {student_id:string;price_cents:number|null;currency:string|null}[])tariffs[x.student_id]=x;const err=a.error||b.error;
  if(err){const missing=/lessons|schema cache|does not exist/i.test(err.message);setSt({items:[],preply:null,relations:rel,learnerIds,ready:!missing,personalReady:!p.error,error:missing?'':err.message,loaded:true});return}
  setSt(keep(kk,{items:mergeAgenda(user.id,[withTariff((a.data||[]) as Lesson[],tariffs) as Lesson[],(b.data||[]) as Lesson[]],learnerIds,p.error?[]:(p.data||[]) as PersonalEvent[]),preply:pp,relations:rel,learnerIds,ready:true,personalReady:!p.error,error:'',loaded:true}))})();return()=>{off=true}},[user?.id,canTeach,key,tick]);// eslint-disable-line react-hooks/exhaustive-deps
 return {...st,reload:useCallback(()=>setTick(x=>x+1),[])};
}
const KIND_ICON={teach:Presentation,learn:GraduationCap,personal:UserRound};
export const kindLabel=(k:AgendaKind)=>k==='teach'?t('Docent'):k==='learn'?t('Leerling'):t('Persoonlijk');
/** "Docent · Nederlands met Madison" / "Leerling · Portugees met Esther" / "Persoonlijk · Tandarts" */
function itemText(i:AgendaItem,rel:StudentRecord|undefined,teacherName:TeacherOf){
 if(i.kind==='personal')return i.event.title;
 const lang=langOf(i.lesson,rel);const other=i.kind==='teach'?(rel?.name||t('Leerling')):(teacherName(i.lesson.student_id,i.lesson)||t('Docent'));
 return (lang?languageName(lang)+' ':t('Les')+' ')+t('met {0}',other);
}
/** v146: a phone in portrait — the month cells then show short amounts */
const PHONE='(max-width:640px)';
const usePhone=()=>useSyncExternalStore(f=>{const q=matchMedia(PHONE);q.addEventListener('change',f);return()=>q.removeEventListener('change',f)},()=>matchMedia(PHONE).matches,()=>false);
function useStoredTz(){const [tz,setTz]=useState(()=>{try{return localStorage.getItem('teachy-agenda-tz')||browserTimeZone()}catch{return browserTimeZone()}});
 return [tz,(z:string)=>{setTz(z);try{if(z===browserTimeZone())localStorage.removeItem('teachy-agenda-tz');else localStorage.setItem('teachy-agenda-tz',z)}catch{}}] as const}

export function AgendaView({openNew,newFor,openId,note,openBooking,report,reportOf}:{/** v231: the lesson page that is open (its key) and of which relation */report?:string|null;reportOf?:string|null;openNew?:boolean;/** v230: the learner the new lesson is for */newFor?:string|null;openId?:string|null;/** v175: the notification that was clicked */note?:string|null;openBooking?:boolean}){
 const {user,canTeach,studentLinks}=useAuth();useSyncTimeZone();const now=useNow();const [tz,setTz]=useStoredTz();
 const [view,setView]=useState<View>(()=>{try{return (localStorage.getItem('teachy-agenda-view') as View)||'week'}catch{return 'week'}});
 const [filter,setFilterState]=useState<AgendaFilter>(()=>{try{return readFilter(localStorage.getItem('teachy-agenda-filter'),true)}catch{return 'all'}});
  function setFilter(f:AgendaFilter){setFilterState(f);try{localStorage.setItem('teachy-agenda-filter',f)}catch{}}
 const tiny=usePhone()&&view==='month';
 const [anchor,setAnchor]=useState(()=>dayKey(Date.now(),tz));
 const days=gridDays(anchor,view);
 // v128: always the whole month (in full weeks), so the week and month totals are complete in every view
 const span=gridDays(anchor,'month'),first=span[0],final=span[span.length-1];
 const range=useMemo(()=>({from:new Date(Date.parse(first+'T00:00:00Z')-86400e3).toISOString(),to:new Date(Date.parse(final+'T00:00:00Z')+2*86400e3).toISOString()}),[first,final]);// eslint-disable-line react-hooks/exhaustive-deps
 const {on:billing}=useBillingEnabled();
 const {items,preply,relations,learnerIds,ready,personalReady,error,loaded,reload}=useAgenda(range);
 const isLearner=learnerIds.size>0;const multi=canTeach&&isLearner;const shown:AgendaFilter=multi?readFilter(filter,canTeach):'all';
 const [open,setOpen]=useState<AgendaItem|null>(null);const [form,setForm]=useState<{lesson?:Lesson;day?:string}|null>(openNew&&canTeach?{}:null);
 const [pform,setPform]=useState<{event?:PersonalEvent;day?:string;block?:boolean}|null>(null);
 const [showCancelled,setShowCancelled]=useState(false);
 // v45: /agenda?les=<id> opens the details of that lesson — only when I give or follow it
 // v175: also when the same lesson is clicked again in the bell; a lesson that no longer exists says so
 const [gone,setGone]=useState(false);const [arrived,setArrived]=useState('');useArrived(!!note&&arrived===note);
 useEffect(()=>{setGone(false);if(openId==null||!user||!loaded)return;const miss=()=>{setGone(true);setArrived(note||'')};if(!/^[0-9a-f-]{36}$/i.test(openId)){miss();return}
  let off=false;void supabase()?.from('lessons').select(LESSON_COLUMNS).eq('id',openId).maybeSingle().then(({data,error:e})=>{if(off||e)return;const it=data?mergeAgenda(user.id,[[data as Lesson]],learnerIds)[0]:null;if(!it){miss();return}setOpen(it);setAnchor(dayKey(it.starts_at,tz));setArrived(note||'')});return()=>{off=true}},[openId,note,user?.id,loaded]);// eslint-disable-line react-hooks/exhaustive-deps
 const teacherName:TeacherOf=(sid,l)=>{const n=linkName(studentLinks.find(x=>x.id===sid));return l?lessonTeacher(l,relations.values(),n):n};
 // v231 (owner): a lesson I followed opens its own page from here: what was treated and which words. Back = the same day in the agenda.
 const bk='books:'+user?.id;const [books,setBooks]=useState<Record<string,Learned|null>>(()=>keptOf(bk)||{});const onBook=useCallback((id:string,x:Learned|null)=>setBooks(b=>keep(bk,{...b,[id]:x})),[bk]);const [again,setAgain]=useState(0);
 const bookOf=reportOf?books[reportOf]:undefined,done=report&&bookOf?bookOf.book.done.find(x=>x.key===report):undefined;
 const noReport=!!report&&loaded&&(!learnerIds.has(reportOf||'')||!!bookOf&&!done);useArrived(noReport);
 const backTo=useRef('');const doneDay=done?.date||'';const [came,setCame]=useState('');
 useEffect(()=>{if(doneDay){backTo.current=doneDay;setAnchor(doneDay);window.scrollTo({top:0})}},[doneDay,report]);
 useEffect(()=>{if(report||!backTo.current)return;const day=backTo.current;backTo.current='';setCame(day);const f=requestAnimationFrame(()=>document.querySelector(`[data-day="${day}"]`)?.scrollIntoView({block:'center'}));const i=setTimeout(()=>setCame(''),2500);return()=>{cancelAnimationFrame(f);clearTimeout(i)}},[report]);
 const go=(href:string)=>window.history.pushState(null,'',href);const openReport=(sid:string,key:string)=>{setOpen(null);go(reportHref(sid,key))};
 const doneOf=(l:Lesson):DoneLesson|undefined=>books[l.student_id]?.of.get(l.id);
 const visible=applyFilter(items,shown).filter(i=>showCancelled||i.kind==='personal'||i.lesson.status!=='cancelled');
 // v111: drag an appointment to another day (same start time); the database still refuses double bookings
 const [drag,setDrag]=useState<{item:AgendaItem;from:string}|null>(null);const [over,setOver]=useState('');const [moving,setMoving]=useState('');
 const [moved,setMoved]=useState<{text:string;item?:AgendaItem}|null>(null);
 useEffect(()=>{if(!moved)return;const i=setTimeout(()=>setMoved(null),10000);return()=>clearTimeout(i)},[moved]);
 /** Saves a new local start ('YYYY-MM-DD HH:MM' in the appointment's own zone); returns an error text or ''. */
 async function saveStart(i:AgendaItem,local:string){const db=supabase()!;
  if(i.kind!=='personal'){const {error:e}=await db.rpc('reschedule_lesson',{p_id:i.lesson.id,p_local_start:local,p_tz:i.lesson.timezone,p_minutes:minutesOf(i.lesson)});return e?planningError(e.message):''}
  const [d,h]=local.split(' ');const s=localToInstant(d,h,i.event.timezone);if(Number.isNaN(s))return t('Ongeldige tijdzone.');
  const {error:e}=await db.from('personal_events').update({starts_at:new Date(s).toISOString(),ends_at:new Date(s+minutesOf(i)*60e3).toISOString(),updated_at:new Date().toISOString()}).eq('id',i.event.id);return e?e.message:''}
 async function dropOn(day:string){const g=drag;setDrag(null);setOver('');if(!g||moving||day===g.from)return;
  const zone=g.item.kind==='personal'?g.item.event.timezone:g.item.lesson.timezone;const local=movedStart(g.item.starts_at,zone,g.from,day,dayKey,addDays,clock);const [d,h]=local.split(' ');
  if(g.item.kind!=='personal'&&localToInstant(d,h,zone)<=Date.now()){setMoved({text:t('Je kunt een les niet naar een moment in het verleden verplaatsen.')});return}
  setMoving(g.item.key);const err=await saveStart(g.item,local);setMoving('');
  if(err){setMoved({text:err});return}
  setMoved({text:t('Verplaatst naar {0}',fmtDay(day)+' · '+clock(localToInstant(d,h,zone),tz)),item:g.item});changed()}
 async function undoMove(i:AgendaItem){setMoved(null);const zone=i.kind==='personal'?i.event.timezone:i.lesson.timezone;
  const err=await saveStart(i,dayKey(i.starts_at,zone)+' '+clock(i.starts_at,zone));if(err)setMoved({text:err});else changed()}
 const groups=spreadByDay(visible,tz,dayKey,addDays);const today=dayKey(now,tz);
 // v128: what a period is worth — lessons given (earned) and still to come, own lessons and Preply together
 const billOf=(i:AgendaItem):BillLesson[]=>i.kind==='teach'?[i.lesson as BillLesson]:i.kind==='personal'&&i.event.kind==='preply'&&preply?[preplyBill(i.event,preply)]:[];
 const bills=canTeach?items.flatMap(i=>billOf(i).map(b=>({b,d:dayKey(b.starts_at,tz)}))):[];
 const total=(from:string,to:string)=>dayValue(bills.filter(x=>x.d>=from&&x.d<=to).map(x=>x.b),now);
 const weekLabel=(from:string)=>from===weekStart(today)?t('Deze week'):fmtDay(from,{day:'numeric',month:'short'})+' – '+fmtDay(addDays(from,6),{day:'numeric',month:'short'});
 const sameMonth=anchor.slice(0,7)===today.slice(0,7);const wk=weekStart(view==='month'?today:anchor);
 const periods=[...(view!=='month'||sameMonth?[{label:weekLabel(wk),p:total(wk,addDays(wk,6))}]:[]),
  {label:sameMonth?t('Deze maand'):new Date(anchor+'T12:00:00Z').toLocaleDateString(locale(),{month:'long',year:'numeric',timeZone:'UTC'}),p:total(anchor.slice(0,8)+'01',anchor.slice(0,8)+'31')}];
 function setV(v:View){setView(v);try{localStorage.setItem('teachy-agenda-view',v)}catch{}}
 const title=view==='month'?new Date(anchor+'T12:00:00Z').toLocaleDateString(locale(),{month:'long',year:'numeric',timeZone:'UTC'}):view==='week'?`${fmtDay(days[0],{day:'numeric',month:'short'})} – ${fmtDay(days[6],{day:'numeric',month:'short',year:'numeric'})}`:fmtDay(anchor,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const zones=useMemo(()=>timeZones(),[]);const changed=()=>{reload();requestCalendarSync();if(items.some(i=>i.kind==='learn'))void calendarApi('notify',{}).catch(()=>{})}; // v132: my teacher's calendar follows
 // v137: back in Lingavio (another tab, the phone unlocked), or every 5 minutes while it is open: read Google and Preply again
 useEffect(()=>{let last=Date.now();const look=()=>{if(document.visibilityState==='visible'&&Date.now()-last>45e3){last=Date.now();requestCalendarSync()}};const every=setInterval(look,300e3);document.addEventListener('visibilitychange',look);window.addEventListener('focus',look);return()=>{clearInterval(every);document.removeEventListener('visibilitychange',look);window.removeEventListener('focus',look)}},[]);
 // v59: simple per role — filters only for someone who both teaches and learns; teachers: "+ Toevoegen" +
 // "Beschikbaarheid instellen"; learners: "Les boeken"; everything else (time zone, cancelled, Google) under "Meer opties"
 const filters=FILTERS.filter(f=>f!=='teach'||canTeach);
 const [add,setAdd]=useState(false);const addRef=useRef<HTMLDivElement>(null);
 // v146: the "Toevoegen" menu closes with a tap next to it or Escape
 useEffect(()=>{if(!add)return;const out=(e:PointerEvent)=>{if(!addRef.current?.contains(e.target as Node))setAdd(false)};const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setAdd(false)};document.addEventListener('pointerdown',out);document.addEventListener('keydown',esc);return()=>{document.removeEventListener('pointerdown',out);document.removeEventListener('keydown',esc)}},[add]);
const [avail,setAvail]=useState(false);const [booking,setBooking]=useState(!!openBooking);const [asked,setAsked]=useState(0);
 const [gState,setGState]=useState<LinkState|null>(null),[pState,setPState]=useState<LinkState|null>(null),[aState,setAState]=useState<LinkState|null>(null);
 const learnRels=[...relations.values()].filter(r=>learnerIds.has(r.id));
 const readers=learnRels.map(r=><LessonBook key={r.id+again} studentId={r.id} tz={tz} onBook={onBook}/>);
 const loose=shown==='all'||shown==='learn'?learnRels.flatMap(r=>(books[r.id]?.loose||[]).map(x=>({x,r}))):[];
 if(report&&!noReport){const r=relations.get(reportOf||'');return <>{readers}{bookOf===null?<div role="alert" className="card"><p>{t('Er ging iets mis. Probeer het opnieuw.')}</p><button type="button" className="button" onClick={()=>{setBooks({});setAgain(n=>n+1)}}>{t('Opnieuw proberen')}</button></div>
  :!done||!bookOf||!r?<div className="loader small"/>:<section className="card"><StudentLesson key={done.key} x={done} lessonId={[...bookOf.of].find(([,x])=>x===done)?.[0]||null} homework={homeworkOf(bookOf.homework,done.card?done.card.lessonId:done.key.slice(5),done.card?.analysis?.id||null)} next={bookOf.book.upcoming[0]||null} shared={bookOf.book.done.some(o=>o!==done&&o.date===done.date)} studentId={r.id} entries={bookOf.entries} lang={relationLanguage(r)} level={r.level} teacherName={teacherName(r.id)} onBack={()=>go('/agenda')}/></section>}</>}
 return <>{readers}
  {/* v169: a coloured head with today as a tear-off calendar page */}
  <div className="agenda-hero"><div className="page-head"><div className="ah-title"><span className="ah-page" aria-hidden><i>{fmtDay(today,{month:'short'}).replace('.','')}</i><b>{Number(today.slice(8))}</b></span><div><p className="eyebrow-dark">{t('MIJN AGENDA')}</p><h1>{t('Agenda')}</h1></div></div>
   <div className="row">
    {canTeach&&<div className="add-menu" ref={addRef}><button className="button" aria-expanded={add} onClick={()=>setAdd(a=>!a)}><Plus size={16}/> {t('Toevoegen')}</button>
     {add&&<div className="add-cal-menu" role="menu" onClick={()=>setAdd(false)}>
      <button type="button" role="menuitem" onClick={()=>setForm({})}><CalendarPlus size={15}/> {t('Les plannen')}</button>
      {personalReady&&<button type="button" role="menuitem" onClick={()=>setPform({})}><UserRound size={15}/> {t('Persoonlijke afspraak')}</button>}
      {personalReady&&<button type="button" role="menuitem" onClick={()=>setPform({block:true})}><Ban size={15}/> {t('Tijd blokkeren')}</button>}
      {isLearner&&<button type="button" role="menuitem" onClick={()=>setBooking(true)}><GraduationCap size={15}/> {t('Les boeken')}</button>}</div>}</div>}
    {canTeach?<button className="button secondary" onClick={()=>setAvail(true)}><Clock size={16}/> {t('Beschikbaarheid instellen')}</button>
     :isLearner&&<button className="button" onClick={()=>setBooking(true)}><CalendarPlus size={16}/> {t('Les boeken')}</button>}</div></div>
  {multi&&<div className="agenda-filters chipbar" role="group" aria-label={t('Filter')}>{filters.map(f=>{const I=f==='all'?CalendarDays:KIND_ICON[f];return <button key={f} className={'af-'+f} aria-pressed={shown===f} onClick={()=>setFilter(f)}><I size={14} aria-hidden/> {f==='all'?t('Alles'):f==='teach'?t('Ik geef les'):f==='learn'?t('Ik volg les'):t('Persoonlijk')}</button>})}</div>}</div>
  {!ready&&<div className="notice">{t('De agenda is nog niet ingesteld: voer supabase/v30.sql uit.')}</div>}
  {error&&<div className="notice">{error}</div>}
  {/* v249: proposals of learners without paid lessons left */}
  {loaded&&<LessonRequests learnerIds={learnerIds} tz={tz} refresh={asked} onPlanned={changed} who={(sid,learner)=>{const r=relations.get(sid);const lang=r?relationLanguage(r):'';return learner?{name:teacherName(sid)||t('Docent'),userId:r?.teacher_id,lang}:{name:r?.name||t('Leerling'),userId:r?.user_id,lang}}}/>}
  <div className="agenda-bar">
   <div className="row"><button className="iconbtn" aria-label={t('Vorige')} title={t('Vorige')} onClick={()=>setAnchor(shift(anchor,view,-1))}><ChevronLeft size={18}/></button><button className="button small secondary" onClick={()=>setAnchor(today)}>{t('Vandaag')}</button><button className="iconbtn" aria-label={t('Volgende')} title={t('Volgende')} onClick={()=>setAnchor(shift(anchor,view,1))}><ChevronRight size={18}/></button><strong className="agenda-title">{title}</strong></div>
   <div className="chipbar" role="group" aria-label={t('Weergave')}>{(['day','week','month'] as View[]).map(v=><button key={v} aria-pressed={view===v} onClick={()=>setV(v)}>{v==='day'?t('Dag'):v==='week'?t('Week'):t('Maand')}</button>)}</div>
  </div>
  {/* v124: a Lingavio lesson at the same time as an imported Preply lesson (booked before either side knew) */}
  {(gone||noReport)&&<p className="notice" role="status">{t('Deze les bestaat niet meer. Misschien is die verwijderd.')}</p>}
  {loaded&&preplyClashes(items,now).map(i=>i.kind==='personal'?null:<div key={'c'+i.key} className="notice agenda-clash" role="alert"><span>{t('Let op: je Lingavio-les van {0} valt samen met een Preply-les.',fmtWhen(i.lesson,tz))}</span><button type="button" className="button small secondary" onClick={()=>setOpen(i)}>{t('Les bekijken')}</button></div>)}
  {loaded&&preply&&<PreplyPrices events={items.flatMap(i=>i.kind==='personal'&&i.event.kind==='preply'?[i.event]:[])} prices={preply} onSaved={reload}/>}
  {loaded&&canTeach&&<PeriodCards list={periods}/>}
  {!loaded?<div className="loader small"/>:<div className={'agenda-grid '+view}>
   {view==='month'&&[1,2,3,4,5,6,7].map(i=><div key={i} className="agenda-dow">{fmtDay(days[i-1],{weekday:'short'})}</div>)}
   {days.map((d,n)=>{const list=groups.get(d)||[];const out=view==='month'&&d.slice(0,7)!==anchor.slice(0,7);const extra=loose.filter(o=>o.x.date===d);return <Fragment key={d}><div className={'agenda-day'+(d===today?' today':'')+(new Date(d+'T00:00:00Z').getUTCDay()%6===0?' weekend':'')+(out?' out':'')+(drag&&over===d&&drag.from!==d?' drop':'')+(came===d?' came-back':'')} data-day={d}
     onDragOver={e=>{if(!drag)return;e.preventDefault();e.dataTransfer.dropEffect='move';if(over!==d)setOver(d)}} onDrop={e=>{if(!drag)return;e.preventDefault();void dropOn(d)}}>
    <div className="agenda-dhead"><span className="ad-num">{view==='month'?Number(d.slice(8)):fmtDay(d,{weekday:'short',day:'numeric',month:'short'})}</span>
     {/* v88 teacher: what this day is worth — earned (lessons given) or planned */}
     {canTeach&&(()=>{const v=dayValue(list.flatMap(billOf),now);const e=Object.keys(v.earned).length,p=Object.keys(v.planned).length;
      return e||p?<MoneyAmount className={'ag-money'+(e?' earned':'')} tiny={tiny} m={e?v.earned:v.planned} hint={e?t('Verdiend op deze dag'):t('Gepland op deze dag')} suffix={e&&p?' +':''}/>:null})()}
     {canTeach&&ready&&<button className="iconbtn tiny" title={t('Les inplannen')} aria-label={t('Les inplannen')} onClick={()=>setForm({day:d})}><Plus size={14}/></button>}</div>
    {list.map(i=>{const goo=i.kind==='personal'&&i.event.kind==='busy';const blk=goo||i.kind==='personal'&&i.event.kind==='block';const pre=i.kind==='personal'&&i.event.kind==='preply';const I=blk?Ban:pre?Presentation:KIND_ICON[i.kind];const lbl=goo?(googleTitle(i.event)?'Google':t('Bezet (Google)')):blk?t('Geblokkeerd'):pre?'Preply':kindLabel(i.kind);const rel=i.kind==='personal'?undefined:relOf(i.lesson,relations);const st=i.kind==='personal'?(Date.parse(i.ends_at)<=now?'completed':'scheduled'):lessonState(i.lesson,now);const lang=i.kind==='personal'?'':langOf(i.lesson,rel);const text=itemText(i,rel,teacherName);
     // v141: colour = trial / paid / not paid; every lesson that is over gets the check mark (Preply too)
     const trial=i.kind==='teach'&&isTrialLesson(i.lesson,rel?.email),tone=i.kind==='teach'?lessonTone(i.lesson,rel?.email,!!billing):'',done=i.kind==='personal'?pre&&st==='completed':isOver(i.lesson,now);
     const info=lbl+(trial?' · '+t('Proefles'):'')+' · '+text+(i.kind==='teach'&&i.lesson.payment_status&&i.lesson.payment_status!=='na'?' · '+t(PAY_LABEL[i.lesson.payment_status]):'');
     const past=i.kind==='learn'&&isOver(i.lesson,now)?doneOf(i.lesson):undefined;
     const can=dragInfo(i,now,tz,dayKey);const short=!blk&&isShort(i);const face=view!=='month'&&!blk&&(i.kind!=='personal'||pre); // v133: up to 30 minutes = a card of half the height
     return <button key={i.key} draggable={can&&!moving} onDragStart={e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',text);setMoved(null);setDrag({item:i,from:d})}} onDragEnd={()=>{setDrag(null);setOver('')}} className={'agenda-item k-'+i.kind+(face?' has-face':'')+(short?' is-short':'')+(can?' can-drag':'')+(drag?.item.key===i.key||moving===i.key?' dragging':'')+(blk?' k-block':pre?' k-preply':'')+(tone?' pay-'+tone:'')+(done?' is-done':'')+' '+st} onClick={()=>{if(past&&i.kind==='learn')openReport(i.lesson.student_id,past.key);else setOpen(i)}} title={info+(past?.title?' · '+past.title:'')+(can?' — '+t('Sleep naar een andere dag om te verplaatsen'):'')} aria-label={info+' · '+clock(i.starts_at,tz)}>
     {face&&<Avatar className="ai-face" size={36} userId={i.kind==='teach'?rel?.user_id:i.kind==='learn'?i.lesson.teacher_id:null} name={i.kind==='personal'?preplyStudent(i.event.title):i.kind==='teach'?(rel?.name||t('Leerling')):(teacherName(i.lesson.student_id,i.lesson)||t('Docent'))}/>}
     <span className="ai-time">{i.kind!=='teach'&&<I size={13} aria-hidden className="ai-kind"/>}{blk&&(dayKey(i.starts_at,tz)<d||clock(i.starts_at,tz)==='00:00')&&(dayKey(Date.parse(i.ends_at)-1,tz)>d||clock(i.ends_at,tz)==='00:00')?t('Hele dag'):<>{clock(i.starts_at,tz)}<span className="ai-end">–{clock(i.ends_at,tz)}</span></>}{(view==='month'||short)&&lang&&<Flag code={lang} size={14}/>}</span>
     {/* v111: the person first — the language is the flag (month) or the line below (day/week) */}
     <span className="ai-name">{i.kind==='personal'?text:i.kind==='teach'?(rel?.name||t('Leerling')):(teacherName(i.lesson.student_id,i.lesson)||t('Docent'))}{short&&view!=='month'&&past?.title?' · '+past.title:''}</span>
     {view!=='month'&&!short&&<span className="ai-sub">{past?.title?<>{lang&&<Flag code={lang} size={14}/>} {past.title}</>:lang?<><Flag code={lang} size={14}/> {trial?t('Proefles'):languageName(lang)}</>:trial?t('Proefles'):lbl}{i.kind!=='personal'&&i.lesson.series_id&&<Repeat size={12} aria-label={t('Wekelijks')}/>}</span>}
     {/* v115: what this lesson earns, also in the month view (green once the lesson is done) */}
     {i.kind==='teach'&&i.lesson.price_cents!=null&&i.lesson.status!=='cancelled'&&<MoneyAmount inside tiny={tiny} className={'ai-price'+(st==='completed'?' earned':'')} m={{[i.lesson.currency||'EUR']:i.lesson.price_cents}}/>}
     {/* v126: a Preply lesson — what you receive after commission */}
     {i.kind==='personal'&&pre&&preply&&(()=>{const m=preplyMoney(i.event,preply);return !m?null:m.trial?<span className="ai-price">{t('Proefles')}</span>:<MoneyAmount inside tiny={tiny} className={'ai-price'+(st==='completed'&&m.net?' earned':'')} m={{[m.currency]:m.net}}/>})()}
     {i.kind!=='personal'&&i.lesson.payment_status==='reported'&&<PayIcon status="reported"/>}{done&&<span className="done-check" title={t('Les afgerond')} aria-label={t('Les afgerond')}><Check size={12} strokeWidth={3.6}/></span>}</button>})}
    {/* v231: a lesson that was never in the agenda, on its own day */}
    {extra.map(({x,r})=>{const lang=x.card?.language||relationLanguage(r),who=teacherName(r.id)||t('Docent');const face=view!=='month';return <button key={r.id+x.key} type="button" className={'agenda-item k-learn completed is-done'+(face?' has-face':'')} onClick={()=>openReport(r.id,x.key)} aria-label={who+' · '+(x.title||languageName(lang))+' · '+t('Les afgerond')} title={x.title||undefined}>
     {face&&<Avatar className="ai-face" size={36} userId={r.teacher_id} name={who}/>}
     <span className="ai-time">{x.startedAt?clock(x.startedAt,tz):t('Les')}{view==='month'&&lang&&<Flag code={lang} size={14}/>}</span><span className="ai-name">{who}</span>{view!=='month'&&<span className="ai-sub">{lang&&<Flag code={lang} size={14}/>} {x.title||languageName(lang)}</span>}
     <span className="done-check" aria-hidden><Check size={12} strokeWidth={3.6}/></span></button>})}
    {!list.length&&!extra.length&&view!=='month'&&<p className="agenda-none">{t('Geen afspraken')}</p>}
   </div>{view==='month'&&n%7===6&&<WeekLine label={weekLabel(days[n-6])} p={total(days[n-6],d)}/>}</Fragment>})}
  </div>}
  {moved&&<div className="agenda-moved" role="status"><span>{moved.text}</span>{moved.item&&<button type="button" className="button small secondary" onClick={()=>void undoMove(moved.item!)}>{t('Ongedaan maken')}</button>}<button type="button" className="iconbtn" aria-label={t('Sluiten')} onClick={()=>setMoved(null)}><X size={16}/></button></div>}
  {loaded&&ready&&!days.some(d=>groups.get(d)?.length||loose.some(o=>o.x.date===d))&&<div className="emptystate"><CalendarDays size={30}/><strong>{t('Geen afspraken in deze periode')}</strong>{canTeach?<button className="button small" onClick={()=>setForm({})}><CalendarPlus size={15}/> {t('Les inplannen')}</button>:<p className="muted">{t('Zodra je docent een les inplant, zie je die hier.')}</p>}</div>}
  <EarlierLessons rows={learnRels.flatMap(r=>(books[r.id]?.book.done||[]).map(x=>({studentId:r.id,lang:x.card?.language||relationLanguage(r),teacher:teacherName(r.id),x})))} tz={tz} onOpen={openReport}/>
  {open&&open.kind!=='personal'&&<LessonDetail onReport={(x=>x&&open.kind==='learn'&&isOver(open.lesson,now)?()=>openReport(open.lesson.student_id,x.key):undefined)(doneOf(open.lesson))} lesson={open.lesson} rel={relOf(open.lesson,relations)} kids={open.kind==='teach'?lessonKids(open.lesson,relations.values()):[]} mode={open.kind==='teach'?'teacher':'student'} teacherName={teacherName} onClose={()=>setOpen(null)} onEdit={()=>{setForm({lesson:open.lesson});setOpen(null)}} onChanged={()=>{setOpen(null);changed()}}/>}
  {open&&open.kind==='personal'&&<PersonalDetail ev={open.event} tz={tz} preply={preply} onPriced={()=>{setOpen(null);reload()}} onClose={()=>setOpen(null)} onEdit={()=>{setPform({event:open.event});setOpen(null)}} onChanged={()=>{setOpen(null);changed()}}/>}
  {form&&canTeach&&<LessonForm initial={form.lesson} who={newFor} day={form.day} relations={[...relations.values()].filter(r=>!r.archived_at&&r.teacher_id===user?.id)} busy={items} onClose={()=>setForm(null)} onSaved={()=>{setForm(null);changed()}}/>}
  {pform&&(pform.block||pform.event?.kind==='block'?<BlockForm initial={pform.event} tz={tz} onClose={()=>setPform(null)} onSaved={()=>{setPform(null);changed()}}/>
   :<PersonalForm initial={pform.event} day={pform.day} tz={tz} busy={items} onClose={()=>setPform(null)} onSaved={()=>{setPform(null);changed()}}/>)}
  {avail&&<AvailabilityForm onClose={()=>setAvail(false)}/>}
  {/* v249: only once the relations are there: opened from the dashboard (?boeken=1) it kept waiting for a teacher */}
  {booking&&loaded&&<BookingForm relations={learnRels} teacherName={teacherName} tz={tz} onClose={()=>setBooking(false)} onBooked={()=>{setBooking(false);changed()}} onAsked={()=>{setBooking(false);setAsked(n=>n+1);setMoved({text:t('Voorstel verstuurd. Je krijgt een melding als je docent antwoordt.')})}}/>}
  {/* v231 (owner): one folded line under the days; it says what is connected and when a connection stopped (v124: never hidden) */}
  <AgendaFold states={{'Google Calendar':gState,...(canTeach?{Preply:pState}:{}),[t('Apple Agenda')]:aState}}>
  {ready&&<div className="agenda-gcal"><GoogleCalendarPanel onSynced={reload} onState={setGState}/>{canTeach&&<PreplyShield onSynced={reload} onState={setPState}/>}<AppleCalendar onState={setAState}/></div>}
  <div className="agenda-more"><h4>{t('Meer opties')}</h4>
   <label className="row small muted"><input type="checkbox" checked={showCancelled} onChange={e=>setShowCancelled(e.target.checked)}/> {t('Geannuleerde tonen')}</label>
   <label className="muted small agenda-tz">{t('Tijdzone')}: <Sel className="field inline" value={tz} onChange={e=>setTz(e.target.value)}>{(zones.includes(tz)?zones:[tz,...zones]).map(z=><option key={z} value={z}>{z.replace(/_/g,' ')}</option>)}</Sel></label>
  </div></AgendaFold>
 </>
}

/* ---------------- v59: time block (holiday / private), weekly availability, booking by the learner ---------------- */
function useEsc(onClose:()=>void){useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])}
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){useEsc(onClose);
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-form" role="dialog" aria-modal="true" aria-label={title} onClick={e=>e.stopPropagation()}>
  <div className="row between"><h3>{title}</h3><button className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={18}/></button></div>{children}</div></div>}

function BlockForm({initial,tz,onClose,onSaved}:{initial?:PersonalEvent;tz:string;onClose:()=>void;onSaved:()=>void}){
 const today=dayKey(Date.now(),tz);
 const [from,setFrom]=useState(initial?dayKey(initial.starts_at,tz):today);const [to,setTo]=useState(initial?dayKey(Date.parse(initial.ends_at)-1,tz):today);
 const [allDay,setAllDay]=useState(initial?clock(initial.starts_at,tz)==='00:00'&&clock(initial.ends_at,tz)==='00:00':true);
 const [t1,setT1]=useState(initial&&!allDay?clock(initial.starts_at,tz):'09:00');const [t2,setT2]=useState(initial&&!allDay?clock(initial.ends_at,tz):'17:00');
 const [title,setTitle]=useState(initial?.title||'');const [msg,setMsg]=useState('');const [saving,setSaving]=useState(false);
 async function save(){const s=localToInstant(from,allDay?'00:00':t1,tz),e=allDay?localToInstant(addDays(to<from?from:to,1),'00:00',tz):localToInstant(to<from?from:to,t2,tz);
  if(Number.isNaN(s)||Number.isNaN(e)||e<=s){setMsg(t('Kies een eindtijd na de begintijd.'));return}
  setSaving(true);const db=supabase()!;const row={title:title.trim().slice(0,200)||t('Geblokkeerd'),kind:'block',blocks_lessons:true,starts_at:new Date(s).toISOString(),ends_at:new Date(e).toISOString(),timezone:tz,updated_at:new Date().toISOString()};
  const {error}=initial?await db.from('personal_events').update(row).eq('id',initial.id):await db.from('personal_events').insert(row);setSaving(false);
  if(error){setMsg(/kind|personal_events_length/.test(error.message)?t('Voer eerst supabase/v59.sql uit.'):error.message);return}onSaved()}
 return <Modal title={t('Tijd blokkeren')} onClose={onClose}>
  <p className="muted small">{t('Voor vakantie of privétijd: in deze tijd kunnen geen lessen worden geboekt of gepland.')}</p>
  <div className="grid2"><label className="stack"><span className="label">{t('Van')}</span><input className="field" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
   <label className="stack"><span className="label">{t('Tot en met')}</span><input className="field" type="date" value={to} min={from} onChange={e=>setTo(e.target.value)}/></label>
   {!allDay&&<><label className="stack"><span className="label">{t('Begintijd')}</span><input className="field" type="time" step={300} value={t1} onChange={e=>setT1(e.target.value)}/></label>
    <label className="stack"><span className="label">{t('Eindtijd')}</span><input className="field" type="time" step={300} value={t2} onChange={e=>setT2(e.target.value)}/></label></>}</div>
  <label className="row small"><input type="checkbox" checked={allDay} onChange={e=>setAllDay(e.target.checked)}/> {t('Hele dag(en)')}</label>
  <label className="stack"><span className="label">{t('Omschrijving (optioneel)')}</span><input className="field" value={title} maxLength={200} onChange={e=>setTitle(e.target.value)} placeholder={t('Bijvoorbeeld: vakantie')}/></label>
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button" disabled={saving} onClick={()=>void save()}>{saving?t('Opslaan…'):t('Opslaan')}</button><button className="button secondary" onClick={onClose}>{t('Annuleren')}</button></div>
 </Modal>
}

const WEEKDAYS=[1,2,3,4,5,6,7];
type Slot={start:string;end:string};
function AvailabilityForm({onClose}:{onClose:()=>void}){
 const tz=browserTimeZone();const [week,setWeek]=useState<Record<number,Slot[]>|null>(null);const [msg,setMsg]=useState('');const [saving,setSaving]=useState(false);
 useEffect(()=>{void supabase()!.from('teacher_availability').select('weekday,start_time,end_time').order('start_time').then(({data,error})=>{
  if(error){setMsg(/teacher_availability/.test(error.message)?t('Voer eerst supabase/v59.sql uit.'):error.message)}
  const w:Record<number,Slot[]>={};for(const d of WEEKDAYS)w[d]=[];for(const r of (data||[]) as {weekday:number;start_time:string;end_time:string}[])w[r.weekday].push({start:r.start_time.slice(0,5),end:r.end_time.slice(0,5)});setWeek(w)})},[]);
 const dayName=(d:number)=>new Date(Date.UTC(2024,0,d)).toLocaleDateString(locale(),{weekday:'long',timeZone:'UTC'}); // 1 Jan 2024 = Monday
 function upd(d:number,f:(l:Slot[])=>Slot[]){setWeek(w=>w?{...w,[d]:f(w[d])}:w)}
 async function save(){if(!week)return;const blocks=WEEKDAYS.flatMap(d=>week[d].map(s=>({weekday:d,start:s.start,end:s.end})));
  if(blocks.some(b=>!b.start||!b.end||b.end<=b.start)){setMsg(t('Elke eindtijd moet na de begintijd liggen.'));return}
  setSaving(true);const {error}=await supabase()!.rpc('save_availability',{p_tz:tz,p_blocks:blocks});setSaving(false);
  if(error){setMsg(/save_availability/.test(error.message)?t('Voer eerst supabase/v59.sql uit.'):error.message);return}onClose()}
 return <Modal title={t('Mijn wekelijkse beschikbaarheid')} onClose={onClose}>
  <p className="muted small">{t('Leerlingen kunnen alleen binnen deze tijden een les boeken. Tijden in {0}.',tz.replace(/_/g,' '))}</p>
  {!week?<div className="loader small"/>:<div className="avail-week">{WEEKDAYS.map(d=><div key={d} className="avail-day">
   <strong>{dayName(d)}</strong>
   <div className="avail-slots">{week[d].length?week[d].map((s,i)=><span key={i} className="avail-slot">
    <input className="field" type="time" step={900} value={s.start} aria-label={t('Begintijd')} onChange={e=>upd(d,l=>l.map((x,j)=>j===i?{...x,start:e.target.value}:x))}/>–
    <input className="field" type="time" step={900} value={s.end} aria-label={t('Eindtijd')} onChange={e=>upd(d,l=>l.map((x,j)=>j===i?{...x,end:e.target.value}:x))}/>
    <button className="iconbtn tiny" aria-label={t('Verwijderen')} title={t('Verwijderen')} onClick={()=>upd(d,l=>l.filter((_,j)=>j!==i))}><X size={14}/></button></span>):<span className="muted small">{t('Niet beschikbaar')}</span>}
    <button className="iconbtn tiny" aria-label={t('Tijdsblok toevoegen')} title={t('Tijdsblok toevoegen')} onClick={()=>upd(d,l=>[...l,l.length?{start:l[l.length-1].end,end:l[l.length-1].end<'21:00'?String(Math.min(23,+l[l.length-1].end.slice(0,2)+2)).padStart(2,'0')+':00':'23:00'}:{start:'09:00',end:'17:00'}])}><Plus size={14}/></button></div>
  </div>)}</div>}
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button" disabled={saving||!week} onClick={()=>void save()}>{saving?t('Opslaan…'):t('Opslaan')}</button></div>
 </Modal>
}

function BookingForm({relations,teacherName,tz,onClose,onBooked,onAsked}:{/** v249: a proposal was sent */onAsked:()=>void;relations:StudentRecord[];teacherName:(sid:string)=>string;tz:string;onClose:()=>void;onBooked:()=>void}){
 const [sid,setSid]=useState(relations[0]?.id||'');const [date,setDate]=useState(()=>dayKey(Date.now()+86400e3,tz));const [minutes,setMinutes]=useState(STANDARD_MINUTES);
 const [slots,setSlots]=useState<string[]|null>(null);const [pick,setPick]=useState('');const [weekly,setWeekly]=useState(false);const [weeks,setWeeks]=useState(4);
 const [msg,setMsg]=useState('');const [saving,setSaving]=useState(false);
 useEffect(()=>{if(!sid||!date)return;let off=false;setSlots(null);setPick('');setMsg('');void supabase()!.rpc('free_slots',{p_student:sid,p_day:date,p_minutes:minutes,p_tz:tz}).then(({data,error})=>{if(off)return;
  if(error){setMsg(/free_slots/.test(error.message)?t('Boeken is nog niet beschikbaar.'):planningError(error.message));setSlots([]);return}
  setSlots(((data||[]) as {starts_at:string}[]).map(r=>r.starts_at))});return()=>{off=true}},[sid,date,minutes,tz]);
 // v249: someone with more languages starts with the one that has paid lessons left
 const chosen=useRef(false);useEffect(()=>{if(relations.length<2)return;let off=false;void Promise.all(relations.map(r=>supabase()!.rpc('booking_credit',{p_student:r.id,p_minutes:STANDARD_MINUTES}).then(x=>Number(x.data)||0))).then(n=>{const i=n.findIndex(x=>x>0);if(!off&&!chosen.current&&i>0)setSid(relations[i].id)});return()=>{off=true}},[]);// eslint-disable-line react-hooks/exhaustive-deps
 // v249 (owner): within the lessons that are paid for a lesson is planned at once, otherwise it is a proposal
 const [credit,setCredit]=useState<number|null|undefined>(undefined);const count=weekly?weeks:1,how=bookingMode(credit,count),at=pick||date;const [again,setAgain]=useState(0);
 useEffect(()=>{if(!sid||!at)return;let off=false;void supabase()!.rpc('booking_credit',{p_student:sid,p_minutes:minutes,p_at:at.length>10?at:new Date(localToInstant(at,'12:00',tz)).toISOString()}).then(({data,error})=>{if(!off)setCredit(error?(/booking_credit/.test(error.message)?null:0):Number(data)||0)});return()=>{off=true}},[sid,at,minutes,tz,again]);
 async function book(){if(!pick||how==='loading')return;setSaving(true);setMsg('');const {error}=await supabase()!.rpc(how==='request'?'request_lesson':'book_lesson',{p_student:sid,p_start:pick,p_minutes:minutes,p_weeks:count});setSaving(false);
  if(error){setMsg(planningError(error.message));if(/NO_CREDIT/.test(error.message))setAgain(n=>n+1);return}if(how==='request')onAsked();else onBooked()}
 if(!relations.length)return <Modal title={t('Les boeken')} onClose={onClose}><p className="muted">{t('Je bent nog niet gekoppeld aan een docent.')}</p></Modal>;
 return <Modal title={t('Les boeken')} onClose={onClose}>
  {relations.length>1&&<label className="stack"><span className="label">{t('Bij')}</span><Sel className="field" value={sid} onChange={e=>{chosen.current=true;setSid(e.target.value)}}>{relations.map(r=><option key={r.id} value={r.id}>{(teacherName(r.id)||t('Docent'))+' — '+languageName(relationLanguage(r))}</option>)}</Sel></label>}
  {credit!=null&&(()=>{const [k,...v]=creditText(credit,count);return <p className={'book-credit'+(how==='request'?' ask':'')} role="status"><Package size={16} aria-hidden/> <span>{t(k,...v)}</span></p>})()}
  <label className="stack"><span className="label">{t('Datum')}</span><input className="field" type="date" value={date} min={dayKey(Date.now(),tz)} onChange={e=>setDate(e.target.value)}/></label>
  <div className="stack"><span className="label">{t('Tijd')}</span>
   {slots===null?<div className="loader small"/>:slots.length?<div className="slot-grid">{slots.map(s=><button key={s} type="button" className={'slot'+(pick===s?' on':'')} aria-pressed={pick===s} onClick={()=>setPick(s)}>{clock(s,tz)}</button>)}</div>
    :<p className="muted small">{t('Geen vrije tijden op deze dag. Kies een andere datum.')}</p>}</div>
  <label className="row small"><input type="checkbox" checked={weekly} onChange={e=>setWeekly(e.target.checked)}/> <Repeat size={14}/> {t('Elke week op dit moment')}</label>
  {weekly&&<label className="row small">{t('Aantal weken')} <input className="field inline" type="number" min={2} max={12} value={weeks} onChange={e=>setWeeks(Math.max(2,Math.min(12,+e.target.value||2)))}/></label>}
  <details className="agenda-more"><summary>{t('Meer opties')}</summary><div className="stack"><span className="label">{t('Lesduur')}</span><DurationPicker value={minutes} onChange={setMinutes} min={15} max={240} startMs={pick?Date.parse(pick):undefined} tz={tz}/></div></details>
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button" disabled={saving||!pick||how==='loading'} onClick={()=>void book()}>{saving?t('Opslaan…'):how==='request'?t('Voorstel sturen'):weekly?t('{0} lessen boeken',weeks):t('Les boeken')}</button><button className="button secondary" onClick={onClose}>{t('Annuleren')}</button></div>
 </Modal>
}

/* ---------------- add to my own calendar without connecting Google (v57) ---------------- */
function AddToCalendar({item}:{item:ExtraItem}){
 const origin=typeof window!=='undefined'?siteOrigin():'';
 function ics(){const blob=new Blob([icsFile(item,origin)],{type:'text/calendar;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='teachyrooms-'+item.starts_at.slice(0,10)+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
 return <details className="add-cal"><summary className="button small secondary"><CalendarPlus size={14}/> {t('Toevoegen aan mijn agenda')}</summary>
  <div className="add-cal-menu"><a href={googleTemplateUrl(item,origin)} target="_blank" rel="noopener noreferrer">{t('Google Agenda')}</a><a href={outlookUrl(item,origin)} target="_blank" rel="noopener noreferrer">{t('Outlook')}</a><button type="button" className="linklike" onClick={ics}>{t('Apple / andere (.ics)')}</button></div></details>
}

/* ---------------- personal appointments (v57) ---------------- */
/** v137: '' = only known as busy (titles not chosen, or the appointment has none) */
const googleTitle=(ev:PersonalEvent)=>ev.title==='Bezet'?'':ev.title;
function PersonalDetail({ev,tz,preply:prices,onPriced,onClose,onEdit,onChanged}:{ev:PersonalEvent;tz:string;preply:PreplyPrice[]|null;onPriced:()=>void;onClose:()=>void;onEdit:()=>void;onChanged:()=>void}){
 const [msg,setMsg]=useState('');
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose]);
 async function remove(){if(!confirm(t('Deze afspraak verwijderen?')))return;const {error}=await supabase()!.from('personal_events').delete().eq('id',ev.id);if(error){setMsg(error.message);return}onChanged()}
 const preply=ev.kind==='preply',google=ev.kind==='busy';
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-detail k-personal" role="dialog" aria-modal="true" aria-label={t('Afspraak')} onClick={e=>e.stopPropagation()}>
  <div className="row between"><div className="row"><span className={'kind-badge k-personal'+(preply?' k-preply':'')}>{preply?<Presentation size={14}/>:<UserRound size={14}/>} {preply?'Preply':google?'Google':t('Persoonlijk')}</span><strong>{google?googleTitle(ev)||t('Bezet (Google)'):ev.title}</strong></div><button className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={18}/></button></div>
  <p className="ld-when"><Clock size={15}/> {fmtWhen(ev,tz)} <small className="muted">({minutesOf(ev)} {t('min')})</small></p>
  {preply&&prices&&ev.external_id&&<PreplyLessonPrice ev={ev} prices={prices} onSaved={onPriced}/>}
  {ev.notes&&<p className="muted">{ev.notes}</p>}
  <p className="muted small">{ev.blocks_lessons?t('Telt als bezet bij het plannen van lessen.'):t('Telt niet als bezet bij het plannen van lessen.')}</p>
  {preply?<p className="muted small">{t('Deze les komt uit Preply. Verplaatsen of annuleren doe je in Preply; Lingavio neemt dat over.')}</p>:google?<p className="muted small">{t('Deze tijd is bezet in je Google-agenda. Wijzigen doe je daar; Lingavio neemt dat over.')}</p>:<AddToCalendar item={{kind:'personal',item_id:ev.id,starts_at:ev.starts_at,ends_at:ev.ends_at,timezone:ev.timezone,title:ev.title}}/>}
  {msg&&<p className="notice">{msg}</p>}
  {!preply&&!google&&<div className="row ld-actions"><button className="button small secondary" onClick={onEdit}><Pencil size={14}/> {t('Wijzigen')}</button><button className="button small secondary danger-text" onClick={()=>void remove()}><Trash2 size={14}/> {t('Verwijderen')}</button></div>}
 </div></div>
}
function PersonalForm({initial,day,tz,busy,onClose,onSaved}:{initial?:PersonalEvent;day?:string;tz:string;busy:AgendaItem[];onClose:()=>void;onSaved:()=>void}){
 const [title,setTitle]=useState(initial?.title||'');const [date,setDate]=useState(initial?dayKey(initial.starts_at,tz):(day||dayKey(Date.now(),tz)));
 const [time,setTime]=useState(initial?clock(initial.starts_at,tz):'12:00');const [minutes,setMinutes]=useState(initial?minutesOf(initial):60);
 const [notes,setNotes]=useState(initial?.notes||'');const [blocks,setBlocks]=useState(initial?.blocks_lessons??true);const [msg,setMsg]=useState('');const [saving,setSaving]=useState(false);
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose]);
 const start=useMemo(()=>localToInstant(date,time,tz),[date,time,tz]);
 const clash=Number.isNaN(start)?[]:overlaps(busy.filter(b=>b.kind!=='personal'||b.event.id!==initial?.id),start,start+minutes*60e3);
 async function save(){if(!title.trim()||Number.isNaN(start))return;setSaving(true);setMsg('');const db=supabase()!;
  const row={title:title.trim().slice(0,200),notes:notes.trim()||null,starts_at:new Date(start).toISOString(),ends_at:new Date(start+minutes*60e3).toISOString(),timezone:tz,blocks_lessons:blocks,updated_at:new Date().toISOString()};
  const {error}=initial?await db.from('personal_events').update(row).eq('id',initial.id):await db.from('personal_events').insert(row);
  setSaving(false);if(error){setMsg(/personal_events/.test(error.message)?t('Voer eerst supabase/v57.sql uit.'):error.message);return}onSaved()}
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-form" role="dialog" aria-modal="true" aria-label={initial?t('Afspraak wijzigen'):t('Nieuwe afspraak')} onClick={e=>e.stopPropagation()}>
  <div className="row between"><h3>{initial?t('Afspraak wijzigen'):t('Nieuwe afspraak')}</h3><button className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={18}/></button></div>
  <label className="stack"><span className="label">{t('Titel')}</span><input className="field" value={title} maxLength={200} onChange={e=>setTitle(e.target.value)} placeholder={t('Bijvoorbeeld: tandarts')} autoFocus/></label>
  <div className="grid2">
   <label className="stack"><span className="label">{t('Datum')}</span><input className="field" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
   <label className="stack"><span className="label">{t('Begintijd')}</span><input className="field" type="time" value={time} step={300} onChange={e=>setTime(e.target.value)}/></label>
   <label className="stack"><span className="label">{t('Duur')}</span><Sel className="field" value={minutes} onChange={e=>setMinutes(+e.target.value)}>{[...new Set([15,30,45,60,90,120,180,240,480,minutes])].sort((a,b)=>a-b).map(m=><option key={m} value={m}>{m} {t('min')}</option>)}</Sel></label>
  </div>
  <label className="stack"><span className="label">{t('Notitie (alleen voor jou)')}</span><textarea className="field" rows={2} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
  <label className="row small"><input type="checkbox" checked={blocks} onChange={e=>setBlocks(e.target.checked)}/> {t('Telt als bezet: tijdens deze afspraak kunnen geen lessen met mij worden gepland')}</label>
  {clash.length>0&&<p className="notice small">{t('Let op: dit overlapt met {0} andere afspraak/afspraken.',clash.length)}</p>}
  <p className="muted small">{t('Tijden in {0}',tz.replace(/_/g,' '))}</p>
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button" disabled={saving||!title.trim()} onClick={()=>void save()}>{saving?t('Opslaan…'):t('Opslaan')}</button><button className="button secondary" onClick={onClose}>{t('Annuleren')}</button></div>
 </div></div>
}
/** Wall time in a zone → instant (DST-safe: corrects with the zone's offset at that moment). */
function localToInstant(date:string,time:string,tz:string){try{const guess=Date.parse(`${date}T${time}:00Z`);if(Number.isNaN(guess))return NaN;const off=(x:number)=>{const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(x));const g=(k:string)=>Number(p.find(q=>q.type===k)?.value);return Date.UTC(g('year'),g('month')-1,g('day'),g('hour'),g('minute'))-x};const first=guess-off(guess);return guess-off(first)}catch{return NaN}}

/* ---------------- details of one lesson ---------------- */
type Links={recordings:number;analysis:{id:string;status:string}|null;homework:number;notes:boolean;joint?:number;recMin?:number};
function LessonDetail({lesson:l,rel,kids,mode,teacherName,onClose,onEdit,onChanged,onReport}:{/** v231: the lesson is over: what was treated */onReport?:()=>void;lesson:Lesson;rel?:StudentRecord;kids:StudentRecord[];mode:'teacher'|'student';teacherName:TeacherOf;onClose:()=>void;onEdit:()=>void;onChanged:()=>void}){
 const now=useNow();const tz=browserTimeZone();const people=usePeopleTz();const st=lessonState(l,now);const lang=langOf(l,rel);
 // v175: the notifications about this lesson are read; "moved" only for the time that is on the screen, "cancelled" only when it says so
 useSeen({student:l.student_id,kinds:l.status==='cancelled'?['lesson_planned','lesson_moved','lesson_cancelled']:['lesson_planned'],ref:l.id});
 useSeen(l.status==='cancelled'?null:{student:l.student_id,kinds:['lesson_moved'],ref:l.id,match:{starts_at:l.starts_at}});
 const [notes,setNotes]=useState('');const [savedNotes,setSavedNotes]=useState('');const [msg,setMsg]=useState('');const [links,setLinks]=useState<Links|null>(null);const [editTime,setEditTime]=useState(false);
 const otherTz=mode==='teacher'?(rel?.user_id?people.get(rel.user_id):undefined):people.get(l.teacher_id);
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose]);
 useEffect(()=>{const db=supabase();if(mode!=='teacher'||!db)return;void db.from('lesson_teacher_notes').select('notes').eq('lesson_id',l.id).maybeSingle().then(({data})=>{const n=(data as {notes?:string}|null)?.notes||'';setNotes(n);setSavedNotes(n)})},[l.id,mode]);
 useEffect(()=>{const db=supabase();if(st==='scheduled'||st==='cancelled'||!db)return;void(async()=>{
  const day=dayKey(l.starts_at,l.timezone);
  const [r,a,h,e,js]=await Promise.all([db.from('lesson_recordings').select('duration_seconds',{count:'exact'}).eq('lesson_id',l.id),mode==='teacher'?db.from('lesson_analyses').select('id,status').eq('lesson_id',l.id).maybeSingle():Promise.resolve({data:null}),db.from('assignments').select('id',{count:'exact',head:true}).eq('lesson_id',l.id),db.from('lesson_entries').select('id').eq('student_id',l.student_id).eq('lesson_date',day).maybeSingle(),db.from('lesson_sessions').select('joint_seconds').eq('lesson_id',l.id)]);
  // v66: planned time, real joint presence and recording length are kept apart
  const joint=((js.data||[]) as {joint_seconds:number}[]).reduce((n,x)=>n+(x.joint_seconds||0),0),recSec=((r.data||[]) as {duration_seconds:number|null}[]).reduce((n,x)=>n+(x.duration_seconds||0),0);
  setLinks({joint:Math.round(joint/60),recMin:Math.round(recSec/60),recordings:r.count||0,analysis:(a.data as Links['analysis'])||null,homework:h.count||0,notes:!!e.data})})()},[l.id,st,mode]);// eslint-disable-line react-hooks/exhaustive-deps
 async function saveNotes(){const {error}=await supabase()!.from('lesson_teacher_notes').upsert({lesson_id:l.id,notes,updated_at:new Date().toISOString()},{onConflict:'lesson_id'});setMsg(error?error.message:t('Opgeslagen ✓'));if(!error)setSavedNotes(notes)}
 async function cancel(all:boolean){if(!confirm(all?t('Deze en alle volgende lessen van deze reeks annuleren?'):t('Deze les annuleren? Je leerling ziet de les als geannuleerd.')))return;
  let q=supabase()!.from('lessons').update({status:'cancelled'});q=all&&l.series_id?q.eq('series_id',l.series_id).gte('starts_at',l.starts_at):q.eq('id',l.id);const {error}=await q;if(error){setMsg(planningError(error.message));return}onChanged()}
 /* v183: only who the lesson is for; student, price and payment stay */
 async function forWhom(v:string,all:boolean){const q=supabase()!.from('lessons').update({only_student:v||null});const {error}=await(all&&l.series_id?q.eq('series_id',l.series_id).gte('starts_at',l.starts_at):q.eq('id',l.id));if(error){setMsg(error.message);return}onChanged()}
 async function restore(){const {error}=await supabase()!.from('lessons').update({status:'scheduled',cancelled_at:null}).eq('id',l.id);if(error){setMsg(planningError(error.message));return}onChanged()}
 const base='/'+(mode==='teacher'?'leerlingen?student=':'mijn-profiel?student=')+l.student_id+'&tab=';
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-detail" role="dialog" aria-modal="true" aria-label={t('Les')} onClick={e=>e.stopPropagation()}>
  <div className="row between"><div className="row"><Who l={l} rel={rel} mode={mode} teacherName={teacherName} size={44}/></div><button className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={18}/></button></div>
  <div className="ld-meta"><span className={'kind-badge k-'+(mode==='teacher'?'teach':'learn')}>{mode==='teacher'?<Presentation size={14}/>:<GraduationCap size={14}/>} {mode==='teacher'?t('Jij geeft deze les'):t('Jij volgt deze les')}</span><StatusChip state={st}/>{lang&&<span><Flag code={lang} size={16}/> {languageName(lang)}{rel?.level?' · '+rel.level:''}</span>}{(rel?.subject||rel?.curriculum_subject)&&(rel?.subject||languageName(rel?.curriculum_subject||''))!==(lang?languageName(lang):'')&&<span>{rel?.subject||languageName(rel?.curriculum_subject||'')}</span>}{l.series_id&&<span><Repeat size={14}/> {t('Wekelijks')}</span>}</div>
  {editTime?<LessonTime lesson={l} onClose={()=>setEditTime(false)} onSaved={onChanged}/>
   :<p className="ld-when"><Clock size={15}/> {fmtWhen(l,tz)} <small className="muted">({minutesOf(l)} {t('min')})</small>{mode==='teacher'&&l.status!=='cancelled'&&<button type="button" className="button small secondary ld-edit" onClick={()=>setEditTime(true)}><Pencil size={14}/> {t('Tijd wijzigen')}</button>}</p>}
  {otherTz&&otherTz!==tz&&<p className="muted small">{mode==='teacher'?t('Voor de leerling: {0} ({1})',clock(l.starts_at,otherTz)+'–'+clock(l.ends_at,otherTz),otherTz.replace(/_/g,' ')):t('Voor je docent: {0} ({1})',clock(l.starts_at,otherTz)+'–'+clock(l.ends_at,otherTz),otherTz.replace(/_/g,' '))}</p>}
  {st==='scheduled'&&<p className="next-count">{countdown(l.starts_at,now)}</p>}
  {mode==='teacher'&&kids.length>1&&st!=='cancelled'&&'only_student' in l&&<ForWhom kids={kids} value={l.only_student||''} series={!!l.series_id} onChange={(v,all)=>void forWhom(v,all)}/>}
  {st!=='cancelled'&&<div className="row">{onReport&&<button type="button" className="button" onClick={onReport}><FileText size={16}/> {t('Les openen')}</button>}<Link className={'button'+(onReport?' secondary':'')} href={classroomHref(l,mode)}><Video size={16}/> {t('Naar het klaslokaal')}</Link>
   {/* v87: move a lesson — also when it has started but did not really take place (no joint presence yet) */}
   {mode==='teacher'&&(st==='scheduled'||(st==='live'&&!links?.joint))&&<button className="button secondary" onClick={onEdit}><CalendarClock size={16}/> {t('Verplaatsen')}</button>}
   {st==='scheduled'&&<AddToCalendar item={{kind:mode==='teacher'?'teach':'learn',item_id:l.id,student_id:l.student_id,starts_at:l.starts_at,ends_at:l.ends_at,timezone:l.timezone,language:lang||null,teacher_name:teacherName(l.student_id,l)||null,student_name:rel?.name||null}}/>}</div>}
  <LessonPayment lesson={l} mode={mode} onChanged={onChanged}/>
  {links&&(links.joint||links.recMin)?<p className="muted small ld-times">{t('Gepland {0} min',minutesOf(l))}{links.joint?' · '+t('samen aanwezig {0} min',links.joint):''}{links.recMin?' · '+t('opname {0} min',links.recMin):''}</p>:null}
  {links&&<div className="ld-links"><h4>{t('Bij deze les')}</h4><ul>
   {mode==='teacher'&&<li><Sparkles size={15}/> {links.analysis?<Link href={base+'analyses'}>{t('Lesanalyse bekijken')} · {links.analysis.status==='approved'?t('Goedgekeurd'):links.analysis.status==='ready'?t('Klaar voor controle'):links.analysis.status==='failed'?t('Verwerking mislukt'):t('In verwerking')}</Link>:links.recordings?<Link href={base+'analyses'}>{t('Lesanalyse maken')}</Link>:<span className="muted">{t('Nog geen lesanalyse')}</span>}</li>}
   <li><Mic size={15}/> {links.recordings?<Link href={base+'opnames'}>{t('{0} opname(s)',links.recordings)}</Link>:<span className="muted">{t('Geen opname')}</span>}</li>
   {mode==='teacher'&&<li><FileText size={15}/> {links.notes?<Link href={base+'lessen'}>{t('Lesnotities en canvas')}</Link>:<span className="muted">{t('Geen lesnotities')}</span>}</li>}
   <li><ClipboardList size={15}/> {links.homework?<Link href={base+'huiswerk'}>{t('{0} huiswerkopdracht(en)',links.homework)}</Link>:<Link href={base+'huiswerk'}>{t('Huiswerk')}</Link>}</li>
  </ul></div>}
  {/* v68: optional lesson topics from the personal learning line (with recommendations) */}
  {mode==='teacher'&&st!=='cancelled'&&<LessonTopics studentId={l.student_id} lessonId={l.id} lessonDate={dayKey(l.starts_at,l.timezone)} collapsed/>}
  {mode==='teacher'&&<label className="stack"><span className="label">{t('Lesnotities (alleen voor jou)')}</span><textarea className="field" rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder={t('Bijvoorbeeld: herhaal de verleden tijd, neem de tekst over werk mee')}/>{notes!==savedNotes&&<button className="button small secondary" onClick={()=>void saveNotes()}>{t('Opslaan')}</button>}</label>}
  {msg&&<p className="muted" role="status">{msg}</p>}
  {mode==='teacher'&&<div className="row ld-actions">
   {(st==='scheduled'||st==='live')&&<button className="button small secondary danger-text" onClick={()=>void cancel(false)}><Ban size={14}/> {t('Les annuleren')}</button>}
   {st==='scheduled'&&l.series_id&&<button className="button small secondary danger-text" onClick={()=>void cancel(true)}>{t('Reeks vanaf hier annuleren')}</button>}
   {st==='cancelled'&&Date.parse(l.starts_at)>now&&<button className="button small secondary" onClick={()=>void restore()}>{t('Toch laten doorgaan')}</button>}
  </div>}
 </div></div>
}

/** v133: start time and length of this one lesson, changed in place (the day stays; another day = "Verplaatsen").
 *  Also for a lesson that is already over, when it took shorter or longer. The database refuses double bookings. */
function LessonTime({lesson:l,onClose,onSaved}:{lesson:Lesson;onClose:()=>void;onSaved:()=>void}){
 const zone=l.timezone,day=dayKey(l.starts_at,zone);const [time,setTime]=useState(clock(l.starts_at,zone));const [minutes,setMinutes]=useState(minutesOf(l));
 const [saving,setSaving]=useState(false);const [msg,setMsg]=useState('');const start=localToInstant(day,time,zone);
 async function save(){if(Number.isNaN(start))return;setSaving(true);setMsg('');
  const {error}=await supabase()!.rpc('reschedule_lesson',{p_id:l.id,p_local_start:day+' '+time,p_tz:zone,p_minutes:minutes});
  setSaving(false);if(error){setMsg(planningError(error.message));return}rememberDuration(minutes);onSaved()}
 return <form className="ld-time lesson-form" onSubmit={e=>{e.preventDefault();void save()}}>
  <label className="stack"><span className="label">{t('Begintijd')}</span><input className="field" type="time" value={time} step={300} required autoFocus onChange={e=>setTime(e.target.value)}/></label>
  <div className="stack"><span className="label">{t('Lesduur')} ({t('minuten')})</span><DurationPicker value={minutes} onChange={setMinutes} startMs={start} tz={zone} seed={[minutesOf(l)]}/></div>
  {zone!==browserTimeZone()&&<p className="muted small">{t('Tijden in {0}',zone.replace(/_/g,' '))}</p>}
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button small" disabled={saving||Number.isNaN(start)}>{saving?t('Opslaan…'):t('Opslaan')}</button><button type="button" className="button small secondary" onClick={onClose}>{t('Annuleren')}</button></div>
 </form>
}

/* ---------------- v183: brothers/sisters: for both or for one of them ---------------- */
function ForWhom({kids,value,onChange,series=false}:{kids:StudentRecord[];value:string;onChange:(v:string,all:boolean)=>void;series?:boolean}){
 const [all,setAll]=useState(false);
 return <div className="stack forwhom"><span className="label">{t('Voor wie is deze les?')}</span><div className="seg" role="group" aria-label={t('Voor wie is deze les?')}><button type="button" aria-pressed={!value} onClick={()=>onChange('',all)}>{kids.map(k=>k.name).join(' & ')}</button>{kids.map(k=><button type="button" key={k.id} aria-pressed={value===k.id} onClick={()=>onChange(k.id,all)}>{t('Alleen {0}',k.name)}</button>)}</div>
  {series&&<label className="row lf-opt"><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> {t('Ook voor alle volgende lessen in deze reeks')}</label>}</div>
}

/* ---------------- plan / change a lesson (teacher) ---------------- */
/* v131: the length is typed; before anything was planned it starts at 50 minutes, after that at the length used last */
export const STANDARD_MINUTES=50;
function LessonForm({initial,who,day,relations,busy=[],onClose,onSaved}:{initial?:Lesson;who?:string|null;day?:string;relations:StudentRecord[];busy?:AgendaItem[];onClose:()=>void;onSaved:()=>void}){
 const people=usePeopleTz();const myTz=browserTimeZone();
 const [student,setStudent]=useState(initial?.student_id||who||relations[0]?.id||'');
 const rel=relations.find(r=>r.id===student);
 const [tz,setTz]=useState(initial?.timezone||myTz);
 const [date,setDate]=useState(initial?dayKey(initial.starts_at,initial.timezone):(day||dayKey(Date.now()+86400e3,myTz)));
 const [time,setTime]=useState(initial?clock(initial.starts_at,initial.timezone):'10:00');
 // lengths of the lessons already given, newest first (only until this device has its own list)
 const [seed]=useState(()=>busy.filter(i=>i.kind==='teach').sort((a,b)=>b.starts_at.localeCompare(a.starts_at)).map(minutesOf));
 const [minutes,setMinutes]=useState(()=>initial?minutesOf(initial):recentDurations(seed)[0]||STANDARD_MINUTES);
 const [language,setLanguage]=useState(initial?.language||'');
 const [weekly,setWeekly]=useState(false);const [weeks,setWeeks]=useState(8);
 const [notes,setNotes]=useState('');const [saving,setBusy]=useState(false);const [msg,setMsg]=useState('');
 const kids=initial?[]:lessonKids({student_id:student},relations);const [one,setOne]=useState('');const oneOk=kids.some(k=>k.id===one)?one:'';
 useEffect(()=>{if(!initial)setLanguage(rel?relationLanguage(rel):'')},[student]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose]);
 const studentTz=rel?.user_id?people.get(rel.user_id):undefined;
 // preview of the start in the student's zone: the server converts; here only for display
 const startPreview=useMemo(()=>{try{const guess=Date.parse(`${date}T${time}:00Z`);const off=(x:number)=>{const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(x));const g=(k:string)=>Number(p.find(q=>q.type===k)?.value);return Date.UTC(g('year'),g('month')-1,g('day'),g('hour'),g('minute'))-x};return guess-off(guess)}catch{return NaN}},[date,time,tz]);
 async function save(){if(!student||!date||!time)return;setBusy(true);setMsg('');const db=supabase()!;const local=`${date} ${time}`;
  if(initial){const r=await db.rpc('reschedule_lesson',{p_id:initial.id,p_local_start:local,p_tz:tz,p_minutes:minutes});
   if(!r.error&&(language||null)!==(initial.language||null)){const u=await db.from('lessons').update({language:language||null}).eq('id',initial.id);if(u.error){setBusy(false);setMsg(planningError(u.error.message));return}}
   setBusy(false);if(r.error){setMsg(planningError(r.error.message));return}rememberDuration(minutes,seed);onSaved();return}
  const r=await db.rpc('schedule_lessons',{p_student:student,p_local_start:local,p_tz:tz,p_minutes:minutes,p_weeks:weekly?weeks:1,p_language:language||null,p_notes:notes});
  if(!r.error&&oneOk){const u=await db.from('lessons').update({only_student:oneOk}).in('id',((r.data||[]) as Lesson[]).map(x=>x.id));if(u.error){setBusy(false);setMsg(/only_student/.test(u.error.message)?t('De les is ingepland. Voer eerst supabase/v183.sql uit om voor één kind te kiezen.'):u.error.message);return}}
  setBusy(false);if(r.error){setMsg(planningError(r.error.message));return}rememberDuration(minutes,seed);onSaved()}
 const zones=useMemo(()=>timeZones(),[]);
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-form" role="dialog" aria-modal="true" aria-label={initial?t('Les wijzigen'):t('Les inplannen')} onClick={e=>e.stopPropagation()}>
  <div className="row between lf-head"><span className="lf-ico" aria-hidden>{initial?<CalendarClock size={20}/>:<CalendarPlus size={20}/>}</span><div className="grow"><h3>{initial?t('Les wijzigen'):t('Les inplannen')}</h3>
   {!Number.isNaN(startPreview)&&<p className="lf-when">{fmtDay(date,{weekday:'long',day:'numeric',month:'long'})} · {clock(startPreview,tz)}–{clock(startPreview+minutes*60e3,tz)}</p>}</div><button className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={18}/></button></div>
  {!relations.length?<p className="muted">{t('Voeg eerst een leerling toe.')} <Link href="/leerlingen?nieuw=1">{t('Leerling toevoegen')}</Link></p>:<>
  <div className="stack"><span className="label">{t('Leerling')}</span><Select<string> className="sel sel-field lf-student" label={t('Leerling')} value={student} disabled={!!initial} onChange={setStudent}
   options={relations.map(r=>({value:r.id,label:r.name,hint:languageName(relationLanguage(r))+(r.level?' · '+r.level:''),icon:<Initials name={r.name}/>}))}/></div>
  {kids.length>1&&<ForWhom kids={kids} value={oneOk} onChange={v=>setOne(v)}/>}
  <div className="grid2">
   <label className="stack"><span className="label">{t('Datum')}</span><input className="field" type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label>
   <label className="stack"><span className="label">{t('Begintijd')}</span><input className="field" type="time" value={time} step={300} onChange={e=>setTime(e.target.value)} required/></label>
  </div>
  <div className="stack"><span className="label">{t('Lesduur')} ({t('minuten')})</span><DurationPicker value={minutes} onChange={setMinutes} startMs={startPreview} tz={tz} seed={seed}/></div>
  {studentTz&&studentTz!==tz&&!Number.isNaN(startPreview)&&<p className="muted small">{t('Voor de leerling: {0} ({1})',`${fmtDay(dayKey(startPreview,studentTz),{weekday:'short',day:'numeric',month:'short'})} ${clock(startPreview,studentTz)}`,studentTz.replace(/_/g,' '))}</p>}
  {!initial&&<><label className="row lf-opt"><input type="checkbox" checked={weekly} onChange={e=>setWeekly(e.target.checked)}/> <Repeat size={15}/> {t('Elke week herhalen')}</label>
   {weekly&&<label className="stack"><span className="label">{t('Aantal weken (inclusief deze)')}</span><input className="field" type="number" min={2} max={52} value={weeks} onChange={e=>setWeeks(Math.max(2,Math.min(52,+e.target.value||2)))}/><small className="muted">{t('Lessen blijven op dezelfde lokale tijd, ook bij zomer- en wintertijd.')}</small></label>}</>}
  <details className="agenda-more lf-more" open={tz!==myTz||undefined}><summary>{t('Meer opties')}</summary>
    <label className="stack"><span className="label">{t('Taal van de les')}</span><Sel className="field" value={language} onChange={e=>setLanguage(e.target.value)}><option value="">{rel?languageName(relationLanguage(rel)):'—'}</option>{['nl','pt','en','es','fr','de','it'].filter(c=>!rel||c!==relationLanguage(rel)).map(c=><option key={c} value={c}>{languageName(c)}</option>)}</Sel></label>
   <label className="stack"><span className="label">{t('Tijdzone van de begintijd')}</span><Sel className="field" value={tz} onChange={e=>setTz(e.target.value)}>{(zones.includes(tz)?zones:[tz,...zones]).map(z=><option key={z} value={z}>{z.replace(/_/g,' ')}</option>)}</Sel></label>
   {!initial&&<label className="stack"><span className="label">{t('Lesnotities (optioneel, alleen voor jou)')}</span><textarea className="field" rows={2} value={notes} onChange={e=>setNotes(e.target.value)}/></label>}
  </details>
  {!weekly&&(()=>{const c=Number.isNaN(startPreview)?[]:overlaps(busy,startPreview,startPreview+minutes*60e3,initial?.id);return c.length>0&&<p className="notice small" role="alert">{t('Je bent dan al bezet: {0}.',c.map(i=>kindLabel(i.kind)+' '+clock(i.starts_at,myTz)).join(', '))}</p>})()}
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row lf-foot"><button className="button" disabled={saving||!student} onClick={()=>void save()}>{saving?t('Opslaan…'):initial?t('Wijziging opslaan'):weekly?t('{0} lessen inplannen',weeks):t('Les inplannen')}</button><button className="button secondary" onClick={onClose}>{t('Annuleren')}</button></div></>}
 </div></div>
}

/** v73: grammar topics planned for that lesson day (lesson_goals, same data as the teacher's topic picker); nothing when none. */
function PlannedTopics({studentId,day}:{studentId:string;day:string}){
 const [list,setList]=useState<string[]>([]);
 useEffect(()=>{let off=false;void supabase()!.from('lesson_goals').select('custom_title,curriculum_goals(title)').eq('student_id',studentId).eq('lesson_date',day).limit(8)
  .then(r=>{if(!off&&!r.error)setList(((r.data||[]) as unknown as {custom_title:string|null;curriculum_goals:{title:string}|null}[]).map(g=>g.custom_title||g.curriculum_goals?.title||'').filter(Boolean))});return()=>{off=true}},[studentId,day]);
 return list.length?<div className="next-topics"><Sparkles size={13} aria-hidden/> {list.join(' · ')}</div>:null;
}
