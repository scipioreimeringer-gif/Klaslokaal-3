import {useEffect,type RefObject} from 'react';
/** v224: where a swipe may start (px from the left edge) and how far it must go: a third of the menu, or a quick flick. */
export const EDGE=36;
export function settles(open:boolean,dx:number,width:number,ms:number):boolean{const flick=ms<350&&Math.abs(dx)>30;return open?!(dx<-width/3||(flick&&dx<0)):dx>width/3||(flick&&dx>0)}
/** Something under the finger that itself goes sideways (a table, a slider, a drawing) keeps the swipe. */
function taken(t:EventTarget|null):boolean{let e=t instanceof Element?t:null;if(e?.closest('input,textarea,select,canvas,[draggable="true"],[role="slider"]'))return true;for(;e;e=e.parentElement)if(e.scrollLeft>0)return true;return false}
/** Phone: the menu follows the finger from the left edge, and back to the left to close it. Only where the page shows its
 *  bar at the bottom (not while practising) and no window lies on top. */
export function useSideSwipe(side:RefObject<HTMLElement|null>,open:boolean,setOpen:(v:boolean)=>void){
 useEffect(()=>{let x=0,y=0,at=0,dx=0,phase:'off'|'wait'|'drag'='off';
  const reset=()=>{const s=side.current;phase='off';dx=0;if(s){s.style.transform='';s.style.transition=''}};
  const start=(e:TouchEvent)=>{if(phase!=='off')reset();const t=e.touches[0];if(!t||e.touches.length>1||!window.matchMedia('(max-width: 900px)').matches)return;
   if(!open&&(t.clientX>EDGE||!document.querySelector('.bottomnav')?.getClientRects().length||document.querySelector('dialog[open],[aria-modal="true"]')||taken(e.target)))return;
   x=t.clientX;y=t.clientY;at=e.timeStamp;dx=0;phase='wait'};
  const move=(e:TouchEvent)=>{const s=side.current,t=e.touches[0];if(phase==='off'||!s||!t)return;if(e.touches.length>1)return reset();
   dx=t.clientX-x;const dy=Math.abs(t.clientY-y);
   if(phase==='wait'){if(Math.abs(dx)<8&&dy<8)return;if(dy>Math.abs(dx)||(open?dx>0:dx<0)){phase='off';return}phase='drag'}
   if(e.cancelable)e.preventDefault();const w=s.offsetWidth;s.style.transition='none';s.style.transform=`translateX(${Math.min(0,Math.max(-w,open?dx:dx-w))}px)`};
  const end=(e:TouchEvent)=>{const s=side.current;if(phase==='drag'&&s){const v=settles(open,dx,s.offsetWidth,e.timeStamp-at);reset();if(v!==open)setOpen(v)}else phase='off'};
  window.addEventListener('touchstart',start,{passive:true});window.addEventListener('touchmove',move,{passive:false});window.addEventListener('touchend',end);window.addEventListener('touchcancel',reset);
  return()=>{reset();window.removeEventListener('touchstart',start);window.removeEventListener('touchmove',move);window.removeEventListener('touchend',end);window.removeEventListener('touchcancel',reset)}},[side,open,setOpen]);
}
