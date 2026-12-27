'use client';
// v168 (owner): the figures on the teacher's dashboard (v172: lessons and money apart). Every box is a link to the page with the same lessons or payments.
import {useEffect, useRef, useState, type ReactNode} from 'react';
import Link from 'next/link';
import {ArrowLeftRight, BookOpenCheck, CalendarCheck2, ChevronRight, Clock3, Eye, EyeOff, UsersRound, Wallet} from 'lucide-react';
import {t, locale} from '../lib/i18n';
import {convert, fmtMoney, type Money} from '../lib/billing';
import {guessed, localDay, total, within, type Line} from '../lib/finance';
import {inView, nextView, useMoneyView} from './MoneyAmount';
import {setHideMoney} from './MoneyFx';
import type {Finance} from './useFinance';

/** The ≈ sign, only for a converted or estimated amount; a tap tells why. */
export function Why({text}: {text: string}) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (!open) return; const out = (e: Event) => { if (!(e.target instanceof Node && ref.current?.contains(e.target))) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc); return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); }; }, [open]);
  return <span className="why" ref={ref}><button type="button" aria-expanded={open} aria-label={t('Ongeveer. Waarom?')} title={text} onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o); }}>{'≈'}</button>{open && <span className="why-tip" role="status">{text}</span>}</span>;
}
/** An amount as it is on the whole site (as paid, in euro or in dollar). short = without ",00". */
export function Amount({m, lines, short}: {m?: Money; lines?: Line[]; short?: boolean}) {
  const {fx, to} = useMoneyView(), sum = m || total(lines || []), v = inView(sum, to, fx), est = !!lines && guessed(lines), loc = locale();
  const round = short && Object.values(v.m).every(c => c % 100 === 0), empty = !Object.values(v.m).some(Boolean);
  const why = [v.about && fx ? t('Omgerekend met de koers van {0} (ECB)', fx.date) + '.' : '', est ? t('Geschat met de vaste lesprijs, omdat er geen bedrag is ingevuld.') : ''].filter(Boolean).join(' ');
  return <>{why && <><Why text={why}/> </>}{empty ? fmtMoney({[to || Object.keys(v.m)[0] || 'EUR']: 0}, loc, !!short, true) : fmtMoney(v.m, loc, round)}</>;
}
/** One tap: every amount as paid → in euro → in dollar. */
export function CurrencySwitch() {
  const {to, tip} = useMoneyView();
  return <button type="button" className="cur-switch" title={tip} aria-label={tip} onClick={nextView}><ArrowLeftRight size={14} aria-hidden/> {to === 'EUR' ? '€' : to === 'USD' ? '$' : t('Valuta')}</button>;
}
export const hoursText = (m: number) => t('{0} u {1} min', Math.floor(m / 60), m % 60);
export const monthName = (month: string, year = false) => { const s = new Date(month + '-15T12:00:00').toLocaleDateString(locale(), {month: 'long', ...(year ? {year: 'numeric'} : {})}); return year ? s : s[0].toUpperCase() + s.slice(1); };

function Tile({href, tone, icon, value, label, more, spot}: {href: string; tone: string; icon: ReactNode; value: ReactNode; label: string; more: string; spot: string}) {
  return <div className={'ft ft-' + tone} data-spot={spot}><Link className="f-all" href={href} aria-label={label + ': ' + more}/>
    <span className="ft-top"><i className="ft-ic" aria-hidden>{icon}</i><ChevronRight size={20} aria-hidden/></span><b>{value}</b><span className="ft-label">{label}</span><span className="ft-more">{more}</span></div>;
}
/** The lesson figures (v172: without money; that has its own part further down). */
export function Figures({fin}: {fin: Finance | null}) {
  const a = fin?.activity, wait = '…';
  return <section className="figs" aria-label={t('Cijfers van deze maand')}><div className="ft-row">
    <Tile spot="hours" tone="blue" href="/agenda?toon=gegeven" icon={<Clock3 size={18}/>} value={a ? hoursText(a.minutes) : wait} label={t('Lesuren deze maand')} more={t('Naar de agenda')}/>
    <Tile spot="active" tone="teal" href="/leerlingen?toon=actief" icon={<UsersRound size={18}/>} value={a ? a.active.length : wait} label={t('Actieve leerlingen')} more={t('Naar leerlingen')}/>
    <Tile spot="given" tone="orange" href="/agenda?toon=gegeven" icon={<BookOpenCheck size={18}/>} value={a ? a.given.length : wait} label={t('Gegeven lessen')} more={t('Deze maand')}/>
    <Tile spot="planned" tone="violet" href="/agenda?toon=gepland" icon={<CalendarCheck2 size={18}/>} value={a ? a.planned.length : wait} label={t('Geplande lessen')} more={t('Komende 14 dagen')}/>
  </div></section>;
}
/** v172 (owner): everything about money in one calm part (v176: right under the next lessons). children = the "Verdiend" card. */
export function FinanceOverview({fin, hide, children}: {fin: Finance | null; hide: boolean; children?: ReactNode}) {
  const today = localDay(fin?.now ?? Date.now()), month = today.slice(0, 7), year = today.slice(0, 4), l = fin?.ledger;
  const rec = l ? within(l.received, month) : [], own = rec.filter(x => x.source === 'lingavio'), pre = rec.filter(x => x.source === 'preply');
  const {fx} = useMoneyView(Object.keys(total(rec)).length > 1), size = (x: Line[]) => { const m = total(x); return Math.max(0, (fx ? convert(m, 'EUR', fx.rates) : null) ?? Object.values(m).reduce((p, q) => p + q, 0)); };
  const so = size(own), sp = size(pre), pay = '/betalingen?toon=', open = l?.open || [], openMoney = total(open), wait = '…';
  const eye = hide ? t('Bedragen tonen') : t('Bedragen verbergen'), money = !hide && (!fin || fin.on || l!.received.length > 0);
  return <section className="figs fin-part" aria-labelledby="fin-title">
    <div className="figs-head"><h2 id="fin-title">{t('Financieel overzicht')}</h2>
      <button type="button" className="iconbtn fin-eye" aria-pressed={hide} aria-label={eye} title={eye} onClick={() => setHideMoney(!hide)}>{hide ? <EyeOff size={18}/> : <Eye size={18}/>}</button>{!hide && <><CurrencySwitch/><Link className="textlink" href="/betalingen" data-spot="all">{t('Alle betalingen')} →</Link></>}</div>
    {money && <div className="fm">
      <div className="fm-main" data-spot="received"><Link className="f-all" href={pay + 'ontvangen&periode=' + month} aria-label={t('Ontvangen') + ': ' + monthName(month, true)}/>
        <span className="fm-top"><i className="ft-ic" aria-hidden><Wallet size={18}/></i><span>{t('Ontvangen')} <small>{monthName(month, true)}</small></span><ChevronRight size={20} aria-hidden/></span>
        <b className="fm-big">{l ? <Amount lines={rec}/> : wait}</b>
        {pre.length > 0 && <><span className="fm-bar" aria-hidden>{so > 0 && <i className="own" style={{flexGrow: so}}/>}{sp > 0 && <i className="pre" style={{flexGrow: sp}}/>}</span>
          <span className="fm-src">{([['lingavio', 'Lingavio', own], ['preply', 'Preply', pre]] as const).map(([k, name, x]) => <span key={k}><Link href={pay + 'ontvangen&periode=' + month + '&bron=' + k} aria-label={name + ': ' + t('Ontvangen')}/><i className={k === 'preply' ? 'pre' : 'own'} aria-hidden/><span>{name} <Amount lines={x}/></span></span>)}</span></>}
      </div>
      <div className="fm-strip">{([['given', 'gegeven&periode=' + month, t('Lessen gegeven'), l && within(l.given, month)], ['prepaid', 'vooruitbetaald', t('Vooruitbetaald'), l?.prepaid], ['year', 'ontvangen&periode=' + year, t('Heel {0}', year), l && within(l.received, year)]] as const)
        .map(([k, q, name, x]) => <div key={k} data-spot={k}><Link className="f-all" href={pay + q} aria-label={k === 'year' ? t('Ontvangen in {0}', year) : name}/><span>{name}</span><b>{x ? <Amount lines={x} short/> : wait}</b></div>)}
        {(!fin || fin.on) && <div className={open.length ? 'is-open' : ''} data-spot="open"><Link className="f-all" href={pay + 'openstaand'} aria-label={t('Openstaand') + ': ' + (open.length === 1 ? t('1 betaling bekijken') : t('{0} betalingen bekijken', open.length))}/><span>{t('Openstaand')}{open.length > 0 && ' (' + open.length + ')'}</span>
          <b>{!l ? wait : !open.length ? t('Alles betaald') : Object.values(openMoney).some(Boolean) ? <Amount lines={open} short/> : open.length}</b></div>}</div>
    </div>}
    {children}
  </section>;
}
