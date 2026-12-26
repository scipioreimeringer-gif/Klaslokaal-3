'use client';
// v166: delete an account — the own one (Instellingen) or, for the admin, somebody else's (Accounts beheren).
import {useCallback,useEffect,useState} from 'react';
import {Search,Trash2,UsersRound} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';

type Preview={email:string;students:number;taught:number;teachers:number;planned:number};
const problem=(m:string)=>/ACCOUNT_CONFIRM/.test(m)?t('Het e-mailadres klopt niet. Er is niets verwijderd.'):/ACCOUNT_IS_ADMIN/.test(m)?t('Dit is het beheerdersaccount. Dat kan niet worden verwijderd.')
 :/ACCOUNT_GONE/.test(m)?t('Dit account bestaat niet meer.'):/ACCOUNT_SERVER|function|schema cache/i.test(m)?t('Verwijderen kan nu nog niet. Er is niets verwijderd.'):t('Verwijderen is niet gelukt. Er is niets verwijderd.');

export function DeleteAccount({id,own=false,onClose,onDone}:{id:string;own?:boolean;onClose:()=>void;onDone?:()=>void}){
 const [p,setP]=useState<Preview|null>(null);const [typed,setTyped]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{let on=true;void supabase()!.rpc('account_delete_preview',{p_target:id}).then(({data,error:e})=>{if(!on)return;if(e)setError(problem(e.message));else setP(data as Preview)});return()=>{on=false}},[id]);
 const right=!!p&&typed.trim().toLowerCase()===p.email;
 async function go(){
  if(!right||busy)return;setBusy(true);setError('');
  try{const {data:{session}}=await supabase()!.auth.getSession();
   const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({id,confirm:typed})});
   if(!r.ok){const j=await r.json().catch(()=>({}));setError(problem(String(j.error||'')));setBusy(false);return}
   if(own){await supabase()!.auth.signOut({scope:'local'}).catch(()=>{});location.assign('/')}else onDone?.();
  }catch{setError(t('Geen antwoord van de server. Ververs de pagina om te zien of het account er nog is.'));setBusy(false)}
 }
 return <div className="del-box" role="group" aria-label={t('Account verwijderen')}>
  {!p&&!error&&<div className="loader small"/>}
  {p&&<><p><b>{own?t('Je account wordt definitief verwijderd. Dit kan niet ongedaan worden gemaakt.'):t('Dit account wordt definitief verwijderd. Dit kan niet ongedaan worden gemaakt.')}</b></p>
   <ul>
    <li>{t('Profiel, instellingen, oefeningen, huiswerk, chat, opnames en bestanden verdwijnen.')}</li>
    {p.students>0&&<li>{t('Ook alle lesgegevens als docent verdwijnen: {0} leerlingen en {1} lessen, met betalingen. De leerlingen houden hun eigen account.',p.students,p.taught)}</li>}
    {p.planned>0&&<li>{t('Geplande lessen die vervallen: {0}.',p.planned)}</li>}
    {p.teachers>0&&<li>{t('De docent houdt alleen lesdatums en betalingen voor de administratie, zonder naam.')}</li>}
   </ul>
   <label>{t('Typ ter bevestiging het e-mailadres: {0}',p.email)}<input type="email" autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={e=>setTyped(e.target.value)}/></label></>}
  {error&&<p role="alert">{error}</p>}
  <div className="row">{p&&<button type="button" className="button small del-now" disabled={!right||busy} onClick={()=>void go()}><Trash2 size={15}/> {busy?t('Bezig met verwijderen…'):t('Definitief verwijderen')}</button>}
   <button type="button" className="button small secondary" disabled={busy} onClick={onClose}>{t('Annuleren')}</button></div>
 </div>
}

type Account={id:string;email:string;full_name:string|null;role:string};
const roleName=(r:string)=>r==='admin'?t('Beheerder'):r==='teacher'?t('Docent'):r==='pending_teacher'?t('Docent in aanvraag'):t('Leerling');
/** Admin only: find an account and delete it. */
export function AdminAccounts(){
 const [list,setList]=useState<Account[]|null>(null);const [find,setFind]=useState('');const [open,setOpen]=useState('');const [msg,setMsg]=useState('');
 const load=useCallback(async(s:string)=>{const {data,error}=await supabase()!.rpc('admin_accounts',{p_search:s});if(error){setMsg(problem(error.message));setList([])}else setList(data as Account[])},[]);
 useEffect(()=>{const h=setTimeout(()=>void load(find),find?300:0);return()=>clearTimeout(h)},[find,load]);
 return <section className="card adm-accounts"><h3><UsersRound size={17}/> {t('Alle accounts')}</h3>
  <label className="searchbox"><Search size={16}/><input type="search" aria-label={t('Zoek op naam of e-mailadres')} placeholder={t('Zoek op naam of e-mailadres')} value={find} onChange={e=>setFind(e.target.value)}/></label>
  {msg&&<p className="muted" role="status">{msg}</p>}
  {!list?<div className="loader small"/>:!list.length&&!msg?<p className="muted">{t('Geen accounts gevonden.')}</p>:<ul className="acc-list">{list.map(a=><li key={a.id}>
   <div className="acc-row"><span><b>{a.full_name||a.email}</b><small className="muted">{a.email} · {roleName(a.role)}</small></span>
    {a.role!=='admin'&&<button type="button" className="button small secondary acc-del" aria-expanded={open===a.id} aria-label={t('Account van {0} verwijderen',a.full_name||a.email)} onClick={()=>setOpen(o=>o===a.id?'':a.id)}><Trash2 size={15}/> {t('Verwijderen')}</button>}</div>
   {open===a.id&&<DeleteAccount id={a.id} onClose={()=>setOpen('')} onDone={()=>{setOpen('');setMsg(t('Het account is verwijderd.'));void load(find)}}/>}
  </li>)}</ul>}
 </section>
}
