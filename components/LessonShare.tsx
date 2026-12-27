'use client';
// v178: what the teacher shares about one lesson. The teacher edits it on the lesson page, the learner reads it on theirs.
import {useCallback,useEffect,useState} from 'react';
import {Eye,FileText,X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {addMaterial,loadShare,removeMaterial,saveShare,type LessonShare} from '../lib/lessonShare';
import {itemLabel,loadLibrary,type LibraryItem} from '../lib/library';
import {LibraryViewer} from './LibraryViewer';
import {Sel} from './Dropdown';

/** null = loading. ask changes with a clicked notification: then the newest text is loaded, also when the lesson was already open. */
export function useLessonShare(studentId:string,lessonKey:string,ask=''){
 const [got,setGot]=useState<{of:string;share:LessonShare}|null>(null);const of=[studentId,lessonKey,ask].join('|');
 const load=useCallback(async()=>{const share=await loadShare(supabase()!,studentId,lessonKey);setGot({of,share})},[studentId,lessonKey,of]);
 useEffect(()=>{let off=false;void loadShare(supabase()!,studentId,lessonKey).then(share=>{if(!off)setGot({of,share})});return()=>{off=true}},[studentId,lessonKey,of]);
 return {share:got?.of===of?got.share:null,load}
}
export function Materials({items,onRemove}:{items:LibraryItem[];onRemove?:(i:LibraryItem)=>void}){
 const [open,setOpen]=useState<LibraryItem|null>(null);
 return <><ul className="ls-mat">{items.map(i=><li key={i.id}><button type="button" className="button small secondary" disabled={!i.pdf_path} onClick={()=>setOpen(i)}><FileText size={15} aria-hidden/> {itemLabel(i)}</button>
  {onRemove&&<button type="button" className="iconbtn" aria-label={t('Verwijderen')+': '+itemLabel(i)} title={t('Verwijderen')} onClick={()=>onRemove(i)}><X size={16}/></button>}</li>)}</ul>
  {open?.pdf_path&&<LibraryViewer key={open.id} path={open.pdf_path} title={itemLabel(open)} onClose={()=>setOpen(null)}/>}</>
}
export function LessonShareEdit({studentId,lessonKey,lang}:{studentId:string;lessonKey:string;lang:string}){
 const {share,load}=useLessonShare(studentId,lessonKey);const [text,setText]=useState<{feedback:string;pronunciation:string}|null>(null);
 const [items,setItems]=useState<LibraryItem[]>([]);const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
 useEffect(()=>{let off=false;void loadLibrary(supabase()!).then(r=>{if(!off)setItems(r.rows)});return()=>{off=true}},[]);
 if(!share)return <div className="loader small"/>;
 if(share.missing)return <p className="muted small">{t('Feedback per les werkt na database-update v178.')}</p>;
 if(share.error)return <p className="notice small" role="alert">{share.error}</p>; // never an empty form over a text that exists
 const cur=text||share,changed=!!text&&(text.feedback.trim()!==share.feedback||text.pronunciation.trim()!==share.pronunciation);
 const change=(k:'feedback'|'pronunciation',v:string)=>{setMsg('');setText({feedback:cur.feedback,pronunciation:cur.pronunciation,[k]:v})};
 const run=async(f:()=>PromiseLike<{error:{message:string}|null}>,done='',after?:()=>void)=>{setBusy(true);setMsg('');const r=await f();if(r.error)setMsg(r.error.message);else{await load();after?.();setMsg(done)}setBusy(false)};
 const db=supabase()!,free=items.filter(i=>i.pdf_path&&(!lang||i.subject===lang)&&!share.materials.some(m=>m.id===i.id));
 return <section className="ls-edit"><div className="row between"><h4>{t('Feedback en materiaal bij deze les')}</h4><span className="pill"><Eye size={14} aria-hidden/> {t('Zichtbaar voor de leerling')}</span></div>
  <label>{t('Feedback')}<textarea className="field" rows={3} maxLength={4000} value={cur.feedback} onChange={e=>change('feedback',e.target.value)}/></label>
  <label>{t('Uitspraak')}<textarea className="field" rows={2} maxLength={4000} value={cur.pronunciation} onChange={e=>change('pronunciation',e.target.value)}/></label>
  <div className="row"><button type="button" className="button small" disabled={busy||!changed} onClick={()=>void run(()=>saveShare(db,studentId,lessonKey,cur),t('Opgeslagen. De leerling kan dit nu lezen.'),()=>setText(null))}>{t('Opslaan')}</button>{msg&&<span className="small" role="status">{msg}</span>}</div>
  {(free.length>0||share.materials.length>0)&&<div className="ls-lib"><b>{t('Lesmateriaal')}</b>{share.materials.length>0&&<Materials items={share.materials} onRemove={i=>void run(()=>removeMaterial(db,studentId,lessonKey,i.id))}/>}
   {free.length>0&&<Sel className="field" aria-label={t('Lesmateriaal toevoegen')} value="" disabled={busy} onChange={e=>{const id=e.target.value;if(id)void run(()=>addMaterial(db,studentId,lessonKey,id))}}><option value="">{t('Lesmateriaal toevoegen')}</option>{free.map(i=><option key={i.id} value={i.id}>{itemLabel(i)}</option>)}</Sel>}</div>}
 </section>
}
