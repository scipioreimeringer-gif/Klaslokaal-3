'use client';
// v174/v198: Overzicht of the learner. First today's exercises (big, left) and the next lesson (right), then homework and four
// figures of the learner's own progress. Languages, teachers and payments are in the menu; only an unpaid lesson is named here.
import {useMemo} from 'react';
import Link from 'next/link';
import {BookOpen,CheckCircle2,Flame,Plus} from 'lucide-react';
import {PendingLinks,useAuth} from './Auth';
import {NextLessonPanel} from './Agenda';
import {useDayRoute} from './DailyRoute';
import {useMyLanguageCards} from './Languages';
import {useLearnerPrefs} from './LearnerPrefs';
import {dueLabel,homeworkTitle,useOpenHomework} from './OpenHomework';
import {TasksMini} from './Overview';
import {StudentPayments} from './Payments';
import {Act} from './StudentDash';
import {DailyHero,MyFigures} from './StudentToday';
import {byDue} from '../lib/nextStep';
import {homeworkHref} from '../lib/notifications';
import {languageName} from '../lib/languages';
import {t} from '../lib/i18n';

export function StudentOverview(){
 const {user,studentLinks,child}=useAuth();const {cards,loaded}=useMyLanguageCards();const prefs=useLearnerPrefs();
 const ids=useMemo(()=>cards.flatMap(c=>c.relations.map(r=>r.id)),[cards]);
 const meta=(user?.user_metadata||{}) as {full_name?:string;name?:string};const first=child||(meta.full_name||meta.name||'').split(' ')[0];
 const teacherName=(id:string)=>studentLinks.find(l=>l.id===id)?.teacher_name||'';
 const taught=cards.filter(c=>c.relations.length),active=taught.some(c=>c.code===prefs.active)?prefs.active:taught[0]?.code;
 const main=taught.find(c=>c.code===active),rest=taught.filter(c=>c!==main);
 return <div className="home compact-home student-home">
  <PendingLinks/>
  <h1 className="ov-hi">{first?t('Hoi {0}, leuk dat je er bent!',first):t('Leuk dat je er bent!')}</h1>
  {main&&<div className="ov-top"><div className="ov-daily"><DailyHero key={main.relations[0].id} studentId={main.relations[0].id} code={main.code} level={main.relations[0].level} prepare={main.code===active}/>
    {rest.length>0&&<ul className="fy-rows">{rest.map(c=><Daily key={c.relations[0].id} studentId={c.relations[0].id} code={c.code} level={c.relations[0].level} prepare={c.code===active}/>)}</ul>}</div>
   <div className="ov-next"><NextLessonPanel mode="student" compact/></div></div>}
  <Homework teacherName={teacherName}/>
  <StudentPayments dueOnly/>
  <TasksMini role="student" max={4} skip={['hw','lesson']}/>
  {loaded&&!studentLinks.length&&<div className="emptystate"><BookOpen size={30}/><strong>{t("Nog geen leerlingprofiel gekoppeld")}</strong><p>{t("Vraag je docent om je toe te voegen met het e-mailadres van dit account. De uitnodiging verschijnt dan hierboven.")}</p><Link className="button small secondary" href="/account#talen"><Plus size={15}/> {t('Taal toevoegen')}</Link></div>}
  {main&&<MyFigures ids={ids} studentId={main.relations[0].id} code={main.code} several={taught.length>1}/>}
 </div>
}
/** Published homework of every teacher that is not handed in; nothing open = no card. */
function Homework({teacherName}:{teacherName:(id:string)=>string}){
 const rows=useOpenHomework();if(!rows?.length)return null;
 return <section className="sd-card ov-today"><h2>{t('Huiswerk te doen')}</h2><ul className="fy-rows">{byDue(rows).slice(0,4).map(h=>{const n=teacherName(h.student_id);return <Act key={h.id} icon={BookOpen} tone="tone-blue" title={homeworkTitle(h)} info={[n?t('Huiswerk van {0}',n):t('Huiswerk van je docent'),dueLabel(h.due_at)].filter(Boolean).join(' · ')} href={homeworkHref(h.student_id,h.id)}/>})}</ul></section>
}
/** The daily exercises of one language; questions are only prepared for the active language (as before). */
function Daily({studentId,code,level,prepare}:{studentId:string;code:string;level:string|null;prepare:boolean}){
 const x=useDayRoute(studentId,code,level,prepare);if(x.state==='none')return null;
 return <Act icon={x.state==='done'?CheckCircle2:Flame} tone={x.state==='done'?'tone-green':'tone-violet'} title={t('Dagelijks: {0}',languageName(code))} info={x.state==='wait'?'…':x.state==='done'?t('Dagdoel bereikt!'):x.state==='busy'?t('Ronde {0} van {1}',x.round,x.rounds):t('± {0} min',x.minutes)} href={x.href}/>
}
