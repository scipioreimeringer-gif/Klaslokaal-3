'use client';
// v161 (owner: "flashier"): short motion around real money on the teacher's dashboard. Never a made-up amount, no sound,
// and nothing moves with prefers-reduced-motion.
import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {MoneyAmount} from './MoneyAmount';
import {gainSince, type Money} from '../lib/billing';
import {t} from '../lib/i18n';

const calm = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch { return true; } };
/** Counts up once, when the amount first appears. */
export function CountMoney({m}: {m: Money}) {
  const [f, setF] = useState(() => calm() ? 1 : 0);
  useEffect(() => { if (f === 1) return; let id = 0; const start = performance.now();
    const step = (now: number) => { const x = Math.min(1, Math.max(0, now - start) / 900); setF(1 - (1 - x) ** 3); if (x < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); const end = setTimeout(() => { cancelAnimationFrame(id); setF(1); }, 1100); // also in a background tab
    return () => { cancelAnimationFrame(id); clearTimeout(end); }; }, []);// eslint-disable-line react-hooks/exhaustive-deps
  return <MoneyAmount m={f === 1 ? m : Object.fromEntries(Object.entries(m).map(([c, v]) => [c, Math.round(v * f)]))}/>;
}
/** True from the moment the element is on the screen (the bars grow and the coins fly only when you can see them). */
export function useOnScreen<T extends HTMLElement>(ready: boolean) {
  const ref = useRef<T>(null), [on, setOn] = useState(false);
  useEffect(() => { if (!ready || on || !ref.current) return; if (typeof IntersectionObserver === 'undefined') { setOn(true); return; }
    const o = new IntersectionObserver(x => { if (x.some(y => y.isIntersecting)) setOn(true); }, {threshold: .25}); o.observe(ref.current); return () => o.disconnect(); }, [ready, on]);
  return [ref, on] as const;
}
/** What was earned since the dashboard was last open on this device; {} = nothing new (also the very first time). */
export function useGain(uid: string | undefined, month: Money | null): Money {
  const [g, setG] = useState<Money>({}), key = month ? JSON.stringify(month) : '';
  useEffect(() => { if (!uid || !key) return; const k = 'teachy-earn-seen-' + uid, d = new Date(), now = {month: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), money: JSON.parse(key) as Money};
    try { const old = localStorage.getItem(k), x = gainSince(old ? JSON.parse(old) : null, now); localStorage.setItem(k, JSON.stringify(now)); if (Object.keys(x).length) setG(x); } catch { /* private mode */ } }, [uid, key]);
  return g;
}
export function Gain({m, fly}: {m: Money; fly: boolean}) {
  return <p className={'gain' + (fly ? ' fly' : '')} role="status"><b>+ <MoneyAmount m={m}/></b> {t('erbij sinds je vorige bezoek')}
    <span className="coins" aria-hidden>{Array.from({length: 14}, (_, i) => <i key={i} style={{'--x': Math.round(Math.cos(i * 2.4) * (50 + i * 7)) + 'px', '--y': -Math.round(40 + (i * 37) % 90) + 'px', '--d': i * 35 + 'ms'} as React.CSSProperties}/>)}</span></p>;
}
/** v164: no amounts on the start page (sharing the screen, or simply not wanted): one choice, remembered on this device. */
const HIDE = 'teachy-money-hide', subs = new Set<() => void>();
const readHide = () => { try { return localStorage.getItem(HIDE) === '1'; } catch { return false; } };
export const setHideMoney = (v: boolean) => { try { localStorage.setItem(HIDE, v ? '1' : '0'); } catch { /* private mode */ } subs.forEach(f => f()); };
export const useHideMoney = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, readHide, () => false);
