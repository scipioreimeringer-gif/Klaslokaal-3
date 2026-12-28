'use client';
// v198: the top of the learner's dashboard: the daily exercises as the one big thing to do, and four figures that show progress.
// Same data as Oefenen and Voortgang (useDayRoute, useStats, motivationOf); nothing is counted twice and no AI is used here.
import {useMemo} from 'react';
import Link from 'next/link';
import {CheckCircle2,Clock3,Flame,Languages,Play,Star,Target,Zap} from 'lucide-react';
import {useDayRoute} from './DailyRoute';
import {motivationOf,useWeekGoal} from './Motivation';
import {useStats} from './Progress';
import {languageName} from '../lib/languages';
import {levelOf,practiceDays,weekProgress} from '../lib/motivation';
import {practiceStats,streaks} from '../lib/progressStats';
import {t} from '../lib/i18n';

const DOW=['ma','di','wo','do','vr','za','zo'];
/** The speech bubble of the logo with a face; decorative. */
function Buddy({happy}:{happy:boolean}){
 return <svg className="dh-buddy" viewBox="0 0 160 150" width="160" height="150" aria-hidden="true" focusable="false">
  <path d="M80 14c-39 0-68 25-68 57 0 18 10 34 25 44l-6 22c-1 4 3 7 6 4l25-16c6 1 12 2 18 2 39 0 68-25 68-56S119 14 80 14z" fill="#fff"/>
  {happy?<path d="M50 68q8-11 16 0M94 68q8-11 16 0" fill="none" stroke="#0C4853" strokeWidth="5" strokeLinecap="round"/>
   :<g fill="#0C4853"><circle cx="58" cy="66" r="6.5"/><circle cx="102" cy="66" r="6.5"/></g>}
  <g fill="#FF9478" opacity=".75"><ellipse cx="42" cy="82" rx="8" ry="5"/><ellipse cx="118" cy="82" rx="8" ry="5"/></g>
  <path d={happy?'M62 82q18 26 36 0z':'M66 84q14 13 28 0'} fill={happy?'#0C4853':'none'} stroke="#0C4853" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
  <g className="dh-sparks"><circle cx="146" cy="22" r="8" fill="#F5C85B"/><circle cx="128" cy="8" r="4" fill="#FF9478"/>{happy&&<><circle cx="12" cy="24" r="6" fill="#83D9B2"/><circle cx="28" cy="8" r="4" fill="#F5C85B"/><circle cx="150" cy="118" r="5" fill="#FF9478"/></>}</g>
 </svg>
}
/** Today's exercises of the active language: not started, busy or done, with one stone per round. */
export function DailyHero({studentId,code,level,prepare}:{studentId:string;code:string;level:string|null;prepare:boolean}){
 const x=useDayRoute(studentId,code,level,prepare),done=x.state==='done',busy=x.state==='busy';
 if(x.state==='wait')return <section className="dh wait" role="status"><div className="loader small"/></section>;
 const stones=done?x.rounds:x.p.roundsDone;
 return <section className={'dh'+(done?' done':'')} aria-label={t('Dagelijkse oefeningen')}>
  <div className="dh-text"><p className="dh-kick">{t('Dagelijkse oefeningen')} · {languageName(code)}</p>
   <h2>{done?t('Dagdoel bereikt!'):busy?t('Je bent al op weg!'):x.state==='none'?t('Bijna klaar om te beginnen'):t('Klaar voor je oefeningen van vandaag?')}</h2>
   {x.state==='none'?<p>{t('Na je eerste lessen staan hier je dagelijkse oefeningen.')}</p>:<>
    <ul className="dh-facts">
     {done?<li><Zap size={15} aria-hidden/> {t('+{0} XP vandaag',x.p.xp)}</li>:busy?<><li><CheckCircle2 size={15} aria-hidden/> {t('{0} van {1} rondes klaar',stones,x.rounds)}</li><li><Zap size={15} aria-hidden/> {t('{0} van {1} XP',x.p.xp,x.xpMax)}</li></>:<><li><Clock3 size={15} aria-hidden/> {t('± {0} min',x.minutes)}</li><li><Zap size={15} aria-hidden/> {t('+{0} XP',x.xpMax)}</li></>}
     <li><Flame size={15} aria-hidden/> {x.streak>0?x.streak===1?t('1 dag op rij'):t('{0} dagen op rij',x.streak):t('Start vandaag je reeks')}</li></ul>
    <div className="dh-stones" role="progressbar" aria-label={t('Dagelijkse oefeningen')} aria-valuemin={0} aria-valuemax={x.rounds} aria-valuenow={stones} aria-valuetext={t('{0} van {1} rondes klaar',stones,x.rounds)}>
     {Array.from({length:x.rounds},(_,i)=><span key={i} className={i<stones?'on':i===stones?'now':''}>{i<stones?<CheckCircle2 size={16}/>:i===x.rounds-1?<Star size={15}/>:i+1}</span>)}</div>
    {done&&<p>{t('Morgen staan er nieuwe oefeningen voor je klaar.')}</p>}
    <Link className="button dh-go" href={x.href}><Play size={18}/> {done?t('Verder oefenen'):busy?t('Ga verder'):t('Nu beginnen')}</Link></>}
  </div><Buddy happy={done}/>
 </section>
}
/** Four figures that can only be earned by practising: this week (all languages), words, right answers and level (this language). */
export function MyFigures({ids,studentId,code,several}:{ids:string[];studentId:string;code:string;several:boolean}){
 const {d:all}=useStats(ids);const one=useMemo(()=>[studentId],[studentId]);const {d}=useStats(one);const [goal]=useWeekGoal(code);
 const m=useMemo(()=>d?motivationOf(d,goal):null,[d,goal]);
 if(!all||!d||!m)return <div className="loader small"/>;
 const today=new Date().toLocaleDateString('en-CA'),days=practiceDays(all.practice),w=weekProgress(days,7,today),st=streaks(days,today);
 const voc=m.s.voc,pr=practiceStats(d.practice,'month'),lv=levelOf(m.xp.total),q=encodeURIComponent(studentId),stats='/voortgang?student='+q;
 return <section className="mf" aria-label={t('Mijn voortgang')}><h2>{t('Mijn voortgang')}{several&&<small> · {languageName(code)}</small>}</h2><div className="mf-grid">
  <Link className="mf-tile tone-gold" href={stats}><span className="mf-l"><Flame size={17} aria-hidden/> {several?t('Deze week, alle talen'):t('Deze week')}</span>
   <b>{w.done} <small>{w.done===1?t('dag geoefend'):t('dagen geoefend')}</small></b>
   <span className="week-dots">{w.week.map((x,i)=><span key={x.day} className={'wd'+(x.done?' on':'')+(x.day===today?' today':'')+(x.future?' fut':'')}>{t(DOW[i])}</span>)}</span>
   <span className="mf-s">{t('Langste reeks: {0}',st.longest)}</span></Link>
  <Link className="mf-tile tone-green" href={voc.review?'/oefenen?student='+q+'&spel=flashcards':'/mijn-profiel?student='+q+'&tab=woorden'}><span className="mf-l"><Languages size={17} aria-hidden/> {t('Woorden')}</span>
   <b>{voc.practised} <small>{t('geoefend')}</small></b><Bar v={voc.total?voc.practised/voc.total:0}/>
   <span className="mf-s">{t('{0} beheerst',voc.mastered)} · {voc.review?t('{0} om te herhalen',voc.review):t('{0} in je lijst',voc.total)}</span></Link>
  <Link className="mf-tile tone-blue" href={stats}><span className="mf-l"><Target size={17} aria-hidden/> {t('Goed beantwoord')}</span>
   {pr.pct===null?<><b>–</b><span className="mf-s">{t('Deze maand nog niet geoefend')}</span></>:<><b>{pr.pct}%</b><Bar v={pr.pct/100}/><span className="mf-s">{t('{0} van {1} deze maand',pr.correct,pr.answered)}</span></>}</Link>
  <Link className="mf-tile tone-violet" href={stats}><span className="mf-l"><Star size={17} aria-hidden/> {t('Mijn level')}</span>
   <b>{lv.level} <small>{m.xp.total} {t('XP')}</small></b><Bar v={lv.into/lv.need}/><span className="mf-s">{t('Nog {0} XP tot level {1}',lv.toNext,lv.level+1)}</span></Link>
 </div></section>
}
function Bar({v}:{v:number}){return <span className="bar" aria-hidden="true"><span style={{width:Math.min(100,Math.round(v*100))+'%'}}/></span>}
