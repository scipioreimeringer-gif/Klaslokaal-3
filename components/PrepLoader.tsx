'use client';
// v106: shown while the personal daily questions are not ready yet. v115: with the owner's waiting bar (fast to 80 %); a calm animated mark in
// Lingavio violet/turquoise and texts that describe what is being done — never that a step is finished. Respects
// prefers-reduced-motion (CSS). When the questions arrive, the first question simply replaces this view.
import {useEffect,useState} from 'react';
import {Sparkles} from 'lucide-react';
import {t} from '../lib/i18n';
import {useOneWait} from './OneWait';
import {waitPct} from '../lib/waitbar';

/** v115: the shared waiting bar (fast to 80 %, then slowly on). done = jump to 100 %. */
export function WaitBar({fast=6,done=false,label}:{fast?:number;done?:boolean;label?:string}){
 const [s,setS]=useState(0);
 useEffect(()=>{const t0=Date.now();const id=setInterval(()=>setS((Date.now()-t0)/1000),200);return()=>clearInterval(id)},[]);
 const p=done?100:Math.round(waitPct(s,fast));
 return <div className="waitbar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={label||t('Voortgang')}><span style={{width:p+'%'}}/><b>{p}%</b></div>
}

export const PREP_TEXTS=['Jouw persoonlijke oefeningen voorbereiden…','Grammatica en woordenschat combineren…','Je persoonlijke werkpunten selecteren…','Woorden kiezen die je nodig hebt…'];

export function PrepLoader({compact=false}:{compact?:boolean}){
 const held=useOneWait(false,45);/* v257: the one waiting screen of the practice mode goes on; the AI gets 40 seconds */const [i,setI]=useState(0);
 useEffect(()=>{const id=setInterval(()=>setI(x=>(x+1)%PREP_TEXTS.length),2800);return()=>clearInterval(id)},[]);
 if(held)return null;
 return <div className={'prep-loader'+(compact?' compact':'')} role="status" aria-live="polite" aria-busy="true">
  <span className="prep-mark" aria-hidden><span className="prep-ring"/><span className="prep-core"><Sparkles size={compact?18:24}/></span></span>
  <p className="prep-text" key={i}>{t(PREP_TEXTS[i])}</p>
  {!compact&&<WaitBar fast={5}/>}
  {!compact&&<small className="muted">{t('Je eerste vraag verschijnt vanzelf zodra hij klaarstaat.')}</small>}
 </div>
}
