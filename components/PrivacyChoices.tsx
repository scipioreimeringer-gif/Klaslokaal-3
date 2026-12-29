'use client';
// v200: the learner chooses once: 16 or older (or a parent agrees), and whether texts may go to an AI service. The server asks
// ai_blocked before every AI call; this form only records the choice. Before v200.sql nothing is asked and nothing changes.
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {ShieldCheck} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {useAuth} from './Auth';
import {Logo} from './Logo';
import {LanguagePicker} from './I18n';

type Choices={under16:boolean;ai:boolean;parent_name:string|null};
const KEY='lingavio-choices-';
/** undefined = loading, null = nothing chosen yet, 'off' = not available (no database update yet, or no connection). */
function useChoices(){
 const {user}=useAuth();const uid=user?.id;const [c,setC]=useState<Choices|null|undefined|'off'>(undefined);
 const load=useCallback(async()=>{if(!uid)return;const {data,error}=await supabase()!.from('account_choices').select('under16,ai,parent_name').eq('user_id',uid).maybeSingle();
  if(!error&&data)try{localStorage.setItem(KEY+uid,'1')}catch{/* private mode */}
  setC(error?'off':(data as Choices|null))},[uid]);
 useEffect(()=>{void load()},[load]);
 return {c,load,uid};
}

function ChoicesForm({start,onSaved,button}:{start:Choices|null;onSaved:()=>void;button:string}){
 const [young,setYoung]=useState<boolean|null>(start?start.under16:null);const [ai,setAi]=useState<boolean|null>(start?start.ai:null);
 const [name,setName]=useState(start?.parent_name||'');const [ok,setOk]=useState(!!start?.under16);const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
 const ready=young!==null&&ai!==null&&(!young||(ok&&name.trim().length>1));
 async function save(){if(!ready||busy)return;setBusy(true);setMsg('');const {error}=await supabase()!.rpc('save_account_choices',{p_under16:young,p_ai:ai,p_parent_name:young?name.trim():null,p_parent_ok:!!young&&ok});setBusy(false);
  if(error)setMsg(t('Opslaan is niet gelukt. Probeer het opnieuw.'));else{setMsg(t('Opgeslagen.'));onSaved()}}
 const pick=(group:string,on:boolean,set:()=>void,title:string,text?:string)=><label className={'choice'+(on?' on':'')}><input type="radio" name={group} checked={on} onChange={()=>{set();setMsg('')}}/><span><b>{title}</b>{text&&<small>{text}</small>}</span></label>;
 return <form className="choices" onSubmit={e=>{e.preventDefault();void save()}}>
  <fieldset><legend>{t('Hoe oud is de leerling?')}</legend>
   {pick('age',young===false,()=>setYoung(false),t('16 jaar of ouder'))}{pick('age',young===true,()=>setYoung(true),t('Jonger dan 16 jaar'),t('Een ouder of voogd vult dit scherm in.'))}</fieldset>
  {young&&<div className="choice-parent"><label>{t('Naam van de ouder of voogd')}<input value={name} maxLength={120} autoComplete="name" onChange={e=>setName(e.target.value)}/></label>
   <label className="choice-check"><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/><span>{t('Ik ben de ouder of voogd en vind het goed dat deze leerling Lingavio gebruikt.')}</span></label></div>}
  <fieldset><legend>{t('Mag Lingavio AI gebruiken voor je oefeningen?')}</legend>
   <p className="muted small">{t('Woorden, antwoorden, huiswerk en lesnotities gaan dan naar OpenAI, een Amerikaans bedrijf. Daarmee maakt Lingavio vertalingen, oefeningen en feedback. Je naam wordt vervangen waar Lingavio die herkent.')}</p>
   {pick('ai',ai===true,()=>setAi(true),t('Ja, dat mag'),t('Dit werkt zodra je docent je heeft toegevoegd aan Lingavio.'))}{pick('ai',ai===false,()=>setAi(false),t('Nee, zonder AI'),t('Je lessen, huiswerk en de vaste oefeningen blijven gewoon werken.'))}</fieldset>
  <p className="muted small">{t('Voor een lesopname vraagt je docent altijd apart toestemming.')} <Link href="/privacy">{t('Privacybeleid')}</Link></p>
  <button className="button" type="submit" disabled={!ready||busy}>{button}</button>{msg&&<p role="status" className="muted">{msg}</p>}
 </form>
}

/** Once, before the learner's own pages. Never in front of a lesson: until there is a choice the server uses no AI for the learner. */
export function ChoicesGate({children}:{children:React.ReactNode}){
 const {c,load,uid}=useChoices();const [known,setKnown]=useState(false);
 useEffect(()=>{try{setKnown(!!uid&&localStorage.getItem(KEY+uid)==='1')}catch{/* private mode */}},[uid]);
 if(known||c==='off'||c)return <>{children}</>;
 if(c===undefined)return <div className="auth-wrap"><div className="loader"/></div>;
 return <div className="auth-wrap"><section className="auth-card choices-card"><div className="auth-top"><div className="auth-logo"><Logo size={34}/> {t('Lingavio')}</div><LanguagePicker/></div>
  <h1>{t('Twee vragen vooraf')}</h1><p>{t('Je kunt je antwoorden later aanpassen bij Instellingen.')}</p><ChoicesForm start={null} button={t('Opslaan en verder')} onSaved={()=>void load()}/>
  <button type="button" className="linkbtn" onClick={()=>void supabase()?.auth.signOut()}>{t('Uitloggen')}</button></section></div>
}

/** Instellingen: see and change the choice. */
export function ChoicesCard(){
 const {c,load}=useChoices();if(c===undefined||c==='off')return null;
 return <section className="card" id="ai"><h3><ShieldCheck size={17}/> {t('AI en leeftijd')}</h3><ChoicesForm key={JSON.stringify(c)} start={c} button={t('Opslaan')} onSaved={()=>void load()}/></section>
}
