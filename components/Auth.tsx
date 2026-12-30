'use client';
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import type {User} from '@supabase/supabase-js';
import {Presentation,BookOpen,Mail,Check,Info,ShieldCheck} from 'lucide-react';
import {LoginArt,GoogleG} from './LoginArt';
import {supabase} from '../lib/supabase';
import {t as tt} from '../lib/i18n';
import {childNames,childOf,type FamilyRow} from '../lib/family';
import {LanguagePicker} from './I18n';
import {Logo} from './Logo';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {PUBLIC_PATHS} from '../lib/legal/site';
import {isDirect,trialOver} from '../lib/invite';
import {LinkAccount} from './LinkAccount';
import {loginReturn,nativeApp,signInWith} from '../lib/native';
import {ChoicesGate} from './PrivacyChoices';
import {OtherLogins} from './OtherLogins';
import {AppStart} from './AppStart';
import {forget} from '../lib/keep';

export type Role='admin'|'teacher'|'student'|'pending_teacher'|'rejected_teacher';
export type Mode='teacher'|'student';
/** child (v131): only when several learners share this account. */
export type StudentLink={id:string;name:string;subject:string;teacher_name:string;child?:string};
export type PendingLink={student_id:string;student_name:string;subject:string;teacher_name:string};
type Auth={
 user:User|null;role:Role|null;loading:boolean;refresh:()=>Promise<void>;
 /** Approved teacher or admin: may use the teacher profile. */
 canTeach:boolean;
 /** Student profiles (from any teacher) linked to this same account. */
 studentLinks:StudentLink[];
 pendingLinks:PendingLink[];
 /** v131: the children on this account (empty without brothers/sisters) and who is working now ('' = not chosen yet). */
 family:string[];child:string;setChild:(n:string)=>void;
 /** The profile the user is currently working in. */
 mode:Mode|null;setMode:(m:Mode)=>void;
};
const C=createContext<Auth>({user:null,role:null,loading:true,refresh:async()=>{},canTeach:false,studentLinks:[],pendingLinks:[],family:[],child:'',setChild:()=>{},mode:null,setMode:()=>{}});
export const useAuth=()=>useContext(C);
const MODE_KEY='teachyrooms-mode';const CHILD_KEY='teachy-child';

export function AuthProvider({children}:{children:React.ReactNode}){
 const [user,setUser]=useState<User|null>(null);const [role,setRole]=useState<Role|null>(null);const [loading,setLoading]=useState(true);
 const [studentLinks,setLinks]=useState<StudentLink[]>([]);const [pendingLinks,setPending]=useState<PendingLink[]>([]);const [mode,setModeState]=useState<Mode|null>(null);
 const [picked,setPicked]=useState('');const last=useRef('');
 const load=useCallback(async()=>{const db=supabase();if(!db){setLoading(false);return}
  try{const {data:{user:u}}=await db.auth.getUser();if(last.current!==(u?.id||'')){last.current=u?.id||'';forget()}setUser(u);
   if(!u){setRole(null);setLinks([]);setPending([]);return}
   const [{data:p},{data:links},teachers,pending]=await Promise.all([
    db.from('profiles').select('role').eq('id',u.id).maybeSingle(),
    // v55: also profiles where I am my own teacher (one account with "Docent" and "Mijn leeromgeving")
    db.from('students').select('id,name,subject,teacher_id,curriculum_subject,lesson_language').eq('user_id',u.id).order('name'),
    db.rpc('my_teachers'),
    db.rpc('my_pending_student_links'),
   ]);
   const r=(['admin','teacher','pending_teacher','rejected_teacher'].includes(p?.role??'')?p?.role:'student') as Role;setRole(r);
   const names=new Map<string,string>(((teachers.data||[]) as {student_id:string;teacher_name:string}[]).map(t=>[t.student_id,t.teacher_name]));
   const rows=(links||[]) as (FamilyRow&{subject:string})[];const kids=childOf(rows);
   setLinks(rows.map(l=>({id:l.id,name:l.name,subject:l.subject,teacher_name:names.get(l.id)||'',...(kids.has(l.id)?{child:kids.get(l.id)}:{})})));
   setPending(pending.error?[]:((pending.data||[]) as PendingLink[]));
  }catch{setUser(null);setRole(null)}finally{setLoading(false)}},[]);
 // v55: the chosen environment (Docent / Mijn leeromgeving) is remembered on this device, not only in this tab
 useEffect(()=>{try{const m=localStorage.getItem(MODE_KEY)||sessionStorage.getItem(MODE_KEY);if(m==='teacher'||m==='student')setModeState(m);setPicked(sessionStorage.getItem(CHILD_KEY)||'')}catch{}
  void load();const db=supabase();const {data}=db?.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'){try{sessionStorage.removeItem(MODE_KEY)}catch{}setModeState(null)}setTimeout(()=>{void load()},0)})||{};return()=>data?.subscription.unsubscribe()},[load]);
 const family=useMemo(()=>childNames(studentLinks),[studentLinks]);const child=family.includes(picked)?picked:'';   // per tab: two children can each have their own
 const setChild=useCallback((n:string)=>{setPicked(n);try{sessionStorage.setItem(CHILD_KEY,n)}catch{}},[]);
 const canTeach=role==='teacher'||role==='admin';
 const setMode=useCallback((m:Mode)=>{setModeState(m);try{sessionStorage.setItem(MODE_KEY,m);localStorage.setItem(MODE_KEY,m)}catch{}},[]);
 // Single-role accounts never need to choose.
 const effective:Mode|null=!user?null:canTeach&&studentLinks.length===0?'teacher':!canTeach?'student':mode;
 return <C.Provider value={{user,role,loading,refresh:load,canTeach,studentLinks,pendingLinks,family,child,setChild,mode:effective,setMode}}>{children}</C.Provider>
}

export function PendingLinks({compact}:{compact?:boolean}){
 const {pendingLinks,refresh}=useAuth();const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 if(!pendingLinks.length)return null;
 return <section className={'pending-links'+(compact?' compact':'')}><div className="pending-icon"><Mail size={20}/></div><div><strong>{tt("Uitnodiging als leerling")}</strong>{pendingLinks.map(p=><div className="pending-row" key={p.student_id}><span>{tt("{0} wil je toevoegen als leerling{1}.", p.teacher_name, p.subject?` (${p.subject})`:'')}</span><button className="button small" disabled={busy} onClick={async()=>{setBusy(true);const {error}=await supabase()!.rpc('accept_student_link',{target:p.student_id});setBusy(false);if(error)setMsg(error.message);else{setMsg(tt("Gekoppeld aan je account ✓"));await refresh()}}}><Check size={15}/> {tt("Accepteren")}</button></div>)}{msg&&<small role="status">{msg}</small>}<small>{tt("Je gebruikt hiervoor hetzelfde account. Je docent ziet alleen jouw leerlingprofiel, niet je eigen leerlingen.")}</small></div></section>
}

function ProfileChooser(){
 const {user,studentLinks,setMode}=useAuth();
 return <div className="auth-wrap"><section className="auth-card chooser"><div className="auth-top"><div className="auth-logo"><Logo size={34}/> {tt("Lingavio")}</div><LanguagePicker/></div><h1>{tt("Welk profiel wil je openen?")}</h1><p>{tt("Je bent ingelogd als {0}. Je kunt later wisselen via de bovenbalk.", user?.email||'')}</p>
  <div className="chooser-grid">
   <button className="chooser-option" onClick={()=>setMode('teacher')}><span className="chooser-icon teal"><Presentation size={26}/></span><strong>{tt("Mijn docentprofiel")}</strong><small>{tt("Leerlingen, lessen en het live klaslokaal")}</small></button>
   <button className="chooser-option" onClick={()=>setMode('student')}><span className="chooser-icon mint"><BookOpen size={26}/></span><strong>{tt("Mijn leerlingprofiel")}</strong><small>{studentLinks.map(s=>s.subject||s.teacher_name).filter(Boolean).join(' · ')||tt("Mijn lessen als leerling")}</small></button>
  </div><PendingLinks compact/></section></div>
}

export function AuthGate({children}:{children:React.ReactNode}){
 const {user,loading,mode}=useAuth();
 const [email,setEmail]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
 const db=supabase();const path=usePathname()||'/';
 // v93: sign-up wording on /login?nieuw=1 (read after mount: no useSearchParams in the root layout)
 const [isNew,setNew]=useState(false);useEffect(()=>{try{setNew(new URLSearchParams(window.location.search).has('nieuw'))}catch{}},[path]);
 // v93: public pages need no account; "/" shows the public landing page to everyone who is not signed in
 if(PUBLIC_PATHS.includes(path))return <>{children}</>;
 if(path==='/'&&!user)return <>{children}</>;
 if(!db)return <div className="auth-wrap"><section className="auth-card"><h1>{tt("Configuratie ontbreekt")}</h1><p>{tt("Controleer de Supabase-omgevingsvariabelen")} <code>{tt("NEXT_PUBLIC_SUPABASE_URL")}</code> {tt("en")} <code>{tt("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")}</code> {tt("in Vercel.")}</p></section></div>;
 if(loading)return <div className="auth-wrap"><div className="loader" aria-label={tt("Account laden")}/></div>;
 // v135: an invitation link lets a new student in by itself; &login=1 = this address has its own account and logs in
 if(!user&&path==='/uitnodiging'&&!new URLSearchParams(window.location.search).has('login'))return <>{children}</>;
 // v225: the iPhone app has its own first screen (never on the server: there `loading` is still true)
 if(!user&&nativeApp())return <AppStart db={db}/>;
 if(!user)return <div className="auth-wrap"><section className="auth-card auth-login">
  <div className="auth-top"><div className="auth-logo"><Logo size={46}/> {tt("Lingavio")}</div><LanguagePicker/></div><LoginArt/><h1>{isNew?tt("Account aanmaken"):tt("Welkom")}</h1>
  <p className="auth-lead">{isNew?tt("Maak je account aan met Google of met een inloglink per e-mail. Daarna kies je je docent- of leerlingprofiel."):tt("Log in met je Google-account. Daarna kies je je docent- of leerlingprofiel. Beide werken met hetzelfde account.")}</p>
  <p className="muted small auth-ver" title={tt("Branch en commit van deze versie")}>{tt("Versie:")} {process.env.NEXT_PUBLIC_BUILD_ENV==='production'?tt("productie"):tt("preview")} · {process.env.NEXT_PUBLIC_BUILD_REF} · {process.env.NEXT_PUBLIC_BUILD_SHA}</p>
  <button className="button auth-google" disabled={busy} onClick={async()=>{setBusy(true);const {error}=await signInWith(db,'google',window.location.href);if(error)setMessage(error.message);if(error||nativeApp())setBusy(false)}}><span className="g-mark"><GoogleG/></span><span className="g-sep" aria-hidden="true"/><span>{tt("Inloggen met Google")}</span></button>
  <OtherLogins/>
  <div className="auth-divider"><span>{tt("of ontvang een inloglink")}</span></div>
  <form className="auth-form" onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage('');const {error}=await db.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{emailRedirectTo:loginReturn(window.location.href),shouldCreateUser:true}});setBusy(false);setMessage(error?error.message:tt("Controleer je e-mail en klik op de inloglink."));}}>
   <label className="auth-mail"><Mail size={19} aria-hidden/><input type="email" required autoComplete="email" aria-label={tt("E-mailadres")} value={email} onChange={e=>setEmail(e.target.value)} placeholder={tt("jij@voorbeeld.com")}/></label>
   <button className="button auth-send" disabled={busy} type="submit">{tt("Stuur link")}</button>
  </form>{message&&<p role="status">{message}</p>}
  <p className="auth-note"><Info size={19} aria-hidden/><span>{tt("Je sessie wordt op dit apparaat onthouden. Log uit op een gedeelde computer.")}</span></p>
  <p className="auth-note auth-legal"><ShieldCheck size={20} aria-hidden/><span>{tt("Door verder te gaan ga je akkoord met de")} <Link href="/terms">{tt("Gebruiksvoorwaarden")}</Link> {tt("en het")} <Link href="/privacy">{tt("Privacybeleid")}</Link>.</span></p>
  <Link className="auth-home" href="/">{tt("← Naar de homepage")}</Link>
 </section></div>;
 // v135: came in with an invitation link → the classroom is open, the rest of Lingavio asks to connect an own login first
 if(isDirect(user)&&(!path.startsWith('/klaslokaal')||trialOver(user))&&path!=='/uitnodiging'&&path!=='/koppelen')return <LinkAccount/>;
 if(!mode)return <ProfileChooser/>;
 // v200: age and AI, once per learner's account; a lesson never waits for it
 if(mode==='student'&&!path.startsWith('/klaslokaal'))return <ChoicesGate key={user.id}>{children}</ChoicesGate>;
 return <>{children}</>;
}
