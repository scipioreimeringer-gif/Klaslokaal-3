'use client';
// v174: the lesson library. Teacher: open a lesson, upload (also a zip) and put lessons ready for a student. Student: the lessons put ready.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Upload,FileText,Presentation,Trash2,Users,Check,Plus,ChevronRight} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {useAuth} from './Auth';
import {Sel} from './Dropdown';
import {SUBJECTS} from '../lib/learning';
import {loadStudents,type StudentRecord} from '../lib/data';
import {forChild} from '../lib/family';
import {itemLabel,loadLibrary,planUpload,saveLesson,type LibraryItem} from '../lib/library';

/** The tab opens inside the click (Safari blocks it later), the address follows. */
async function openFile(path:string,name:string,download:boolean){
 const w=download?null:window.open('','_blank');const r=await supabase()!.storage.from('library').createSignedUrl(path,3600,download?{download:name}:undefined);
 if(r.error||!r.data){w?.close();return false}
 if(w){w.opener=null;w.location.href=r.data.signedUrl}else window.location.href=r.data.signedUrl;return true;
}
function Rows({items,tail,onOpen}:{items:LibraryItem[];tail?:(i:LibraryItem)=>React.ReactNode;onOpen:(path:string,name:string,dl:boolean)=>void}){
 return <ul className="lib-list">{items.map(i=><li key={i.id}>
  <button type="button" className="lib-open" disabled={!i.pdf_path} onClick={()=>onOpen(i.pdf_path!,itemLabel(i)+'.pdf',false)}><span className="lib-no">{i.lesson_no}</span><span className="grow">{i.title}</span></button>{tail?.(i)}</li>)}</ul>;
}
function byLevel(items:LibraryItem[]){const m=new Map<string,LibraryItem[]>();for(const i of items){const k=i.level;m.set(k,[...(m.get(k)||[]),i])}return [...m]}

export function TeacherLibrary(){
 const {user,role}=useAuth();const uid=user?.id;const admin=role==='admin';
 const [items,setItems]=useState<LibraryItem[]|null>(null);const [msg,setMsg]=useState('');const [busy,setBusy]=useState('');const [students,setStudents]=useState<StudentRecord[]>([]);
 const [subject,setSubject]=useState('');const [q,setQ]=useState('');const [sid,setSid]=useState('');const [given,setGiven]=useState<Set<string>>(new Set());const [all,setAll]=useState(true);const input=useRef<HTMLInputElement>(null);
 const load=useCallback(async()=>{const r=await loadLibrary(supabase()!);setItems(r.rows);if(r.error)setMsg(r.missing?t('Database-update v174 ontbreekt: voer supabase/v174.sql uit.'):r.error)},[]);
 useEffect(()=>{if(!uid)return;void load();void loadStudents(supabase()!,{teacherId:uid}).then(r=>setStudents(r.data.filter(s=>!s.archived_at)))},[uid,load]);
 useEffect(()=>{setGiven(new Set());if(!sid)return;let live=true;void supabase()!.from('library_access').select('item_id').eq('student_id',sid).limit(2000).then(r=>{if(live)setGiven(new Set(((r.data||[]) as {item_id:string}[]).map(x=>x.item_id)))});return()=>{live=false}},[sid]);
 const subjects=useMemo(()=>[...new Set((items||[]).map(i=>i.subject))],[items]);const cur=subjects.includes(subject)?subject:subjects[0]||'nl';
 const shown=(items||[]).filter(i=>i.subject===cur&&(!q.trim()||itemLabel(i).toLowerCase().includes(q.trim().toLowerCase())));
 const open=(path:string,name:string,dl:boolean)=>void openFile(path,name,dl).then(ok=>{if(!ok)setMsg(t('Dit bestand kan niet worden geopend. Probeer het opnieuw.'))});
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
 const who=students.find(s=>s.id===sid);
 return <>
  <div className="page-head"><div><h1>{t('Materialenbibliotheek')}</h1><p className="muted">{t('Open een les, of zet lessen klaar voor een leerling. In het klaslokaal vind je ze onder Slides.')}</p></div>
   <div className="lib-up"><button type="button" className="button" disabled={!!busy} onClick={()=>input.current?.click()}><Upload size={16}/> {busy||t('Lessen uploaden')}</button>
    <input ref={input} type="file" multiple hidden accept=".zip,.pdf,.pptx" onChange={e=>{const f=[...(e.target.files||[])];e.target.value='';void upload(f)}}/>
    {admin&&<label className="lib-all"><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> {t('Voor alle docenten')}</label>}</div></div>
  {msg&&<div className="notice" role="status">{msg}</div>}
  {!!items?.length&&<div className="card lib-bar">
   {subjects.length>1&&<div className="seg" role="group" aria-label={t('Taal')}>{subjects.map(s=><button key={s} type="button" aria-pressed={s===cur} onClick={()=>setSubject(s)}>{SUBJECTS[s]||s}</button>)}</div>}
   <input className="field grow" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={t('Zoek een les')} aria-label={t('Zoek een les')}/>
   <Sel className="field" aria-label={t('Klaarzetten voor')} value={sid} onChange={e=>setSid(e.target.value)}><option value="">{t('Klaarzetten voor…')}</option>{students.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</Sel></div>}
  {who&&<p className="muted lib-who"><Users size={14}/> {who.user_id?t('Wat je hier klaarzet, ziet {0} onder Lesmateriaal.',who.name):t('{0} heeft nog geen account. De lessen staan klaar zodra het account gekoppeld is.',who.name)}</p>}
  {items&&!items.length&&<div className="card"><h3>{t('Nog geen lessen')}</h3><p className="muted">{t('Kies een of meer zipbestanden, of losse PDF- en PowerPoint-bestanden. Niveau en lesnummer komen uit de bestandsnaam.')}</p></div>}
  {byLevel(shown).map(([level,list])=>{const on=list.filter(i=>given.has(i.id)).length;return <details className="card lib-level" key={cur+level+(q.trim()?'q':'')} open={!!q.trim()||undefined}>
   <summary><ChevronRight size={17}/><strong>{level}</strong><span className="muted">{t('{0} lessen',list.length)}</span>{sid&&on>0&&<span className="pill">{t('{0} klaargezet',on)}</span>}</summary>
   {sid&&<button type="button" className="button secondary small" onClick={()=>void give(list.map(i=>i.id),on<list.length)}>{on<list.length?t('Alles van {0} klaarzetten',level):t('Alles van {0} weghalen',level)}</button>}
   <Rows items={list} onOpen={open} tail={i=><>{sid&&<button type="button" className={'button small '+(given.has(i.id)?'':'secondary')} aria-pressed={given.has(i.id)} onClick={()=>void give([i.id],!given.has(i.id))}>{given.has(i.id)?<><Check size={14}/> {t('Klaargezet')}</>:<><Plus size={14}/> {t('Klaarzetten')}</>}</button>}
    {i.pptx_path&&<button type="button" className="iconbtn" title={t('PowerPoint met notities downloaden')} aria-label={t('PowerPoint met notities downloaden')+': '+i.title} onClick={()=>open(i.pptx_path!,itemLabel(i)+'.pptx',true)}><Presentation size={17}/></button>}
    {i.owner_teacher===uid&&!sid&&<button type="button" className="iconbtn" title={t('Verwijderen')} aria-label={t('Verwijderen')+': '+i.title} onClick={()=>void remove(i)}><Trash2 size={16}/></button>}</>}/></details>})}
 </>;
}

export function StudentLibrary(){
 const {user,studentLinks,child}=useAuth();const [items,setItems]=useState<LibraryItem[]|null>(null);const [err,setErr]=useState('');const ids=forChild(studentLinks,child).map(l=>l.id).join(',');
 useEffect(()=>{if(!user)return;if(!ids){setItems([]);return}let live=true;void (async()=>{const db=supabase()!;const a=await db.from('library_access').select('item_id').in('student_id',ids.split(',')).limit(2000);
  const mine=new Set(((a.data||[]) as {item_id:string}[]).map(x=>x.item_id));const r=mine.size?await loadLibrary(db):{rows:[] as LibraryItem[]};if(live)setItems(r.rows.filter(i=>mine.has(i.id)))})();return()=>{live=false}},[user?.id,ids]);// eslint-disable-line react-hooks/exhaustive-deps
 const open=(p:string,n:string,dl:boolean)=>void openFile(p,n,dl).then(ok=>setErr(ok?'':t('Dit bestand kan niet worden geopend. Probeer het opnieuw.')));
 const groups=byLevel(items||[]);
 return <><div className="page-head"><div><h1>{t('Lesmateriaal')}</h1><p className="muted">{t('Lessen die je docent voor je heeft klaargezet.')}</p></div></div>
  {err&&<div className="notice" role="status">{err}</div>}
  {items&&!items.length&&<div className="card"><p className="muted"><FileText size={16}/> {t('Er staat nog geen lesmateriaal voor je klaar.')}</p></div>}
  {groups.map(([level,list])=>[...new Set(list.map(i=>i.subject))].map(s=><section className="card" key={level+s}><h3>{SUBJECTS[s]||s} {level}</h3><Rows items={list.filter(i=>i.subject===s)} onOpen={open}/></section>))}</>;
}
