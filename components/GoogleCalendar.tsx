'use client';
// v45: Google Calendar in the agenda (teacher): connect with a separate consent, choose the calendar, a small sync
// indicator, an understandable error with "Opnieuw synchroniseren", optional guest invitations and disconnect.
// The browser never sees a Google token: everything goes through /api/calendar/* with the teacher's own session.
import {useCallback,useEffect,useRef,useState} from 'react';
import {CalendarCheck2,RefreshCw,AlertTriangle,Unplug,Check,Loader2,Link2,Eraser} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {t,locale} from '../lib/i18n';
import {Select} from './Select';
import {useLinkState} from './AgendaFold';
import type {LinkState} from '../lib/agendaLinks';

type Status={configured:boolean;migration?:boolean;connected:boolean;email?:string|null;calendar_id?:string|null;calendar_name?:string|null;invite_students?:boolean;status?:'ok'|'error'|'revoked';last_error?:string|null;last_synced_at?:string|null;push?:boolean;pending?:number;failed?:number;
 // v57 (absent before v57.sql: then the old behaviour — lessons I give, no extra consent step)
 sync_teaching?:boolean;sync_learning?:boolean;sync_personal?:boolean;confirmed?:boolean;is_teacher?:boolean;
 // v119 (absent before v119.sql): only "Bezet" goes to Google — no names, links or descriptions
 busy_only?:boolean;
 // v124 (null before v124.sql): the calendar from which Preply lessons are read
 import?:{calendar_id:string|null;calendar_name:string|null;at:string|null;error:string|null}|null;
 // v132: is there a separate Preply account, and which calendars of THIS account block lesson time (null before v132.sql)
 shield?:boolean;busy?:{calendars:{id:string;name:string;titles?:boolean}[]|null;at:string|null;error:string|null}|null};
type Types={teaching:boolean;learning:boolean;personal:boolean;busy?:boolean;block?:boolean};
/** v57: a calendar that belongs to another platform (e.g. "Preply Schedule") should not receive private lessons. */
export const looksForeign=(name:string|null|undefined)=>/preply|italki|verbling|cambly|amazing\s*talker/i.test(name||'');
export function typesText(s:Pick<Status,'sync_teaching'|'sync_learning'|'sync_personal'|'is_teacher'>){
 return [s.is_teacher!==false&&s.sync_teaching!==false?t('lessen die ik geef'):'',s.sync_learning?t('lessen die ik volg'):'',s.sync_personal?t('persoonlijke afspraken'):''].filter(Boolean).join(', ')||t('niets')}
function TypesPicker({st,busy,onSave,first}:{st:Status;busy:boolean;onSave:(x:Types)=>void;first:boolean}){
 const teacher=st.is_teacher!==false;
 const canBusy=st.busy_only!==undefined; // v119: privacy-friendly default for a new connection
 const [v,setV]=useState<Types>(()=>first?{teaching:teacher,learning:true,personal:false,...(canBusy?{busy:!st.shield}:{}),...(st.busy&&teacher?{block:true}:{})}:{teaching:teacher&&st.sync_teaching!==false,learning:!!st.sync_learning,personal:!!st.sync_personal,...(canBusy?{busy:!!st.busy_only}:{})});
 const foreign=looksForeign(st.calendar_name);const [ok,setOk]=useState(!foreign);
 return <div className="gcal-types">
  <p className="small"><strong>{first?t('Wat wil je naar Google Agenda sturen?'):t('Wat wordt gesynchroniseerd')}</strong><br/><span className="muted">{t('Account: {0} · Doelagenda: {1}',st.email||'Google',st.calendar_name||'—')}</span></p>
  {teacher&&<label className="row small"><input type="checkbox" checked={v.teaching} onChange={e=>setV({...v,teaching:e.target.checked})}/> {t('Lessen die ik geef')}</label>}
  <label className="row small"><input type="checkbox" checked={v.learning} onChange={e=>setV({...v,learning:e.target.checked})}/> {t('Lessen die ik volg')}</label>
  <label className="row small"><input type="checkbox" checked={v.personal} onChange={e=>setV({...v,personal:e.target.checked})}/> {t('Persoonlijke afspraken')}</label>
  {canBusy&&<label className="row small gcal-busy"><input type="checkbox" checked={!!v.busy} onChange={e=>setV({...v,busy:e.target.checked})}/> <span><strong>{t('Alleen als “Bezet” (zonder namen)')}</strong><br/><span className="muted">{t('Google en andere platforms die deze agenda lezen (zoals Preply) zien alleen “Bezet”: geen namen, beschrijvingen of links.')}</span></span></label>}
  {first&&v.block!==undefined&&<label className="row small"><input type="checkbox" checked={v.block} onChange={e=>setV({...v,block:e.target.checked})}/> <span>{t('Andere afspraken in dit account blokkeren ook mijn lestijd (alleen begin en eind)')}</span></label>}
  {foreign&&<p className="notice small" role="alert"><AlertTriangle size={14}/> {t('“{0}” lijkt de agenda van een ander lesplatform. Lessen en afspraken uit Lingavio komen daar dan ook in te staan. Kies liever je eigen agenda.',st.calendar_name||'')}
   <label className="row small"><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/> {t('Ik weet het zeker: gebruik deze agenda')}</label></p>}
  <button type="button" className="button small" disabled={busy||!ok} onClick={()=>onSave(v)}>{first?t('Toestemming geven en synchroniseren'):t('Keuze opslaan')}</button>
  {first&&<small className="muted">{t('Er wordt niets naar Google gestuurd voordat je hier toestemming geeft.')}</small>}
 </div>
}
type Cal={id:string;name:string;primary:boolean;owner?:boolean};

export async function calendarApi<T>(action:string,body?:unknown):Promise<T>{
 const r=await authFetch(supabase()!,'/api/calendar/'+action,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(t((j as {error?:string}).error||'')||t('Fout {0}',r.status));return j as T;
}
/** Ask the panel to send local changes now (after planning, moving or cancelling a lesson). */
export function requestCalendarSync(){if(typeof window!=='undefined')window.dispatchEvent(new Event('teachy-gcal-sync'))}

export function GoogleCalendarPanel({onSynced,onState}:{onSynced:()=>void;onState?:(s:LinkState|null)=>void}){
 const [st,setSt]=useState<Status|null>(null);const [done,setDone]=useState(false);const [busy,setBusy]=useState<''|'sync'|'connect'|'cal'|'off'|'clean'>('');const [cleanMsg,setCleanMsg]=useState('');const [msg,setMsg]=useState('');const [cals,setCals]=useState<Cal[]|null>(null);const [readable,setReadable]=useState<{id:string;name:string}[]>([]);const [open,setOpen]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 // v123: a failed check is NOT "not connected": the last known status stays and the panel says so
 const [unknown,setUnknown]=useState(false);const [offMsg,setOffMsg]=useState('');
 const load=useCallback(async()=>{try{const s=await calendarApi<Status&{cleared?:number}>('status');setSt(s);setUnknown(false);if(s.cleared)onSynced()}catch{setUnknown(true)}},[onSynced]);
 const sync=useCallback(async(retry=false)=>{setBusy('sync');setMsg('');try{const r=await calendarApi<{applied?:number;conflicts?:number;needsCalendar?:boolean;imported?:number}>('sync',{retry});if((r.applied||0)>0||(r.conflicts||0)>0||r.imported!==undefined)onSynced()}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()},[load,onSynced]);
 // recovery: every time the agenda opens, missed Google notifications are caught up (incremental sync)
 useEffect(()=>{void (async()=>{await load()})()},[load]);
 useEffect(()=>{if(st?.connected&&st.calendar_id&&st.confirmed!==false&&st.status!=='revoked'&&!busy)void sync();// eslint-disable-next-line react-hooks/exhaustive-deps
 },[st?.connected,st?.calendar_id,st?.confirmed]);
 // v52: only a working connection syncs (after disconnecting or with withdrawn access nothing is sent to Google)
 // v57: and only after the explicit choice of what is synchronised
 const stRef=useRef(st);stRef.current=st;
 useEffect(()=>{const h=()=>{const s=stRef.current;if(!s?.connected||!s.calendar_id||s.confirmed===false||s.status==='revoked')return;if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void sync(),800)};window.addEventListener('teachy-gcal-sync',h);return()=>window.removeEventListener('teachy-gcal-sync',h)},[sync]);
 useEffect(()=>{if(typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('google')==='kies')setOpen(true)},[]);
 useEffect(()=>{if(open&&st?.connected&&!cals)void calendarApi<{calendars:Cal[];readable?:{id:string;name:string}[]}>('calendars').then(r=>{setCals(r.calendars);setReadable(r.readable||[])},e=>setMsg(e instanceof Error?e.message:String(e)))},[open,st?.connected,cals]);
 useLinkState(!st?unknown?'problem':null:st.migration===false?null:!st.connected?'off':st.status==='revoked'||st.last_error||(st.failed||0)>0||st.import?.error||st.busy?.error||unknown||msg?'problem':!st.calendar_id||st.confirmed===false?'todo':'on',onState);
 if(!st)return unknown?<div className="gcal-bar"><span className="gcal-chip err"><AlertTriangle size={14} aria-hidden/> {t('De status van Google Calendar kon niet worden opgehaald.')}</span><button type="button" className="button small secondary" onClick={()=>void load()}><RefreshCw size={14}/> {t('Opnieuw proberen')}</button></div>:null;
 if(st.migration===false)return null;                                    // database update not run: the agenda works as before
 async function connect(){setBusy('connect');setMsg('');try{const r=await calendarApi<{url:string}>('connect',{});window.location.href=r.url}catch(e){setMsg(e instanceof Error?e.message:String(e));setBusy('')}}
 async function saveTypes(x:Types){setBusy('cal');setMsg('');try{await calendarApi('types',x);onSynced()}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()}
 async function choose(id:string){const c=cals?.find(x=>x.id===id);if(looksForeign(c?.name)&&!confirm(t('“{0}” lijkt de agenda van een ander lesplatform. Weet je zeker dat je je Lingavio-afspraken daarin wilt zetten?',c?.name||'')))return;setBusy('cal');setMsg('');try{await calendarApi('calendar',{id,name:c?.name||''});onSynced()}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()}
 // v119: old Lingavio events (e.g. with learner names from an earlier connection) in the account's OTHER calendars
 async function cleanup(){if(!confirm(t('Oude Lingavio-afspraken worden uit Google ({0}) verwijderd: alles in je andere agenda’s, en in “{1}” wat niet meer bij een les of afspraak hoort (bijvoorbeeld geannuleerd). Je lessen in Lingavio en afspraken die niet van Lingavio zijn (zoals Preply-lessen) blijven staan.',st?.email||'Google',st?.calendar_name||'—')))return;
  setBusy('clean');setMsg('');setCleanMsg('');try{const r=await calendarApi<{removed:number;failed:number;left?:number}>('cleanup',{});setCleanMsg(t('{0} oude afspraak/afspraken verwijderd.',r.removed)+(r.failed?' '+t('{0} konden niet worden verwijderd.',r.failed):'')+(r.left?' '+t('Nog {0} te gaan: klik nog een keer.',r.left):''))}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()}
 // v124: Preply lessons into the Lingavio agenda (the chosen calendar is only read)
 async function importFrom(id:string){setBusy('cal');setMsg('');try{const r=await calendarApi<{importError?:string}>('import',{id});if(r.importError)setMsg(r.importError);onSynced()}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()}
 // v132: which calendars of this (business) account block lesson time
 async function busyFrom(id:string,on:boolean,titles?:boolean){const now=(st?.busy?.calendars||[]).map(c=>c.id);setBusy('cal');setMsg('');try{await calendarApi('busy-from',{ids:!id?now:on?[...now,id]:now.filter(x=>x!==id),titles});onSynced()}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()}
 async function invite(on:boolean){setBusy('sync');try{await calendarApi('settings',{invite:on})}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()}
 // v52: always possible, also when Google already withdrew the access; removes the stored token, account, calendar
 // choice, sync state, push channel and lesson↔event links — never lessons, students or appointments
 async function disconnect(){if(!confirm(t('Google Calendar ontkoppelen?')+(st?.email?'\n'+t('Account: {0}',st.email):'')+'\n\n'+t('Lingavio vergeet dit Google-account: de opgeslagen toegang, de gekozen agenda en de synchronisatie worden verwijderd. Lessen, leerlingen en afspraken in Lingavio blijven bestaan.')))return;
  // v123: a separate question, because Lingavio can no longer reach those events afterwards
  const remove=st?.status!=='revoked'&&confirm(t('Ook de afspraken die Lingavio in Google heeft gezet verwijderen?')+'\n\n'+t('OK = verwijderen uit Google. Annuleren = in Google laten staan (ze worden niet meer bijgewerkt). Je lessen in Lingavio blijven in beide gevallen bestaan.'));
  setBusy('off');setMsg('');setOffMsg('');try{const r=await calendarApi<{removed?:number;incomplete?:boolean}>('disconnect',{remove});setCals(null);setOpen(false);setMsg('');setDone(true);onSynced(); // v125: the Preply lessons are gone from the agenda right away
   setOffMsg(!remove?'':r.incomplete?t('Niet alle afspraken konden uit Google worden verwijderd. Verbind opnieuw en klik op “Oude Lingavio-afspraken opruimen”.'):t('{0} oude afspraak/afspraken verwijderd.',r.removed||0))}catch(e){setMsg(e instanceof Error?e.message:String(e))}setBusy('');await load()}
 const err=st.status==='revoked'||!!st.last_error||(st.failed||0)>0;
 if(!st.connected)return <div className="gcal-bar"><span className="gcal-chip off"><CalendarCheck2 size={14} aria-hidden/> {t('Google Calendar niet verbonden')}</span>
  {done&&<small className="muted" role="status">{t('Ontkoppeld. Je kunt nu een ander Google-account verbinden.')}{offMsg?' '+offMsg:''}</small>}
  {st.configured?<button type="button" className="button small secondary" disabled={!!busy} onClick={()=>void connect()} title={t('Google laat je kiezen met welk account je verbindt')}>{busy==='connect'?<Loader2 size={14} className="spin"/>:<Link2 size={14}/>} {t('Google Calendar verbinden')}</button>
   :<small className="muted">{t('Nog niet ingesteld door de beheerder.')}</small>}{msg&&<small className="danger-text" role="alert">{msg}</small>}</div>;
 return <div className={'gcal-bar'+(err?' has-error':'')}>
  <button type="button" className={'gcal-chip'+(err?' err':'')} aria-expanded={open} onClick={()=>setOpen(o=>!o)} title={st.email||''}>
   {busy==='sync'?<Loader2 size={14} className="spin" aria-hidden/>:err?<AlertTriangle size={14} aria-hidden/>:<Check size={14} aria-hidden/>}
   {st.status==='revoked'?t('Google Calendar: opnieuw verbinden'):err?t('Google Calendar: synchronisatieprobleem'):t('Google Calendar verbonden')}
   <span className="gcal-sub">{st.email?st.email+' · ':''}{busy==='sync'?t('synchroniseren…'):st.calendar_name?st.calendar_name+(st.last_synced_at?' · '+new Date(st.last_synced_at).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'}):''):t('kies een agenda')}</span>
  </button>
  {err&&<span className="gcal-err" role="alert">{st.status==='revoked'?t('Google heeft de toegang ingetrokken of de verbinding is verlopen.'):st.last_error||t('Niet alle lessen konden worden gesynchroniseerd.')}
   {st.status==='revoked'?<button type="button" className="linklike" onClick={()=>void connect()}>{t('Opnieuw verbinden')}</button>:<button type="button" className="linklike" disabled={!!busy} onClick={()=>void sync(true)}><RefreshCw size={13}/> {t('Opnieuw synchroniseren')}</button>}</span>}
  {open&&<div className="gcal-pop">
   <p className="muted small">{t('Verbonden als {0}',st.email||'Google')}{st.push?' · '+t('wijzigingen in Google komen automatisch binnen'):' · '+t('wijzigingen in Google komen binnen bij openen of synchroniseren')}</p>
   <label className="stack"><span className="label">{t('Agenda voor je lessen')}</span>
    {cals?<Select label={t('Agenda voor je lessen')} value={st.calendar_id||null} placeholder={t('Kies een agenda')} onChange={v=>void choose(String(v))} options={cals.filter(c=>c.id!==st.import?.calendar_id).map(c=>({value:c.id,label:c.name+(c.primary?' · '+t('hoofdagenda'):'')}))} disabled={!!busy}/>:<div className="loader small"/>}</label>
   {st.calendar_id&&st.confirmed!==undefined&&st.confirmed&&<TypesPicker key={'t'+String(st.sync_teaching)+st.sync_learning+st.sync_personal+st.busy_only} st={st} busy={!!busy} first={false} onSave={x=>void saveTypes(x)}/>}
   {st.import&&st.calendar_id&&st.confirmed&&<div className="gcal-import"><label className="stack"><span className="label">{t('Preply-lessen tonen in Lingavio')}</span>
    {cals?<Select label={t('Preply-lessen tonen in Lingavio')} value={st.import.calendar_id||''} onChange={v=>void importFrom(String(v))} options={[{value:'',label:t('Niet tonen')},...readable.filter(c=>c.id!==st.calendar_id).sort((a,b)=>Number(/preply/i.test(b.name))-Number(/preply/i.test(a.name))).map(c=>({value:c.id,label:c.name}))]} disabled={!!busy}/>:<div className="loader small"/>}</label>
    <small className="muted">{t('Kies de agenda waarin Preply je lessen zet (meestal “Preply Schedule”). Lingavio leest alleen de titel en de tijd en zet er niets in. Alleen jij ziet deze lessen; ze blokkeren de tijd voor je Lingavio-leerlingen.')}</small></div>}
   {st.is_teacher!==false&&st.busy&&st.calendar_id&&st.confirmed&&<fieldset className="gcal-cals"><legend className="label">{t('Google-afspraken tonen in Lingavio')}</legend>
    {cals?readable.map(c=><label key={c.id} className="row small"><input type="checkbox" checked={!!st.busy?.calendars?.some(x=>x.id===c.id)} disabled={!!busy} onChange={e=>void busyFrom(c.id,e.target.checked)}/> <span>{c.name}</span></label>):<div className="loader small"/>}
    {!!st.busy.calendars?.length&&<label className="row small gcal-titles"><input type="checkbox" checked={st.busy.calendars.some(x=>x.titles)} disabled={!!busy} onChange={e=>void busyFrom('',true,e.target.checked)}/> <strong>{t('Ook de titel tonen (alleen jij ziet die)')}</strong></label>}
    <small className="muted">{t('Afspraken in deze agenda’s staan in je Lingavio-agenda en blokkeren die tijd voor lessen. Leerlingen en Preply zien nooit een titel.')}</small>{st.busy.error&&<small className="danger-text" role="alert">{t(st.busy.error)}</small>}</fieldset>}
   {st.is_teacher!==false&&!st.busy_only&&<label className="row small"><input type="checkbox" checked={!!st.invite_students} disabled={!!busy||!st.calendar_id} onChange={e=>void invite(e.target.checked)}/> {t('Leerling uitnodigen als gast (e-mailadres uit het leerlingprofiel)')}</label>}
   <div className="row"><button type="button" className="button small secondary" disabled={!!busy||!st.calendar_id} onClick={()=>void sync(true)}><RefreshCw size={14}/> {t('Nu synchroniseren')}</button>
    <button type="button" className="button small secondary danger-text" disabled={!!busy} onClick={()=>void disconnect()}><Unplug size={14}/> {t('Ontkoppelen')}</button></div>
   {st.busy_only!==undefined&&<div className="gcal-clean"><button type="button" className="button small secondary" disabled={!!busy} onClick={()=>void cleanup()}>{busy==='clean'?<Loader2 size={14} className="spin"/>:<Eraser size={14}/>} {t('Oude Lingavio-afspraken opruimen')}</button>
    <small className="muted">{t('Verwijdert uit Google wat niet meer bij een les in Lingavio hoort.')}</small>{cleanMsg&&<small role="status">{cleanMsg}</small>}</div>}
   {(st.pending||0)>0&&<small className="muted">{t('{0} wijziging(en) wachten nog op Google.',st.pending)}</small>}
  </div>}
  {/* v57: always shown which account, which target calendar and WHAT is synchronised; nothing is sent before consent */}
  {st.calendar_id&&st.confirmed===false&&<TypesPicker st={st} busy={!!busy} first onSave={x=>void saveTypes(x)}/>}
  {st.calendar_id&&st.confirmed&&!open&&<small className="muted gcal-what">{t('Naar {0} gaan: {1}',st.calendar_name||'Google',typesText(st))}{st.busy_only?' · '+t('alleen als “Bezet”'):''}</small>}
  {/* v52: always visible, not only inside the panel — also (and especially) when the access was withdrawn */}
  {st.import?.calendar_id&&!open&&<small className={st.import.error?'danger-text gcal-what':'muted gcal-what'}>{st.import.error?t('Preply-lessen konden niet worden opgehaald: {0}',st.import.error):t('Preply-lessen komen uit: {0}',st.import.calendar_name||'Google')}</small>}
  {st.import&&!st.import.calendar_id&&st.calendar_id&&st.confirmed&&st.status!=='revoked'&&!open&&<button type="button" className="button small" onClick={()=>setOpen(true)}><CalendarCheck2 size={14}/> {t('Preply-lessen tonen')}</button>}
  {!open&&<button type="button" className="button small secondary danger-text gcal-off" disabled={!!busy} onClick={()=>void disconnect()}>{busy==='off'?<Loader2 size={14} className="spin"/>:<Unplug size={14}/>} {t('Ontkoppelen')}</button>}
  {unknown&&<small className="danger-text" role="alert">{t('De status van Google Calendar kon niet worden opgehaald.')} <button type="button" className="linklike" onClick={()=>void load()}>{t('Opnieuw proberen')}</button></small>}
  {msg&&<small className="danger-text" role="alert">{msg}</small>}
 </div>
}
