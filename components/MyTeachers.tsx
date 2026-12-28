'use client';
// v173: the learner's teachers (open the lessons, go to the classroom, disconnect, ask for a teacher profile). One list for the
// page "Mijn docenten" and the folded part of Overzicht; it was written out in Overzicht before.
import {useState} from 'react';
import Link from 'next/link';
import {CalendarDays,Unlink,Video} from 'lucide-react';
import {useAuth} from './Auth';
import {Avatar} from './Avatar';
import {startText,useNextStarts} from './useNextStarts';
import {Flag} from './Flag';
import {useMyLanguageCards} from './Languages';
import {supabase} from '../lib/supabase';
import {subjectOf as langOf} from '../lib/learning';
import {languageName} from '../lib/languages';
import {forChild,linkName} from '../lib/family';
import {t} from '../lib/i18n';

/** compact (v174): only who they are, on Overzicht; everything else is on the page Mijn docenten. */
export function MyTeachers({compact}:{compact?:boolean}){
 const {studentLinks,role,refresh,child}=useAuth();const {cards}=useMyLanguageCards();
 const [unlinkMsg,setUnlinkMsg]=useState('');
 async function leave(id:string,name:string){if(!confirm(t("Weet je zeker dat je deze docent wilt ontkoppelen?")+'\n\n'+name+'\n'+t("Er wordt niets verwijderd. Je ziet de lessen van deze docent niet meer en kunt niet meer in dit klaslokaal. Je docent kan je later opnieuw uitnodigen.")))return;
  const {error}=await supabase()!.rpc('student_leave_teacher',{target:id});setUnlinkMsg(error?error.message:t("Koppeling beëindigd."));if(!error)await refresh()}
 const rels=cards.flatMap(c=>c.relations),next=useNextStarts(compact?[]:rels);
 // v214: one card per teacher with the languages below it; a teacher with three languages was three times the same row
 const people=new Map<string,{name:string;uid?:string;rows:{link:(typeof studentLinks)[number];lang:string;level:string}[]}>();
 for(const s of forChild(studentLinks,child)){const rec=rels.find(x=>x.id===s.id),key=(rec?.teacher_id||s.teacher_name||s.id)+'|'+(s.child||'');const p=people.get(key)||{name:linkName(s)||t("Docent"),uid:rec?.teacher_id,rows:[]};p.rows.push({link:s,lang:rec?langOf(rec):'',level:rec?.level||''});people.set(key,p)}
 return <>{unlinkMsg&&<p className="muted" role="status">{unlinkMsg}</p>}
   <div className={"mt-list"+(compact?" compact":"")}>{[...people].map(([key,p])=><section className="card mt-card" key={key}>
    <div className="mt-top"><Avatar userId={p.uid} name={p.name} size={compact?36:60}/><div><h2>{p.name}</h2><small>{p.rows.length===1?t("Je docent"):t("Je docent voor {0} talen",p.rows.length)}</small></div></div>
    <ul>{p.rows.map(({link:s,lang,level})=>{const n=next.get(s.id);return <li key={s.id}>{lang&&<Flag code={lang} size={26}/>}<Link className="mt-main" href={'/mijn-profiel?'+(lang?'taal='+lang+'&':'')+'student='+s.id}><strong>{lang?languageName(lang):(s.subject||t("Les"))}{level?' · '+level:''}</strong>{!compact&&<small>{n?<><CalendarDays size={13} aria-hidden/> {startText(n)}</>:t("Nog geen les gepland")}</small>}</Link>
     {!compact&&<><Link className="button small" href={'/klaslokaal/live?student='+s.id}><Video size={15}/> {t("Naar de les")}</Link>
     <button className="iconbtn" title={t("Ontkoppelen")} aria-label={t("Ontkoppelen")+': '+p.name+(lang?' · '+languageName(lang):'')} onClick={()=>void leave(s.id,p.name+(lang?' · '+languageName(lang):''))}><Unlink size={16}/></button></>}</li>})}</ul></section>)}</div>
   {!compact&&(role==='student'||role==='rejected_teacher'||role==='pending_teacher')&&<div className="soft-note"><b>{t("Zelf lesgeven?")}</b> <span className="muted">{role==='pending_teacher'?t("Je aanvraag voor een docentprofiel wacht op goedkeuring door de beheerder."):role==='rejected_teacher'?t("Je vorige aanvraag is niet goedgekeurd. Je kunt opnieuw een aanvraag indienen."):t("Vraag een docentprofiel aan. Na goedkeuring gebruik je hetzelfde account als docent én als leerling.")}</span>
    {role!=='pending_teacher'&&<button className="button small secondary" onClick={async()=>{const {error}=await supabase()!.rpc('request_teacher_access');if(error)alert(error.message);else await refresh()}}>{t("Docentprofiel aanvragen")}</button>}</div>}
 </>;
}
