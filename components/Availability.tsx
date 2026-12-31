'use client';
// v247: the teacher's weekly availability — the one list of times for students (agenda) and for trial lessons (website).
import {useEffect,useState} from 'react';
import {Check,Plus,X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {browserTimeZone} from '../lib/lessons';

export function useEsc(onClose:()=>void){useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])}
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){useEsc(onClose);
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-form" role="dialog" aria-modal="true" aria-label={title} onClick={e=>e.stopPropagation()}>
  <div className="row between"><h3>{title}</h3><button className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={18}/></button></div>{children}</div></div>}

const WEEKDAYS=[1,2,3,4,5,6,7];
type Slot={start:string;end:string};
/** The from–to times of one day (or of several days at once). */
function Slots({list,onChange}:{list:Slot[];onChange:(f:(l:Slot[])=>Slot[])=>void}){
 return <div className="avail-slots">{list.length?list.map((s,i)=><span key={i} className="avail-slot">
    <input className="field" type="time" step={900} value={s.start} aria-label={t('Begintijd')} onChange={e=>onChange(l=>l.map((x,j)=>j===i?{...x,start:e.target.value}:x))}/>–
    <input className="field" type="time" step={900} value={s.end} aria-label={t('Eindtijd')} onChange={e=>onChange(l=>l.map((x,j)=>j===i?{...x,end:e.target.value}:x))}/>
    <button className="iconbtn tiny" aria-label={t('Verwijderen')} title={t('Verwijderen')} onClick={()=>onChange(l=>l.filter((_,j)=>j!==i))}><X size={14}/></button></span>):<span className="muted small">{t('Niet beschikbaar')}</span>}
    <button className="iconbtn tiny" aria-label={t('Tijdsblok toevoegen')} title={t('Tijdsblok toevoegen')} onClick={()=>onChange(l=>[...l,l.length?{start:l[l.length-1].end,end:l[l.length-1].end<'21:00'?String(Math.min(23,+l[l.length-1].end.slice(0,2)+2)).padStart(2,'0')+':00':'23:00'}:{start:'09:00',end:'17:00'}])}><Plus size={14}/></button></div>
}

export function AvailabilityForm({onClose}:{onClose:()=>void}){
 const [days,setDays]=useState<number[]>([1,2,3,4,5]);const [many,setMany]=useState<Slot[]>([{start:'09:00',end:'17:00'}]);const [done,setDone]=useState('');
 const tz=browserTimeZone();const [week,setWeek]=useState<Record<number,Slot[]>|null>(null);const [msg,setMsg]=useState('');const [saving,setSaving]=useState(false);
 useEffect(()=>{void supabase()!.from('teacher_availability').select('weekday,start_time,end_time').order('start_time').then(({data,error})=>{
  if(error){setMsg(/teacher_availability/.test(error.message)?t('Voer eerst supabase/v59.sql uit.'):error.message)}
  const w:Record<number,Slot[]>={};for(const d of WEEKDAYS)w[d]=[];for(const r of (data||[]) as {weekday:number;start_time:string;end_time:string}[])w[r.weekday].push({start:r.start_time.slice(0,5),end:r.end_time.slice(0,5)});setWeek(w);
  const on=WEEKDAYS.filter(d=>w[d].length);if(on.length){setDays(on);setMany(w[on[0]].map(x=>({...x})))}})},[]);   // the days you work now are already chosen
 const dayName=(d:number,weekday:'long'|'short'='long')=>new Date(Date.UTC(2024,0,d)).toLocaleDateString(locale(),{weekday,timeZone:'UTC'}); // 1 Jan 2024 = Monday
 function upd(d:number,f:(l:Slot[])=>Slot[]){setDone('');setWeek(w=>w?{...w,[d]:f(w[d])}:w)}
 const wrong=(l:Slot[])=>l.some(b=>!b.start||!b.end||b.end<=b.start);
 /** The same times on every chosen day; the other days stay as they are. */
 function fill(){if(wrong(many)){setMsg(t('Elke eindtijd moet na de begintijd liggen.'));return}setMsg('');
  setWeek(w=>w?{...w,...Object.fromEntries(days.map(d=>[d,many.map(x=>({...x}))]))}:w);setDone(t('Ingevuld. Klik op Opslaan om het te bewaren.'))}
 async function save(){if(!week)return;const blocks=WEEKDAYS.flatMap(d=>week[d].map(s=>({weekday:d,start:s.start,end:s.end})));
  if(wrong(blocks)){setMsg(t('Elke eindtijd moet na de begintijd liggen.'));return}
  setSaving(true);const {error}=await supabase()!.rpc('save_availability',{p_tz:tz,p_blocks:blocks});setSaving(false);
  if(error){setMsg(/save_availability/.test(error.message)?t('Voer eerst supabase/v59.sql uit.'):error.message);return}onClose()}
 return <Modal title={t('Mijn wekelijkse beschikbaarheid')} onClose={onClose}>
  <p className="muted small">{t('Leerlingen kunnen alleen binnen deze tijden een les of proefles boeken. Tijden in {0}.',tz.replace(/_/g,' '))}</p>
  {week&&<section className="avail-many"><strong>{t('Meerdere dagen tegelijk')}</strong>
   <div className="avail-days">{WEEKDAYS.map(d=><button key={d} type="button" className={'avail-pick'+(days.includes(d)?' on':'')} aria-pressed={days.includes(d)} aria-label={dayName(d)} onClick={()=>{setDone('');setDays(l=>l.includes(d)?l.filter(x=>x!==d):[...l,d])}}>{dayName(d,'short')}</button>)}</div>
   <Slots list={many} onChange={f=>{setDone('');setMany(f)}}/>
   <div className="row"><button type="button" className="button small secondary" disabled={!days.length||!many.length} onClick={fill}><Check size={14}/> {t('Invullen op deze dagen')}</button>{done&&<span className="small" role="status">{done}</span>}</div></section>}
  {!week?<div className="loader small"/>:<div className="avail-week">{WEEKDAYS.map(d=><div key={d} className="avail-day">
   <strong>{dayName(d)}</strong>
   <Slots list={week[d]} onChange={f=>upd(d,f)}/>
  </div>)}</div>}
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button" disabled={saving||!week} onClick={()=>void save()}>{saving?t('Opslaan…'):t('Opslaan')}</button></div>
 </Modal>
}
