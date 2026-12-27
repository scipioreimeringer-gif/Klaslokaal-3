'use client';
// v175: a library lesson opens on the site itself, page by page, instead of as a file in a new tab. No download button and no file address on the
// screen. It is a threshold, not a lock: what somebody can see, somebody can also capture. The same pdf reader as the classroom uses.
import {useCallback,useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';

const PDF_URL='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',PDF_WORKER='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
type Task={promise:Promise<void>;cancel():void};
type Page={getViewport(o:{scale:number}):{width:number;height:number};render(o:{canvasContext:CanvasRenderingContext2D;viewport:unknown}):Task};
type Doc={numPages:number;getPage(n:number):Promise<Page>;destroy():Promise<void>};
type Pdf={GlobalWorkerOptions:{workerSrc:string};getDocument(o:{data:Uint8Array;isEvalSupported:boolean}):{promise:Promise<Doc>}};
let reader:Promise<Pdf>|null=null;
function pdfReader(){
 const w=window as unknown as {pdfjsLib?:Pdf};
 return reader||=new Promise<Pdf>((ok,no)=>{
  const ready=()=>{if(!w.pdfjsLib){no(new Error('pdf'));return}w.pdfjsLib.GlobalWorkerOptions.workerSrc=PDF_WORKER;ok(w.pdfjsLib)};
  if(w.pdfjsLib){ready();return}
  const s=document.createElement('script');s.src=PDF_URL;s.onload=ready;s.onerror=()=>no(new Error('pdf'));document.head.appendChild(s);
 }).catch(e=>{reader=null;throw e});
}

export function LibraryViewer({path,title,onClose}:{path:string;title:string;onClose:()=>void}){
 const box=useRef<HTMLDialogElement>(null),stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),startX=useRef<number|null>(null);
 const [doc,setDoc]=useState<Doc|null>(null);const [no,setNo]=useState(1);const [size,setSize]=useState(0);const [failed,setFailed]=useState(false);
 useEffect(()=>{const d=box.current;if(d&&!d.open)d.showModal()},[]);
 useEffect(()=>{let live=true,mine:Doc|null=null;void (async()=>{try{
   const [pdf,file]=await Promise.all([pdfReader(),supabase()!.storage.from('library').download(path)]);if(file.error||!file.data)throw file.error||new Error('file');
   mine=await pdf.getDocument({data:new Uint8Array(await file.data.arrayBuffer()),isEvalSupported:false}).promise;
   if(live){setNo(1);setDoc(mine)}else void mine.destroy();
  }catch{if(live)setFailed(true)}})();return()=>{live=false;if(mine)void mine.destroy()}},[path]);
 useEffect(()=>{const el=stage.current;if(!el)return;const o=new ResizeObserver(()=>setSize(el.clientWidth*10000+el.clientHeight));o.observe(el);return()=>o.disconnect()},[]);
 useEffect(()=>{if(!doc||!size)return;let live=true,task:Task|null=null;void (async()=>{try{
   const page=await doc.getPage(no),c=canvas.current,el=stage.current;if(!live||!c||!el)return;
   const one=page.getViewport({scale:1}),fit=Math.min(el.clientWidth/one.width,el.clientHeight/one.height),viewport=page.getViewport({scale:fit*Math.min(window.devicePixelRatio||1,2.5)});
   c.width=Math.round(viewport.width);c.height=Math.round(viewport.height);c.style.width=Math.floor(one.width*fit)+'px';c.style.height=Math.floor(one.height*fit)+'px';
   task=page.render({canvasContext:c.getContext('2d')!,viewport});await task.promise;
  }catch(e){if(live&&(e as Error)?.name!=='RenderingCancelledException')setFailed(true)}})();return()=>{live=false;task?.cancel()}},[doc,no,size]);
 const total=doc?.numPages||0;const go=useCallback((d:number)=>setNo(n=>Math.min(Math.max(1,n+d),total||1)),[total]);
 return <dialog ref={box} className="lib-view" aria-label={title} onClose={onClose} onContextMenu={e=>e.preventDefault()}
  onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(-1)}}}>
  <div className="lib-view-top"><strong>{title}</strong><button type="button" className="iconbtn" aria-label={t('Sluiten')} title={t('Sluiten')} onClick={()=>box.current?.close()}><X size={20}/></button></div>
  <div className="lib-view-stage" ref={stage} onPointerDown={e=>{startX.current=e.clientX}} onPointerUp={e=>{const d=startX.current===null?0:e.clientX-startX.current;startX.current=null;if(Math.abs(d)>50)go(d<0?1:-1)}}>
   {failed?<p role="alert">{t('Dit bestand kan niet worden geopend. Probeer het opnieuw.')}</p>:<><canvas ref={canvas} hidden={!doc} role="img" aria-label={`${title}, ${no}/${total}`}/>{!doc&&<p role="status">{t('Laden…')}</p>}</>}</div>
  <div className="lib-view-nav"><button type="button" className="button secondary" disabled={no<=1} onClick={()=>go(-1)}><ChevronLeft size={18}/> {t('Vorige')}</button><span aria-live="polite">{total?`${no} / ${total}`:''}</span>
   <button type="button" className="button" disabled={!total||no>=total} onClick={()=>go(1)}>{t('Volgende')} <ChevronRight size={18}/></button></div>
 </dialog>;
}
