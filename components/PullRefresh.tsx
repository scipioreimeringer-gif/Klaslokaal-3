'use client';
// v245: pull the page down to refresh it (wens eigenaar). Only the page on the screen asks the database again: no AI, no new exercises
// and the site itself is not loaded again. In the iPhone app there was no way to refresh at all.
import {useCallback,useEffect,useRef,useState} from 'react';
import {RefreshCw} from 'lucide-react';
import {t} from '../lib/i18n';
import {usePull} from '../lib/pull';

/** Long enough to see that something happened; at most MAX when the connection is slow (the page shows its own loader then). */
const MIN=700,MAX=8000;
const loading=()=>!!document.querySelector('.page .loader,.page .sd-wait');
export function PullRefresh({off,onRefresh}:{off:boolean;onRefresh:()=>Promise<void>}){
 const mark=useRef<HTMLDivElement>(null);const [busy,setBusy]=useState(false);const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const run=useCallback(async()=>{setBusy(true);const from=performance.now();await onRefresh().catch(()=>{/* the page says it when loading fails */});
  const look=setInterval(()=>{const ms=performance.now()-from;if(alive.current&&(ms<MIN||(loading()&&ms<MAX)))return;clearInterval(look);if(alive.current)setBusy(false)},100)},[onRefresh]);
 usePull(mark,off||busy,()=>void run());
 if(off)return null;
 return <div ref={mark} className={'pull'+(busy?' busy':'')} role="status" aria-label={busy?t('Vernieuwen…'):undefined}><RefreshCw size={21} className={busy?'spin':''} aria-hidden/></div>
}
