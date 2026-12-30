'use client';
// v75/v174: the student's start page of one language. One data source (useStats: the same as Voortgang), XP derived
// from stored activities (lib/motivation, never twice), experience levels separate from CEFR. Details live in Voortgang.
import {useEffect,useMemo,useState} from 'react';
import {Sel} from './Dropdown';
import Link from 'next/link';
import {Flame,Zap,Target,Languages,Route,Trophy,BookOpen,BookOpenCheck,Clock3,GraduationCap,ClipboardList,Dumbbell,Star,Play,Layers,Sparkles,CheckCircle2,BarChart3} from 'lucide-react';
import {t,locale} from '../lib/i18n';
import {supabase} from '../lib/supabase';
import {useStats} from './Progress';
import {motivationOf,useWeekGoal} from './Motivation';
import {useDayRoute} from './DailyRoute';
import {dueLabel,homeworkTitle,useHomeworkState,useOpenHomework} from './OpenHomework';
import {NextLessonPanel} from './Agenda';
import {dayText} from './WorkBits';
import {byDue,nextStep,otherSteps} from '../lib/nextStep';
import type {LessonCard} from '../lib/lessonCards';
import {levelOf,type Milestone} from '../lib/motivation';
import {vocabStats,wordGrowth} from '../lib/progressStats';
import {LineChart,CHART} from './Charts';
import {visibleGoals,recommendTopics} from '../lib/curriculum/topics';

type Props={studentId:string;lang:string;level?:string|null;first?:string;/** the teacher of this relation */from:string;last?:LessonCard|null;onLesson:(key:string)=>void;onTab:(tab:'woorden'|'huiswerk')=>void;children?:React.ReactNode};
/** v174: the start page of ONE language (the Home tab of "Mijn lessen"): one big next step, the other actions below it, then
 *  the next lesson, what needs attention and the goals. The numbers (XP, week goal, growth) are folded. */
export function StudentDash({studentId,lang,level,first,from,last,onLesson,onTab,children}:Props){
 const {d,err}=useStats([studentId]);const hw=useOpenHomework();const day=useDayRoute(studentId,lang,level);const [figures,setFigures]=useState(false);
 const open=useMemo(()=>byDue((hw||[]).filter(x=>x.student_id===studentId)),[hw,studentId]);const voc=d?vocabStats(d.vocab,'all'):null;
 const busy=useHomeworkState(open[0]?.id,lang);
 const input={homework:open.length,daily:day.state==='wait'?'open' as const:day.state,due:voc?.review||0,lesson:!!last,words:voc?.total||0};
 const big=nextStep(input),q=encodeURIComponent(studentId);
 const ready=hw!==null&&(big==='homework'||day.state!=='wait'&&(big==='daily'||!!d||!!err));
 const dailyInfo=day.state==='wait'?'…':day.state==='done'?t('Dagdoel bereikt!'):day.state==='busy'?t('Ronde {0} van {1}',day.round,day.rounds):t('{0} korte oefenrondes',day.rounds)+' · '+t('± {0} min',day.minutes);
 const lessonInfo=last?dayText(last.date)+(last.status==='approved'?' · '+t('Verslag beschikbaar'):''):'';
 const wordsInfo=voc?t('{0} woorden',voc.total)+(voc.review?' · '+t('{0} om te herhalen',voc.review):''):'';
 return <div className="sd ld">
  <h2 className="ld-hi">{first?t('Hoi {0}, wat wil je vandaag doen?',first):t('Wat wil je vandaag doen?')}</h2>
  {!ready?<section className="ld-big wait"><div className="loader small"/></section>
   :big==='homework'?<Big icon={BookOpen} title={homeworkTitle(open[0])} info={[from?t('Huiswerk van {0}',from):t('Huiswerk van je docent'),dueLabel(open[0].due_at)].filter(Boolean).join(' · ')} pct={busy?.done?Math.round(busy.done/busy.total*100):null} note={busy?.done?t('{0} van {1} vragen gemaakt',busy.done,busy.total):busy?.total?t('{0} vragen',busy.total):''} action={busy?.done?t('Ga verder'):t('Beginnen')} onClick={()=>onTab('huiswerk')}/>
   :big==='daily'?<Big icon={Flame} title={t('Dagelijkse oefeningen')} info={dailyInfo} pct={day.state==='busy'?day.p.pct:null} action={day.state==='busy'?t('Ga verder'):t('Beginnen')} href={day.href}/>
   :big==='words'?<Big icon={Layers} title={t('{0} woorden herhalen',input.due)} info={t('Woorden die herhaling nodig hebben')} action={t('Beginnen')} href={`/oefenen?student=${q}&spel=flashcards`}/>
   :<Big icon={Sparkles} title={t('Zelf extra oefenen')} info={t('Kies een oefening')} action={t('Beginnen')} href={`/oefenen?student=${q}&zelf=1`}/>}
  <ul className="fy-rows ld-rows">
   {open.length>1&&<Act icon={BookOpen} tone="tone-blue" title={t('Huiswerk te doen')} info={t('Nog {0} opdrachten',open.length-1)} onClick={()=>onTab('huiswerk')}/>}
   {otherSteps(input).map(s=>s==='daily'?<Act key={s} icon={Flame} tone="tone-violet" title={t('Dagelijkse oefeningen')} info={dailyInfo} href={day.href}/>
    :s==='words'?<Act key={s} icon={Languages} tone="tone-green" title={t('Mijn woordenbank')} info={wordsInfo} onClick={()=>onTab('woorden')}/>
    :s==='lesson'?<Act key={s} icon={BookOpenCheck} tone="tone-teal" title={t('Laatste les bekijken')} info={lessonInfo} onClick={()=>last&&onLesson(last.key)}/>
    :<Act key={s} icon={Sparkles} tone="tone-gold" title={t('Zelf extra oefenen')} info={t('Kies een oefening')} href={`/oefenen?student=${q}&zelf=1`}/>)}
  </ul>
  {hw!==null&&!open.length&&!!d?.submitted.length&&<p className="ld-done"><CheckCircle2 size={16} aria-hidden/> {t('Al je huiswerk is ingeleverd')} · <button type="button" className="linklike" onClick={()=>onTab('huiswerk')}>{t('Gemaakt huiswerk bekijken')}</button></p>}
  <div className="ld-cols"><NextLessonPanel mode="student" compact only={[studentId]}/><LineCards studentId={studentId} lang={lang} level={level||'A1'}/></div>
  {children}
  <details className="fold-stats" onToggle={e=>setFigures((e.currentTarget as HTMLDetailsElement).open)}><summary><BarChart3 size={16}/> {t('Mijn cijfers')}</summary>{figures&&<Figures studentId={studentId} lang={lang} level={level}/>}</details>
 </div>
}
/** The one big step. */
function Big({icon:I,title,info,pct=null,note,action,href,onClick}:{icon:typeof Flame;title:string;info:string;pct?:number|null;note?:string;action:string;href?:string;onClick?:()=>void}){
 return <section className="ld-big"><span className="ld-ic" aria-hidden><I size={24}/></span>
  <div className="grow"><small>{t('Nu het meest zinvol')}</small><h3>{title}</h3><p>{info}</p>
   {pct!==null&&<div className="route-bar light" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{width:pct+'%'}}/></div>}{note&&<small>{note}</small>}</div>
  {href?<Link className="button light big" href={href}><Play size={16}/> {action}</Link>:<button type="button" className="button light big" onClick={onClick}><Play size={16}/> {action}</button>}</section>
}
/** One of the other actions (also used for "Vandaag te doen" on Overzicht). */
export function Act({icon:I,tone,title,info,href,onClick}:{icon:typeof Flame;tone:string;title:React.ReactNode;info:string;href?:string;onClick?:()=>void}){
 const body=<><span className="fy-ic"><I size={16}/></span><span className="fy-txt"><b>{title}</b>{info&&<small>{info}</small>}</span><span className="fy-go" aria-hidden>›</span></>;
 return <li>{href?<Link className={'fy-row '+tone} href={href}>{body}</Link>:<button type="button" className={'fy-row '+tone} onClick={onClick}>{body}</button>}</li>
}

/** XP, week goal, words and achievements: everything that was on the start page before v174. */
function Figures({studentId,lang,level}:{studentId:string;lang:string;level?:string|null}){
 const {d}=useStats([studentId]);const [goal,setGoal]=useWeekGoal(lang);
 const m=useMemo(()=>d?motivationOf(d,goal):null,[d,goal]);
 const xp=m?.xp.total??0;const lv=levelOf(xp);
 const ms=useMemo(()=>m?[...m.ms,...(lv.level>=2?[{key:'lvl'+lv.level,label:'Nieuw XP-level bereikt',icon:'goal' as const,date:null}]:[])]:[],[m,lv.level]);
 return <div className="sd">
  <section className="sd-card sd-journey tone-violet">
   <div className="j-left"><span className="j-lv"><Star size={16}/> {t('Level {0}',lv.level)}</span><b className="j-xp">{xp} {t('XP')}</b>
    <div className="bar big"><span style={{width:(lv.into/lv.need*100)+'%'}}/></div><small className="muted">{t('Nog {0} XP tot level {1}',lv.toNext,lv.level+1)}</small></div>
   <div className="j-stats">
    <span><GraduationCap size={15}/><b>{level||'—'}</b><small>{t('CEFR-niveau')}</small></span>
    <span><Languages size={15}/><b>{m?m.s.voc.total:'…'}</b><small>{t('woorden')}</small></span>
    <span><BookOpenCheck size={15}/><b>{m?m.s.les.count:'…'}</b><small>{t('lessen')}</small></span>
    <span><Clock3 size={15}/><b>{m&&m.s.les.measured?t('{0} u {1} min',Math.floor(m.s.les.minutes/60),m.s.les.minutes%60):'—'}</b><small>{t('lestijd')}</small></span>
   </div>
   <p className="j-note muted">{t('XP-levels staan los van je taalniveau en je leerlijn.')}</p>
  </section>
  <div className="sd-grid">
   {m&&<section className="sd-card tone-gold sd-week"><h3><Flame size={16}/> {t('Week en reeks')}</h3>
    <div className="wk-nums"><span><b>{m.s.st.current}</b><small>{t('dagen op rij')}</small></span><span><b>{m.s.st.longest}</b><small>{t('langste reeks')}</small></span><span><b>{m.week.done}/{goal}</b><small>{t('deze week')}</small></span></div>
    <div className="week-dots">{m.week.week.map((x,i)=><span key={x.day} className={'wd'+(x.done?' on':'')+(x.future?' fut':'')} title={x.day}>{t(['ma','di','wo','do','vr','za','zo'][i])}</span>)}</div>
    <div className="row between"><small className={m.week.reached?'ok-text':'muted'}>{m.week.reached?t('Weekdoel gehaald! 🎉'):t('Nog {0} oefendag(en) voor je weekdoel',Math.max(0,goal-m.week.done))}</small>
     <Sel className="cell" aria-label={t('Weekdoel')} value={goal} onChange={e=>setGoal(Number(e.target.value))}>{[3,5,7].map(n=><option key={n} value={n}>{n===7?t('Elke dag'):t('{0} dagen per week',n)}</option>)}</Sel></div>
   </section>}
   {d&&<WordsCard studentId={studentId} vocab={d.vocab}/>}
   {ms.length>0&&<section className="sd-card sd-ach"><h3><Trophy size={16}/> {t('Recente prestaties')}</h3><ul>{ms.slice(0,3).map(x=><Ach key={x.key} m={x}/>)}</ul><Link className="textlink" href={'/voortgang?student='+studentId}>{t('Alle prestaties')} →</Link></section>}
  </div>
 </div>
}
function Ach({m}:{m:Milestone}){const I=m.icon==='lesson'?BookOpenCheck:m.icon==='homework'?ClipboardList:m.icon==='words'?Languages:m.icon==='grammar'?GraduationCap:m.icon==='time'?Clock3:Target;
 return <li><span className={'ach-ic ic-'+m.icon}><I size={15}/></span><span><b>{t(m.label)}</b>{m.date&&<small className="muted block">{new Date(m.date+'T12:00:00').toLocaleDateString(locale(),{day:'numeric',month:'short'})}</small>}</span></li>}

function WordsCard({studentId,vocab}:{studentId:string;vocab:Parameters<typeof vocabStats>[0]}){
 const w=vocabStats(vocab,'week');const g=wordGrowth(vocab,6);
 return <Link className="sd-card tone-green sd-words" href={'/mijn-profiel?student='+encodeURIComponent(studentId)+'&tab=woorden'}>
  <h3><Languages size={16}/> {t('Woordenbank')}</h3>
  <div className="wk-nums"><span><b>{w.total}</b><small>{t('woorden')}</small></span><span><b>+{w.added}</b><small>{t('deze week')}</small></span><span><b>{w.practised}</b><small>{t('geoefend')}</small></span><span><b>{w.mastered}</b><small>{t('beheerst')}</small></span></div>
  {vocab.length?<LineChart data={g} color={CHART.teal}/>:<p className="muted small">{t('Nog geen woorden in je woordenbank.')}</p>}
 </Link>
}

/** Summary of the personal learning line (same data as the teacher's), max. two concrete recommendations. */
export type LineSummary={mastered:number;dev:number;extra:number;atLevel:number;doneAtLevel:number;recs:{id:string;title:string;reason:string}[]};
/** The personal learning line in short (same data as the teacher's): counts and the top recommendations. No AI. */
export function useLineSummary(studentId:string,lang:string,level:string,n=2){
 const [x,setX]=useState<LineSummary|null>(null);
 useEffect(()=>{if(!lang)return;let off=false;const db=supabase()!;
  void Promise.all([db.from('curriculum_goals').select('id,level,title,code,sort').eq('subject',lang),db.from('student_goal_progress').select('goal_id,status,updated_at,lesson_date,hidden,title_override').eq('student_id',studentId)]).then(([g,p])=>{
   if(off)return;const prog=new Map(((p.data||[]) as {goal_id:string;status:string;updated_at:string|null;lesson_date:string|null;hidden:boolean|null;title_override:string|null}[]).map(r=>[r.goal_id,r]));
   const goals=visibleGoals((g.data||[]) as {id:string;level:string;title:string;code:string|null;sort:number}[],lang).map(r=>({...r,status:prog.get(r.id)?.status||'not_started',updated_at:prog.get(r.id)?.updated_at,lesson_date:prog.get(r.id)?.lesson_date,hidden:!!prog.get(r.id)?.hidden,title:prog.get(r.id)?.title_override||r.title})).filter(r=>!r.hidden);
   const L=level.toUpperCase();const at=goals.filter(r=>r.level===L);
   const recs=recommendTopics(goals,{level:L},n).map(r=>{const gg=goals.find(z=>z.id===r.id)!;return {id:r.id,title:gg.title,reason:r.reason}});
   setX({mastered:goals.filter(r=>r.status==='mastered').length,dev:goals.filter(r=>r.status==='in_progress'||r.status==='covered').length,extra:goals.filter(r=>r.status==='review').length,atLevel:at.length,doneAtLevel:at.filter(r=>r.status==='mastered').length,recs})});
  return()=>{off=true}},[studentId,lang,level,n]);
 return x;
}
/** Points to work on (only what the teacher marked or what went wrong) and the goals of the level. Nothing stored = no card. */
function LineCards({studentId,lang,level}:{studentId:string;lang:string;level:string}){
 const x=useLineSummary(studentId,lang,level,3);const recs=(x?.recs||[]).filter(r=>r.reason==='review'||r.reason==='error').slice(0,2);
 if(!x||!recs.length&&!x.atLevel)return null;
 return <section className="sd-card tone-violet sd-gram">
  {recs.length>0&&<><h3><Target size={16}/> {t('Extra aandacht')}</h3><ul className="gram-recs">{recs.map(r=><li key={r.id}><span>{r.title}</span><Link className="button small secondary" href={`/oefenen?student=${studentId}&onderwerp=${encodeURIComponent(r.title)}#zelf`}><Dumbbell size={13}/> {t('Oefenen')}</Link></li>)}</ul></>}
  {x.atLevel>0&&<><h3><Route size={16}/> {t('Leerdoelen')} {level}</h3><div className="bar"><span style={{width:(x.doneAtLevel/x.atLevel*100)+'%'}}/></div><small className="muted">{t('Niveau {0}: {1} van {2} onderwerpen beheerst',level,x.doneAtLevel,x.atLevel)}</small></>}
  <Link className="textlink" href={'/voortgang?student='+studentId+'&tab=leerlijn'}>{t('Mijn leerlijn')} →</Link>
 </section>
}
