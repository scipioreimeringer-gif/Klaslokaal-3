'use client';
// v214: try three questions on the homepage before making an account (lib/landing/tryIt.ts).
import {useState} from 'react';
import Link from 'next/link';
import {ArrowRight, Check, RotateCcw} from 'lucide-react';
import {Flag} from './Flag';
import {useLanguage} from './I18n';
import {firstTry, TRY_CODES, TRY_IT, type TryCode} from '../lib/landing/tryIt';
import {languageName} from '../lib/languages';
import {t} from '../lib/i18n';

export function LandingTry() {
  const {lang} = useLanguage();
  const [chosen, setChosen] = useState<TryCode | null>(null), [n, setN] = useState(0), [picked, setPicked] = useState<string | null>(null), [good, setGood] = useState(0);
  const code = chosen || firstTry(lang), items = TRY_IT[code], q = items[n], ok = picked === q?.answer;
  const start = (c: TryCode) => { setChosen(c); setN(0); setPicked(null); setGood(0); };
  const pick = (o: string) => { if (picked) return; setChosen(code); setPicked(o); if (o === q.answer) setGood(good + 1); };
  return <div className="lt">
    <div className="lt-langs" role="group" aria-label={t('Kies een taal')}>{TRY_CODES.map(c => <button key={c} type="button" aria-pressed={c === code} onClick={() => start(c)}><Flag code={c} size={22}/> {languageName(c)}</button>)}</div>
    <div className="lt-card">
      <div className="dh-stones" role="progressbar" aria-label={t('Voortgang')} aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={Math.min(n + (picked ? 1 : 0), items.length)}>{items.map((x, i) => <span key={x.answer} className={i < n || i === n && picked ? 'on' : i === n ? 'now' : ''}>{i < n || i === n && picked ? <Check size={16}/> : i + 1}</span>)}</div>
      {q ? <>
        <p className="lt-q" lang={code}>{q.before} <b className={picked ? 'full' : ''}>{picked ? q.answer : '…'}</b>{/^[.,?!]/.test(q.after) ? '' : ' '}{q.after}</p>
        <div className="lt-opts" lang={code}>{q.options.map(o => <button key={o} type="button" disabled={!!picked} className={picked ? o === q.answer ? 'right' : o === picked ? 'not' : '' : ''} onClick={() => pick(o)}>{o}</button>)}</div>
        <div className="lt-foot" role="status">{picked ? <><p><b>{ok ? t('Goed!') : t('Bijna!')}</b> {t(q.why)}</p><button type="button" className="button" onClick={() => { setN(n + 1); setPicked(null); }}>{n + 1 < items.length ? t('Volgende') : t('Klaar')} <ArrowRight size={16}/></button></> : <p>{t('Kies het woord dat past.')}</p>}</div>
      </> : <div className="lt-end" role="status"><b>{t('{0} van {1} goed', good, items.length)}</b><p>{t('In Lingavio krijg je elke dag oefeningen die passen bij je eigen lessen.')}</p>
        <div className="row center"><Link className="button" href="/login?nieuw=1">{t('Account aanmaken')} <ArrowRight size={16}/></Link><button type="button" className="button secondary" onClick={() => start(code)}><RotateCcw size={15}/> {t('Nog een keer')}</button></div></div>}
    </div>
  </div>;
}
