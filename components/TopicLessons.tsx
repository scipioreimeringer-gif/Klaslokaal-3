'use client';
// v178: the ready-made lessons at the topics of the learning line (teacher only). One request for the library, the rest is lib/curriculum/lessons.ts.
import {useEffect,useMemo,useState} from 'react';
import {Presentation} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {itemLabel,loadLibrary,type LibraryItem} from '../lib/library';
import {lessonIndex} from '../lib/curriculum/lessons';
import {LibraryViewer} from './LibraryViewer';

export function useTopicLessons(on:boolean){
 const [items,setItems]=useState<LibraryItem[]>([]);const [open,setOpen]=useState<LibraryItem|null>(null);
 useEffect(()=>{if(!on)return;let live=true;void loadLibrary(supabase()!).then(r=>{if(live)setItems(r.rows)});return()=>{live=false}},[on]);
 const index=useMemo(()=>lessonIndex(items),[items]);
 return {...index,open:setOpen,viewer:open?.pdf_path?<LibraryViewer key={open.id} path={open.pdf_path} title={itemLabel(open)} onClose={()=>setOpen(null)}/>:null};
}
/** One lesson: "Open les". More lessons (part 1 and 2, or an easier one): a button per lesson with its number. */
export function LessonButtons({lessons,onOpen}:{lessons:LibraryItem[];onOpen:(i:LibraryItem)=>void}){
 return <>{lessons.map(i=><button key={i.id} type="button" className="button small lib-go" title={itemLabel(i)} aria-label={t('Open les')+': '+itemLabel(i)} onClick={()=>onOpen(i)}><Presentation size={14}/> {lessons.length>1?`${i.level}-${i.lesson_no}`:t('Open les')}</button>)}</>;
}
