'use client';
import {Suspense,useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowLeft,ChevronRight,Gamepad2,Route,Sparkles,Settings2} from 'lucide-react';
import {OpenHomeworkCard} from '../../components/OpenHomework';
import Nav from '../../components/Nav';
import {PageIcon} from '../../components/PageIcon';
import {useMyStudentProfiles} from '../../components/StudentPortal';
import {TeacherTabs,useMyLanguageCards} from '../../components/Languages';
import {useLearnerPrefs} from '../../components/LearnerPrefs';
import {Flag} from '../../components/Flag';
import {Select} from '../../components/Select';
import {SelfPractice,VocabGames} from '../../components/Learning';
import {useQueryParam} from '../../lib/useQuery';
import {subjectOf} from '../../lib/learning';
import {languageName,pickRelation} from '../../lib/languages';
import {asLvl,isLvl,LVLS,type Lvl} from '../../lib/practice';
import {t} from '../../lib/i18n';
import {RouteCard} from '../../components/DailyRoute';
import {Reminder} from '../../components/Reminder';
import {useAuth} from '../../components/Auth';
import {linePath,topicsNamed} from '../../lib/curriculum/practise';
import {lineTopics} from '../../lib/wordex/line';

/** v54: practice in the ACTIVE learning language (same choice as "Mijn talen" in the sidebar) at the student's own
 *  level for that language — or, for now, another level (only on this page; the profile level stays the same). */
function Page(){
 const router=useRouter();const wanted=useQueryParam('student');const spel=useQueryParam('spel');const onderwerp=useQueryParam('onderwerp');const withAi=useQueryParam('ai')==='1';const {items,loaded,teacherName}=useMyStudentProfiles();
 const mine=useMyLanguageCards();const cards=mine.cards;const prefs=useLearnerPrefs();
 const wantedRel=items.find(s=>s.id===wanted);
 // a link to one lesson relation (?student=) makes that language the active one; otherwise the active language
 useEffect(()=>{if(wantedRel&&prefs.ready)prefs.setActive(subjectOf(wantedRel))},[wantedRel?.id,prefs.ready]);// eslint-disable-line react-hooks/exhaustive-deps
 const code=(wantedRel?subjectOf(wantedRel):'')||(cards.some(c=>c.code===prefs.active)?prefs.active:cards[0]?.code)||'';
 const card=cards.find(c=>c.code===code);
 const rel=pickRelation(card,wantedRel&&subjectOf(wantedRel)===code?wantedRel.id:null);
 const full=rel?items.find(s=>s.id===rel.id)||null:null;
 // own level for this language: the student's choice (settings) → the teacher's / self-study level → A1
 const ownLevel:Lvl=asLvl(prefs.levels[code]||card?.level||full?.level||'A1');
 const {child}=useAuth();const tmpKey='teachy-plevel-'+code+(child?'@'+child:'');
 const [pick,setPick]=useState<'mine'|Lvl>('mine');
 useEffect(()=>{try{const v=sessionStorage.getItem(tmpKey);setPick(isLvl(v)?v:'mine')}catch{setPick('mine')}},[tmpKey]);
 const choose=(v:string)=>{const p=isLvl(v)?v:'mine';setPick(p);try{if(p==='mine')sessionStorage.removeItem(tmpKey);else sessionStorage.setItem(tmpKey,p)}catch{/* private mode */}};
 const level:Lvl=pick==='mine'?ownLevel:pick;
 // v255: a link about one topic opens the ready-made games of the learning line; ?ai=1 = the learner's own exercise maker
 const point=onderwerp&&rel&&!withAi?topicsNamed(onderwerp,code):[];const go=point.length&&rel?linePath(rel.id,point):'';
 useEffect(()=>{if(go)router.replace(go)},[go,router]);
 const switchTo=(c:string)=>{prefs.setActive(c);if(wanted)router.replace('/oefenen')};
 return <>
  <div className="page-head ph tone-violet"><PageIcon icon={Gamepad2}/><div><h1>{t("Oefenen")}</h1><p className="muted">{t('Elke dag een beetje werkt het best.')}</p></div></div>
  {!loaded||!mine.loaded||go?<div className="loader small"/>:!card?<section className="card"><p>{t("Nog geen leerlingprofiel gekoppeld. Vraag je docent om je toe te voegen.")}</p></section>:rel&&onderwerp?
   /* v227 (owner): making your own exercises is no longer on Oefenen; a link about one topic (Voortgang, lesson, learning line) opens it here, alone */
   <><Link className="linklike oef-back" href={'/oefenen?student='+rel.id}><ArrowLeft size={16} aria-hidden/> {t('Terug naar Oefenen')}</Link>
   <section className="card oef-self" id="zelf"><div className="oef-head"><span className="oef-badge"><Sparkles size={22} aria-hidden/></span><div><h2>{t("Zelf oefeningen laten maken")}</h2><p className="muted">{t("Zelfgemaakte oefeningen; dit is geen officieel huiswerk van je docent.")}</p></div></div><SelfPractice key={rel.id+'|'+onderwerp} studentId={rel.id} level={level} topic={onderwerp}/></section></>:<>
   <section className="pr-bar" aria-label={t('Taal en niveau')}>
    <div className="pr-pick"><span className="label">{t('Oefenen in')}</span>
     <Select size="sm" label={t('Oefenen in')} value={code} onChange={v=>switchTo(String(v))} icon={<Flag code={code} size={18}/>} options={cards.map(c=>({value:c.code,label:languageName(c.code),icon:<Flag code={c.code} size={18}/>}))}/></div>
    <div className="pr-pick"><span className="label">{t('Niveau')}</span>
     <Select size="sm" label={t('Niveau')} value={pick} onChange={v=>choose(String(v))} options={[{value:'mine',label:t('Voor mijn niveau ({0})',ownLevel)},...LVLS.map(l=>({value:l,label:l}))]}/></div>
    {pick!=='mine'&&<small className="muted pr-tmp">{t('Tijdelijk oefenniveau; je profielniveau blijft {0}.',ownLevel)}</small>}
    <Link className="linklike pr-set" href="/account#talen"><Settings2 size={14}/> {t('Mijn niveaus aanpassen')}</Link>
   </section>
   <TeacherTabs card={card} current={rel} teacherName={teacherName} onPick={id=>router.push('/oefenen?student='+id)}/>
   {/* v227 (owner): keep it simple: open homework (if any), the daily exercises, then the exercises that are ready */}
   {rel&&<OpenHomeworkCard studentId={rel.id}/>}
   {rel&&<RouteCard key={rel.id} studentId={rel.id} level={full?.level||level} lang={code}/>}
   {rel&&<Reminder/>}
   {/* v255 (owner): "bij oefenen naar de leerlijn": one card, the points are on their own page */}
   {lineTopics(code).length>0&&<Link className="card ln-card" href={rel?linePath(rel.id,[]):'/oefenen/leerlijn'}><span className="oef-badge"><Route size={22} aria-hidden/></span><span><b>{t('Oefenen vanuit de leerlijn')}</b><small>{t('Kies een punt, zoals bijzinnen, en oefen het met spelletjes')}</small></span><ChevronRight size={20} aria-hidden/></Link>}
   {/* v199 (owner): no fold any more; the exercises stand on the page at once */}
   <section className="card games-card oef-choose" aria-labelledby="kies"><div className="oef-head"><span className="oef-badge"><Gamepad2 size={22} aria-hidden/></span><div><h2 id="kies">{t('Zelf een oefening kiezen')}</h2><p className="muted">{t('Spelletjes met je woorden en zinnen')}</p></div><span className="tag">{languageName(code)} · {level}</span></div>
    <VocabGames key={code+'|'+level+'|'+(rel?.id||'self')} studentId={rel?.id||null} lang={code} level={level} start={spel}/></section>
  </>}
 </>
}
export default function Oefenen(){return <Nav><Suspense fallback={<div className="loader small"/>}><Page/></Suspense></Nav>}
