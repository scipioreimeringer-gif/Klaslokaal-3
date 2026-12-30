'use client';
// v238: the opening screen (wens eigenaar). The iPhone shows the same logo in the same place while the app starts (LaunchScreen.storyboard),
// so it is one picture: the logo stands there, the name comes up below it, and the first page appears when it is filled. Without it
// opening went through four different screens. On the website only for somebody with a saved session, and no longer than loading takes.
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {useAuth} from './Auth';
import {nativeApp} from '../lib/native';
import {PUBLIC_PATHS} from '../lib/legal/site';

/** In the app at least this long, so that it does not flash by; after signing in at most PATIENCE for the figures on the first page. */
const APP_MIN=1300,SEEN=900/* and this long after the page itself has started, so a slow start still shows the name */,PATIENCE=1500,FADE=380;
const SKIP=/^\/(klaslokaal|uitnodiging|koppelen|login)/;
const busy=()=>!!document.querySelector('.page .loader,.page .sd-wait,.auth-wrap .loader');
export function Splash(){
 const {loading}=useAuth();const path=usePathname()||'/';const [step,setStep]=useState<'on'|'out'|'off'>('on');
 const began=useRef(0);useEffect(()=>{began.current=performance.now()},[]);
 useEffect(()=>{if(loading||step!=='on')return;const until=nativeApp()?Math.max(APP_MIN,began.current+SEEN):0,from=performance.now();
  const look=setInterval(()=>{const now=performance.now();if(now<until||(busy()&&now-from<PATIENCE))return;clearInterval(look);setStep('out')},60);return()=>clearInterval(look)},[loading,step]);
 useEffect(()=>{if(step!=='out')return;const id=setTimeout(()=>setStep('off'),FADE);return()=>clearTimeout(id)},[step]);
 if(step==='off'||PUBLIC_PATHS.includes(path)||SKIP.test(path))return null;
 return <div className={'splash'+(step==='out'?' out':'')} aria-hidden="true"><div className="splash-logo">
  <svg viewBox="0 0 512 512" width="112" height="112" focusable="false"><defs>
   <linearGradient id="splash-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c6ff0"/><stop offset="1" stopColor="#12a594"/></linearGradient>
   <linearGradient id="splash-ink" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6a5ce8"/><stop offset="1" stopColor="#0f8f80"/></linearGradient></defs>
   <circle cx="256" cy="256" r="256" fill="url(#splash-bg)"/>
   <path d="M256 104c-88 0-156 62-156 142 0 44 21 83 55 109l-14 55c-2 8 7 14 14 9l64-40c12 3 24 4 37 4 88 0 156-62 156-137S344 104 256 104z" fill="#fff"/>
   <path d="M206 168h44v122h80v40H206z" fill="url(#splash-ink)"/>
   <circle className="splash-dot" cx="338" cy="176" r="20" fill="#f2b233"/><circle className="splash-dot two" cx="300" cy="150" r="8" fill="#e8664b"/></svg></div>
  <div className="splash-name">{'Lingavio'}</div><div className="splash-wait"><i/><i/><i/></div></div>
}
