'use client';
// v46 phase 3: the daily practice page (student). One relation at a time (language + teacher), own material only.
import {Suspense} from 'react';
import Nav from '../../../components/Nav';
import {useAuth} from '../../../components/Auth';
import {useMyStudentProfiles} from '../../../components/StudentPortal';
import {DailyRoute} from '../../../components/DailyRoute';
import {OneWait} from '../../../components/OneWait';
import {PracticeScreen,SeenProvider,Waiting} from '../../../components/PracticeMode';
import {useQueryParam} from '../../../lib/useQuery';
import {subjectOf} from '../../../lib/learning';
import {t} from '../../../lib/i18n';

function Page(){
 const {user}=useAuth();const wanted=useQueryParam('student');const autoStart=useQueryParam('start')==='1';const mix=useQueryParam('mix')==='1';const {items,loaded,error}=useMyStudentProfiles();
 const current=items.find(s=>s.id===wanted)||items[0];
 // v223: the exercises have the whole screen; another language is chosen on Oefenen, one arrow back
 if(!loaded||!user||!current)return <PracticeScreen title={t("Dagelijkse oefeningen")}>{!loaded&&!error||!user?<Waiting/>:error?<Waiting failed/>:<p>{t("Nog geen leerlingprofiel gekoppeld. Vraag je docent om je toe te voegen.")}</p>}</PracticeScreen>;
 return <SeenProvider key={current.id+(mix?'-mix':'')}><DailyRoute studentId={current.id} level={current.level} lang={subjectOf(current)} userId={user.id} autoStart={autoStart} mode={mix?'mixed':'daily'}/></SeenProvider>
}
export default function Dagelijks(){return <Nav focus><OneWait><Suspense fallback={null}><Page/></Suspense></OneWait></Nav>}
