'use client';
// v168: the pages behind the figures: the filter is visible, one tap clears it, and the list adds up to the figure on the dashboard.
import {useState, type ReactNode} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {CalendarDays, Check, ChevronRight, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale} from '../lib/i18n';
import {lessonsLeft, localDay, total, within, type Line, type Source} from '../lib/finance';
import type {Item} from '../lib/activity';
import {Amount, CurrencySwitch, hoursText, monthName} from './Figures';
import {useFinance, type Finance} from './useFinance';

const day = (d: string, year = false) => new Date(d + 'T12:00:00').toLocaleDateString(locale(), {weekday: 'short', day: 'numeric', month: 'short', ...(year ? {year: 'numeric'} : {})});
const brand = (s: Source) => s === 'preply' ? 'Preply' : 'Lingavio';
export function FilterBar({parts, clear}: {parts: string[]; clear: string}) {
  const router = useRouter();
  return <div className="filter-bar"><span>{t('Filter')}:</span><button type="button" className="filter-chip" onClick={() => router.replace(clear)} aria-label={t('Filter wissen') + ': ' + parts.join(', ')}><b>{parts.join(' · ')}</b> <X size={16} aria-hidden/></button></div>;
}
const Total = ({label, value, sub}: {label: string; value: ReactNode; sub: string}) => <div className="fl-total"><span>{label}</span><b>{value}</b><small>{sub}</small></div>;

/* ---------------- Betalingen ---------------- */
export type MoneyView = 'ontvangen' | 'gegeven' | 'vooruitbetaald' | 'openstaand';
export const moneyView = (v: string | null): MoneyView | null => v === 'ontvangen' || v === 'gegeven' || v === 'vooruitbetaald' || v === 'openstaand' ? v : null;
function what(l: Line): string {
  const min = l.minutes ? ' · ' + t('{0} min', l.minutes) : '';
  if (l.kind === 'refund') return t('Terugbetaling');
  if (l.left != null) return l.kind === 'package' ? t('nog {0} van {1} lessen over', l.left.toLocaleString(locale(), {maximumFractionDigits: 1}), l.of || 0) : t('Vooruitbetaalde les') + min;
  if (l.kind === 'package') return t('Pakket van {0} lessen', l.of || 0);
  if (l.kind === 'payment') return !l.of || l.of === 1 ? t('Betaling') : t('Betaling voor {0} lessen', l.of);
  return (l.trial ? t('Proefles') : t('Les')) + min;
}
export function MoneyList({fin, view, period, source, reload}: {fin: Finance; view: MoneyView; period: string | null; source: string | null; reload: () => Promise<void>}) {
  const [msg, setMsg] = useState(''), per = period && /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(period) ? period : localDay(fin.now).slice(0, 7), src: Source | '' = source === 'preply' || source === 'lingavio' ? source : '';
  const l = fin.ledger, timed = view === 'ontvangen' || view === 'gegeven', lines = view === 'ontvangen' ? within(l.received, per, src) : view === 'gegeven' ? within(l.given, per, src) : view === 'vooruitbetaald' ? l.prepaid : l.open;
  const label = {ontvangen: t('Ontvangen'), gegeven: t('Lessen gegeven'), vooruitbetaald: t('Vooruitbetaald'), openstaand: t('Openstaand')}[view], when = per.length === 4 ? t('Heel {0}', per) : monthName(per, true);
  const none = lines.filter(x => !Object.keys(x.money).length && !x.trial).length;
  async function paid(id: string) { const {error} = await supabase()!.rpc('set_payment', {p_lesson: id, p_status: 'paid'}); setMsg(error ? error.message : ''); await reload(); }
  return <>
    <FilterBar clear="/betalingen" parts={[view === 'ontvangen' ? t('Betaald') : view === 'vooruitbetaald' ? t('Pakketten met resterende lessen') : label, ...(timed ? [when] : []), ...(src ? [brand(src)] : [])]}/>
    <section className="card fl">
      <div className="fl-head"><Total label={label} value={<Amount lines={lines}/>} sub={view === 'vooruitbetaald' ? t('{0} lessen', lessonsLeft(lines).toLocaleString(locale())) : lines.length === 1 ? t('1 regel') : t('{0} regels', lines.length)}/><CurrencySwitch/></div>
      {msg && <p className="notice small" role="alert">{msg}</p>}
      {none > 0 && <p className="muted small">{t('{0} zonder prijs: telt niet mee in het bedrag.', none)}</p>}
      {lines.length ? <ul className="fl-list">{lines.map(x => <li key={x.key}>
        <span className="fl-day">{day(x.day, per.length === 4 || !timed)}</span><span className="fl-who"><b>{x.name || t('Leerling')}</b><small>{what(x)}{x.source === 'preply' ? ' · Preply' : ''}{x.note ? ' · ' + x.note : ''}</small></span>
        <b className="fl-sum">{x.trial ? t('Proefles') : Object.keys(x.money).length ? <Amount lines={[x]}/> : t('Geen prijs')}</b>
        {view === 'openstaand' && x.lesson && <button type="button" className="button small secondary" onClick={() => void paid(x.lesson!)}><Check size={14}/> {t('Betaald')}</button>}
        {x.lesson && <Link className="iconbtn" href={'/agenda?les=' + encodeURIComponent(x.lesson)} aria-label={t('Lesdetails openen')} title={t('Lesdetails openen')}><ChevronRight size={18}/></Link>}</li>)}</ul>
        : <p className="muted">{view === 'openstaand' ? t('Alles betaald') : t('Niets gevonden in deze periode.')}</p>}
    </section></>;
}

/* ---------------- Agenda ---------------- */
function Lessons({items}: {items: Item[]}) {
  return <ul className="fl-list">{items.map(i => <li key={i.key}><span className="fl-day">{day(localDay(i.starts_at))}<small>{new Date(i.starts_at).toLocaleTimeString(locale(), {hour: '2-digit', minute: '2-digit'})}</small></span>
    <span className="fl-who"><b>{i.name || t('Leerling')}</b><small>{brand(i.source)}</small></span><b className="fl-sum">{t('{0} min', Math.round(i.minutes))}</b>
    {i.lesson && <Link className="iconbtn" href={'/agenda?les=' + encodeURIComponent(i.lesson)} aria-label={t('Lesdetails openen')} title={t('Lesdetails openen')}><ChevronRight size={18}/></Link>}</li>)}</ul>;
}
export function AgendaList({view}: {view: 'gegeven' | 'gepland'}) {
  const {fin} = useFinance(), a = fin?.activity, given = view === 'gegeven', items = given ? a?.given : a?.planned;
  return <><div className="page-head"><div><p className="eyebrow-dark">{t('MIJN AGENDA')}</p><h1>{t('Agenda')}</h1></div></div>
    <FilterBar clear="/agenda" parts={given ? [t('Gegeven lessen'), monthName(localDay(Date.now()).slice(0, 7), true)] : [t('Geplande lessen'), t('Komende 14 dagen')]}/>
    {!items ? <div className="loader small"/> : <section className="card fl"><Total label={given ? t('Lesuren deze maand') : t('Geplande lessen')} value={given ? hoursText(a!.minutes) : items.length} sub={items.length === 1 ? t('1 les') : t('{0} lessen', items.length)}/>
      {items.length ? <Lessons items={items}/> : <p className="muted"><CalendarDays size={16} aria-hidden/> {t('Geen lessen in deze periode.')}</p>}</section>}</>;
}

/* ---------------- Leerlingen ---------------- */
export function ActiveStudents() {
  const {fin} = useFinance(), list = fin && [...fin.activity.active].sort((a, b) => a.name.localeCompare(b.name));
  return <><div className="page-head"><div><h1>{t('Mijn leerlingen')}</h1></div></div>
    <FilterBar clear="/leerlingen" parts={[t('Actief in de laatste 30 dagen')]}/>
    {!list ? <div className="loader small"/> : <section className="card fl"><Total label={t('Actieve leerlingen')} value={list.length} sub={t('Met een les in de laatste 30 dagen')}/>
      <ul className="fl-list">{list.map(s => <li key={s.student}><span className="fl-who"><b>{s.name || t('Leerling')}</b><small>{brand(s.source)} · {t('laatste les {0}', day(localDay(s.last)))}</small></span><b className="fl-sum">{s.lessons === 1 ? t('1 les') : t('{0} lessen', s.lessons)}</b>
        {s.source === 'lingavio' && <Link className="iconbtn" href={'/leerlingen?student=' + encodeURIComponent(s.student)} aria-label={t('Leerlingprofiel openen')} title={t('Leerlingprofiel openen')}><ChevronRight size={18}/></Link>}</li>)}</ul></section>}</>;
}
