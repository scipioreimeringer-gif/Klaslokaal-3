'use client';
// v182 (owner): Lesmateriaal is one page: the learning line, with the lesson slides at each topic (v179: lib/curriculum/lessons.ts). A level has the
// same colour as on the student cards. Uploading, putting ready for a student and own goals work as before (v174, v28).
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Check,Plus,Presentation,Trash2,Upload,Users,LibraryBig} from 'lucide-react';
import {PageIcon} from './PageIcon';
import {supabase} from '../lib/supabase';
import {getLang,t} from '../lib/i18n';
import {useAuth} from './Auth';
import {Sel} from './Dropdown';
import {Flag} from './Flag';
import {LEVELS,SKILLS,SUBJECTS,type Goal} from '../lib/learning';
import {goalTitle,visibleGoals} from '../lib/curriculum/topics';
import {lessonIndex} from '../lib/curriculum/lessons';
import {loadStudents,type StudentRecord} from '../lib/data';
import {levelClass} from '../lib/tone';
import {LibraryViewer} from './LibraryViewer';
import {itemLabel,loadLibrary,planUpload,saveLesson,type LibraryItem} from '../lib/library';

const KEY='teachy-material';
const EMPTY={title:'',description:'',skill:'grammatica'};

export function TeachingMaterial(){
 const {user,role}=useAuth();const uid=user?.id;const admin=role==='admin';
 const [items,setItems]=useState<LibraryItem[]|null>(null);const [goals,setGoals]=useState<{subject:string;rows:Goal[]}|null>(null);const [students,setStudents]=useState<StudentRecord[]>([]);
 const [subject,setSubject]=useState('nl');const [level,setLevel]=useState('A1');const [q,setQ]=useState('');const [sid,setSid]=useState('');const [given,setGiven]=useState<Set<string>>(new Set());
 const [msg,setMsg]=useState('');const [busy,setBusy]=useState('');const [all,setAll]=useState(true);const [open,setOpen]=useState<LibraryItem|null>(null);const [nt,setNt]=useState(EMPTY);const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{try{const [s,l]=(localStorage.getItem(KEY)||'').split('|');if(s in SUBJECTS)setSubject(s);if((LEVELS as readonly string[]).includes(l))setLevel(l)}catch{/* private mode */}},[]);
 const pick=(s:string,l:string)=>{setSubject(s);setLevel(l);setQ('');setNt(EMPTY);try{localStorage.setItem(KEY,s+'|'+l)}catch{/* private mode */}};
 const load=useCallback(async()=>{const r=await loadLibrary(supabase()!);setItems(r.rows);if(r.error)setMsg(r.missing?t('Database-update v174 ontbreekt: voer supabase/v174.sql uit.'):r.error)},[]);
 const loadGoals=useCallback(async()=>{const r=await supabase()!.from('curriculum_goals').select('*').eq('subject',subject).order('sort');if(r.error)setMsg(r.error.message);else setGoals({subject,rows:(r.data||[]) as Goal[]})},[subject]);
 useEffect(()=>{if(!uid)return;void load();void loadStudents(supabase()!,{teacherId:uid}).then(r=>setStudents(r.data.filter(s=>!s.archived_at)))},[uid,load]);
 useEffect(()=>{void loadGoals()},[loadGoals]);
 useEffect(()=>{setGiven(new Set());if(!sid)return;let live=true;void supabase()!.from('library_access').select('item_id').eq('student_id',sid).limit(2000).then(r=>{if(live)setGiven(new Set(((r.data||[]) as {item_id:string}[]).map(x=>x.item_id)))});return()=>{live=false}},[sid]);
 const own=useMemo(()=>(items||[]).filter(i=>i.subject===subject),[items,subject]);const line=useMemo(()=>goals?.subject===subject?visibleGoals(goals.rows,subject):[],[goals,subject]);
 const levels=(LEVELS as readonly string[]).filter(l=>own.some(i=>i.level===l)||line.some(g=>g.level===l));const cur=levels.includes(level)?level:levels[0]||'';
 const term=q.trim().toLowerCase();const lessons=own.filter(i=>term?itemLabel(i).toLowerCase().includes(term):i.level===cur);const topics=term?[]:line.filter(g=>g.level===cur);
 async function upload(files:File[]){
  if(!files.length||!uid||busy)return;setMsg('');setBusy(t('Bestanden lezen…'));
  const {lessons,skipped}=await planUpload(files);const mine=new Map((items||[]).filter(i=>i.owner_teacher===uid).map(i=>[[i.subject,i.level,i.lesson_no].join('|'),i]));
  let done=0;const failed:string[]=[];const queue=[...lessons];
  const work=async()=>{for(let l=queue.shift();l;l=queue.shift()){const name=itemLabel({level:l.level,lesson_no:l.no,title:l.title});try{await saveLesson(supabase()!,uid,l,mine.get([l.subject,l.level,l.no].join('|')),admin&&all)}catch{failed.push(name)}done++;setBusy(t('{0} van {1} lessen',done,lessons.length))}};
  await Promise.all([work(),work(),work()]);await load();setBusy('');
  setMsg([lessons.length-failed.length?t('{0} lessen staan in de bibliotheek.',lessons.length-failed.length):'',failed.length?t('Niet gelukt: {0}',failed.slice(0,5).join(', ')+(failed.length>5?' …':'')):'',skipped.length?t('Overgeslagen (naam moet lijken op “A1-10 Lidwoorden.pdf”): {0}',skipped.slice(0,5).join(', ')+(skipped.length>5?' …':'')):''].filter(Boolean).join(' '));
 }
 async function give(ids:string[],on:boolean){
  if(!sid||!ids.length)return;const db=supabase()!;const before=given;setGiven(g=>{const n=new Set(g);ids.forEach(i=>{if(on)n.add(i);else n.delete(i)});return n});
  const r=on?await db.from('library_access').upsert(ids.map(item_id=>({student_id:sid,item_id})),{onConflict:'student_id,item_id',ignoreDuplicates:true}):await db.from('library_access').delete().eq('student_id',sid).in('item_id',ids);
  if(r.error){setGiven(before);setMsg(r.error.message)}
 }
 async function remove(i:LibraryItem){if(!confirm(t('“{0}” verwijderen? De les verdwijnt ook bij andere docenten en leerlingen.',itemLabel(i))))return;const db=supabase()!;const r=await db.from('library_items').delete().eq('id',i.id);if(r.error){setMsg(r.error.message);return}
  await db.storage.from('library').remove([i.pdf_path,i.pptx_path].filter((x):x is string=>!!x)).catch(()=>null);await load()}
 async function addGoal(){if(!nt.title.trim()||!uid)return;const r=await supabase()!.from('curriculum_goals').insert({subject,level:cur||'A1',skill:nt.skill,title:nt.title.trim(),description:nt.description.trim(),owner_teacher:uid,sort:999});if(r.error)setMsg(r.error.message);else{setNt(EMPTY);await loadGoals()}}
 async function delGoal(g:Goal){if(!confirm(t('Eigen leerdoel "{0}" verwijderen? De voortgang van leerlingen op dit doel wordt ook verwijderd.',g.title)))return;const r=await supabase()!.from('curriculum_goals').delete().eq('id',g.id);if(r.error)setMsg(r.error.message);await loadGoals()}
 async function rename(g:Goal,title:string){if(!title.trim()||title===g.title)return;const r=await supabase()!.from('curriculum_goals').update({title:title.trim()}).eq('id',g.id);if(r.error)setMsg(r.error.message);await loadGoals()}
 const who=students.find(s=>s.id===sid),on=lessons.filter(i=>given.has(i.id)).length;
 const index=useMemo(()=>lessonIndex(items||[]),[items]);/* every lesson of this level is on the page: at a topic, or below under "Andere lessen" */const shown=new Set(topics.flatMap(g=>index.of(g.code)).map(i=>i.id));const rest=term?[]:lessons.filter(i=>!shown.has(i.id));
 const tile=(i:LibraryItem)=><li key={i.id} className={levelClass(i.level)}>
   <button type="button" className="mat-open" disabled={!i.pdf_path} onClick={()=>setOpen(i)}><span className="mat-no">{i.lesson_no}</span><span className="grow">{i.title}{(term||i.level!==cur)&&<small>{i.level}</small>}</span><Presentation size={18} aria-hidden/></button>
   {sid&&<button type="button" className={'button small '+(given.has(i.id)?'':'secondary')} aria-pressed={given.has(i.id)} onClick={()=>void give([i.id],!given.has(i.id))}>{given.has(i.id)?<><Check size={14}/> {t('Klaargezet')}</>:<><Plus size={14}/> {t('Klaarzetten')}</>}</button>}
   {i.owner_teacher===uid&&!sid&&<button type="button" className="iconbtn" title={t('Verwijderen')} aria-label={t('Verwijderen')+': '+i.title} onClick={()=>void remove(i)}><Trash2 size={15}/></button>}</li>;
 return <div className="mat">
  <div className="page-head ph tone-blue"><PageIcon icon={LibraryBig}/><div><h1>{t('Lesmateriaal')}</h1><p className="muted">{t('De leerlijn per niveau, met de lessen erbij. Klik op een les om hem te openen. In het klaslokaal vind je ze onder Slides.')}</p></div>
   <div className="lib-up"><button type="button" className="button secondary" disabled={!!busy} onClick={()=>input.current?.click()}><Upload size={16}/> {busy||t('Lessen uploaden')}</button>
    <input ref={input} type="file" multiple hidden accept=".zip,.pdf" onChange={e=>{const f=[...(e.target.files||[])];e.target.value='';void upload(f)}}/>
    {admin&&<label className="lib-all"><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> {t('Voor alle docenten')}</label>}</div></div>
  {msg&&<div className="notice" role="status">{msg}</div>}
  <div className="mat-langs" role="group" aria-label={t('Taal')}>{Object.entries(SUBJECTS).map(([k,v])=><button key={k} type="button" aria-pressed={k===subject} onClick={()=>pick(k,level)}><Flag code={k} size={18}/> {v}</button>)}</div>
  <div className="mat-levels" role="group" aria-label={t('Niveau')}>{levels.map(l=><button key={l} type="button" className={levelClass(l)} aria-pressed={!term&&l===cur} onClick={()=>pick(subject,l)}><b>{l}</b><small>{t('{0} lessen',own.filter(i=>i.level===l).length)}</small></button>)}</div>
  {!!own.length&&<div className="mat-tools"><input className="field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={t('Zoek een les')} aria-label={t('Zoek een les')}/>
   <Sel className="field" aria-label={t('Klaarzetten voor')} value={sid} onChange={e=>setSid(e.target.value)}><option value="">{t('Klaarzetten voor…')}</option>{students.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</Sel>
   {sid&&!term&&!!lessons.length&&<button type="button" className="button secondary small" onClick={()=>void give(lessons.map(i=>i.id),on<lessons.length)}>{on<lessons.length?t('Alles van {0} klaarzetten',cur):t('Alles van {0} weghalen',cur)}</button>}</div>}
  {who&&<p className="muted lib-who"><Users size={14}/> {who.user_id?t('Wat je hier klaarzet, ziet {0} onder Lesmateriaal.',who.name):t('{0} heeft nog geen account. De lessen staan klaar zodra het account gekoppeld is.',who.name)}</p>}
  {items&&!!term&&(lessons.length?<ul className="mat-lessons">{lessons.map(tile)}</ul>:<p className="muted mat-none">{t('Geen les gevonden.')}</p>)}
  {!term&&items&&goals&&!!cur&&<>
   {!lessons.length&&<p className="muted mat-none">{t('Bij dit niveau staan nog geen lessen. Upload een zip- of pdf-bestand; niveau en lesnummer komen uit de bestandsnaam.')}</p>}
   <div className={'mat-line '+levelClass(cur)}>{topics.map(g=>{const own=g.owner_teacher===uid,ls=index.of(g.code);return <section key={g.id} className="mat-topic">
     {own?<div className="row"><input className="cell grow" aria-label={t('Eigen leerdoel')} defaultValue={g.title} onBlur={e=>void rename(g,e.target.value)}/><button type="button" className="iconbtn" title={t('Verwijderen')} aria-label={t('Verwijderen')+': '+g.title} onClick={()=>void delGoal(g)}><Trash2 size={14}/></button></div>:<h3>{goalTitle(g,null,getLang())}</h3>}
     {!!ls.length&&<ul className="mat-lessons">{ls.map(tile)}</ul>}
     {g.description&&<details><summary>{t('Uitleg')}</summary><p>{g.description}</p></details>}</section>})}</div>
   {!!rest.length&&<><h3 className="mat-sub">{t('Andere lessen')}</h3><ul className={'mat-lessons '+levelClass(cur)}>{rest.map(tile)}</ul></>}
   <details className="mat-own"><summary><Plus size={16} aria-hidden/> {t('Eigen leerdoel toevoegen')}</summary>
   <form className="row mat-add" onSubmit={e=>{e.preventDefault();void addGoal()}}><input className="field grow" placeholder={t("Titel, bijv. 'Gesprek bij de huisarts'")} aria-label={t('Eigen leerdoel toevoegen')} value={nt.title} onChange={e=>setNt({...nt,title:e.target.value})}/><input className="field grow" placeholder={t('Toelichting (optioneel)')} aria-label={t('Toelichting (optioneel)')} value={nt.description} onChange={e=>setNt({...nt,description:e.target.value})}/><Sel className="field" aria-label={t('Vaardigheid')} value={nt.skill} onChange={e=>setNt({...nt,skill:e.target.value})}>{SKILLS.map(s=><option key={s}>{s}</option>)}</Sel><button className="button secondary" type="submit"><Plus size={15}/> {t('Eigen leerdoel toevoegen')}</button></form>
   </details></>}
  {open?.pdf_path&&<LibraryViewer key={open.id} path={open.pdf_path} title={itemLabel(open)} onClose={()=>setOpen(null)}/>}
 </div>}
