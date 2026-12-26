'use client';
import {useEffect,useState} from 'react';
import {Sel} from '../components/Dropdown';
import Link from 'next/link';
import {useAuth} from '../components/Auth';
import {useQueryParam} from '../lib/useQuery';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {ExerciseForm,ExercisePlayer,type ExerciseSet,type ExerciseItem} from '../components/Learning';
import {HomeworkDraft} from '../components/HomeworkDraft';
import {McEditor} from '../components/McEditor';
import {fourOptions,setIssues as setIssues_} from '../lib/homeworkCheck';
import {t, locale} from '../lib/i18n';
import {hwKind,hwStatusOf,hwProgress,dueIn,hwAnswers,hwScore,type HwKind,type HwStatus,type HwAnswer} from '../lib/homework';
import {DailyDone} from '../components/DailyDone';
import {Gapped} from '../components/ExerciseBits';
import {judge} from '../lib/exercise';
import {refreshOpenHomework} from '../components/OpenHomework';
import {BookA,CheckCircle2,Clock,Languages,PenLine,BookOpen,ClipboardList,CalendarClock} from 'lucide-react';
type Assignment={id:string;student_id:string;title:string;instructions:string;published_at:string|null;exercises?:ExerciseSet|null;origin?:string;due_at?:string|null};
const asText=(s:ExerciseSet)=>s.items.map((it,i)=>`${i+1}. ${it.passage?it.passage+'\n':''}${it.prompt}${it.options.length?'\n   '+it.options.join(' / '):''}`).join('\n\n');
const ITEM_TYPES:ExerciseItem['type'][]=['fill_in','correct_error','multiple_choice','make_sentence','translate','conjugate','order','write','reading'];
/** v113: Dutch names of the exercise types in the editor (never the internal keys). */
const TYPE_LABEL:Record<ExerciseItem['type'],string>={fill_in:'Invulzin',correct_error:'Fout verbeteren',multiple_choice:'Meerkeuze',make_sentence:'Zin maken',translate:'Vertalen',conjugate:'Vervoegen',order:'Woordvolgorde',write:'Schrijfopdracht',reading:'Begrijpend lezen'};

/** Teacher edits an unpublished exercise set before approving it. Nothing is visible to the student until published. */
function DraftEditor({a,onSaved,onPublish}:{a:{id:string;title:string;exercises:ExerciseSet};onSaved:(m:string)=>void;onPublish:()=>void}){
 const [set,setSet]=useState<ExerciseSet>({...a.exercises,title:a.title});const [busy,setBusy]=useState(false);const [dirty,setDirty]=useState(false);
 const up=(i:number,p:Partial<ExerciseItem>)=>{setDirty(true);setSet(s=>({...s,items:s.items.map((x,j)=>j===i?{...x,...p}:x)}))};
 // v77: saving returns whether it worked; publishing happens ONLY after a successful save of a valid set (input is kept on errors)
 const [issues,setIssues]=useState<{index:number;issues:string[]}[]>([]);
 async function save():Promise<boolean>{setBusy(true);const clean={...set,items:set.items.map(it=>it.type==='multiple_choice'?{...it,options:fourOptions(it.options).map(x=>x.trim()),answer:it.answer.trim()}:it)};
  const {error}=await supabase()!.from('assignments').update({title:clean.title.slice(0,200)||t('Huiswerk'),exercises:clean,instructions:asText(clean)}).eq('id',a.id);setBusy(false);if(!error)setDirty(false);
  onSaved(error?t('Opslaan mislukt: {0}. Je wijzigingen staan nog hier; probeer het opnieuw.',error.message):t('Huiswerkconcept opgeslagen.'));return !error}
 async function approve(){const bad=setIssues_(set.items);setIssues(bad);if(bad.length){onSaved(t('Controleer eerst {0} vraag/vragen hieronder.',bad.length));return}
  if(dirty&&!(await save()))return;onPublish()}
 return <div className="ai-draft">
  <input className="field" value={set.title} onChange={e=>{setDirty(true);setSet({...set,title:e.target.value})}} aria-label={t('Titel')}/>
  {set.items.map((it,i)=><div key={i} className="ex-item"><div className="ex-num">{i+1}</div><div className="grow" style={{display:'grid',gap:6}}>
   <Sel className="field" value={it.type} onChange={e=>{const ty=e.target.value as ExerciseItem['type'];up(i,{type:ty,...(ty==='multiple_choice'?{options:fourOptions(it.options)}:{})})}} aria-label={t('Soort oefening')}>{ITEM_TYPES.map(k=><option key={k} value={k}>{t(TYPE_LABEL[k])}</option>)}</Sel>
   <textarea className="field" rows={2} value={it.prompt} onChange={e=>up(i,{prompt:e.target.value})} aria-label={t('Opdracht')}/>
   {it.type==='multiple_choice'?<McEditor options={it.options} answer={it.answer} onChange={p=>up(i,p)}/>
    :<input className="field" value={it.answer} placeholder={t('Juist antwoord')} onChange={e=>up(i,{answer:e.target.value})}/>}
   {issues.find(x=>x.index===i)?.issues.map(m=><small key={m} className="danger-text">{t(m)}</small>)}
   <input className="field" value={it.explanation} placeholder={t('Uitleg of beoordelingsrichtlijn')} onChange={e=>up(i,{explanation:e.target.value})}/>
  </div><button className="iconbtn danger" title={t('Verwijderen')} onClick={()=>{setDirty(true);setSet(s=>({...s,items:s.items.filter((_,j)=>j!==i)}))}}>{t('×')}</button></div>)}
  <button className="button small secondary" onClick={()=>{setDirty(true);setSet(s=>({...s,items:[...s.items,{type:'fill_in',prompt:'',passage:'',options:[],answer:'',accept:[],explanation:''}]}))}}>{t('+ Oefening toevoegen')}</button>
  <div className="row"><button className="button secondary" disabled={busy||!dirty} onClick={()=>void save()}>{t('Concept opslaan')}</button><button className="button" disabled={busy||!set.items.length} onClick={()=>void approve()}>{t('Klaarzetten voor je leerling')}</button></div>
 </div>
}
const KIND_LABEL:Record<HwKind,string>={grammatica:'Grammatica',woorden:'Woorden',schrijven:'Schrijven',lezen:'Lezen',opdracht:'Huiswerk'};
const STATUS_LABEL:Record<HwStatus,string>={concept:'Concept',review:'Concept',published:'Klaargezet',submitted:'Ingeleverd',feedback:'Feedback gegeven',open:'Open',late:'Te laat'};
/** v44: card head — kind (colour + icon), title, status, deadline and progress. */
function HwHead({a,subs,teacher,onDue}:{a:Assignment;subs:Submission[];teacher:boolean;onDue:(v:string)=>void}){
 const k=hwKind(a.exercises);const st=hwStatusOf(a,subs,teacher);const d=dueIn(a.due_at);const p=hwProgress(subs);const Icon=k==='grammatica'?BookA:k==='woorden'?Languages:k==='schrijven'?PenLine:k==='lezen'?BookOpen:ClipboardList;
 const label=st==='feedback'&&!teacher?t('Feedback ontvangen'):t(STATUS_LABEL[st]);
 return <header className="hw-head44">
  <span className="hw-ico" aria-hidden><Icon size={17}/></span>
  <div className="hw-main"><span className="hw-kind">{t(KIND_LABEL[k])}{a.exercises?.items?.length?' · '+t('{0} oefeningen',a.exercises.items.length):''}</span><h3>{a.title}</h3>
   <div className="hw-meta"><span className={'hw-st st-'+st}>{label}</span>
    {d&&<span className={'hw-due'+(d.days<0&&!subs.length?' late':d.days<=1&&!subs.length?' soon':'')}><CalendarClock size={13} aria-hidden/> {d.days<0?t('{0} dagen te laat',-d.days):d.days===0?t('Vandaag inleveren'):d.days===1?t('Morgen inleveren'):t('Nog {0} dagen',d.days)}</span>}
    {teacher&&<label className="hw-due-edit"><span className="sr-only">{t('Deadline')}</span><CalendarClock size={13} aria-hidden/><input type="date" value={a.due_at?new Date(a.due_at).toLocaleDateString('en-CA'):''} onChange={e=>onDue(e.target.value)} aria-label={t('Deadline')}/></label>}</div></div>
  {(subs.length>0||(!teacher&&!!a.published_at))&&<div className="hw-prog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={t('Voortgang')}><span style={{width:`${Math.max(p?6:0,p)}%`}}/><small>{p}%</small></div>}
 </header>
}
/** v113: the exercises as cards; with a submission, below each one in blue what the learner did (and whether it was right). */
const OPEN_TYPES=new Set(['write','make_sentence','reading']);
function DoneLine({s,teacher}:{s:Submission;teacher:boolean}){const sc=hwScore(s.answer);
 return <p className="hw-done"><CheckCircle2 size={17} aria-hidden/> <b>{teacher?t('Gemaakt door de leerling'):t('Ingeleverd')}</b> <span><Clock size={13} aria-hidden/> {new Date(s.submitted_at).toLocaleString(locale(),{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span>{sc&&<span className="hw-score">{t('{0} van {1} goed',sc.score,sc.total)}</span>}</p>}
function HwItems({set,answers,teacher,sub}:{set:ExerciseSet;answers:HwAnswer[]|null;teacher:boolean;sub?:Submission}){
 return <>{sub?<DoneLine s={sub} teacher={teacher}/>:teacher&&<p className="hw-notyet"><Clock size={15} aria-hidden/> {t('Nog niet gemaakt')}</p>}<ol className="hw-items">{set.items.map((it,i)=>{const a=answers?.[i];
  /* older submissions have no stored verdict: closed items are judged here like the player does */
  const r=a?(a.result??(!OPEN_TYPES.has(it.type)&&!it.open&&a.given&&it.answer?(()=>{const v=judge(a.given,[it.answer,...(it.accept||[])]);return v==='correct'||v==='accent'?v:it.type==='correct_error'||it.type==='translate'?null:'wrong'})():null)):null;const mc=it.type==='multiple_choice'&&it.options.length>0;
  return <li key={i} className={'hw-item'+(a?' r-'+(r||'open'):'')}><span className="ex-num" aria-hidden>{i+1}</span><div className="grow">
   {it.passage&&<blockquote className="passage">{it.passage}</blockquote>}
   <p className="hw-q"><Gapped text={it.prompt}/></p>
   {mc&&<div className="hw-opts">{it.options.map(o=><span key={o} className={'hw-opt'+((teacher||answers)&&o===it.answer?' right':'')+(a&&o===a.given&&o!==it.answer?' chosen':'')}>{o}</span>)}</div>}
   {!mc&&teacher&&!answers&&it.answer&&<p className="hw-key"><small>{t('Juist antwoord')}:</small> {it.answer}</p>}
   {a&&<div className="hw-given"><div className="hw-given-head"><span>{teacher?t('Antwoord van de leerling'):t('Jouw antwoord')}</span>
     <b className={'hw-verdict v-'+(r||'open')}>{r==='correct'?t('✓ Goed'):r==='accent'?t('≈ Bijna (accenten)'):r==='wrong'?t('✗ Fout'):a.given?t('Nakijken door docent'):''}</b></div>
    <p className="hw-given-text">{a.given||<i className="muted">{t('Niet ingevuld')}</i>}</p>
    {r==='wrong'&&it.answer&&<p className="hw-key"><small>{t('Juist antwoord')}:</small> {it.answer}</p>}</div>}
  </div></li>})}</ol></>
}
type Submission={id:string;assignment_id:string;answer:string;file_path:string|null;file_name:string|null;submitted_at:string;teacher_feedback:string|null;feedback_published_at:string|null};
export default function Homework({studentId,teacher}:{studentId:string;teacher:boolean}){
 const topicParam=useQueryParam('onderwerp'); // v68: "Huiswerk over dit onderwerp" from the learning line
 const {user}=useAuth();const [assignments,setAssignments]=useState<Assignment[]>([]);const [submissions,setSubmissions]=useState<Submission[]>([]);const [title,setTitle]=useState('');const [instructions,setInstructions]=useState('');const [answers,setAnswers]=useState<Record<string,string>>({});const [files,setFiles]=useState<Record<string,File|null>>({});const [drafts,setDrafts]=useState<Record<string,string>>({});const [reviews,setReviews]=useState<Record<string,string>>({});const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);const [aiSet,setAiSet]=useState<ExerciseSet|null>(null);const [playing,setPlaying]=useState<string|null>(null);const [sessions,setSessions]=useState<Record<string,{items?:{given?:string;result?:string|null}[]}>>({});
 async function load(){const db=supabase();if(!db||!user)return;let a=await db.from('assignments').select('id,student_id,title,instructions,published_at,exercises,origin,due_at').eq('student_id',studentId).order('created_at',{ascending:false});if(a.error&&/due_at/.test(a.error.message))a=await db.from('assignments').select('id,student_id,title,instructions,published_at,exercises,origin').eq('student_id',studentId).order('created_at',{ascending:false}) as typeof a;/* v44: deadline optional until v44.sql */if(a.error&&/exercises|origin|column/i.test(a.error.message))a=await db.from('assignments').select('id,student_id,title,instructions,published_at').eq('student_id',studentId).order('created_at',{ascending:false}) as typeof a;if(a.error){setMessage(a.error.message);return}/* v163: drafts the AI once made after a lesson stay stored, but there is nothing to approve any more */a.data=(a.data||[]).filter(x=>x.published_at||x.origin!=='ai_analysis');setAssignments(a.data||[]);const ids=(a.data||[]).map(x=>x.id);if(!ids.length){setSubmissions([]);return}const s=await db.from('homework_submissions').select('id,assignment_id,answer,file_path,file_name,submitted_at,teacher_feedback,feedback_published_at').in('assignment_id',ids).order('submitted_at',{ascending:false});if(s.error)setMessage(s.error.message);else setSubmissions(s.data||[]);
  /* v113: the saved homework session holds the per-exercise result (incl. the check of open answers) */
  const ps=await db.from('practice_sessions').select('assignment_id,details,created_at').in('assignment_id',ids).eq('kind','homework').order('created_at',{ascending:true});const m:Record<string,{items?:{given?:string;result?:string|null}[]}>={};for(const r of ps.data||[])if(r.assignment_id&&r.details)m[r.assignment_id]=r.details as {items?:{given?:string;result?:string|null}[]};setSessions(m)}
 useEffect(()=>{void load()},[studentId,user?.id]);
 async function saveAi(){if(!aiSet)return;const bad=setIssues_(aiSet.items);if(bad.length){setMessage(t('Controleer eerst {0} vraag/vragen hieronder.',bad.length));return}setBusy(true);const text=asText(aiSet); // v77: a failed save keeps the draft on screen (aiSet is only cleared on success)
  const {error}=await supabase()!.from('assignments').insert({student_id:studentId,title:aiSet.title.slice(0,200),instructions:text,exercises:aiSet,origin:'ai',published_at:new Date().toISOString()});setBusy(false);
  setMessage(error?error.message:t('Klaargezet. Je leerling ziet het nu.'));if(!error){setAiSet(null);await load()}}
 async function submitInteractive(a:Assignment,score:number,total:number,given:string[]){if(!user)return;const answer=`Interactief gemaakt: ${score}/${total} automatisch goed.\n\n`+(a.exercises?.items||[]).map((it,i)=>`${i+1}. ${it.prompt}\n   Antwoord: ${given[i]||'—'}`).join('\n');
  const {error}=await supabase()!.from('homework_submissions').insert({assignment_id:a.id,student_user_id:user.id,answer});setMessage(error?error.message:t("Huiswerk ingeleverd! Je docent ziet je antwoorden en score."));refreshOpenHomework();await load()} async function create(){if(!title.trim()||!instructions.trim())return;setBusy(true);const {error}=await supabase()!.from('assignments').insert({student_id:studentId,title:title.trim(),instructions:instructions.trim(),published_at:new Date().toISOString()});setBusy(false);setMessage(error?error.message:t('Klaargezet. Je leerling ziet het nu.'));if(!error){setTitle('');setInstructions('');await load()}}
 async function publish(id:string){const {error}=await supabase()!.from('assignments').update({published_at:new Date().toISOString()}).eq('id',id);setMessage(error?error.message:t('Klaargezet. Je leerling ziet het nu.'));await load()}
 async function submit(a:Assignment){if(!user)return;const answer=answers[a.id]?.trim()||'';const file=files[a.id];if(!answer&&!file){setMessage(t("Vul een antwoord in of kies een bestand"));return}setBusy(true);let path:string|null=null;if(file){if(file.size>10*1024*1024||!['application/pdf','image/png','image/jpeg','text/plain'].includes(file.type)){setBusy(false);setMessage(t("Alleen PDF, PNG, JPG of TXT tot 10 MB"));return}path=`${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;const upload=await supabase()!.storage.from('homework').upload(path,file,{contentType:file.type});if(upload.error){setBusy(false);setMessage(upload.error.message);return}}
 const {error}=await supabase()!.from('homework_submissions').insert({assignment_id:a.id,student_user_id:user.id,answer,file_path:path,file_name:file?.name||null});setBusy(false);setMessage(error?error.message:t("Huiswerk ingeleverd!"));if(!error){refreshOpenHomework();await load()}}
 async function generate(a:Assignment,s:Submission){setBusy(true);const db=supabase()!;const res=await authFetch(db,'/api/homework-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({submissionId:s.id})});const json=await res.json().catch(()=>({error:t('Fout {0}',res.status)}));setBusy(false);if(!res.ok){setMessage(json.error||t("AI-fout"));return}setDrafts(x=>({...x,[s.id]:json.feedback}));setReviews(x=>({...x,[s.id]:json.feedback}));setMessage(t('AI-concept gemaakt. Lees de tekst na voor je hem stuurt.'))}
 async function saveReview(s:Submission,publish:boolean){const {error}=await supabase()!.rpc('save_homework_review',{sid:s.id,draft:drafts[s.id]||null,feedback:reviews[s.id]||'',publish});setMessage(error?error.message:publish?t('Feedback verstuurd'):t("Conceptfeedback opgeslagen"));await load()}
 async function openFile(s:Submission){if(!s.file_path)return;const db=supabase()!;if(teacher){const res=await authFetch(db,'/api/homework-file',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({submissionId:s.id})});const j=await res.json().catch(()=>({error:t('Fout {0}',res.status)}));if(j.url)window.open(j.url,'_blank','noopener,noreferrer');else setMessage(j.error||t("Bestand niet beschikbaar"))}else{const {data,error}=await db.storage.from('homework').createSignedUrl(s.file_path,60);if(error)setMessage(error.message);else window.open(data.signedUrl,'_blank','noopener,noreferrer')}}
 return <section className="card hw-section"><h2>{t('Dagelijkse oefeningen')}</h2><DailyDone studentId={studentId} teacher={teacher}/>
 {message&&<p className="muted" role="status">{message}</p>}{teacher&&<details className="hw-extra" open={!!topicParam||undefined}><summary>{t('Zelf extra huiswerk geven')}</summary><div className="ai-homework">
  {/* v40: the compact generator card is always visible (no extra toggle) */}
  {!aiSet&&<ExerciseForm studentId={studentId} teacher onReady={setAiSet} initialTopic={topicParam||undefined}/>}
  {aiSet&&<div className="ai-draft"><input className="field" value={aiSet.title} onChange={e=>setAiSet({...aiSet,title:e.target.value})}/><HomeworkDraft set={aiSet} studentId={studentId} onChange={setAiSet}/>
   <div className="row"><button className="button" disabled={busy||!aiSet.items.length} onClick={()=>void saveAi()}>{t('Klaarzetten voor je leerling')}</button><button className="button secondary" onClick={()=>setAiSet(null)}>{t("Opnieuw")}</button></div></div>}</div>
 <details className="hw-manual"><summary>{t("Nieuwe opdracht")}</summary><div style={{display:'grid',gap:8,marginTop:8}}><input className="field" placeholder={t("Titel")} value={title} onChange={e=>setTitle(e.target.value)}/><textarea className="field" rows={5} placeholder={t("Opdracht en vragen")} value={instructions} onChange={e=>setInstructions(e.target.value)}/><button className="button" disabled={busy||!title.trim()||!instructions.trim()} onClick={()=>void create()}>{t('Klaarzetten voor je leerling')}</button></div></details></details>}
 {assignments.length>0&&<h3>{t('Extra huiswerk')}</h3>}{assignments.map(a=><article key={a.id} className={'hw-card44 hwk-'+hwKind(a.exercises)}><HwHead a={a} subs={submissions.filter(s=>s.assignment_id===a.id)} teacher={teacher} onDue={async v=>{const {error}=await supabase()!.from('assignments').update({due_at:v?new Date(v+'T23:59:00').toISOString():null}).eq('id',a.id);setMessage(error?(/due_at/.test(error.message)?t('Deadline nog niet beschikbaar: voer supabase/v44.sql uit.'):error.message):v?t('Deadline opgeslagen.'):t('Deadline verwijderd.'));await load()}}/>{a.origin==='ai_analysis'&&teacher&&<p className="muted small-print">{t('Gemaakt uit de AI-lesanalyse: alleen oefeningen over behandelde stof.')}</p>}
 {teacher&&!a.published_at&&a.exercises?.items?.length?<DraftEditor a={{id:a.id,title:a.title,exercises:a.exercises}} onSaved={m=>{setMessage(m);void load()}} onPublish={()=>void publish(a.id)}/>:a.exercises?.items?.length&&(teacher||submissions.some(s=>s.assignment_id===a.id))?<HwItems set={a.exercises} teacher={teacher} sub={submissions.find(x=>x.assignment_id===a.id)} answers={(()=>{const s=submissions.find(x=>x.assignment_id===a.id);return s?hwAnswers(a.exercises!.items,sessions[a.id],s.answer):null})()}/>:a.exercises?.items?.length?null:<p style={{whiteSpace:'pre-wrap'}}>{a.instructions}</p>}
 {teacher&&!a.published_at&&!a.exercises?.items?.length&&<button className="button" onClick={()=>void publish(a.id)}>{t('Klaarzetten voor je leerling')}</button>}
{!teacher&&a.exercises?.items?.length&&!submissions.some(s=>s.assignment_id===a.id)?(playing===a.id?<ExercisePlayer set={a.exercises} studentId={studentId} kind="homework" assignmentId={a.id} onFinish={(sc,tot,given)=>void submitInteractive(a,sc,tot,given)}/>:<button className="button" onClick={()=>setPlaying(a.id)}>{t("Maak dit huiswerk interactief")}</button>):null}
 {!teacher&&!a.exercises?.items?.length&&<div style={{display:'grid',gap:8}}><textarea className="field" rows={4} placeholder={t("Schrijf je antwoorden…")} value={answers[a.id]||''} onChange={e=>setAnswers(x=>({...x,[a.id]:e.target.value}))}/><label>{t("Bijlage (PDF, afbeelding of TXT, max. 10 MB)")} <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={e=>setFiles(x=>({...x,[a.id]:e.target.files?.[0]||null}))}/></label><button className="button" disabled={busy} onClick={()=>void submit(a)}>{t("Huiswerk inleveren")}</button></div>}
 {submissions.filter(s=>s.assignment_id===a.id).map(s=><div key={s.id} className="hw-sub">{a.exercises?.items?.length&&hwScore(s.answer)?<b className="hw-sub-h">{teacher?t('Jouw feedback'):t('Feedback')}</b>:<><DoneLine s={s} teacher={teacher}/><p style={{whiteSpace:'pre-wrap'}}>{s.answer}</p></>}{s.file_path&&<button className="button secondary" onClick={()=>void openFile(s)}>{t("Open bijlage:")} {s.file_name}</button>}{teacher?<div style={{display:'grid',gap:8,marginTop:12}}><button className="button secondary" disabled={busy} onClick={()=>void generate(a,s)}>{t("AI-conceptfeedback maken (tekst)")}</button><textarea className="field" rows={7} placeholder={t('Schrijf feedback voor je leerling')} value={reviews[s.id]??s.teacher_feedback??''} onChange={e=>setReviews(x=>({...x,[s.id]:e.target.value}))}/><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="button secondary" onClick={()=>void saveReview(s,false)}>{t("Bewaar concept")}</button><button className="button" onClick={()=>void saveReview(s,true)}>{t('Stuur naar je leerling')}</button></div></div>:s.feedback_published_at?<p style={{whiteSpace:'pre-wrap'}}><strong>{t("Feedback docent:")}</strong> {s.teacher_feedback}</p>:<p className="muted">{t("Feedback volgt na controle door je docent.")}</p>}</div>)}
 </article>)}</section>
}
