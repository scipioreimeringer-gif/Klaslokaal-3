'use client';
import {Suspense} from 'react';
import {BookOpen,Users} from 'lucide-react';
import {PageIcon} from '../../components/PageIcon';
import Nav from '../../components/Nav';
import {PendingLinks,useAuth} from '../../components/Auth';
import {MyTeachers} from '../../components/MyTeachers';
import {t} from '../../lib/i18n';

/** v173: "Mijn docenten" has its own page (before: only a folded part at the bottom of Overzicht). */
function Page(){
 const {studentLinks}=useAuth();
 return <>
  <div className="page-head ph tone-blue"><PageIcon icon={Users}/><div><h1>{t('Mijn docenten')}</h1></div></div>
  <PendingLinks/>
  {!studentLinks.length&&<div className="emptystate"><BookOpen size={30}/><strong>{t('Nog geen leerlingprofiel gekoppeld')}</strong><p>{t('Vraag je docent om je toe te voegen met het e-mailadres van dit account. De uitnodiging verschijnt dan hierboven.')}</p></div>}
  <MyTeachers/>
 </>
}
export default function Docenten(){return <Nav><Suspense fallback={<div className="loader small"/>}><Page/></Suspense></Nav>}
