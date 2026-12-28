'use client';
// v74: "Mijn doelen", "Mijn voortgang" and "Mijn activiteit" on the student's overview, and the full milestone list in
// Voortgang. Everything comes from useStats (the same data as Voortgang) and lib/motivation (derived, idempotent XP).
import {useEffect,useMemo,useState} from 'react';
import {Target,Star,BookOpenCheck,Languages,Clock3,GraduationCap,ClipboardList} from 'lucide-react';
import {t,locale} from '../lib/i18n';
import {useAuth} from './Auth';
import {supabase} from '../lib/supabase';
import {useStats,summarize} from './Progress';
import {practiceDays,weekProgress,xpOf,milestones,goalWeeks,type Milestone} from '../lib/motivation';
import {lessonSeconds} from '../lib/stats';

const today=()=>new Date().toLocaleDateString('en-CA');
/** The personal week goal (days per week) per learning language, stored with the student's own account. */
export function useWeekGoal(lang:string){
 const {user}=useAuth();const meta=(user?.user_metadata||{}) as {week_goals?:Record<string,number>};
 const [goal,setG]=useState<number>(meta.week_goals?.[lang]||3);
 useEffect(()=>{setG(meta.week_goals?.[lang]||3)},[lang,meta.week_goals?.[lang]]);// eslint-disable-line react-hooks/exhaustive-deps
 const set=(n:number)=>{setG(n);void supabase()?.auth.updateUser({data:{week_goals:{...(meta.week_goals||{}),[lang]:n}}}).catch(()=>{})};
 return [goal,set] as const;
}

type Raw=NonNullable<ReturnType<typeof useStats>['d']>;
export function motivationOf(d:Raw,goal:number){
 const days=practiceDays(d.practice);const s=summarize(d,'all');
 const xp=xpOf({practice:d.practice,homeworkDone:s.hw.done,lessons:d.lessons.length/* v212: XP only for lessons in the classroom, as before */,goal});
 const ms=milestones({lessonDates:d.lessons.map(l=>l.lesson_date),lessonMinutes:d.lessons.filter(l=>lessonSeconds(l.session)).map(l=>({date:l.lesson_date,minutes:Math.round(lessonSeconds(l.session)/60)})),
  homeworkDates:d.submittedAt,practisedWords:s.voc.practised,masteredDates:d.progress.filter(p=>p.status==='mastered').map(p=>p.updated_at||'').filter(Boolean),goalWeeks:goalWeeks(days,goal)});
 return {s,xp,week:weekProgress(days,goal,today()),ms,days};
}

const ICON:Record<Milestone['icon'],typeof Star>={lesson:BookOpenCheck,homework:ClipboardList,words:Languages,goal:Target,grammar:GraduationCap,time:Clock3};
function MilestoneItem({m,fresh}:{m:Milestone;fresh?:boolean}){const I=ICON[m.icon];
 return <li className={'ms'+(fresh?' fresh':'')}><span className="ms-ic"><I size={15}/></span><span><b>{t(m.label)}</b>{m.date&&<small className="muted"> · {new Date(m.date+'T12:00:00').toLocaleDateString(locale(),{day:'numeric',month:'short',year:'numeric'})}</small>}</span></li>}


/** Voortgang → Statistieken: the full milestone list (real data only). */
export function MilestoneList({studentId,lang}:{studentId:string;lang:string}){
 const {d}=useStats([studentId]);const [goal]=useWeekGoal(lang);const m=useMemo(()=>d?motivationOf(d,goal):null,[d,goal]);
 if(!m)return null;
 return <div className="ms-all"><h4 className="stats-h">{t('Mijlpalen')}</h4>{m.ms.length?<ul className="ms-list grid">{m.ms.map(x=><MilestoneItem key={x.key} m={x}/>)}</ul>:<p className="muted small">{t('Nog geen mijlpalen. Je eerste les of huiswerk is de eerste!')}</p>}
  <p className="muted small">{t('XP: {0} · alleen uit echte activiteiten; XP verandert nooit je niveau of je leerlijn.',m.xp.total)}</p></div>
}
