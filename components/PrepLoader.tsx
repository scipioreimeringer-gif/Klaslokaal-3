'use client';
// v106: shown while the personal daily questions are not ready yet. No AI, no fake percentage: a calm animated mark in
// Lingavio violet/turquoise and texts that describe what is being done — never that a step is finished. Respects
// prefers-reduced-motion (CSS). When the questions arrive, the first question simply replaces this view.
import {useEffect,useState} from 'react';
import {Sparkles} from 'lucide-react';
import {t} from '../lib/i18n';

export const PREP_TEXTS=['Jouw persoonlijke leerroute voorbereiden…','Grammatica en woordenschat combineren…','Je persoonlijke werkpunten selecteren…','Woorden kiezen die je nodig hebt…'];

export function PrepLoader({compact=false}:{compact?:boolean}){
 const [i,setI]=useState(0);
 useEffect(()=>{const id=setInterval(()=>setI(x=>(x+1)%PREP_TEXTS.length),2800);return()=>clearInterval(id)},[]);
 return <div className={'prep-loader'+(compact?' compact':'')} role="status" aria-live="polite" aria-busy="true">
  <span className="prep-mark" aria-hidden><span className="prep-ring"/><span className="prep-core"><Sparkles size={compact?18:24}/></span></span>
  <p className="prep-text" key={i}>{t(PREP_TEXTS[i])}</p>
  {!compact&&<span className="prep-dots" aria-hidden><i/><i/><i/></span>}
  {!compact&&<small className="muted">{t('Je eerste vraag verschijnt vanzelf zodra hij klaarstaat.')}</small>}
 </div>
}
