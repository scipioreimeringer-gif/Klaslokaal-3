'use client';
// v131: one account, several children — who is working now? Asked once per tab, always visible and changeable at the top.
import {Suspense, useEffect} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {UsersRound} from 'lucide-react';
import {useAuth} from './Auth';
import {Avatar} from './Avatar';
import {toneOf} from '../lib/tone';
import {useQueryParam} from '../lib/useQuery';
import {t} from '../lib/i18n';

/** A link to one child's lessons (?student=…) also chooses that child. */
function FromUrl() {
  const wanted = useQueryParam('student'), {studentLinks, child, setChild} = useAuth();
  const c = studentLinks.find(l => l.id === wanted)?.child || '';
  useEffect(() => { if (c && c !== child) setChild(c); }, [c, wanted]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
export const FamilyFromUrl = () => <Suspense fallback={null}><FromUrl/></Suspense>;

export function ChildSwitch() {
  const {family, child, setChild} = useAuth(), router = useRouter(), path = usePathname() || '/';
  if (family.length < 2 || !child) return null;
  // a ?student= of the other child in the address must not stay behind
  const pick = (n: string) => { if (n === child) return; setChild(n); if (window.location.search.includes('student=')) router.push(path); };
  return <div className="mode-switch child-switch" role="group" aria-label={t('Wie gaat er leren?')}>{family.map(n => <button key={n} aria-pressed={n === child} onClick={() => pick(n)}>{n}</button>)}</div>;
}

export function ChildChooser() {
  const {family, setChild} = useAuth();
  return <section className="card child-choose"><h1><UsersRound size={22}/> {t('Wie gaat er leren?')}</h1><p className="muted">{t('Ieder heeft eigen lessen, woorden en oefeningen.')}</p>
    <div className="child-grid">{family.map(n => <button key={n} className={'child-card tone-' + toneOf(n)} onClick={() => setChild(n)}><Avatar className="avatar" userId={null} name={n} size={56}/><strong>{n}</strong></button>)}</div></section>;
}
