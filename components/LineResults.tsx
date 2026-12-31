'use client';
// v255 (owner): the teacher sees per point of the learning line how well the learner does it: how much was right, how many answers, the last
// time and the sentences that went wrong. Counted from stored answers only (lib/wordex/line.ts).
import {TrendingDown, TrendingUp} from 'lucide-react';
import {niceDate} from '../lib/data';
import {t} from '../lib/i18n';
import type {AttemptRow} from '../lib/practiceResults';
import {useMemo, useState} from 'react';
import {lineStats, lineTopics, type LineStat} from '../lib/wordex/line';
import {StateTag} from './LinePractice';

const FIRST = 6;
export function LineResults({rows, lang}: {rows: AttemptRow[] | null; lang: string}) {
  const [all, setAll] = useState(false), stats = useMemo(() => lineStats(rows || [], lang), [rows, lang]), topics = useMemo(() => lineTopics(lang), [lang]);
  if (!rows || !topics.length) return null;
  const order: LineStat['state'][] = ['weak', 'fair', 'few', 'good', 'none'], done = topics.map(x => ({x, s: stats.get(x.code)!})).filter(o => o.s.answered).sort((a, b) => order.indexOf(a.s.state) - order.indexOf(b.s.state) || (a.s.pct ?? 0) - (b.s.pct ?? 0));
  return <section className="ln-res" aria-labelledby="ln-res"><h4 id="ln-res">{t('Hoe gaat het oefenen per punt?')}</h4>
    {!done.length ? <p className="muted">{t('Nog geen antwoorden. Je leerling oefent dit bij Oefenen, onder “Oefenen vanuit de leerlijn”.')}</p> : <>
      <p className="muted small">{t('Percentage goed van de laatste 20 antwoorden, ook uit de dagelijkse oefeningen.')}</p>
      <ul>{done.slice(0, all ? undefined : FIRST).map(({x, s}) => <li key={x.code}><details><summary><span className="tag">{x.level}</span><span className="ln-t"><b>{t(x.title)}</b><small className="muted">{t(s.answered === 1 ? '1 antwoord' : '{0} antwoorden', s.answered)} · {t('laatst {0}', niceDate(s.last))}</small></span>
        {s.trend && <span className={'ln-trend ' + s.trend}>{s.trend === 'up' ? <TrendingUp size={16} aria-hidden/> : <TrendingDown size={16} aria-hidden/>}<span className="sr-only">{t(s.trend === 'up' ? 'Gaat vooruit' : 'Gaat achteruit')}</span></span>}<StateTag s={s}/></summary>
        <div className="ln-more"><i className={'ln-bar st-' + s.state} aria-hidden><i style={{width: (s.pct || 0) + '%'}}/></i>{s.wrong.length ? <><b>{t('Dit ging fout')}</b><ul lang={lang}>{s.wrong.map((w, n) => <li key={n}>{w.given && <s>{w.given}</s>} <span>{w.text}</span></li>)}</ul></> : <p className="muted">{t('Alles was goed.')}</p>}</div></details></li>)}</ul>
      {done.length > FIRST && <button type="button" className="linklike" onClick={() => setAll(!all)}>{all ? t('Minder tonen') : t('Alles tonen ({0})', done.length)}</button>}</>}
  </section>;
}
