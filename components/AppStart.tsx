'use client';
// v225: the first screen of the iPhone app (wens eigenaar): fills the screen without scrolling and has hardly any text. Creating an
// account or signing in comes first, how (Google, Apple, e-mail) is the step after that. The website keeps the card in Auth.tsx.
import {useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import Link from 'next/link';
import {ArrowLeft,Mail,MailCheck} from 'lucide-react';
import {t} from '../lib/i18n';
import {loginReturn,signInWith} from '../lib/native';
import {LanguagePicker} from './I18n';
import {GoogleG,LoginArt} from './LoginArt';
import {Logo} from './Logo';
import {OtherLogins} from './OtherLogins';
import {useStill} from './PracticeMode';

type Step='start'|'new'|'login'|'password'|'sent';
export function AppStart({db}:{db:SupabaseClient}){
 const [step,setStep]=useState<Step>('start');const [from,setFrom]=useState<'new'|'login'>('login');
 const [email,setEmail]=useState('');const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
 useStill('teal');
 const go=(s:Step)=>{setMsg('');if(s==='new'||s==='login')setFrom(s);setStep(s)};
 async function google(){setBusy(true);setMsg('');const {error}=await signInWith(db,'google',window.location.href);setBusy(false);if(error)setMsg(error.message)}
 async function link(){setBusy(true);setMsg('');const {error}=await db.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{emailRedirectTo:loginReturn(window.location.href),shouldCreateUser:true}});setBusy(false);if(error)setMsg(error.message);else go('sent')}
 if(step==='start')return <main className="start"><div className="start-in">
  <div className="start-top"><div className="start-brand"><Logo size={40}/> {'Lingavio'}</div><LanguagePicker/></div>
  <div className="start-mid"><LoginArt/><h1>{t('Hoi!')}</h1><p>{t('Klaar voor je les?')}</p></div>
  <div className="start-btns"><button type="button" className="button start-main" onClick={()=>go('new')}>{t('Account aanmaken')}</button><button type="button" className="button start-second" onClick={()=>go('login')}>{t('Inloggen')}</button></div>
 </div></main>;
 return <main className="start"><div className="start-in">
  <div className="start-top"><button type="button" className="start-back" aria-label={t('Terug')} onClick={()=>go(step==='password'||step==='sent'?from:'start')}><ArrowLeft size={22}/></button></div>
  {step==='sent'?<div className="start-mid" role="status"><span className="start-sent"><MailCheck size={44} aria-hidden/></span><h1>{t('Kijk in je e-mail')}</h1><p>{t('Tik op de link in de e-mail aan {0}.',email.trim())}</p></div>:<>
  <h1>{from==='new'?t('Account aanmaken'):t('Inloggen')}</h1>
  {step==='password'?<OtherLogins only="password"/>:<>
   <button type="button" className="button start-main start-google" disabled={busy} onClick={()=>void google()}><GoogleG/><span>{t('Verder met Google')}</span></button>
   <OtherLogins only="apple" label={t('Verder met Apple')}/>
   <div className="auth-divider"><span>{t('of met e-mail')}</span></div>
   <form className="start-form" onSubmit={e=>{e.preventDefault();void link()}}>
    <label className="auth-mail"><Mail size={19} aria-hidden/><input type="email" required autoComplete="email" aria-label={t('E-mailadres')} value={email} onChange={e=>setEmail(e.target.value)} placeholder={t('jij@voorbeeld.com')}/></label>
    <button className="button start-second" disabled={busy} type="submit">{t('Stuur link')}</button></form>
   {msg&&<p role="alert">{msg}</p>}
   {step==='login'&&<button type="button" className="auth-more" onClick={()=>go('password')}>{t('Inloggen met een wachtwoord')}</button>}
  </>}
  <p className="start-legal">{t('Door verder te gaan ga je akkoord met de')} <Link href="/terms">{t('Gebruiksvoorwaarden')}</Link> {t('en het')} <Link href="/privacy">{t('Privacybeleid')}</Link>.</p></>}
 </div></main>
}
