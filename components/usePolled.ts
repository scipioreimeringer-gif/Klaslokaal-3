'use client';
// v149: a small value that stays fresh (every minute and when the tab comes back). Cached per page load, because every
// page renders its own <Nav>: a navigation shows the last value at once and does not ask again.
import {useCallback,useEffect,useRef,useState} from 'react';
const EVERY=60e3;const cache=new Map<string,{at:number;data:unknown}>();
/** v245: refreshing the page also asks these values again. */
const shown=new Set<()=>void>();export const refreshPolled=()=>shown.forEach(f=>f());
/** failed = the database has no answer (for example v149.sql has not been run yet). */
export function usePolled<T>(name:string,uid:string|undefined,load:()=>Promise<T>){
 const key=name+':'+uid;const [data,setData]=useState<T|null>(()=>(cache.get(key)?.data as T)??null);const [failed,setFailed]=useState(false);const fn=useRef(load);fn.current=load;
 const run=useCallback(async(force:boolean)=>{if(!uid)return;const hit=cache.get(key);if(!force&&hit&&Date.now()-hit.at<EVERY-1e3){setData(hit.data as T);return}
  try{const d=await fn.current();cache.set(key,{at:Date.now(),data:d});setData(d);setFailed(false)}catch{setFailed(true)}},[key,uid]);
 useEffect(()=>{void run(false);const tick=()=>{if(document.visibilityState==='visible')void run(false)};const i=setInterval(tick,EVERY);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(i);document.removeEventListener('visibilitychange',tick)}},[run]);
 useEffect(()=>{const f=()=>void run(true);shown.add(f);return()=>{shown.delete(f)}},[run]);
 return {data,failed,reload:useCallback(()=>void run(true),[run])};
}
