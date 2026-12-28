'use client';
// v200: messages somebody reported in the chat. The administrator sees only those messages, never the conversation.
import {useCallback,useEffect,useState} from 'react';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
type Row={id:string;created_at:string;handled_at:string|null;body:string;file_name:string|null;sender_email:string|null;reporter_email:string};
export function ChatReports(){
 const [rows,setRows]=useState<Row[]|null>(null);const [err,setErr]=useState('');
 const load=useCallback(async()=>{const {data,error}=await supabase()!.rpc('admin_chat_reports');if(error){setErr(/admin_chat_reports/.test(error.message)?t('Voer eerst supabase/v200.sql uit.'):error.message);setRows([])}else{setErr('');setRows((data||[]) as Row[])}},[]);
 useEffect(()=>{void load()},[load]);
 async function done(id:string){const {error}=await supabase()!.rpc('handle_chat_report',{p_id:id});if(error)setErr(error.message);else await load()}
 return <section className="panel" style={{padding:24,marginTop:16}}><h2 style={{margin:0}}>{t('Gemelde berichten')}</h2><p className="muted small">{t('Je ziet alleen het gemelde bericht, niet het gesprek.')}</p>
  {err&&<div className="notice">{err}</div>}{rows===null?<div className="loader small"/>:!rows.length?!err&&<p className="muted">{t('Geen gemelde berichten.')}</p>:
  <ul className="report-list">{rows.map(r=><li key={r.id} className={r.handled_at?'muted':''}><p>{r.body||r.file_name||'–'}</p>
   <small className="muted">{new Date(r.created_at).toLocaleString(locale())} · {t('van {0}, gemeld door {1}',r.sender_email||'–',r.reporter_email)}</small>
   {r.handled_at?<small>{t('Afgehandeld')}</small>:<button type="button" className="button small secondary" onClick={()=>void done(r.id)}>{t('Afgehandeld')}</button>}</li>)}</ul>}</section>
}
