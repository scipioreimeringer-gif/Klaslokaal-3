'use client';
// v135: "Ben jij dit?" → straight into the classroom. A new student makes no account first (lib/invite.ts decides who may).
import {Suspense,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Video} from 'lucide-react';
import {useSearchParams} from 'next/navigation';
import {useAuth} from '../../components/Auth';
import {Logo} from '../../components/Logo';
import {LanguagePicker} from '../../components/I18n';
import {supabase} from '../../lib/supabase';
import {isTrial,trialOver} from '../../lib/invite';
import {t} from '../../lib/i18n';

type Reply={state:string;student?:string;name?:string;teacher?:string;mail?:string;hash?:string};
const ask=(body:object):Promise<Reply>=>fetch('/api/invitation',{method:'POST',body:JSON.stringify(body)}).then(r=>r.json().catch(()=>({state:'error'}))).catch(()=>({state:'error'}));
const room=(id:string)=>window.location.replace('/klaslokaal/live?student='+encodeURIComponent(id));
function Claim(){
 const params=useSearchParams(),token=params?.get('token')||'',proef=!!params?.get('proef');const {user,loading,studentLinks}=useAuth();
 const [state,setState]=useState<'busy'|'ask'|'no'|'gone'|'other'|'error'>('busy');const [who,setWho]=useState<Reply|null>(null);const seen=useRef('');const entering=useRef(false);
 useEffect(()=>{if(loading||entering.current)return;const step=user?.id||'new';if(seen.current===step)return;seen.current=step;
  void(async()=>{const w=await ask({token});
   if(w.state==='login'){ // the server cannot open links itself (no key, or trouble): log in with the invited address, as before
    if(!user)return login();const r=await supabase()!.rpc('claim_student_invitation',{invitation_token:token});
    if(!r.error)return room(r.data as string);if(studentLinks.length===1)return room(studentLinks[0].id);return setState(/already used/.test(r.error.message)?'gone':'other')}
   if(w.state!=='ask'||!w.student){setState(w.state==='gone'?'gone':'error');return}setWho(w);
   const linked=studentLinks.some(s=>s.id===w.student);
   if(!user||(isTrial(user.email)&&!linked)){setState('ask');return}   // v136: a used-up trial login on this device never blocks another link
   if(linked)return trialOver(user)?enter():room(w.student);
   // signed in with the invited address, but not connected yet
   const db=supabase()!;let {error}=await db.rpc('claim_student_invitation',{invitation_token:token});
   if(error)({error}=await db.rpc('accept_student_link',{target:w.student}));
   if(error)setState('other');else room(w.student)})()},[loading,user?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 async function login(){if(proef)return setState('error');   // v136: a trial student has nothing to log in with
  if(isTrial(user?.email))await supabase()!.auth.signOut({scope:'local'});window.location.replace('/uitnodiging?token='+encodeURIComponent(token)+'&login=1')}
 async function enter(){entering.current=true;setState('busy');const r=await ask({action:'enter',token});
  if(r.state==='login')return login();
  if(r.state!=='in'||!r.hash||!r.student){entering.current=false;setState(r.state==='gone'?'gone':'error');return}
  const {error}=await supabase()!.auth.verifyOtp({token_hash:r.hash,type:'email'});if(error)login();else room(r.student)}
 const text={busy:t('Je klaslokaal wordt geopend…'),ask:who?.teacher?t('{0} wacht op je in het online klaslokaal.',who.teacher):'',no:t('Vraag je docent om de juiste link.'),
  gone:t('Deze link werkt niet meer. Vraag je docent om een nieuwe link, of log in als je al een account hebt.'),
  other:t('Je bent hier ingelogd als {0}. Deze link is voor een andere leerling. Open de link in een privévenster of op een ander apparaat.',user?.email||''),error:t('Het openen is niet gelukt. Controleer je internet en probeer het opnieuw.')}[state];
 return <div className="auth-wrap"><section className="auth-card inv-card"><div className="auth-top"><div className="auth-logo"><Logo size={34}/> {t('Lingavio')}</div><LanguagePicker/></div>
  <h1>{state==='ask'?t('Ben jij {0}?',who?.name||''):t('Welkom bij je les')}</h1>{state==='ask'&&who?.mail&&<p className="muted small">{who.mail}</p>}{state==='busy'&&<div className="loader small" aria-hidden/>}<p role="status">{text}</p>
  {state==='ask'&&<><button className="button inv-yes" onClick={()=>void enter()}><Video size={18}/> {t('Ja, naar de les')}</button><button className="linklike" onClick={()=>setState('no')}>{t('Nee, dat ben ik niet')}</button>
   <p className="muted small">{t('Door verder te gaan ga je akkoord met de')} <Link href="/terms">{t('Gebruiksvoorwaarden')}</Link> {t('en het')} <Link href="/privacy">{t('Privacybeleid')}</Link>.</p></>}
  {state==='no'&&<button className="button secondary" onClick={()=>setState('ask')}>{t('Terug')}</button>}
  {state==='error'&&<button className="button" onClick={()=>window.location.reload()}>{t('Opnieuw proberen')}</button>}
  {(state==='gone'||state==='other')&&<Link className="button" href={user?'/':'/login'}>{user?t('Naar dashboard'):t('Inloggen')}</Link>}</section></div>}
export default function Invitation(){return <Suspense fallback={<p>{t("Uitnodiging laden…")}</p>}><Claim/></Suspense>}
