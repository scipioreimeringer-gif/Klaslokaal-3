'use client';
// v128 (owner): in the agenda — what you have earned and what is still to come, per week and for the whole month.
import {MoneyAmount} from './MoneyAmount';
import {t} from '../lib/i18n';
import type {Money} from '../lib/billing';

export type Period = {earned: Money; planned: Money};
const has = (m: Money) => Object.values(m).some(Boolean);
export const worth = (p: Period) => has(p.earned) || has(p.planned);

function Figures({p}: {p: Period}) {
  return <>{has(p.earned) && <span className="pm-fig earned"><small>{t('Verdiend')}</small> <MoneyAmount m={p.earned}/></span>}
    {has(p.planned) && <span className="pm-fig"><small>{t('Nog te verdienen')}</small> <MoneyAmount m={p.planned}/></span>}</>;
}
/** Above the agenda: one card per period. */
export function PeriodCards({list}: {list: {label: string; p: Period}[]}) {
  const l = list.filter(x => worth(x.p));
  return l.length ? <div className="period-money">{l.map(x => <section key={x.label} aria-label={x.label}><b className="pm-label">{x.label}</b><Figures p={x.p}/></section>)}</div> : null;
}
/** In the month view: one line under every week. */
export function WeekLine({label, p}: {label: string; p: Period}) {
  return worth(p) ? <div className="agenda-weeksum"><b className="pm-label">{label}</b><Figures p={p}/></div> : null;
}
