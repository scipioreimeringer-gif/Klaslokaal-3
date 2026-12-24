'use client';
// v118 (owner): click an amount ("€ 25,00 + $ 50,00") to see it as ONE total in euro, then in dollar, then as it was.
// Rates of the European Central Bank (/api/fx, cached); shown as "≈" because they are an estimate.
import {useEffect, useState, useSyncExternalStore} from 'react';
import {fmtMoney, fmtTiny, convert, normCur, type Money} from '../lib/billing';
import {t, locale} from '../lib/i18n';

export type Fx = {date: string; rates: Record<string, number>};
let fxCache: Promise<Fx | null> | null = null;
export const loadFx = () => (fxCache ??= fetch('/api/fx').then(r => r.ok ? r.json().catch(() => null) as Promise<Fx | null> : null).catch(() => null).then(x => { if (!x) fxCache = null; return x; }));
export const VIEWS = ['', 'EUR', 'USD'] as const;

// v138/v139: ONE choice everywhere (lesson, day, week, month, dashboard, Betalingen change together), remembered on this device.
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
export const moneyText = (x: {m: Money; about: string}) => x.about + fmtMoney(x.m, locale(), false, !Object.values(x.m).some(Boolean));
/** A click changes every amount on the screen (agenda, dashboard, Betalingen). inside = part of a lesson card (itself a button; the bars
 *  above the agenda do the same for the keyboard). tiny = whole amounts for the month view on a phone; the full amount is in the label. */
export function MoneyAmount({m, className = '', hint, suffix = '', inside = false, tiny = false}: {m: Money; className?: string; hint?: string; suffix?: string; inside?: boolean; tiny?: boolean}) {
  const {fx, to, tip} = useMoneyView(), shown = (Object.keys(m).length ? moneyText(inView(m, to, fx)) : fmtMoney(m)) + suffix;
  const v = inView(m, to, fx), text = tiny ? v.about.trim() + fmtTiny(v.m, locale()) + suffix.trim() : shown;
  const click = (e: React.MouseEvent) => { e.stopPropagation(); e.preventDefault(); nextView(); }, title = [hint, tip].filter(Boolean).join(' · ');
  return inside ? <span className={className + ' money-tap'} title={title} onClick={click}>{text}</span>
    : <button type="button" className={className + ' money-toggle'} title={title} aria-label={shown + ' — ' + title} onClick={click}>{text}</button>;
}
