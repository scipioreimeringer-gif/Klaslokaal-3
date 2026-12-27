'use client';
// v177: one click on a link button and the link is copied. The row below it shows the link and copies it again when wanted.
import {useState} from 'react';
import {Check,Copy} from 'lucide-react';
import {copySoon} from '../lib/copySoon';
import {t} from '../lib/i18n';

export function LinkRow({url,copied,label}:{url:string;copied:boolean;label:string}){
 const [again,setAgain]=useState(false);const done=copied||again;
 return <>{done&&<p className="link-ok" role="status"><Check size={15} aria-hidden/> {t('Link gekopieerd. Plak hem in een bericht aan je leerling.')}</p>}
  <div className="row"><input className="field grow" readOnly aria-label={label} value={url} onFocus={e=>e.target.select()}/><button type="button" className={'button'+(done?' secondary':'')} onClick={()=>void copySoon(Promise.resolve(url)).then(ok=>{if(ok)setAgain(true)})}><Copy size={15}/> {done?t('Kopieer opnieuw'):t('Kopieer')}</button></div></>}
