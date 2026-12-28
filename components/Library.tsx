'use client';
// v174: the lessons a teacher put ready for the student. The teacher's side: TeachingMaterial.tsx (v182).
import {useEffect,useState} from 'react';
import {FileText,LibraryBig} from 'lucide-react';
import {PageIcon} from './PageIcon';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {useAuth} from './Auth';
import {SUBJECTS} from '../lib/learning';
import {forChild} from '../lib/family';
import {LibraryViewer} from './LibraryViewer';
import {itemLabel,loadLibrary,type LibraryItem} from '../lib/library';

function Rows({items,onOpen}:{items:LibraryItem[];onOpen:(i:LibraryItem)=>void}){
 return <ul className="lib-list">{items.map(i=><li key={i.id}>
  <button type="button" className="lib-open" disabled={!i.pdf_path} onClick={()=>onOpen(i)}><span className="lib-no">{i.lesson_no}</span><span className="grow">{i.title}</span></button></li>)}</ul>;
}
function byLevel(items:LibraryItem[]){const m=new Map<string,LibraryItem[]>();for(const i of items){const k=i.level;m.set(k,[...(m.get(k)||[]),i])}return [...m]}

export function StudentLibrary(){
 const {user,studentLinks,child}=useAuth();const [items,setItems]=useState<LibraryItem[]|null>(null);const [open,setOpen]=useState<LibraryItem|null>(null);const ids=forChild(studentLinks,child).map(l=>l.id).join(',');
 useEffect(()=>{if(!user)return;if(!ids){setItems([]);return}let live=true;void (async()=>{const db=supabase()!;const a=await db.from('library_access').select('item_id').in('student_id',ids.split(',')).limit(2000);
  const mine=new Set(((a.data||[]) as {item_id:string}[]).map(x=>x.item_id));const r=mine.size?await loadLibrary(db):{rows:[] as LibraryItem[]};if(live)setItems(r.rows.filter(i=>mine.has(i.id)))})();return()=>{live=false}},[user?.id,ids]);// eslint-disable-line react-hooks/exhaustive-deps
 const groups=byLevel(items||[]);
 return <><div className="page-head ph tone-blue"><PageIcon icon={LibraryBig}/><div><h1>{t('Lesmateriaal')}</h1><p className="muted">{t('Lessen die je docent voor je heeft klaargezet.')}</p></div></div>
  {items&&!items.length&&<div className="card"><p className="muted"><FileText size={16}/> {t('Er staat nog geen lesmateriaal voor je klaar.')}</p></div>}
  {groups.map(([level,list])=>[...new Set(list.map(i=>i.subject))].map(s=><section className="card" key={level+s}><h3>{SUBJECTS[s]||s} {level}</h3><Rows items={list.filter(i=>i.subject===s)} onOpen={setOpen}/></section>))}
  {open?.pdf_path&&<LibraryViewer key={open.id} path={open.pdf_path} title={itemLabel(open)} onClose={()=>setOpen(null)}/>}</>;
}
