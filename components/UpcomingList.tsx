'use client';
// v172 (owner): the lessons after the next one, as a vertical list on the teacher's start page. The first three are always
// there; "Toon alle lessen" unfolds the whole planning per day. A row opens to the things you do with that lesson.
// Shows what NextLessonPanel already loaded: no requests of its own.
import {Fragment, useRef, useState} from 'react';
import Link from 'next/link';
import {CalendarClock, CalendarDays, ChevronDown, ChevronUp, ClipboardList, FileText, UserRound, Video} from 'lucide-react';
import {t} from '../lib/i18n';
import {addDays, byDay, clock, countdown, dayKey, fmtDay, minutesOf} from '../lib/lessons';
import {languageName} from '../lib/languages';
import {Avatar} from './Avatar';
import {Flag} from './Flag';

/** links is absent for a Preply lesson: it has no classroom, profile or homework here. */
export type UpRow = {key: string; starts_at: string; ends_at: string; name: string; userId?: string | null; lang: string;
  links?: {classroom: string; profile: string; notes: string; homework: string; manage: string}};
const SHOWN = 3;

export function UpcomingList({rows, tz, now, days}: {rows: UpRow[]; tz: string; now: number; days: number}) {
  const [all, setAll] = useState(false), [open, setOpen] = useState(''), box = useRef<HTMLDivElement>(null);
  const today = dayKey(now, tz), more = rows.length > SHOWN, full = all && more;
  const near = (d: string) => d === today ? t('Vandaag') : d === addDays(today, 1) ? t('Morgen') : '';
  const fold = () => { setAll(false); setOpen('');   // the list was long: stay with it, once it is short again
    requestAnimationFrame(() => { const e = box.current; if (e && e.getBoundingClientRect().top < 70) e.scrollIntoView({block: 'center'}); }); };
  return <div className="up" ref={box}>
    {rows.length > 0 && <><div className="up-head"><h4>{t('DAARNA')}</h4>{full && <button type="button" className="up-btn" onClick={fold}><ChevronUp size={16} aria-hidden/> {t('Alles inklappen')}</button>}</div>
      <ul className="up-list">{[...byDay(full ? rows : rows.slice(0, SHOWN), tz)].map(([d, list]) => <Fragment key={d}>
        {full && <li className="up-day" key={'d' + d}><h5>{near(d) || fmtDay(d)}</h5></li>}
        {list.map(r => <Row key={r.key} r={r} tz={tz} now={now} day={full ? '' : near(d) || fmtDay(d, {weekday: 'short', day: 'numeric', month: 'short'})} open={open === r.key} onToggle={() => setOpen(o => o === r.key ? '' : r.key)}/>)}
      </Fragment>)}</ul></>}
    {full && <p className="up-note">{t('Je lessen van de komende {0} dagen.', days)}</p>}
    <div className="up-foot">{more && <button type="button" className="up-btn" aria-expanded={full} onClick={() => full ? fold() : setAll(true)}>{full ? <ChevronUp size={16} aria-hidden/> : <ChevronDown size={16} aria-hidden/>} {full ? t('Alles inklappen') : t('Toon alle lessen')}</button>}
      <Link className="up-btn" href="/agenda">{t('Volledige agenda')} →</Link></div>
  </div>;
}

function Row({r, tz, now, day, open, onToggle}: {r: UpRow; tz: string; now: number; day: string; open: boolean; onToggle: () => void}) {
  const id = 'up-' + r.key, l = r.links;
  return <li className={'up-item' + (open ? ' open' : '')}>
    <button type="button" className="up-row" aria-expanded={open} aria-controls={id} onClick={onToggle}>
      <Avatar userId={r.userId} name={r.name} size={38}/>
      <span className="up-name">{r.name}</span>
      <span className="up-when">{day && <span className="up-date">{day}</span>}<b>{clock(r.starts_at, tz)}–{clock(r.ends_at, tz)}</b><small>{t('{0} min', minutesOf(r))}</small></span>
      <span className="up-lang">{r.lang && <><Flag code={r.lang} size={16}/> <span>{languageName(r.lang)}</span></>}</span>
      <span className={'up-src ' + (l ? 'own' : 'pre')}>{l ? 'Lingavio' : 'Preply'}</span>
      <ChevronDown size={18} className="up-chev" aria-hidden/>
    </button>
    <div className="up-more" id={id} inert={!open}><div><div className="up-acts">
      <span className="up-count">{countdown(r.starts_at, now)}</span>
      {l ? <><Link className="button small" href={l.classroom}><Video size={15} aria-hidden/> {t('Klaslokaal openen')}</Link>
        <Link className="button small secondary" href={l.profile}><UserRound size={15} aria-hidden/> {t('Leerlingprofiel')}</Link>
        <Link className="button small secondary" href={l.notes}><FileText size={15} aria-hidden/> {t('Laatste lesnotities')}</Link>
        <Link className="button small secondary" href={l.homework}><ClipboardList size={15} aria-hidden/> {t('Huiswerk')}</Link>
        <Link className="button small secondary" href={l.manage}><CalendarClock size={15} aria-hidden/> {t('Verplaatsen of beheren')}</Link></>
        : <><span className="up-pre">{t('Deze les geef je op Preply. Verplaatsen doe je daar.')}</span><Link className="button small secondary" href="/agenda"><CalendarDays size={15} aria-hidden/> {t('Naar de agenda')}</Link></>}
    </div></div></div>
  </li>;
}
