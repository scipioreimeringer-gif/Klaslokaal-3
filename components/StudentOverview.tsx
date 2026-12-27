'use client';
// v174: Overzicht of the learner — all languages together: next lesson, what to do today, the languages, this week, payments and
// teachers. Everything in detail (XP, words, lessons, goals) is on the page of the language. Same data as those pages.
import {useMemo} from 'react';
import Link from 'next/link';
import {BookOpen,CheckCircle2,Flame,GraduationCap,UsersRound} from 'lucide-react';
import {PendingLinks,useAuth} from './Auth';
import {NextLessonPanel} from './Agenda';
import {useDayRoute} from './DailyRoute';
import {MyLanguages,useMyLanguageCards} from './Languages';
import {useLearnerPrefs} from './LearnerPrefs';
import {MyTeachers} from './MyTeachers';
import {dueLabel,homeworkTitle,useOpenHomework} from './OpenHomework';
import {TasksMini} from './Overview';
import {StudentPayments} from './Payments';
import {useStats} from './Progress';
import {Act} from './StudentDash';
import {byDue} from '../lib/nextStep';
import {homeworkHref} from '../lib/notifications';
import {languageName} from '../lib/languages';
import {practiceDays,weekProgress} from '../lib/motivation';
import {streaks} from '../lib/progressStats';
import {t} from '../lib/i18n';

const DOW=['ma','di','wo','do','vr','za','zo'];
export function StudentOverview(){
 const {user,studentLinks,child}=useAuth();const {cards,loaded}=useMyLanguageCards();const prefs=useLearnerPrefs();
 const ids=useMemo(()=>cards.flatMap(c=>c.relations.map(r=>r.id)),[cards]);const {d}=useStats(ids);
 const meta=(user?.user_metadata||{}) as {full_name?:string;name?:string};const first=child||(meta.full_name||meta.name||'').split(' ')[0];
 const teacherName=(id:string)=>studentLinks.find(l=>l.id===id)?.teacher_name||'';
 const active=cards.some(c=>c.code===prefs.active)?prefs.active:cards[0]?.code;
 return <div className="home compact-home student-home">
  <PendingLinks/>
  <h1 className="ov-hi">{first?t('Hoi {0}, dit speelt er',first):t('Dit speelt er')}</h1>
  {ids.length>0&&<div className="ov-top"><div className="ov-next"><NextLessonPanel mode="student" compact/></div>
   <section className="sd-card ov-today"><h2>{t('Vandaag te doen')}</h2><ul className="fy-rows">
    <Homework teacherName={teacherName} handedIn={!!d?.submitted.length}/>
    {cards.filter(c=>c.relations.length).map(c=><Daily key={c.relations[0].id} studentId={c.relations[0].id} code={c.code} level={c.relations[0].level} prepare={c.code===active}/>)}
   </ul></section></div>}
  <TasksMini role="student" max={4} skip={['hw','lesson']}/>
  {loaded&&!studentLinks.length&&<div className="emptystate"><BookOpen size={30}/><strong>{t("Nog geen leerlingprofiel gekoppeld")}</strong><p>{t("Vraag je docent om je toe te voegen met het e-mailadres van dit account. De uitnodiging verschijnt dan hierboven.")}</p></div>}
  <MyLanguages lessons={d?.lessons||[]} vocab={d?.vocab||[]} loaded={loaded&&(!ids.length||!!d)} teacherName={teacherName}/>
  {ids.length>0&&<div className="ov-small">
   {d&&<Week practice={d.practice}/>}
   <StudentPayments mini/>
   <section className="card ov-teachers"><h3><UsersRound size={16}/> {t('Mijn docenten')}</h3><MyTeachers compact/><Link className="textlink" href="/docenten">{t('Alle docenten')} →</Link></section>
  </div>}
 </div>
}
/** Published homework of every teacher that is not handed in; all done = one quiet line, never any homework = nothing. */
function Homework({teacherName,handedIn}:{teacherName:(id:string)=>string;handedIn:boolean}){
 const rows=useOpenHomework();if(!rows)return null;
 if(!rows.length)return handedIn?<li className="ld-done"><CheckCircle2 size={16} aria-hidden/> {t('Al je huiswerk is ingeleverd')}</li>:null;
 return <>{byDue(rows).slice(0,4).map(h=>{const n=teacherName(h.student_id);return <Act key={h.id} icon={BookOpen} tone="tone-blue" title={homeworkTitle(h)} info={[n?t('Huiswerk van {0}',n):t('Huiswerk van je docent'),dueLabel(h.due_at)].filter(Boolean).join(' · ')} href={homeworkHref(h.student_id,h.id)}/>})}</>
}
/** The daily exercises of one language; questions are only prepared for the active language (as before). */
function Daily({studentId,code,level,prepare}:{studentId:string;code:string;level:string|null;prepare:boolean}){
 const x=useDayRoute(studentId,code,level,prepare);if(x.state==='none')return null;
 return <Act icon={x.state==='done'?CheckCircle2:Flame} tone={x.state==='done'?'tone-green':'tone-violet'} title={t('Dagelijks: {0}',languageName(code))} info={x.state==='wait'?'…':x.state==='done'?t('Dagdoel bereikt!'):x.state==='busy'?t('Ronde {0} van {1}',x.round,x.rounds):t('± {0} min',x.minutes)} href={x.href}/>
}
/** The practice days of this week over all languages (the week goal is per language, on its page). */
function Week({practice}:{practice:Parameters<typeof practiceDays>[0]}){
 const today=new Date().toLocaleDateString('en-CA');const days=practiceDays(practice),w=weekProgress(days,7,today),st=streaks(days,today);
 return <section className="card tone-gold ov-week"><h3><Flame size={16}/> {t('Deze week')}</h3>
  <div className="week-dots">{w.week.map((x,i)=><span key={x.day} className={'wd'+(x.done?' on':'')+(x.future?' fut':'')} title={x.day}>{t(DOW[i])}</span>)}</div>
  <p className="small"><b>{t('{0} dagen op rij',st.current)}</b> <span className="muted">· {t('alle talen samen')}</span></p>
  <Link className="textlink" href="/voortgang"><GraduationCap size={14}/> {t('Alle voortgang')} →</Link></section>
}
