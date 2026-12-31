'use client';
import {useCallback,useEffect,useMemo,useRef,useState,Suspense} from 'react';
import {Sel} from '../../components/Dropdown';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Video,Link2,ArrowLeft,Plus,FileText,UserCheck,UserX,Info,X,UsersRound,Languages as LangIcon,Ticket,Users,Settings2,Mail,NotebookText,Sparkles} from 'lucide-react';
import {PageIcon} from '../../components/PageIcon';
import Nav from '../../components/Nav';
import {useAuth} from '../../components/Auth';
import {StudentWorkspace} from '../../components/StudentData';
import {siteOrigin} from '../../lib/native';
import {supabase} from '../../lib/supabase';
import {clearNote,histories} from '../../lib/teacherNotes';
import {ActiveStudents} from '../../components/FilterList';
import {useQueryParam} from '../../lib/useQuery';
import {keep,keptOf} from '../../lib/keep';
import {loadStudents,MIGRATION_HINT,type StudentRecord} from '../../lib/data';
import {Avatar} from '../../components/Avatar';
import {Flag} from '../../components/Flag';
import {LANGUAGES,languageName} from '../../lib/languages';
import {subjectOf} from '../../lib/learning';
import {t,locale} from '../../lib/i18n';
import {levelClass,levelOf} from '../../lib/tone';
import {LevelBar,StudentCard} from '../../components/StudentCard';
import {firstStart,perKid,relatives} from '../../lib/family';
import {LESSON_COLUMNS,type Lesson} from '../../lib/lessons';
import {SiblingForm} from '../../components/SiblingForm';
import {LinkRow} from '../../components/CopyLink';
import {copySoon} from '../../lib/copySoon';
import {TrialForm,TrialNext,TrialUrl,keyProblem,trialUrl} from '../../components/TrialLink';
import {StudentPrice} from '../../components/LessonPrice';
import {PlannedLessons} from '../../components/PlannedLessons';
import {StudentEarned} from '../../components/StudentEarned';
import {StudentPackages} from '../../components/StudentPackages';
import {isTrial} from '../../lib/invite';
import {useDoneToday} from '../../components/DailyDone';

/** v101: the student's own Canvas outside a lesson (same storage as in the classroom; no call, no camera). */
const canvasHref=(id:string)=>'/klaslokaal/live?student='+encodeURIComponent(id)+'&modus=canvas';
type Field='notes'|'goals'|'homework'|'history';
const FIELDS:[Field,string,string][]=[['goals','Leerdoelen','Wat wil deze leerling bereiken?'],['notes','Algemene notities en feedback','Zichtbaar voor de leerling'],['homework','Algemeen huiswerk','Zichtbaar voor de leerling'],['history','Lesgeschiedenis (vrije tekst)','Oudere aantekeningen; nieuwe lessen worden automatisch per datum bewaard']];


/** v39: language of one teacher–student relation in ONE compact row: "Lestaal: 🇳🇱 Nederlands ▾ | other languages | + Taal".
 *  Same logic as before: each language is its own student record with its own lesson data (nothing copied or deleted). */
function LanguageBar({s,siblings,onChanged,onOpen}:{s:StudentRecord;siblings:StudentRecord[];onChanged:()=>void;onOpen:(id:string)=>void}){
 const derived=subjectOf(s);const explicit=!!s.curriculum_subject;
 const [msg,setMsg]=useState('');const [add,setAdd]=useState('');const [busy,setBusy]=useState(false);const [adding,setAdding]=useState(false);
 async function setLanguage(v:string){if(!v||v===s.curriculum_subject)return;if(explicit&&!confirm(t('De taal van deze leerling wijzigen naar {0}? De bestaande lesgegevens blijven bij deze leerling.',languageName(v))))return;
  const {error}=await supabase()!.from('students').update({curriculum_subject:v,updated_at:new Date().toISOString()}).eq('id',s.id);
  setMsg(error?(/duplicate|unique/i.test(error.message)?t('Deze leerling volgt {0} al bij jou als aparte taal. Open die taal in je leerlingenlijst.',languageName(v)):error.message):t('Taal opgeslagen: {0}. De leerling ziet dit na het (opnieuw) laden van het dashboard.',languageName(v)));if(!error)onChanged()}
 async function addLanguage(){if(!add)return;setBusy(true);const {data,error}=await supabase()!.rpc('teacher_add_language',{p_source:s.id,p_language:add});setBusy(false);
  if(error){setMsg(/LANGUAGE_EXISTS/.test(error.message)?t('Deze leerling volgt {0} al bij jou.',languageName(add)):/teacher_add_language|function/i.test(error.message)?t('Voer eerst supabase/v31.sql uit.'):error.message);return}
  setAdd('');setAdding(false);onChanged();onOpen(data as string)}
 const taken=new Set([derived,...siblings.map(subjectOf)]);
 return <div className="langbar" role="group" aria-label={t('Lestaal')}>
  <span className="lb-label"><LangIcon size={14} aria-hidden/> {t('Lestaal')}</span>
  <span className="lb-current"><Flag code={derived} size={18}/><Sel className="field compact" aria-label={t('Lestaal')} value={explicit?s.curriculum_subject!:''} onChange={e=>void setLanguage(e.target.value)}>{!explicit&&<option value="">{languageName(derived)} · {t('Kies een lestaal')}</option>}{LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</Sel></span>
  {!explicit&&<span className="lb-hint" title={t('Nu afgeleid van het vak of van de Lestaal in het klaslokaal.')}>{t('Kies een lestaal')}</span>}
  {siblings.map(x=><button key={x.id} type="button" className="lb-chip" onClick={()=>onOpen(x.id)} title={t('Open de lessen in {0}',languageName(subjectOf(x)))}><Flag code={subjectOf(x)} size={16}/>{languageName(subjectOf(x))}</button>)}
  {adding?<span className="lb-add"><Sel className="field compact" autoFocus aria-label={t('Taal toevoegen')} value={add} onChange={e=>setAdd(e.target.value)}><option value="">{t('Kies een taal…')}</option>{LANGUAGES.filter(l=>!taken.has(l.code)).map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</Sel><button className="button small" disabled={!add||busy} onClick={()=>void addLanguage()}>{t('Toevoegen')}</button><button className="iconbtn" aria-label={t('Annuleren')} onClick={()=>{setAdding(false);setAdd('')}}><X size={14}/></button></span>
   :<button type="button" className="lb-chip add" onClick={()=>setAdding(true)}><Plus size={14}/>{t('Taal')}</button>}
  <span className="lb-info" tabIndex={0} title={t('Elke taal heeft eigen lesgegevens. De leerling ziet de taal op het dashboard; de taal van de website staat hier los van.')} aria-label={t('Elke taal heeft eigen lesgegevens.')}><Info size={14}/></span>
  {msg&&<span className="lb-msg" role="status">{msg}</span>}
 </div>
}

function Page(){
 const {canTeach}=useAuth(),show=useQueryParam('toon'),student=useQueryParam('student');
 return canTeach&&show==='actief'&&!student?<ActiveStudents/>:<StudentsPage/>;   // v168: from the dashboard
}
function StudentsPage(){
 const {user,mode,canTeach}=useAuth();const router=useRouter();const selected=useQueryParam('student')||'';const wantNew=useQueryParam('nieuw')==='1';const tab=useQueryParam('tab');
 const kk='students:'+user?.id;const [items,setItems]=useState<StudentRecord[]>(()=>selected?[]:keptOf<StudentRecord[]>(kk)||[]);const [loaded,setLoaded]=useState(()=>!selected&&!!keptOf(kk));const [name,setName]=useState('');const [email,setEmail]=useState('');const [subject,setSubject]=useState('');const [lang,setLangRaw]=useState('nl');const setLang=(v:string)=>setLangRaw(v);const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);const [inviteLink,setInviteLink]=useState('');const [copied,setCopied]=useState(false);const [direct,setDirect]=useState(true);const [saveState,setSaveState]=useState('');
 const timers=useRef<Record<string,ReturnType<typeof setTimeout>>>({});const nameRef=useRef<HTMLInputElement>(null);const [setup,setSetup]=useState(false);const [showArchived,setShowArchived]=useState(false);const [levelFilter,setLevelFilter]=useState('all');const [find,setFind]=useState('');
 // v89: next planned lesson per student (one query); add form folded away until needed
 const doneToday=useDoneToday(items.filter(s=>!s.archived_at&&!!s.user_id&&!isTrial(s.email)).map(s=>s.id));const [soon,setSoon]=useState<Lesson[]>([]);const nextLessons=useMemo(()=>firstStart(perKid(soon,items)),[soon,items]);const [adding,setAdding]=useState(false);const [trialForm,setTrialForm]=useState(false);const trial=(s?:StudentRecord)=>isTrial(s?.email);
 useEffect(()=>{if(!user)return;let off=false;void supabase()!.from('lessons').select(LESSON_COLUMNS).eq('teacher_id',user.id).eq('status','scheduled').gte('starts_at',new Date().toISOString()).order('starts_at').limit(300)
  .then(r=>{if(!off&&!r.error)setSoon((r.data||[]) as Lesson[])});return()=>{off=true}},[user?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 async function setArchived(s:StudentRecord,archive:boolean){const {error}=await supabase()!.from('students').update({archived_at:archive?new Date().toISOString():null}).eq('id',s.id);if(error){setMessage(/archived_at/.test(error.message)?t("Database-update v28 ontbreekt: voer supabase/v28.sql uit."):error.message);return}setMessage(archive?t("{0} is gearchiveerd. Alle gegevens blijven bewaard.", s.name):t("{0} is weer actief.", s.name));await load();if(archive)select('')}
 async function unlink(s:StudentRecord){if(!confirm(t("Weet je zeker dat je deze leerling wilt ontkoppelen?")+'\n\n'+s.name+'\n'+t("Er wordt niets verwijderd: lessen, verslagen, woorden en huiswerk blijven bewaard. De leerling ziet dit profiel niet meer en kan niet meer in jouw klaslokaal. Je kunt later opnieuw koppelen door opnieuw uit te nodigen.")))return;const {error}=await supabase()!.rpc('teacher_unlink_student',{target:s.id});setMessage(error?error.message:t("Koppeling beëindigd."));await load()}
 async function hardDelete(s:StudentRecord){const typed=prompt(t("DEFINITIEF VERWIJDEREN\n\nDit verwijdert bij jou: lesnotities, bord en canvas, woordenlijst, leerdoelen, huiswerk, oefenresultaten, analyses en opnames van {0}. Dit kan niet ongedaan worden gemaakt.\nHet Google-account van de leerling en gegevens bij andere docenten blijven bestaan.\n\nTyp de naam \"{1}\" om te bevestigen:", s.name, s.name));if(typed===null)return;if(typed.trim()!==s.name.trim()){setMessage(t("Naam kwam niet overeen; niets verwijderd."));return}
  const db=supabase()!;let recs=await db.from('lesson_recordings').select('storage_path,teacher_track_path,student_track_path').eq('student_id',s.id);if(recs.error)recs=await db.from('lesson_recordings').select('storage_path').eq('student_id',s.id) as typeof recs;const files=(recs.data||[]).flatMap(r=>[r.storage_path,r.teacher_track_path,r.student_track_path]).filter(Boolean) as string[];if(files.length)await db.storage.from('recordings').remove(files);
  const {error}=await db.from('students').delete().eq('id',s.id);setMessage(error?t("Verwijderen mislukt: ")+error.message:t("{0} en alle bijbehorende lesgegevens zijn verwijderd.", s.name));if(!error){select('');await load()}}
 const load=useCallback(async()=>{const db=supabase();if(!db||!user)return;const [r,hist]=await Promise.all([loadStudents(db,{teacherId:user.id}),histories(db)]);if(r.error)setMessage(r.error);else if(!r.v27)setMessage(t(MIGRATION_HINT));const rows=r.data.map(s=>s.history||!hist.get(s.id)?s:{...s,history:hist.get(s.id)!});setItems(r.error?rows:keep(kk,rows));setLoaded(true)},[user,kk]);
 useEffect(()=>{void load()},[load]);useEffect(()=>{setInviteLink('');setSaveState('');setSetup(false)},[selected]);useEffect(()=>{if(wantNew)nameRef.current?.focus()},[wantNew]);
 const current=items.find(x=>x.id===selected);const kin=current?relatives(current,items):{languages:[],siblings:[]};const [sibFor,setSibFor]=useState('');
 // v101: the separate Tekstbord is replaced by the Canvas; a link to the old text stays only where there is text in it
 const [oldBoard,setOldBoard]=useState('');
 useEffect(()=>{setOldBoard('');const id=current?.id;if(!id)return;let off=false;void supabase()!.from('student_lesson_spaces').select('shared_board').eq('student_id',id).maybeSingle().then(r=>{if(!off&&String(r.data?.shared_board||'').trim())setOldBoard(id)});return()=>{off=true}},[current?.id]);
 const select=(id:string)=>router.push(id?'/leerlingen?student='+id:'/leerlingen');
 async function saveLevel(id:string,level:string){const before=items.find(x=>x.id===id)?.level??null;const put=(v:string|null)=>setItems(a=>a.map(x=>x.id===id?{...x,level:v}:x));put(level||null);
  const {error}=await supabase()!.from('students').update({level:level||null}).eq('id',id);if(error)put(before);setMessage(error?t('Opslaan mislukt: ')+error.message:'')}
 async function add(){const db=supabase();if(!db||!user||!name.trim()||!email.trim())return;setBusy(true);const lc=lang==='-'?'':lang;const row:{teacher_id:string;name:string;email:string;subject:string;curriculum_subject?:string}={teacher_id:user.id,name:name.trim(),email:email.trim().toLowerCase(),subject:subject.trim()||(lc?languageName(lc):'')};let {data,error}=await db.from('students').insert(lc?{...row,curriculum_subject:lc}:row).select('id').single();if(error&&/curriculum_subject/.test(error.message))({data,error}=await db.from('students').insert(row).select('id').single());setBusy(false);if(error){setMessage(/duplicate|unique/i.test(error.message)?(lc?t("Deze leerling volgt {0} al bij jou. Kies een andere taal of open de bestaande leerling.", languageName(lc)):t("Deze leerling (dit e-mailadres) staat al in je lijst.")):error.message);return}setMessage(t("Leerling opgeslagen. Als dit e-mailadres al een account heeft, ziet de leerling na inloggen een uitnodiging om te accepteren."));setName('');setEmail('');setSubject('');setLang('nl');await load();if(data)select(data.id)}
 async function invite():Promise<string>{if(!current)return '';setCopied(false);
  if(trial(current)){setBusy(true);setInviteLink('');const bad=await keyProblem(),url=bad?'':await trialUrl(current.id);setBusy(false);setMessage(url?'':bad||t('Het openen is niet gelukt. Controleer je internet en probeer het opnieuw.'));setInviteLink(url);return url}
  setBusy(true);const {data,error}=await supabase()!.rpc('create_student_invitation',{target_student:current.id});setBusy(false);if(error){setMessage(t("Uitnodiging mislukt: ")+error.message);return ''}const can=await fetch('/api/invitation',{method:'POST',body:JSON.stringify({token:data})}).then(r=>r.json().catch(()=>null)).catch(()=>null) as {state?:string}|null;setDirect(can?.state==='ask');setMessage(can?.state==='ask'?'':await keyProblem());const url=siteOrigin()+'/uitnodiging?token='+encodeURIComponent(data);setInviteLink(url);return url}
 function edit(field:Field,value:string){if(!current)return;const id=current.id;setItems(a=>a.map(x=>x.id===id?{...x,[field]:value}:x));setSaveState(t("Wijzigingen…"));clearTimeout(timers.current[field]);timers.current[field]=setTimeout(async()=>{const {error}=await supabase()!.from('students').update({[field]:value,updated_at:new Date().toISOString()}).eq('id',id);const bad=error?error.message:field==='history'&&!value?await clearNote(supabase()!,{historyOf:id}):'';setSaveState(bad?t("Opslaan mislukt: ")+bad:t("Opgeslagen ✓"))},700)}
 if(!canTeach||mode!=='teacher')return <div className="notice">{t("Leerlingbeheer is alleen beschikbaar in je docentprofiel")}{canTeach?t(" — wissel rechtsboven naar \"Docent\"."):'.'}</div>;
 const filled=current?FIELDS.filter(([f])=>!!current[f]).length:0;
 const inviteButton=current&&<button className="button secondary" disabled={busy} onClick={()=>void copySoon(invite()).then(setCopied)}><Link2 size={16}/> {trial(current)?t('Proefleslink'):t("Uitnodigingslink")}</button>;
 if(current)return <>
  {/* v230 (owner: calmer): who it is and what you do most; language, price, packages and managing are behind Instellingen */}
  <header className="student-head">
   <div className="ph-id">
    <button className="backlink" onClick={()=>select('')} aria-label={t("Alle leerlingen")} title={t("Alle leerlingen")}><ArrowLeft size={18}/></button>
    <Avatar userId={current.user_id} name={current.name} size={52}/>
    <div className="ph-text"><h1>{current.name}</h1>
     <div className="ph-meta">{current.level&&<span className={'ph-level '+levelClass(current.level)}>{current.level}</span>}<span className="ph-lang"><Flag code={subjectOf(current)} size={16}/> {languageName(subjectOf(current))}</span>{trial(current)?<span className="ph-level">{t('Proefles')}</span>:
      <span className={'ph-link '+(current.user_id?'ok':'wait')} title={current.user_id?t("Gekoppeld aan het account van de leerling."):t("Nog niet gekoppeld. De leerling ziet een uitnodiging zodra hij of zij inlogt met {0}. Je kunt ook een uitnodigingslink sturen.", current.email)}>{current.user_id?<><UserCheck size={13}/> {t("gekoppeld")}</>:<><UserX size={13}/> {t("niet gekoppeld")}</>}</span>}</div></div>
   </div>
   <div className="ph-actions"><Link className="button" href={'/klaslokaal/live?student='+encodeURIComponent(current.id)}><Video size={16}/> {t("Les starten")}</Link><Link className="button secondary" href={canvasHref(current.id)} title={t("Het Canvas van deze leerling openen, zonder les te starten")}><FileText size={16}/> {t("Canvas")}</Link>
    <button type="button" className="button secondary" title={t('AI-assistent')} aria-label={t('AI-assistent openen')} onClick={()=>window.dispatchEvent(new Event('teachy-assistant'))}><Sparkles size={16}/> {'AI'}</button>
    {!current.user_id&&inviteButton}<button type="button" className="button secondary ph-gear" aria-expanded={setup} aria-controls="student-setup" onClick={()=>setSetup(o=>!o)}><Settings2 size={16}/> {t('Instellingen')}</button></div>
   {(kin.languages.length>0||kin.siblings.length>0)&&<div className="ph-switch" role="group" aria-label={kin.siblings.length?t('Broer of zus'):t('Lestaal')}>{kin.languages.map(x=><button key={x.id} type="button" className="lb-chip" onClick={()=>select(x.id)} title={t('Open de lessen in {0}',languageName(subjectOf(x)))}><Flag code={subjectOf(x)} size={16}/>{languageName(subjectOf(x))}</button>)}{kin.siblings.map(x=><button key={x.id} type="button" className="lb-chip" onClick={()=>select(x.id)}><UsersRound size={14} aria-hidden/>{x.name}</button>)}</div>}
  </header>
  {setup&&<section className="card student-setup" id="student-setup" aria-label={t('Instellingen')}><div className="row between"><h3><Settings2 size={17} aria-hidden/> {t('Instellingen')}</h3><button type="button" className="iconbtn" aria-label={t('Sluiten')} onClick={()=>setSetup(false)}><X size={17}/></button></div>
   {!trial(current)&&<p className="row ss-mail"><Mail size={15} aria-hidden/><span className="muted">{t('E-mailadres')}</span><b>{current.email}</b></p>}
   <LanguageBar key={current.id+(current.curriculum_subject||'')} s={current} siblings={kin.languages} onChanged={()=>void load()} onOpen={id=>select(id)}/>
   <StudentPrice key={'price-'+current.id} studentId={current.id}/>
   <StudentPackages key={'pack-'+current.id} studentId={current.id}/>
   {(!!current.user_id||oldBoard===current.id)&&<div className="row wrap">{!!current.user_id&&inviteButton}{oldBoard===current.id&&<Link className="button secondary small" href={'/lesruimte?student='+encodeURIComponent(current.id)} title={t("Oud tekstbord (alleen lezen en kopiëren)")}>{t("Oud tekstbord")}</Link>}</div>}
   {/* rarely used: folded away, every action and its explanation (tooltip) kept */}
   <details className="card danger-zone"><summary><h3>{t("Leerling beheren")}</h3></summary><div className="manage-row">
    {!trial(current)&&<button className="button secondary small" title={t('Zelfde e-mailadres en dezelfde login, maar een eigen profiel, eigen lessen en een eigen klaslokaal. De ouder hoeft niets te doen.')} onClick={()=>{setSibFor(current.id);setSetup(false);window.scrollTo({top:0,behavior:'smooth'})}}>{t('Broer of zus toevoegen')}</button>}
    <button className="button secondary small" title={current.archived_at?t("Zet de leerling terug in je actieve lijst."):t("Haalt de leerling uit je actieve lijst. Alle gegevens blijven bewaard en de leerling houdt toegang.")} onClick={()=>void setArchived(current,!current.archived_at)}>{current.archived_at?t("Herstellen"):t("Archiveren")}</button>
    <button className="button secondary small" title={t("Beëindigt de koppeling met het account van de leerling. Jij houdt de lesgegevens; de leerling ziet dit profiel niet meer.")} disabled={!current.user_id} onClick={()=>void unlink(current)}>{t("Ontkoppelen")}</button>
    <button className="button danger small" title={t("Verwijdert alle lesgegevens van deze leerling bij jou, inclusief opnames. Het account van de leerling en relaties met andere docenten blijven bestaan. Huiswerkbijlagen die de leerling zelf uploadde, blijven in de opslag van de leerling.")} onClick={()=>void hardDelete(current)}>{t("Definitief verwijderen…")}</button>
   </div></details>
  </section>}
  {sibFor===current.id&&<SiblingForm key={current.id} s={current} onClose={()=>setSibFor('')} onDone={(id,n)=>{setSibFor('');setMessage(t('{0} is toegevoegd, met hetzelfde e-mailadres.',n));void load().then(()=>select(id))}}/>}
  {message&&<p className="muted small" role="status">{message}</p>}
  {inviteLink&&trial(current)&&<section className="card invite"><h3>{t('Proefles voor {0}',current.name)}</h3><TrialUrl key={inviteLink} url={inviteLink} name={current.name} copied={copied}/></section>}
  {trial(current)&&!current.archived_at&&<TrialNext key={current.id} student={current} taken={m=>items.some(x=>x.id!==current.id&&x.email.toLowerCase()===m)} onArchive={()=>void setArchived(current,true)} onDone={()=>{setInviteLink('');void load().then(()=>setMessage(t('{0} is nu je leerling. Klik op Uitnodigingslink en stuur die link.',current.name)))}}/>}
  {inviteLink&&!trial(current)&&<section className="card invite"><h3>{t("Persoonlijke uitnodigingslink")}</h3><p className="muted">{direct?t("De leerling klikt op “Ja, naar de les” en is meteen in je klaslokaal, zonder account te maken. De link blijft werken, ook op een ander apparaat. Heeft {0} al een eigen account, dan logt de leerling daarmee in. Stuur de link alleen naar de leerling zelf.", current.email):t("Let op: direct binnenkomen werkt nog niet. Tot die tijd moet de leerling inloggen met {0}.", current.email)}</p><LinkRow key={inviteLink} url={inviteLink} copied={copied} label={t("Persoonlijke uitnodigingslink")}/></section>}
  {current.archived_at&&<div className="notice">{t("Deze leerling is gearchiveerd en staat niet in je actieve lijst.")} <button className="button small" onClick={()=>void setArchived(current,false)}>{t("Herstellen")}</button></div>}
  <StudentWorkspace studentId={current.id} viewer="teacher" student={current} initialTab={tab} planned={all=><PlannedLessons key={current.id} student={current} siblings={kin.siblings} all={all}/>} earned={<StudentEarned key={current.id} student={current} siblings={kin.siblings}/>} intro={<details className="card fold profile-fields"><summary><h3><NotebookText size={16} aria-hidden/> {t("Doelen en notities")}</h3><small className="muted" role="status">{saveState||(filled?t('{0} ingevuld',filled):t('Nog leeg'))}</small></summary><div className="grid2">{FIELDS.map(([f,l,ph])=><label key={f} className="stack"><span className="label">{t(l)}</span><textarea className="field" rows={3} placeholder={t(ph)} value={current[f]||''} onChange={e=>edit(f,e.target.value)}/></label>)}</div></details>}/>
 </>;
 const active=items.filter(s=>!s.archived_at),archived=items.filter(s=>s.archived_at),listed=showArchived?archived:active;
 const levels=listed.map(s=>levelOf(s.level)),lvl=levels.includes(levelFilter)?levelFilter:'all',q=listed.length>8?find.trim().toLowerCase():'';
 const found=listed.filter(s=>(lvl==='all'||levelOf(s.level)===lvl)&&(!q||s.name.toLowerCase().includes(q)));
 return <>
  <div className="page-head ph tone-violet"><PageIcon icon={Users}/><div><h1>{t("Mijn leerlingen")}</h1><p className="muted">{t("Elke leerling heeft een eigen klaslokaal met bord, notities, woorden, huiswerk en opnames.")}</p></div>
   {!(adding||wantNew||trialForm)&&<div className="row"><button className="button secondary" onClick={()=>setTrialForm(true)}><Ticket size={16}/> {t('Proefles')}</button><button className="button" onClick={()=>{setAdding(true);setTimeout(()=>nameRef.current?.focus(),0)}}><Plus size={16}/> {t("Leerling toevoegen")}</button></div>}</div>
  {trialForm&&!adding&&!wantNew&&user&&<TrialForm teacher={user.id} onClose={()=>setTrialForm(false)} onMade={()=>void load()}/>}
  {message&&<p className="muted" role="status">{message}</p>}
  {(adding||wantNew)&&<section className="card"><div className="row between"><h3><Plus size={17}/> {t("Leerling toevoegen")}</h3><button className="iconbtn" aria-label={t("Sluiten")} onClick={()=>{setAdding(false);if(wantNew)router.push('/leerlingen')}}><X size={16}/></button></div><p className="muted">{t("Gebruik het e-mailadres waarmee de leerling inlogt (bijvoorbeeld Google). Iemand die zelf docent is, kan zo ook bij jou leerling zijn met hetzelfde account.")}</p>
   <form className="row" onSubmit={e=>{e.preventDefault();void add()}}><input ref={nameRef} className="field" placeholder={t("Naam")} value={name} onChange={e=>setName(e.target.value)} required/><input className="field" type="email" placeholder={t("E-mailadres")} value={email} onChange={e=>setEmail(e.target.value)} required/><Sel className="field" aria-label={t("Taal")} value={lang} onChange={e=>setLang(e.target.value)}><option value="">{t("Taal kiezen…")}</option>{LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}<option value="-">{t("Ander vak (geen taal)")}</option></Sel><input className="field" placeholder={t("Vak / niveau (optioneel), bijv. B1")} value={subject} onChange={e=>setSubject(e.target.value)}/><button className="button" disabled={busy} type="submit">{t("Toevoegen")}</button></form></section>}
  <div className="chipbar list-toggle"><button aria-pressed={!showArchived} onClick={()=>setShowArchived(false)}>{t("Actief ({0})", active.length)}</button><button aria-pressed={showArchived} onClick={()=>setShowArchived(true)}>{t("Gearchiveerd ({0})", archived.length)}</button></div>
  {/* v143 (owner): a click on the card goes straight to the profile, nothing folds open. v187: colour and filter per level */}
  <div className="list-tools"><LevelBar levels={levels} value={lvl} onChange={setLevelFilter}/>{listed.length>8&&<input className="field" type="search" placeholder={t('Zoek een leerling')} aria-label={t('Zoek een leerling')} value={find} onChange={e=>setFind(e.target.value)}/>}</div>
  <div className="profile-grid">{found.map(s=><StudentCard key={s.id} s={s} next={nextLessons.get(s.id)} done={doneToday?.has(s.id)} onLevel={v=>void saveLevel(s.id,v)}/>)}</div>
  {!!listed.length&&!found.length&&<p className="muted">{t('Geen leerling gevonden.')}</p>}
  {!loaded&&!listed.length&&<div className="loader small"/>}
  {loaded&&!listed.length&&<p className="muted">{showArchived?t("Geen gearchiveerde leerlingen."):t("Nog geen actieve leerlingen.")}</p>}
 </>
}
export default function Students(){return <Nav><Suspense fallback={<div className="loader small"/>}><Page/></Suspense></Nav>}
