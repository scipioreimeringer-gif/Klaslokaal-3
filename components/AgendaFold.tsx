'use client';
// v231 (owner): everything under the days (Google, Preply, Apple, more options) is one folded line. The panels stay mounted while it
// is closed, because they synchronise as soon as the agenda opens; the line says what is connected and when something needs attention.
import {useEffect,useState} from 'react';
import {AlertTriangle,ChevronRight,Link2} from 'lucide-react';
import {t} from '../lib/i18n';
import {foldLine,type LinkState} from '../lib/agendaLinks';

/** A panel tells how its connection is doing; null = this account does not have it. */
export function useLinkState(state:LinkState|null,onState?:(s:LinkState|null)=>void){useEffect(()=>{onState?.(state)},[state,onState])}
export function AgendaFold({states,children}:{states:Record<string,LinkState|null>;children:React.ReactNode}){
 const [open,setOpen]=useState(false);const line=foldLine(states);
 // back from Google (?google=kies / preply): the next step is in here
 useEffect(()=>{if(new URLSearchParams(window.location.search).has('google'))setOpen(true)},[]);
 return <details className="card ag-fold" open={open} onToggle={e=>{if(e.target===e.currentTarget)setOpen(e.currentTarget.open)}}><summary><Link2 size={18} aria-hidden/><span className="grow"><b>{t('Koppelingen en opties')}</b>
   <small className={line.kind==='problem'?'danger-text':'muted'} role={line.kind==='problem'?'alert':undefined}>{line.kind==='problem'&&<AlertTriangle size={14} aria-hidden/>}{line.kind==='none'?t('Geen andere agenda verbonden'):line.kind==='problem'?t('Werkt niet goed: {0}',line.names.join(', ')):line.kind==='todo'?t('Nog niet klaar: {0}',line.names.join(', ')):t('Verbonden: {0}',line.names.join(', '))}</small></span><ChevronRight size={18} className="lb-chev" aria-hidden/></summary>
  <div className="ag-fold-body">{children}</div></details>
}
