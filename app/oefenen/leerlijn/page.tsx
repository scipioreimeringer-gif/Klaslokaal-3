'use client';
// v255 (owner): practise from the learning line: /oefenen/leerlijn?student=…&punt=nl-subclause
import {Suspense} from 'react';
import Link from 'next/link';
import {ArrowLeft, Route} from 'lucide-react';
import Nav from '../../../components/Nav';
import {PageIcon} from '../../../components/PageIcon';
import {useMyStudentProfiles} from '../../../components/StudentPortal';
import {useMyLanguageCards} from '../../../components/Languages';
import {useLearnerPrefs} from '../../../components/LearnerPrefs';
import {LinePractice} from '../../../components/LinePractice';
import {useQueryParam} from '../../../lib/useQuery';
import {subjectOf} from '../../../lib/learning';
import {pickRelation} from '../../../lib/languages';
import {asLvl} from '../../../lib/practice';
import {lineTopics} from '../../../lib/wordex/line';
import {t} from '../../../lib/i18n';

function Page() {
  const wanted = useQueryParam('student'), points = (useQueryParam('punt') || '').split(',').filter(Boolean), {items, loaded} = useMyStudentProfiles(), mine = useMyLanguageCards(), prefs = useLearnerPrefs();
  const own = items.find(s => s.id === wanted), code = (own ? subjectOf(own) : '') || (mine.cards.some(c => c.code === prefs.active) ? prefs.active : mine.cards[0]?.code) || '';
  const card = mine.cards.find(c => c.code === code), rel = pickRelation(card, own?.id || null), full = rel ? items.find(s => s.id === rel.id) : null;
  return <>
    <Link className="linklike oef-back" href={'/oefenen' + (rel ? '?student=' + encodeURIComponent(rel.id) : '')}><ArrowLeft size={16} aria-hidden/> {t('Terug naar Oefenen')}</Link>
    <div className="page-head ph tone-violet"><PageIcon icon={Route}/><div><h1>{t('Leerlijn oefenen')}</h1></div></div>
    {!loaded || !mine.loaded ? <div className="loader small"/> : !card ? <section className="card"><p>{t('Nog geen leerlingprofiel gekoppeld. Vraag je docent om je toe te voegen.')}</p></section>
      : !lineTopics(code).length ? <section className="card"><p>{t('Voor deze taal zijn er nog geen oefeningen bij de leerlijn.')}</p></section>
      : <LinePractice key={code + (rel?.id || '')} studentId={rel?.id || null} lang={code} level={asLvl(prefs.levels[code] || card.level || full?.level || 'A1')} points={points}/>}
  </>;
}
export default function Leerlijn() { return <Nav><Suspense fallback={<div className="loader small"/>}><Page/></Suspense></Nav>; }
