'use client';
// v202: my lessons in Apple Calendar (iPhone, iPad, Mac): a private read-only link that the calendar app fetches itself.
// No Apple password; Lingavio never sees anything of the Apple calendar.
import {useCallback,useEffect,useState} from 'react';
import {CalendarCheck2,CalendarPlus,Check,Copy,Link2,Unplug} from 'lucide-react';
import {siteOrigin} from '../lib/native';
import {supabase} from '../lib/supabase';
import {copySoon} from '../lib/copySoon';
import {useLinkState} from './AgendaFold';
import type {LinkState} from '../lib/agendaLinks';
import {t,locale} from '../lib/i18n';

type Feed={on:boolean;token?:string;names?:boolean;read_at?:string|null};
const isApple=()=>typeof navigator!=='undefined'&&/iPhone|iPad|iPod|Macintosh|Mac OS X/.test(navigator.userAgent);
// webcal: = subscribe (keeps itself up to date); with https: an iPhone would import the lessons once
const link=(token:string)=>`webcal://${new URL(siteOrigin()).host}/api/calendar/feed/${token}.ics`;

export function AppleCalendar({onState}:{onState?:(s:LinkState|null)=>void}){
 const [f,setF]=useState<Feed|null>(null),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[copied,setCopied]=useState(false);
 const load=useCallback(async()=>{const r=await supabase()?.rpc('my_calendar_feed');if(r&&!r.error)setF(r.data as Feed)},[]);
 // back from the calendar app: show whether it fetched the lessons
 useEffect(()=>{void load();const h=()=>{if(document.visibilityState==='visible')void load()};document.addEventListener('visibilitychange',h);return()=>document.removeEventListener('visibilitychange',h)},[load]);
 useLinkState(!f?null:!f.on||!f.token?'off':f.read_at?'on':'todo',onState);
 if(!f)return null;                                                         // database update not run: the agenda works as before
 async function set(on:boolean,names:boolean):Promise<Feed|null>{setBusy(true);setMsg('');const r=await supabase()!.rpc('set_calendar_feed',{p_on:on,p_names:names});setBusy(false);
  if(r.error){setMsg(t('Dat lukte niet. Probeer het opnieuw.'));return null}setF(r.data as Feed);return r.data as Feed}
 const connect=async()=>{const r=await set(true,false);if(!r?.token)return;setOpen(true);if(isApple())window.location.href=link(r.token)};
 const off=async()=>{if(!confirm(t('Apple Agenda ontkoppelen?')+'\n\n'+t('De link stopt meteen. Je lessen in Lingavio blijven staan. Haal daarna in Apple Agenda ook de agenda “Lingavio” weg.')))return;if(await set(false,false)){setOpen(false);setCopied(false)}};
 if(!f.on||!f.token)return <div className="gcal-bar"><span className="gcal-chip off"><CalendarCheck2 size={14} aria-hidden/> {t('Apple Agenda niet verbonden')}</span>
  <button type="button" className="button small secondary" disabled={busy} onClick={()=>void connect()}><Link2 size={14}/> {t('Verbind met Apple Agenda')}</button>{msg&&<small className="danger-text" role="alert">{msg}</small>}</div>;
 const token=f.token,apple=isApple();
 return <div className="gcal-bar"><button type="button" className={'gcal-chip'+(f.read_at?'':' err')} aria-expanded={open} onClick={()=>setOpen(o=>!o)}>
   {f.read_at?<Check size={14} aria-hidden/>:<CalendarPlus size={14} aria-hidden/>} {f.read_at?t('Apple Agenda verbonden'):t('Apple Agenda: nog één stap')}
   {f.read_at&&<span className="gcal-sub">{t('laatst opgehaald: {0}',new Date(f.read_at).toLocaleString(locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</span>}</button>
  {open&&<div className="gcal-pop apple-pop">
   {apple?<><p className="small">{t('Tik op de knop en kies in Apple Agenda “Abonneer”.')}</p><a className="button small" href={link(token)}><CalendarPlus size={14}/> {t('Openen in Apple Agenda')}</a></>
    :<p className="small"><strong>{t('Nog één stap op je iPhone, iPad of Mac')}</strong><br/>{t('Open Lingavio daar, ga naar Agenda en tik op “Apple Agenda”. Of kopieer de link en stuur hem naar jezelf.')}</p>}
   <button type="button" className="button small secondary" onClick={()=>void copySoon(Promise.resolve(link(token))).then(ok=>{setCopied(ok);if(!ok)setMsg(t('Kopiëren lukte niet.'))})}>{copied?<Check size={14}/>:<Copy size={14}/>} {copied?t('Link gekopieerd'):t('Link kopiëren')}</button>
   <small className="muted">{t('Deze link is privé: wie hem heeft, ziet je lestijden. Deel hem met niemand.')}</small>
   <label className="row small"><input type="checkbox" checked={!!f.names} disabled={busy} onChange={e=>{const now=f,names=e.target.checked;setF({...f,names});void set(true,names).then(r=>{if(!r)setF(now)})}}/> <span>{t('Toon ook namen en de link naar het klaslokaal')}<br/><small className="muted">{t('Uit: je ziet alleen de tijd en de taal van de les.')}</small></span></label>
   <small className="muted">{t('Apple haalt wijzigingen zelf op. Een nieuwe of verzette les kan daardoor later verschijnen. In Lingavio klopt je agenda altijd.')}</small>
   <button type="button" className="linklike danger-text" disabled={busy} onClick={()=>void off()}><Unplug size={13}/> {t('Ontkoppelen')}</button>
  </div>}{msg&&<small className="danger-text" role="alert">{msg}</small>}</div>;
}
