'use client';
// v201: only in the iPhone app: a daily reminder to practise, planned on the phone itself (no server, no account data).
import {useEffect,useState} from 'react';
import {AlarmClock} from 'lucide-react';
import {nativeApp} from '../lib/native';
import {t} from '../lib/i18n';
export function AppReminder(){
 const [ready,setReady]=useState(false);const [time,setTime]=useState('18:00');const [on,setOn]=useState(false);const [msg,setMsg]=useState('');
 useEffect(()=>{const a=nativeApp();if(!a)return;void a.reminder.get().then(x=>{if(x){setTime(x);setOn(true)}setReady(true)}).catch(()=>setReady(true))},[]);
 if(!ready)return null;
 async function save(want:boolean,at:string){setMsg('');const ok=await nativeApp()!.reminder.set(want?at:null,t('Tijd om te oefenen'),t('Je dagelijkse oefeningen staan klaar.')).catch(()=>false);
  if(want&&!ok){setOn(false);setMsg(t('Sta meldingen toe voor Lingavio in de instellingen van je telefoon.'));return}setOn(want)}
 return <section className="card"><h3><AlarmClock size={17}/> {t('Herinnering om te oefenen')}</h3>
  <label className="choice-check"><input type="checkbox" checked={on} onChange={e=>void save(e.target.checked,time)}/><span>{t('Herinner me elke dag')}</span></label>
  {on&&<label className="app-time">{t('Hoe laat?')} <input type="time" value={time} onChange={e=>{if(!e.target.value)return;setTime(e.target.value);void save(true,e.target.value)}}/></label>}
  {msg&&<p role="alert">{msg}</p>}</section>
}
