'use client';
// v118 (owner): click an amount ("€ 25,00 + $ 50,00") to see it as ONE total in euro, then in dollar, then as it was.
// Rates of the European Central Bank (/api/fx, cached); shown as "≈" because they are an estimate.
import {useEffect, useState, useSyncExternalStore} from 'react';
import {fmtMoney, convert, normCur, type Money} from '../lib/billing';
import {t, locale} from '../lib/i18n';

export type Fx = {date: string; rates: Record<string, number>};
let fxCache: Promise<Fx | null> | null = null;
export const loadFx = () => (fxCache ??= fetch('/api/fx').then(r => r.ok ? r.json().catch(() => null) as Promise<Fx | null> : null).catch(() => null).then(x => { if (!x) fxCache = null; return x; }));
export const VIEWS = ['', 'EUR', 'USD'] as const;

// v138: ONE choice for the whole agenda (lesson, day, week and month change together), remembered on this device.
const KEY = 'teachy-money-view', subs = new Set<() => void>();
const read = () => { try { const v = Number(localStorage.getItem(KEY)); return v === 1 || v === 2 ? v : 0; } catch { return 0; } };
const setView = (v: number) => { try { localStorage.setItem(KEY, String(v)); } catch { /* private mode */ } subs.forEach(f => f()); };
export const nextView = () => setView((read() + 1) % VIEWS.length);
/** The shared choice, with the rates (only fetched when needed). to = '' : amounts as they are (also without a rate). */
export function useMoneyView(needRates = false) {
  const view = useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, read, () => 0);
  const [fx, setFx] = useState<Fx | null>(null), [err, setErr] = useState(false), need = view > 0 || needRates;
  useEffect(() => { if (!need || fx) return; let off = false; void loadFx().then(x => { if (!off) { setFx(x); setErr(!x); } }); return () => { off = true; }; }, [need, fx, view]);
  const to = fx ? VIEWS[view] : '';
  return {fx, to, tip: to && fx ? t('Omgerekend met de koers van {0} (ECB)', fx.date) : err && view ? t('Koers nu niet beschikbaar') : t('Klik om om te rekenen naar euro of dollar')};
}
/** An amount in the chosen currency; "≈" only when something was really converted. */
export function inView(m: Money, to: string, fx: Fx | null): {m: Money; about: string} {
  const v = to && fx ? convert(m, to, fx.rates) : null;
  return v == null ? {m, about: ''} : {m: {[to]: v}, about: Object.keys(m).every(c => normCur(c) === to) ? '' : '≈ '};
}
/** In the agenda: a click changes every amount on the screen. inside = part of a lesson card (itself a button; the bars
 *  above the agenda do the same for the keyboard). */
export function AgendaMoney({m, className = '', hint, suffix = '', inside = false}: {m: Money; className?: string; hint?: string; suffix?: string; inside?: boolean}) {
  const {fx, to, tip} = useMoneyView(), x = inView(m, to, fx), shown = x.about + fmtMoney(x.m, locale()) + suffix;
  const click = (e: React.MouseEvent) => { e.stopPropagation(); e.preventDefault(); nextView(); }, title = [hint, tip].filter(Boolean).join(' · ');
  return inside ? <span className={className + ' money-tap'} title={title} onClick={click}>{shown}</span>
    : <button type="button" className={className + ' money-toggle'} title={title} aria-label={shown + ' — ' + title} onClick={click}>{shown}</button>;
}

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
