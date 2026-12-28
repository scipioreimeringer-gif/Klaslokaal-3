'use client';
// v211: "remind me every day": the learner picks a time and puts it in the calendar of the phone (lib/reminder.ts).
import {useEffect, useState} from 'react';
import {AlarmClock, CalendarPlus} from 'lucide-react';
import {getLang, t} from '../lib/i18n';
import {nativeApp} from '../lib/native';
import {googleLink, okTime} from '../lib/reminder';

const KEY = 'teachy-reminder-time';
export function Reminder() {
  const [open, setOpen] = useState(false), [time, setTime] = useState('19:00');
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (okTime(v)) setTime(v); } catch { /* private mode */ } }, []);
  if (!open) return <button type="button" className="linklike small rem-open" onClick={() => nativeApp() ? window.location.assign('/account') /* v201: the app reminds by itself, see Instellingen */ : setOpen(true)}><AlarmClock size={15} aria-hidden/> {t('Elke dag een herinnering')}</button>;
  const day = new Date().toLocaleDateString('en-CA'), lang = getLang(), ok = okTime(time), keep = () => { try { localStorage.setItem(KEY, time); } catch { /* private mode */ } };
  return <div className="rem"><label>{t('Hoe laat wil je oefenen?')} <input type="time" className="field small" value={time} onChange={e => setTime(e.target.value)}/></label>
    <p className="muted small">{t('Je zet de herinnering in je eigen agenda. Daar kun je hem ook weer weghalen.')}</p>
    {ok && <div className="row wrap"><a className="button small" onClick={keep} href={'/api/practice/reminder?' + new URLSearchParams({time, day, lang})}><CalendarPlus size={15} aria-hidden/> {t('iPhone, Mac of Outlook')}</a>
      <a className="button small secondary" onClick={keep} target="_blank" rel="noopener noreferrer" href={googleLink(time, lang, day)}><CalendarPlus size={15} aria-hidden/> {t('Google Agenda')}</a></div>}</div>;
}
