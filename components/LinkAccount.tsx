'use client';
// v135: a student who came in with an invitation link gets this outside the classroom: connect your own login once.
// Google with the same address joins the same account by itself (Supabase); by e-mail the link in the mail proves it.
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Mail,Video} from 'lucide-react';
import {GoogleG} from './LoginArt';
import {LanguagePicker} from './I18n';
import {Logo} from './Logo';
import {useAuth} from './Auth';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {isDirect,isTrial,trialOver} from '../lib/invite';
import {t} from '../lib/i18n';

const WANT='teachy-connect';
const post=(body:object)=>authFetch(supabase()!,'/api/invitation',{method:'POST',body:JSON.stringify(body)}).then(r=>r.json().catch(()=>({state:'error'})) as Promise<{state:string}>).catch(()=>({state:'error'}));
export function LinkAccount({landing=false}:{landing?:boolean}){
 const {user,studentLinks}=useAuth();const [msg,setMsg]=useState('');const [busy,setBusy]=useState(landing);const [wanted,setWanted]=useState('');const ran=useRef(false);
 useEffect(()=>{if(!landing||!user||ran.current)return;ran.current=true;void(async()=>{
  const proof=new URLSearchParams(window.location.search).get('k');let want='';try{want=sessionStorage.getItem(WANT)||'';sessionStorage.removeItem(WANT)}catch{}
  if(proof&&(await post({action:'own',proof})).state==='ok')return window.location.replace('/');
  if(want&&want!==user.email){setWanted(want);setBusy(false);return}
  if(!isDirect(user))return window.location.replace('/');
  setBusy(false);if(proof)setMsg(t('Deze link is verlopen. Vraag hieronder een nieuwe aan.'))})()},[landing,user?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 const email=wanted||user?.email||'';
 async function google(){setBusy(true);try{sessionStorage.setItem(WANT,email)}catch{}
  const {error}=await supabase()!.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+'/koppelen',queryParams:{login_hint:email,prompt:'select_account'}}});if(error){setMsg(error.message);setBusy(false)}}
 async function mail(){setBusy(true);const r=await post({action:'mail'});setBusy(false);setMsg(r.state==='ok'?t("Controleer je e-mail en klik op de inloglink."):t('Versturen is niet gelukt. Probeer het over een minuut opnieuw.'))}
 const top=<div className="auth-top"><div className="auth-logo"><Logo size={34}/> {t('Lingavio')}</div><LanguagePicker/></div>;
 const back=studentLinks.length>0&&<Link className="linklike" href={'/klaslokaal/live?student='+encodeURIComponent(studentLinks[0].id)}><Video size={15}/> {t('Terug naar de les')}</Link>;
 // v136: a trial student has no address to connect: the teacher adds it when the student continues
 if(isTrial(user?.email))return <div className="auth-wrap"><section className="auth-card inv-card">{top}<h1>{trialOver(user)?t('Je proefles is afgelopen'):t('Je proefles')}</h1><p>{t('Wil je verder met les? Geef je docent je e-mailadres. Je krijgt dan een eigen account.')}</p>{!trialOver(user)&&back}</section></div>;
 return <div className="auth-wrap"><section className="auth-card inv-card">{top}
  <h1>{t('Koppel je account')}</h1>{busy?<div className="loader small" aria-hidden/>:<>
  <p>{wanted?t('Je koos een ander Google-account. Kies het account van {0}.',wanted):t('Zo vind je je lessen, woorden en huiswerk altijd terug. Je doet dit één keer, met {0}.',email)}</p>
  <button className="button auth-google" onClick={()=>void google()}><span className="g-mark"><GoogleG/></span><span className="g-sep" aria-hidden="true"/><span>{t('Koppelen met Google')}</span></button>
  {!wanted&&<button className="button secondary inv-yes" onClick={()=>void mail()}><Mail size={18}/> {t('Koppelen via e-mail')}</button>}</>}
  {msg&&<p role="status">{msg}</p>}
  {!wanted&&back}</section></div>
}
