'use client';
// v161 (owner: "flashier"): short motion around real money on the teacher's dashboard. Never a made-up amount, no sound,
// and nothing moves with prefers-reduced-motion.
import {useEffect, useRef, useState} from 'react';
import {MoneyAmount, inView, moneyText, useMoneyView} from './MoneyAmount';
import {convert, gainSince, type Money} from '../lib/billing';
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
/** Under "Received": how much came from own lessons and how much from Preply. */
export function MoneySplit({own, preply}: {own: Money; preply: Money}) {
  const {fx, to} = useMoneyView(new Set([...Object.keys(own), ...Object.keys(preply)]).size > 1);
  const size = (m: Money) => (fx ? convert(m, 'EUR', fx.rates) : null) ?? Object.values(m).reduce((a, b) => a + b, 0), a = size(own), b = size(preply);
  const part = (m: Money) => moneyText(inView(m, to, fx));
  return <span className="fig-split"><span className="fs-bar" aria-hidden><i style={{width: Math.round(a / (a + b || 1) * 100) + '%'}}/></span>
    {Object.keys(own).length > 0 && <small><i className="own" aria-hidden/>{'Lingavio'} {part(own)}</small>}<small><i aria-hidden/>{'Preply'} {part(preply)}</small></span>;
}
