'use client';
// v173: the learner's teachers (open the lessons, go to the classroom, disconnect, ask for a teacher profile). One list for the
// page "Mijn docenten" and the folded part of Overzicht; it was written out in Overzicht before.
import {useState} from 'react';
import Link from 'next/link';
import {Unlink,Video} from 'lucide-react';
import {useAuth} from './Auth';
import {Avatar} from './Avatar';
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
 return <>{unlinkMsg&&<p className="muted" role="status">{unlinkMsg}</p>}
   <div className={"studentrows"+(compact?"":" teachers")}>{forChild(studentLinks,child).map(s=>{const rec=cards.flatMap(c=>c.relations).find(x=>x.id===s.id);const lang=rec?langOf(rec):'';return <div className="studentrow" key={s.id}><Avatar userId={rec?.teacher_id} name={s.teacher_name||'D'} size={36}/><Link className="studentrow-main" href={'/mijn-profiel?'+(lang?'taal='+lang+'&':'')+'student='+s.id}><strong>{linkName(s)||t("Docent")}</strong><small>{lang&&<Flag code={lang} size={16}/>} {lang?languageName(lang):(s.subject||t("Les"))}{rec?.level?' · '+rec.level:''}</small></Link>{!compact&&<><Link className="button small" href={'/klaslokaal/live?student='+s.id}><Video size={15}/> {t("Naar de les")}</Link>
    <button className="iconbtn" title={t("Ontkoppelen")} aria-label={t("Ontkoppelen")} onClick={()=>void leave(s.id,linkName(s)||t("Docent"))}><Unlink size={16}/></button></>}</div>})}</div>
   {!compact&&(role==='student'||role==='rejected_teacher'||role==='pending_teacher')&&<div className="soft-note"><b>{t("Zelf lesgeven?")}</b> <span className="muted">{role==='pending_teacher'?t("Je aanvraag voor een docentprofiel wacht op goedkeuring door de beheerder."):role==='rejected_teacher'?t("Je vorige aanvraag is niet goedgekeurd. Je kunt opnieuw een aanvraag indienen."):t("Vraag een docentprofiel aan. Na goedkeuring gebruik je hetzelfde account als docent én als leerling.")}</span>
    {role!=='pending_teacher'&&<button className="button small secondary" onClick={async()=>{const {error}=await supabase()!.rpc('request_teacher_access');if(error)alert(error.message);else await refresh()}}>{t("Docentprofiel aanvragen")}</button>}</div>}
 </>;
}
