'use client';
// v118 (owner): click an amount ("€ 25,00 + $ 50,00") to see it as ONE total in euro, then in dollar, then as it was.
// Rates of the European Central Bank (/api/fx, cached); shown as "≈" because they are an estimate.
import {useState} from 'react';
import {fmtMoney, convert, normCur, type Money} from '../lib/billing';
import {t, locale} from '../lib/i18n';

export type Fx = {date: string; rates: Record<string, number>};
let fxCache: Promise<Fx | null> | null = null;
export const loadFx = () => (fxCache ??= fetch('/api/fx').then(r => r.ok ? r.json().catch(() => null) as Promise<Fx | null> : null).catch(() => null).then(x => { if (!x) fxCache = null; return x; }));
const VIEWS = ['', 'EUR', 'USD'] as const;

export function MoneyAmount({m, className, hint, suffix = ''}: {m: Money; className?: string; hint?: string; suffix?: string}) {
  const [v, setV] = useState(0), [fx, setFx] = useState<Fx | null>(null), [err, setErr] = useState(false);
  const curs = [...new Set(Object.keys(m).map(normCur))];
  const loc = locale(), base = fmtMoney(m, loc);
  if (!curs.length) return <span className={className} title={hint}>{base}{suffix}</span>;
  async function next(e: React.MouseEvent) {
    e.stopPropagation(); e.preventDefault();
    const n = (v + 1) % VIEWS.length;
    if (n && !fx) { const x = await loadFx(); if (!x) { setErr(true); return; } setFx(x); }
    setErr(false); setV(n);
  }
  const to = VIEWS[v], total = to && fx ? convert(m, to, fx.rates) : null;
  const shown = to && total != null ? '≈ ' + fmtMoney({[to]: total}, loc) : base;
  const tip = [hint, to && fx ? t('Omgerekend met de koers van {0} (ECB)', fx.date) : t('Klik om om te rekenen naar euro of dollar'), err ? t('Koers nu niet beschikbaar') : ''].filter(Boolean).join(' · ');
  return <button type="button" className={(className || '') + ' money-toggle'} title={tip} aria-label={shown + ' — ' + tip} onClick={next}>{shown}{suffix}</button>;
}
