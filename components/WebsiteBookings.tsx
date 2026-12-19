'use client';
// v130: trial lessons booked on the teacher's own website. One click on "Betaald" makes a lesson final; a reservation
// that is not paid in time lapses by itself. All decisions go through checked database functions.
import {useCallback,useEffect,useState} from 'react';
import {AlertTriangle,Check,Globe,Mail,Plus,X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {t,locale} from '../lib/i18n';
import {fmtPrice} from '../lib/billing';
import {timeZones,browserTimeZone} from '../lib/lessons';
import {Sel} from './Dropdown';
import type {BookingSettings} from '../lib/booking/core';
import {firstSettings,parseBlocks,parseWeek,showBlocks,weekText} from '../lib/booking/form';

type Status='pending'|'reported'|'confirmed'|'expired'|'declined'|'cancelled';
type Booking={id:string;first_name:string;last_name:string;email:string;level:string;goal:string;starts_at:string;ends_at:string;status:Status;payment_due:string;price_cents:number;currency:string;clash:boolean;mail_error:string|null};
type Setup={server:boolean;mail:boolean;calendar:boolean};
const statusText=(s:Status)=>({pending:t('Wacht op betaling'),reported:t('Zegt betaald te hebben'),confirmed:t('Staat vast'),expired:t('Vervallen'),declined:t('Afgewezen'),cancelled:t('Geannuleerd')})[s];
const CHIP:Record<Status,string>={pending:'p-open',reported:'p-reported',confirmed:'p-paid',expired:'',declined:'',cancelled:''};
const moment=(iso:string,tz:string)=>new Date(iso).toLocaleString(locale(),{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:tz});
function problem(m:string){
 if(/booking_admin_|booking_settings/.test(m))return t('Voer eerst supabase/v130.sql uit.');
 if(/PAYMENT_INFO/.test(m))return t('Vul eerst in hoe leerlingen kunnen betalen.');
 if(/slug_key|unique/.test(m))return t('Dit webadres is al in gebruik.');
 if(/GONE/.test(m))return t('Deze reservering is al vervallen of geannuleerd.');
 return t('Opslaan is niet gelukt. Controleer de ingevulde gegevens.');
}

function Row({b,tz,busy,onDecide}:{b:Booking;tz:string;busy:boolean;onDecide:(b:Booking,a:'paid'|'decline')=>void}){
 const waiting=b.status==='pending'||b.status==='reported';
 return <li className="wb-row">
  <div className="grow"><strong>{b.first_name} {b.last_name}</strong> <span className={'pay-chip '+CHIP[b.status]}>{statusText(b.status)}</span>
   <p className="small">{moment(b.starts_at,tz)} · {fmtPrice(b.price_cents,b.currency,locale())}{b.level?' · '+b.level:''}</p>
   {b.goal&&<p className="small muted">{b.goal}</p>}
   {b.status==='pending'&&<p className="small muted">{t('Vervalt vanzelf: {0}',moment(b.payment_due,tz))}</p>}
   {b.status==='reported'&&<p className="small">{t('Controleer of het geld binnen is. Deze reservering vervalt niet vanzelf.')}</p>}
   {b.clash&&<p className="small danger-text" role="alert"><AlertTriangle size={13}/> {t('Let op: op dit moment staat ook een Preply-les.')}</p>}
   {b.mail_error&&<p className="small danger-text">{t('Een e-mail over deze boeking is niet verstuurd.')}</p>}</div>
  <div className="row">
   {waiting&&<button type="button" className="button small" disabled={busy} onClick={()=>onDecide(b,'paid')}><Check size={14}/> {t('Betaald')}</button>}
   {waiting&&<button type="button" className="button small secondary" disabled={busy} onClick={()=>onDecide(b,'decline')}><X size={14}/> {t('Afwijzen')}</button>}
   {b.status==='confirmed'&&Date.parse(b.ends_at)>Date.now()&&<button type="button" className="button small secondary" disabled={busy} onClick={()=>onDecide(b,'decline')}>{t('Annuleren')}</button>}
   <a className="iconbtn" href={'mailto:'+b.email} title={b.email} aria-label={t('E-mail sturen')}><Mail size={16}/></a></div>
 </li>
}

const DAYS=[1,2,3,4,5,6,7];
const dayName=(d:number)=>new Date(Date.UTC(2024,0,d)).toLocaleDateString(locale(),{weekday:'long',timeZone:'UTC'}); // 1 Jan 2024 = Monday
function Settings({initial,isNew,onSaved}:{initial:BookingSettings;isNew:boolean;onSaved:()=>void}){
 const [s,setS]=useState(initial);const [week,setWeek]=useState(()=>weekText(initial.week));const [price,setPrice]=useState(String(initial.price_cents/100).replace('.',','));
 const [ex,setEx]=useState(()=>initial.exceptions.map(x=>({from:x.from,to:x.to,text:showBlocks(x.blocks)})));
 const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');const zones=timeZones();
 const set=<K extends keyof BookingSettings>(k:K,v:BookingSettings[K])=>setS(o=>({...o,[k]:v}));
 async function save(){
  const w=parseWeek(week),e=ex.map(x=>({from:x.from,to:x.to||x.from,blocks:parseBlocks(x.text)})),cents=Math.round(parseFloat(price.replace(',','.'))*100);
  if(!w||e.some(x=>!x.blocks)){setMsg(t('Schrijf tijden zo: 08:30-09:30, 10:00-11:30.'));return}
  if(e.some(x=>!x.from||x.to<x.from)){setMsg(t('De einddatum moet na de begindatum liggen.'));return}
  if(!Number.isFinite(cents)||cents<0){setMsg(t('Vul een geldig bedrag in.'));return}
  if(!/^[a-z0-9-]{3,40}$/.test(s.slug)){setMsg(t('Het webadres mag alleen kleine letters, cijfers en streepjes hebben (minstens 3).'));return}
  setBusy(true);setMsg('');const {error}=await supabase()!.rpc('booking_admin_save',{p:{...s,price_cents:cents,week:w,exceptions:e,notify_email:s.notify_email||''}});setBusy(false);
  if(error){setMsg(problem(error.message));return}setMsg(t('Opgeslagen.'));onSaved()}
 const num=(k:'minutes'|'buffer_minutes'|'step_minutes'|'min_notice_hours'|'max_days'|'pay_hours'|'pay_before_hours'|'change_hours',label:string)=><label className="stack" key={k}><span className="label">{label}</span><input className="field" type="number" min={0} value={s[k]} onChange={e=>set(k,+e.target.value||0)}/></label>;
 return <div className="wb-form">
  {isNew&&<p className="notice">{t('Dit is een voorstel. Er staat nog niets op je website: controleer alles en sla op.')}</p>}
  <label className="row"><input type="checkbox" checked={s.enabled} onChange={e=>set('enabled',e.target.checked)}/> <strong>{t('Leerlingen kunnen op mijn website een proefles boeken')}</strong></label>
  <label className="stack"><span className="label">{t('Zo kunnen leerlingen betalen')}</span><textarea className="field" rows={4} maxLength={2000} value={s.payment_info} onChange={e=>set('payment_info',e.target.value)} placeholder={t('Bijvoorbeeld: je rekeningnummer en naam, of je vaste betaallink')}/><small className="muted">{t('De leerling ziet dit pas na het reserveren en in de e-mail.')}</small></label>
  <div className="wb-grid">
   <label className="stack"><span className="label">{t('Prijs')}</span><input className="field" inputMode="decimal" value={price} onChange={e=>setPrice(e.target.value)}/></label>
   <label className="stack"><span className="label">{t('Valuta')}</span><input className="field" maxLength={3} value={s.currency} onChange={e=>set('currency',e.target.value.toUpperCase())}/></label>
   {num('pay_hours',t('Uren om te betalen'))}{num('pay_before_hours',t('Uiterlijk betaald, uren voor de les'))}{num('min_notice_hours',t('Minimaal vooraf boeken (uren)'))}{num('max_days',t('Maximaal vooruit (dagen)'))}{num('change_hours',t('Gratis wijzigen tot (uren vooraf)'))}
  </div>
  <h3>{t('Wekelijkse tijden voor proeflessen')}</h3>
  <p className="muted small">{t('Laat een dag leeg als je dan geen proeflessen geeft. Lessen, Preply en geblokkeerde tijden gaan er vanzelf af.')}</p>
  <div className="wb-week">{DAYS.map(d=><label key={d}><span>{dayName(d)}</span><input className={'field'+(parseBlocks(week[d-1])?'':' bad')} aria-invalid={!parseBlocks(week[d-1])} value={week[d-1]} placeholder={t('Gesloten')} onChange={e=>setWeek(w=>w.map((x,i)=>i===d-1?e.target.value:x))}/></label>)}</div>
  <label className="stack"><span className="label">{t('Tijdzone van deze tijden')}</span><Sel className="field" value={s.timezone} onChange={e=>set('timezone',e.target.value)}>{(zones.includes(s.timezone)?zones:[s.timezone,...zones]).map(z=><option key={z} value={z}>{z.replace(/_/g,' ')}</option>)}</Sel></label>
  <h3>{t('Vrije dagen en andere tijden')}</h3>
  {ex.map((x,i)=><div className="wb-ex" key={i}><input className="field" type="date" aria-label={t('Van')} value={x.from} onChange={e=>setEx(l=>l.map((y,j)=>j===i?{...y,from:e.target.value,to:!y.to||y.to<e.target.value?e.target.value:y.to}:y))}/><input className="field" type="date" aria-label={t('Tot en met')} value={x.to} min={x.from} onChange={e=>setEx(l=>l.map((y,j)=>j===i?{...y,to:e.target.value}:y))}/>
   <input className={'field'+(parseBlocks(x.text)?'':' bad')} aria-label={t('Tijden (leeg is gesloten)')} placeholder={t('Gesloten')} value={x.text} onChange={e=>setEx(l=>l.map((y,j)=>j===i?{...y,text:e.target.value}:y))}/><button type="button" className="iconbtn" aria-label={t('Verwijderen')} title={t('Verwijderen')} onClick={()=>setEx(l=>l.filter((_,j)=>j!==i))}><X size={15}/></button></div>)}
  <button type="button" className="button small secondary" onClick={()=>setEx(l=>[...l,{from:'',to:'',text:''}])}><Plus size={14}/> {t('Dag toevoegen')}</button>
  <details className="agenda-more"><summary>{t('Meer opties')}</summary>
   <div className="wb-grid">{num('minutes',t('Lesduur (minuten)'))}{num('buffer_minutes',t('Pauze na de les (minuten)'))}{num('step_minutes',t('Starttijd elke … minuten'))}
    <label className="stack"><span className="label">{t('E-mailadres voor meldingen')}</span><input className="field" type="email" value={s.notify_email||''} placeholder={t('Je eigen account')} onChange={e=>set('notify_email',e.target.value)}/></label></div>
   <label className="row small"><input type="checkbox" checked={s.require_calendar} onChange={e=>set('require_calendar',e.target.checked)}/> {t('Toon geen tijden als mijn Preply-agenda niet gekoppeld is (aanbevolen)')}</label>
  </details>
  <label className="stack"><span className="label">{t('Naam in het webadres')}</span><input className="field" value={s.slug} maxLength={40} onChange={e=>set('slug',e.target.value.toLowerCase())}/><small className="muted">{t('Deze naam koppelt je website aan jouw agenda. Verander hem daarna niet meer.')}</small></label>
  {msg&&<p className="notice" role="status">{msg}</p>}
  <button type="button" className="button" disabled={busy} onClick={()=>void save()}>{busy?t('Opslaan…'):t('Opslaan')}</button>
 </div>
}

export function WebsiteBookings(){
 const [list,setList]=useState<Booking[]|null>(null);const [cfg,setCfg]=useState<BookingSettings|null>(null);const [isNew,setIsNew]=useState(false);const [setup,setSetup]=useState<Setup|null>(null);const [msg,setMsg]=useState('');const [busy,setBusy]=useState('');
 const load=useCallback(async()=>{const db=supabase()!;const [l,c]=await Promise.all([db.rpc('booking_admin_list'),db.from('booking_settings').select('*').maybeSingle()]);
  if(l.error||c.error){setMsg(problem((l.error||c.error)!.message));setList([]);return}
  setList((l.data||[]) as Booking[]);setCfg(o=>o||(c.data as BookingSettings|null)||firstSettings());setIsNew(!c.data)},[]);
 const check=useCallback(()=>authFetch(supabase()!,'/api/booking-admin',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>setSetup(x as Setup|null)).catch(()=>setSetup(null)),[]);
 useEffect(()=>{void load();void check()},[load,check]);
 /** e-mails and Google right away; what fails stays queued on the server */
 const follow=()=>authFetch(supabase()!,'/api/booking-admin',{method:'POST'}).catch(()=>null).then(()=>load());
 async function decide(b:Booking,a:'paid'|'decline'){
  if(a==='decline'&&!confirm(b.status==='confirmed'?t('Deze betaalde proefles annuleren? Het bedrag betaal je zelf terug.'):t('Deze reservering afwijzen? De tijd komt weer vrij.')))return;
  setBusy(b.id);setMsg('');const {error}=await supabase()!.rpc('booking_admin_decide',{p_id:b.id,p_action:a});setBusy('');if(error)setMsg(problem(error.message));await load();if(!error)void follow()}
 const tz=browserTimeZone(),now=Date.now();
 const open=(list||[]).filter(b=>b.status==='pending'||b.status==='reported'),next=(list||[]).filter(b=>b.status==='confirmed'&&Date.parse(b.ends_at)>now),old=(list||[]).filter(b=>!open.includes(b)&&!next.includes(b)).reverse();
 const rows=(l:Booking[])=><ul className="wb-list">{l.map(b=><Row key={b.id} b={b} tz={tz} busy={busy===b.id} onDecide={(x,a)=>void decide(x,a)}/>)}</ul>;
 return <>
  <div className="page-head"><div><p className="eyebrow-dark">{t('MIJN WEBSITE')}</p><h1>{t('Proeflessen')}</h1></div></div>
  {msg&&<p className="notice" role="alert">{msg}</p>}
  {setup&&cfg?.enabled&&!isNew&&(!setup.server||!setup.mail||(cfg.require_calendar&&!setup.calendar))&&<div className="notice"><strong>{t('Nog niet alles is ingesteld')}</strong><ul>
   {!setup.server&&<li>{t('De server mist een sleutel (SUPABASE_SECRET_KEY in Vercel). De boekingspagina werkt nog niet.')}</li>}
   {!setup.mail&&<li>{t('E-mail is nog niet ingesteld: leerlingen krijgen geen bericht. Stuur ze zelf een bevestiging.')}</li>}
   {setup.server&&cfg.require_calendar&&!setup.calendar&&<li>{t('Je Preply-agenda is niet gekoppeld of niet leesbaar. Daarom staan er geen tijden op je website.')}</li>}</ul></div>}
  {!list?<div className="loader small"/>:<>
   <section className="panel"><h2>{t('Wacht op jou')}</h2>{open.length?rows(open):<p className="muted">{t('Er zijn geen openstaande proeflessen.')}</p>}</section>
   {next.length>0&&<section className="panel"><h2>{t('Komende proeflessen')}</h2>{rows(next)}</section>}
   {old.length>0&&<details className="panel"><summary>{t('Eerdere proeflessen ({0})',old.length)}</summary>{rows(old)}</details>}
   {cfg&&<details className="panel" open={isNew}><summary><Globe size={16}/> {t('Instellingen voor je website')}</summary><Settings key={String(isNew)} initial={cfg} isNew={isNew} onSaved={()=>{void load();void check()}}/></details>}
  </>}
 </>
}
