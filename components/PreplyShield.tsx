'use client';
// v132: the separate Preply account (teacher). Two Google accounts that never see each other's appointments: Lingavio reads
// only busy times here and puts only "Busy" blocks in its own calendar. The browser never sees a token.
import {useCallback,useEffect,useRef,useState} from 'react';
import {AlertTriangle,Check,Link2,Loader2,RefreshCw,ShieldCheck,Unplug} from 'lucide-react';
import {calendarApi} from './GoogleCalendar';
import {useLinkState} from './AgendaFold';
import type {LinkState} from '../lib/agendaLinks';
import {t,locale} from '../lib/i18n';

type Shield={configured:boolean;migration:boolean;connected:boolean;email?:string|null;names?:boolean;calendars?:{id:string;name:string}[];status?:'ok'|'revoked';last_error?:string|null;leak?:boolean;read_at?:string|null;pushed_at?:string|null};
const say=(e:unknown)=>e instanceof Error?e.message:String(e);
const when=(iso?:string|null)=>iso?new Date(iso).toLocaleString(locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):t('nog niet');

export function PreplyShield({onSynced,onState}:{onSynced:()=>void;onState?:(s:LinkState|null)=>void}){
 const [st,setSt]=useState<Shield|null>(null),[busy,setBusy]=useState(''),[msg,setMsg]=useState(''),[open,setOpen]=useState(false),[names,setNames]=useState(false),[cals,setCals]=useState<{id:string;name:string}[]|null>(null);
 const [left,setLeft]=useState(false);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const load=useCallback(async()=>{try{setSt(await calendarApi<Shield>('preply/status'))}catch(e){setMsg(say(e))}},[]);
 const act=useCallback(async(name:string,f:()=>Promise<unknown>)=>{setBusy(name);setMsg('');try{await f();onSynced()}catch(e){setMsg(say(e))}setBusy('');await load()},[load,onSynced]);
 const on=!!st?.connected&&st.status!=='revoked';
 useEffect(()=>{void load();const q=new URLSearchParams(window.location.search);if(q.get('google')==='preply'){setOpen(true);setLeft(q.get('rest')==='1')}},[load]);
 // every time the agenda opens, and after every change in the agenda
 useEffect(()=>{if(!on)return;const run=()=>void act('sync',()=>calendarApi('preply/sync',{}));run();
  const h=()=>{if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(run,800)};
  window.addEventListener('teachy-gcal-sync',h);return()=>{window.removeEventListener('teachy-gcal-sync',h);if(timer.current)clearTimeout(timer.current)}},[on,act]);
 useEffect(()=>{if(open&&on&&!cals)void calendarApi<{calendars:{id:string;name:string}[]}>('preply/calendars').then(r=>setCals(r.calendars),e=>setMsg(say(e)))},[open,on,cals]);
 useLinkState(!st?.migration||(!st.configured&&!st.connected)?null:!st.connected?'off':st.status==='revoked'||st.last_error||st.leak||left||msg?'problem':'on',onState);
 if(!st?.migration||(!st.configured&&!st.connected))return null;               // database update not run: the agenda works as before
 const connect=()=>{if(!st.connected&&!confirm(t('Kies zo bij Google het account dat aan Preply gekoppeld is. Is dat nu je gewone Google-koppeling in Lingavio? Dan haalt Lingavio daar eerst de eigen afspraken met namen weg. Je lessen in Lingavio blijven staan.')))return;
  setBusy('connect');setMsg('');void calendarApi<{url:string}>('preply/connect',{names:st.connected?!!st.names:names}).then(r=>{window.location.href=r.url},e=>{setMsg(say(e));setBusy('')})};
 const off=()=>{if(!confirm(t('Preply-account ontkoppelen?')+'\n\n'+t('De agenda “Busy” met alle blokken verdwijnt uit dit Google-account. Preply ziet je Lingavio-lessen dan niet meer als bezet.')))return;
  void act('off',async()=>{const r=await calendarApi<{incomplete?:boolean}>('preply/disconnect',{});setCals(null);setOpen(false);if(r.incomplete)alert(t('De agenda “Busy” kon niet worden verwijderd. Verwijder hem zelf in Google Agenda.'))})};
 const pick=(id:string,v:boolean)=>void act('read',()=>calendarApi('preply/read',{ids:v?[...(st.calendars||[]).map(c=>c.id),id]:(st.calendars||[]).map(c=>c.id).filter(x=>x!==id)}));
 if(!st.connected)return <div className="gcal-bar"><span className="gcal-chip off"><ShieldCheck size={14} aria-hidden/> {t('Preply-account niet gekoppeld')}</span>
  <button type="button" className="button small secondary" disabled={!!busy} onClick={connect}>{busy==='connect'?<Loader2 size={14} className="spin"/>:<Link2 size={14}/>} {t('Preply-account koppelen')}</button>
  <small className="muted gcal-what">{t('Lingavio leest hier alleen wanneer je bezet bent en zet er alleen anonieme blokken “Busy” in: geen namen, prijzen of links.')}</small>
  <label className="row small gcal-what"><input type="checkbox" checked={names} onChange={e=>setNames(e.target.checked)}/> <span>{t('Ook de titels van Preply-lessen lezen, voor mijn verdiensten per leerling (alleen ik zie ze)')}</span></label>
  {msg&&<small className="danger-text" role="alert">{msg}</small>}</div>;
 const err=st.status==='revoked'||!!st.last_error||!!st.leak;
 return <div className={'gcal-bar'+(err?' has-error':'')}>
  <button type="button" className={'gcal-chip'+(err?' err':'')} aria-expanded={open} onClick={()=>setOpen(o=>!o)}>
   {busy==='sync'?<Loader2 size={14} className="spin" aria-hidden/>:err?<AlertTriangle size={14} aria-hidden/>:<Check size={14} aria-hidden/>} {st.status==='revoked'?t('Preply-account: opnieuw verbinden'):err?t('Preply-account: let op'):t('Preply-account gekoppeld')}
   <span className="gcal-sub">{st.email?st.email+' · ':''}{busy==='sync'?t('synchroniseren…'):when(st.read_at)}</span></button>
  {err&&<span className="gcal-err" role="alert">{t(st.last_error||'Synchroniseer opnieuw.')} {st.status==='revoked'?<button type="button" className="linklike" onClick={connect}>{t('Opnieuw verbinden')}</button>
   :<button type="button" className="linklike" disabled={!!busy} onClick={()=>void act('sync',()=>calendarApi('preply/sync',{}))}><RefreshCw size={13}/> {t('Opnieuw synchroniseren')}</button>}</span>}
  {left&&<small className="danger-text gcal-what" role="alert">{t('Let op: niet alle oude Lingavio-afspraken konden uit dit account worden verwijderd. Kijk in Google Agenda of er nog afspraken met namen staan en verwijder ze daar.')}</small>}
  {open&&<div className="gcal-pop">
   <p className="small"><strong>{t('Nog één stap in Preply')}</strong><br/><span className="muted">{t('Kies in de agenda-instellingen van Preply bij dit Google-account ook de agenda “Busy”. Dan blokkeert Preply die tijden.')}</span></p>
   <p className="muted small">{t('Preply-tijden gelezen: {0}',when(st.read_at))}<br/>{t('Blokken bijgewerkt: {0}',when(st.pushed_at))}</p>
   {on&&<fieldset className="gcal-cals"><legend className="label">{t('Agenda’s met je Preply-lessen')}</legend>
    {cals?cals.map(c=>{const v=!!st.calendars?.some(x=>x.id===c.id);return <label key={c.id} className="row small"><input type="checkbox" checked={v} disabled={!!busy||(v&&st.calendars?.length===1)} onChange={e=>pick(c.id,e.target.checked)}/> <span>{c.name}</span></label>}):<div className="loader small"/>}</fieldset>}
   <small className="muted">{st.names?t('Titels van Preply-lessen worden gelezen. Alleen jij ziet ze; ze gaan naar geen enkele andere agenda.'):t('Titels worden niet gelezen. Daarom staat er in Lingavio alleen “Preply”, zonder naam en verdiensten.')}</small>
   <div className="row"><button type="button" className="button small secondary" disabled={!!busy||!on} onClick={()=>void act('sync',()=>calendarApi('preply/sync',{}))}><RefreshCw size={14}/> {t('Nu synchroniseren')}</button>
    <button type="button" className="button small secondary danger-text" disabled={!!busy} onClick={off}><Unplug size={14}/> {t('Ontkoppelen')}</button></div>
  </div>}
  {msg&&msg!==t(st.last_error||'')&&<small className="danger-text" role="alert">{msg}</small>}
 </div>
}
