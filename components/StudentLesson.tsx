'use client';
// v177: one lesson of the learner, with its own link (v231: /agenda?verslag=…, opened from the agenda): first understand (summary), then practise (homework, words, topic), then
// look things up. A part without content is not shown. Everything comes from what the lesson page already used; opening it calls no AI.
import {recordedWords} from '../lib/vocab/unit';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,AudioLines,BookOpen,CalendarDays,Clock3,Dumbbell,FileText,Languages,LibraryBig,ListTree,MessageSquareText,Mic,NotebookPen,ThumbsUp,XCircle} from 'lucide-react';
import type {LessonEntry} from '../lib/data';
import type {AnalysisV2} from '../lib/analysis/pipeline';
import type {BookHw,DoneLesson,Planned} from '../lib/lessonBook';
import {homeworkHref} from '../lib/notifications';
import {asLvl} from '../lib/practice';
import {browserTimeZone,clock,fmtDay,fmtWhen} from '../lib/lessons';
import {languageName} from '../lib/languages';
import {t} from '../lib/i18n';
import {Flag} from './Flag';
import {lessonHref} from './Agenda';
import {LessonNotice,statusText,useLessonWords,type CardX} from './LessonCards';
import {DeepDive,LessonStats,LessonWords,reportCats,reportWell} from './LessonReport';
import {ErrorList,visibleErrors} from './ErrorReview';
import {Materials,useLessonShare} from './LessonShare';
import {LessonWordGames} from './Learning';
import {dueLabel,homeworkTitle} from './OpenHomework';
import {useArrived,useSeen} from './useNotes';
import {useQueryParam} from '../lib/useQuery';

const FEW=8;
/** v231: a lesson that was only in the agenda (no report, no recording) has the same page. */
const bare=(x:DoneLesson<CardX>,lessonId:string|null):CardX=>({key:x.key,number:0,date:x.date,minutes:x.minutes,words:x.words,errors:null,recording:false,analysis:null,status:'none',language:null,legacy:false,startedAt:x.startedAt,lessonId});
const practiseHref=(student:string,topic:string)=>`/oefenen?student=${encodeURIComponent(student)}&onderwerp=${encodeURIComponent(topic)}#zelf`;
function Part({icon:Icon,title,children,tone='teal'}:{icon:typeof Clock3;title:string;children:React.ReactNode;tone?:string}){
 return <section className={'sl-part lr-'+tone}><h4><Icon size={18} aria-hidden/> {title}</h4>{children}</section>
}
export function StudentLesson({x,lessonId,homework,next,shared,studentId,entries,lang,level,teacherName,onBack}:{x:DoneLesson<CardX>;/** the lesson in the agenda, when there is one */lessonId:string|null;homework:BookHw[];next:(Planned&{title:string})|null;/** another lesson on the same day */shared:boolean;studentId:string;entries:LessonEntry[];lang:string;level?:string|null;teacherName:string;onBack:()=>void}){
 const c=useMemo(()=>x.card||bare(x,lessonId),[x,lessonId]),L=c.language||lang,tz=browserTimeZone(),entry=entries.find(e=>e.lesson_date===c.date);
 const own=useLessonWords(studentId,c,entry,shared);const {share}=useLessonShare(studentId,c.key,useQueryParam('melding')||'');const [all,setAll]=useState(false),[game,setGame]=useState(false);
 // v181: the feedback is on the screen: its notification is read, up to this version
 useSeen(share?.updatedAt&&(share.feedback||share.pronunciation)?{student:studentId,kinds:['feedback_lesson'],match:{key:c.key},until:share.updatedAt}:null);useArrived(!!share&&!share.error);
 const f=c.analysis?.final as {version?:number}|null|undefined,doc=c.status==='approved'&&f?.version===2?f as AnalysisV2:null;
 const cats=useMemo(()=>doc?reportCats(doc):[],[doc]),well=useMemo(()=>doc?reportWell(doc):[],[doc]);
 const words=own?.length?own:recordedWords(doc?.vocabulary,c.date),ids=(own||[]).filter(w=>w.id&&w.translation).map(w=>w.id!);
 const summary=doc?.report?.summary||doc?.summary||'',covered=(doc?.report?.covered?.length?doc.report.covered:(doc?.covered||[]).map(k=>k.label)).filter(k=>k&&k!==x.title),name=(L?languageName(L):t('Les'))+(level?' '+level:'');
 const topic=x.topic||cats[0]?.label||'',open=homework.filter(h=>!h.submitted),rec=c.rec||null,status=c.status==='approved'||rec?statusText(c,'student',rec):'';
 const steps=[
  ...open.map(h=>({key:h.id,icon:BookOpen,title:homeworkTitle({title:h.title||'Huiswerk'}),info:[t('Huiswerk'),dueLabel(h.due_at||null)].filter(Boolean).join(' · '),act:<Link className="button" href={homeworkHref(studentId,h.id)}>{t('Huiswerk maken')}</Link>})),
  ...(ids.length>1?[{key:'words',icon:Languages,title:t('Herhaal de woorden van deze les'),info:t('{0} woorden',ids.length),act:<button type="button" className="button" aria-expanded={game} onClick={()=>setGame(g=>!g)}>{game?t('Sluiten'):t('Oefenen')}</button>}]:[]),
  ...(topic?[{key:'topic',icon:Dumbbell,title:t('Oefen het onderwerp opnieuw'),info:topic,act:<Link className="button" href={practiseHref(studentId,topic)}>{t('Oefenen')}</Link>}]:[])];
 return <div className="sl">
  <header className="sl-head"><button type="button" className="button small secondary" onClick={onBack}><ArrowLeft size={15}/> {t('Terug naar de agenda')}</button>
   <h3>{x.title||name}</h3>
   <p className="muted">{fmtDay(x.date)}{x.startedAt?', '+clock(x.startedAt,tz):''}{x.minutes?' · '+t('{0} min',x.minutes):''}</p>
   <div className="sd-pills">{c.number>0&&<span className="pill">{t('Les {0}',c.number)}</span>}<span className="pill">{L&&<Flag code={L} size={16}/>} {name}</span>{teacherName&&<span className="pill">{teacherName}</span>}{status&&!doc&&<span className="pill">{status}</span>}{lessonId&&<Link className="pill sl-appt" href={lessonHref({id:lessonId})}><CalendarDays size={14} aria-hidden/> {t('Afspraak bekijken')}</Link>}</div></header>
  <LessonNotice card={c} viewer="student"/>
  {(summary||covered.length>0||well.length>0)&&<Part icon={FileText} title={t('Samenvatting')}>
   {summary&&<p>{summary}</p>}{covered.length>0&&<div className="sd-pills" aria-label={t('Behandeld')}>{covered.map(k=><span className="pill" key={k}>{k}</span>)}</div>}
   {well.length>0&&<div className="lr-well"><h5><ThumbsUp size={14} aria-hidden/> {t('Wat ging goed')}</h5><ul>{well.map((w,i)=><li key={i}>{w}</li>)}</ul></div>}</Part>}
  {share?.feedback&&<Part icon={MessageSquareText} title={t('Feedback van je docent')} tone="blue"><p className="pre">{share.feedback}</p></Part>}
  {steps.length>0&&<section className="sl-steps" aria-label={t('Nu oefenen')}><h4>{t('Nu oefenen')}</h4><ol>{steps.map((s,i)=><li key={s.key}><span className="sl-n" aria-hidden>{i+1}</span><span className="grow"><b>{s.title}</b><small>{s.info}</small></span>{s.act}</li>)}</ol></section>}
  {game&&<section className="card sl-game" aria-label={t('Herhaal de woorden van deze les')}><LessonWordGames studentId={studentId} lang={L} level={asLvl(level)} ids={ids}/></section>}
  <div className="sl-cols">
   {own===null?<div className="loader small"/>:words.length>0&&<Part icon={Languages} title={t('Woorden')+' ('+words.length+')'} tone="mint"><LessonWords words={all?words:words.slice(0,FEW)}/>{words.length>FEW&&<button type="button" className="button small secondary" aria-expanded={all} onClick={()=>setAll(a=>!a)}>{all?t('Minder tonen'):t('Alle {0} woorden',words.length)}</button>}</Part>}
   {homework.some(h=>h.submitted)||entry?.homework?<Part icon={BookOpen} title={t('Huiswerk en feedback')} tone="blue">{entry?.homework&&<p className="pre">{entry.homework}</p>}{homework.filter(h=>h.submitted).map(h=><Handed key={h.id} h={h} studentId={studentId}/>)}</Part>:null}
   {cats.length>0&&<Part icon={ListTree} title={t('Grammatica en voorbeelden')} tone="violet">{cats.map(k=><DeepDive key={k.key} c={k} studentId={studentId} level={level} canPractise/>)}</Part>}
   {doc&&visibleErrors(doc).length>0&&<Part icon={XCircle} title={t('Verbeterpunten')} tone="coral"><ErrorList doc={doc}/></Part>}
   {!!doc?.style?.length&&<Part icon={FileText} title={t('Natuurlijker formuleren ({0}) · geen fouten',doc.style.length)} tone="grey"><ul>{doc.style.map((s,i)=><li key={i}><span className="muted">{s.original}</span> → <b>{s.better}</b>{s.why&&<small className="muted block">{s.why}</small>}</li>)}</ul></Part>}
   {share?.pronunciation&&<Part icon={AudioLines} title={t('Uitspraak')} tone="mint"><p className="pre">{share.pronunciation}</p></Part>}
   {!!share?.materials.length&&<Part icon={LibraryBig} title={t('Lesmateriaal')}><Materials items={share.materials}/></Part>}
   {entry?.notes&&<Part icon={NotebookPen} title={t('Lesnotities')}><p className="pre">{entry.notes}</p></Part>}
   {c.recording&&<Part icon={Mic} title={t('Opname')} tone="grey"><Link className="button small secondary" href={`/mijn-profiel?student=${encodeURIComponent(studentId)}&tab=opnames`}>{t('Opnames')}</Link></Part>}
   {next&&<Part icon={CalendarDays} title={t('Voor de volgende les')}><p><b>{next.title||fmtWhen(next,tz)}</b>{next.title&&<small className="muted block">{fmtWhen(next,tz)}</small>}</p><Link className="button small secondary" href={lessonHref(next)}>{t('Bekijk in de agenda')}</Link></Part>}
  </div>
  {doc&&<details className="sl-stats"><summary>{t('Cijfers van deze les')}</summary><LessonStats doc={doc}/></details>}
 </div>
}
/** Homework that was handed in. The feedback is on the screen here, so its notification counts as read (v175). */
function Handed({h,studentId}:{h:BookHw;studentId:string}){
 useSeen(h.feedback&&h.feedbackAt?{student:studentId,kinds:['homework_feedback'],ref:h.id,until:h.feedbackAt}:null);
 return <div className="sl-hw"><div className="row between"><b>{homeworkTitle({title:h.title||'Huiswerk'})}</b><span className="pill lb-hw ok">{t(h.checked?'Huiswerk nagekeken':'Huiswerk ingeleverd')}</span></div>
  {h.feedback&&<p className="pre wk-from"><b>{t('Feedback docent:')}</b> {h.feedback}</p>}<Link className="textlink" href={homeworkHref(studentId,h.id)}>{t('Bekijken')} →</Link></div>
}
