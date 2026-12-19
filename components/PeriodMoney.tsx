'use client';
// v128/v131 (owner): in the agenda, per week and for the month ONE bar "€ 669 / € 879 verdiend". Pointing at it shows what is
// still to come; a click shows every bar as it is → in euro → in dollar (the same choice everywhere, remembered).
import {useEffect, useState, useSyncExternalStore} from 'react';
import {loadFx, type Fx} from './MoneyAmount';
import {convert, fmtMoney, normCur, type Money} from '../lib/billing';
import {t, locale} from '../lib/i18n';

export type Period = {earned: Money; planned: Money};
const has = (m: Money) => Object.values(m).some(Boolean);
export const worth = (p: Period) => has(p.earned) || has(p.planned);
const sum = (a: Money, b: Money) => { const r: Money = {}; for (const m of [a, b]) for (const [c, v] of Object.entries(m)) r[normCur(c)] = (r[normCur(c)] || 0) + v; return r; };
const zeroLike = (m: Money, of: Money): Money => Object.fromEntries(Object.keys(of).map(c => [c, m[c] || 0]));

const VIEWS = ['', 'EUR', 'USD'] as const, KEY = 'teachy-money-view', subs = new Set<() => void>();
const read = () => { try { const v = Number(localStorage.getItem(KEY)); return v === 1 || v === 2 ? v : 0; } catch { return 0; } };
const useView = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, read, () => 0);
const setView = (v: number) => { try { localStorage.setItem(KEY, String(v)); } catch { /* private mode */ } subs.forEach(f => f()); };

function Bar({p, label}: {p: Period; label: string}) {
  const view = useView(), loc = locale(), all = sum(p.earned, p.planned), earned = sum(p.earned, {});
  const [fx, setFx] = useState<Fx | null>(null), [err, setErr] = useState(false);
  const mixed = Object.keys(all).length > 1, need = view > 0 || mixed;
  useEffect(() => { if (!need || fx) return; let off = false; void loadFx().then(x => { if (!off) { setFx(x); setErr(!x); } }); return () => { off = true; }; }, [need, fx]);
  const to = fx ? VIEWS[view] : '';   // no rate available: the amounts as they are
  const inCur = (m: Money): {m: Money; about: string} => { const v = to && fx ? convert(m, to, fx.rates) : null; return v == null ? {m, about: ''} : {m: {[to]: v}, about: '≈ '}; };
  const text = (m: Money, whole = false) => { const x = inCur(m); return x.about + (has(x.m) ? fmtMoney(x.m, loc, whole) : fmtMoney(zeroLike({}, to ? {[to]: 0} : all), loc, whole, true)); };
  const one = (m: Money) => (fx ? convert(m, 'EUR', fx.rates) : null) ?? Object.values(m).reduce((a, b) => a + b, 0);
  const pct = Math.round(Math.min(1, one(earned) / (one(all) || 1)) * 100);
  const rest = t('Nog te verdienen') + ': ' + text(sum(p.planned, {})), got = t('Verdiend') + ': ' + text(earned);
  const total = inCur(all);
  return <button type="button" className="pm-bar" onClick={() => setView((view + 1) % VIEWS.length)} aria-label={[label, got, rest, t('Klik om om te rekenen naar euro of dollar')].join(' — ')}>
    <span className="pm-fill" style={{width: pct + '%'}} aria-hidden/>
    <span className="pm-text">{text(earned, true)} <i>/</i> {fmtMoney(total.m, loc, true)} <small>{t('verdiend')}</small></span>
    <span className="pm-tip" role="tooltip"><b>{rest}</b><span>{got}</span><small>{to && fx ? t('Omgerekend met de koers van {0} (ECB)', fx.date) : err && view ? t('Koers nu niet beschikbaar') : t('Klik om om te rekenen naar euro of dollar')}</small></span>
  </button>;
}
/** Above the agenda: one card per period. */
export function PeriodCards({list}: {list: {label: string; p: Period}[]}) {
  const l = list.filter(x => worth(x.p));
  return l.length ? <div className="period-money">{l.map(x => <section key={x.label} aria-label={x.label}><b className="pm-label">{x.label}</b><Bar p={x.p} label={x.label}/></section>)}</div> : null;
}
/** In the month view: one line under every week. */
export function WeekLine({label, p}: {label: string; p: Period}) {
  return worth(p) ? <div className="agenda-weeksum"><b className="pm-label">{label}</b><Bar p={p} label={label}/></div> : null;
}
