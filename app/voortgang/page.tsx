'use client';
// v73: Voortgang — central progress page of the student, for the ACTIVE learning language (same choice as "Mijn talen").
import {TrendingUp} from 'lucide-react';
import {PageIcon} from '../../components/PageIcon';
import {Suspense,useEffect} from 'react';
import {useRouter} from 'next/navigation';
import Nav from '../../components/Nav';
import {useMyStudentProfiles} from '../../components/StudentPortal';
import {TeacherTabs,useMyLanguageCards} from '../../components/Languages';
import {useLearnerPrefs} from '../../components/LearnerPrefs';
import {ProgressHub} from '../../components/Progress';
import {Flag} from '../../components/Flag';
import {useQueryParam} from '../../lib/useQuery';
import {subjectOf} from '../../lib/learning';
import {languageName,pickRelation} from '../../lib/languages';
import {t} from '../../lib/i18n';

function Page(){
 const {items,loaded,teacherName}=useMyStudentProfiles();const mine=useMyLanguageCards();const prefs=useLearnerPrefs();const tab=useQueryParam('tab'),wanted=useQueryParam('student'),taal=useQueryParam('taal'),router=useRouter();
 const cards=mine.cards;const wantedRel=items.find(s=>s.id===wanted),asked=wantedRel?subjectOf(wantedRel):taal||'';
 // v180: ?student= or ?taal= opens that language, the same as on Oefenen
 useEffect(()=>{if(asked&&prefs.ready&&cards.some(c=>c.code===asked))prefs.setActive(asked)},[asked,prefs.ready,cards.length]);// eslint-disable-line react-hooks/exhaustive-deps
 const code=(cards.some(c=>c.code===asked)?asked:cards.some(c=>c.code===prefs.active)?prefs.active:cards[0]?.code)||'';const card=cards.find(c=>c.code===code);
 const rel=pickRelation(card,wanted);const full=rel?items.find(s=>s.id===rel.id)||null:null;
 return <>
  <div className="page-head ph tone-green"><PageIcon icon={TrendingUp}/><div><p className="eyebrow-dark">{t('MIJN VOORTGANG')}</p><h1>{t('Voortgang')}</h1>
   {code&&<p className="muted"><Flag code={code} size={16}/> {languageName(code)}{full?.level?' · '+full.level:''}</p>}</div></div>
  {!loaded||!mine.loaded?<div className="loader small"/>:!full?<section className="card"><p>{t('Nog geen leerlingprofiel gekoppeld. Vraag je docent om je toe te voegen.')}</p></section>
   :<>{card&&<TeacherTabs card={card} current={rel} teacherName={teacherName} onPick={id=>router.push('/voortgang?student='+id)}/>}<ProgressHub key={full.id} student={full} initial={tab}/></>}
 </>
}
export default function Voortgang(){return <Nav><Suspense fallback={<div className="loader small"/>}><Page/></Suspense></Nav>}
