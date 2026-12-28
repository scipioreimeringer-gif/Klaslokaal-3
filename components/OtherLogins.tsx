'use client';
// v200: two more ways to sign in, needed for the App Store. Apple is shown only when it is set up (NEXT_PUBLIC_APPLE_LOGIN=1, after
// the provider is switched on in Supabase). Password: only on /login?wachtwoord=1, for a test account Apple's reviewers can use;
// in the app, where nobody can type an address,
// behind a small button. Accounts with a password are made by the owner in Supabase, nobody can sign up here.
import {useEffect,useState} from 'react';
import {supabase} from '../lib/supabase';
import {nativeApp,signInWith} from '../lib/native';
import {t} from '../lib/i18n';

export function OtherLogins(){
 const [pass,setPass]=useState(false);const [app,setApp]=useState(false);const [mail,setMail]=useState('');const [word,setWord]=useState('');const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
 useEffect(()=>{setPass(new URLSearchParams(window.location.search).has('wachtwoord'));setApp(!!nativeApp())},[]);
 async function apple(){setBusy(true);const {error}=await signInWith(supabase()!,'apple',window.location.href);if(error)setMsg(error.message);if(error||nativeApp())setBusy(false)}
 async function login(){setBusy(true);setMsg('');const {error}=await supabase()!.auth.signInWithPassword({email:mail.trim().toLowerCase(),password:word});setBusy(false);if(error)setMsg(t('Inloggen is niet gelukt. Controleer je e-mailadres en wachtwoord.'))}
 return <>{process.env.NEXT_PUBLIC_APPLE_LOGIN==='1'&&<button type="button" className="button auth-apple" disabled={busy} onClick={()=>void apple()}>
   <svg width="20" height="24" viewBox="0 0 814 1000" aria-hidden><path fill="currentColor" d="M788 341c-6 4-108 62-108 190 0 148 130 200 134 202-1 3-21 72-69 142-43 62-88 124-156 124s-86-40-165-40c-77 0-104 41-167 41s-106-57-156-128C43 790 0 663 0 542c0-194 126-297 251-297 66 0 121 44 163 44 40 0 102-46 178-46 29 0 132 3 200 98zM554 159c31-37 53-88 53-140 0-7-1-14-2-20-50 2-111 34-147 76-28 32-55 84-55 136 0 8 1 16 2 18 3 1 8 1 13 1 45 0 102-30 136-71z"/></svg>
   <span>{t('Inloggen met Apple')}</span></button>}
  {app&&!pass&&<button type="button" className="auth-more" onClick={()=>setPass(true)}>{t('Inloggen met een wachtwoord')}</button>}
  {pass&&<form className="auth-form auth-pass" onSubmit={e=>{e.preventDefault();void login()}}>
   <label className="auth-mail"><input type="email" required autoComplete="username" aria-label={t('E-mailadres')} placeholder={t('E-mailadres')} value={mail} onChange={e=>setMail(e.target.value)}/></label>
   <label className="auth-mail"><input type="password" required autoComplete="current-password" aria-label={t('Wachtwoord')} placeholder={t('Wachtwoord')} value={word} onChange={e=>setWord(e.target.value)}/></label>
   <button className="button auth-send" disabled={busy} type="submit">{t('Inloggen')}</button></form>}
  {msg&&<p role="alert">{msg}</p>}</>
}
