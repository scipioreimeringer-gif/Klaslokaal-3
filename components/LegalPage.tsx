'use client';
// v93: renders a public legal page (privacy, terms, contact) in English or Dutch. ?lang=en|nl forces a language
// (handy for Google's reviewers); otherwise Dutch for Dutch-speaking visitors and English for everyone else.
import Link from 'next/link';
import {Fragment} from 'react';
import {PublicFooter,PublicHeader} from './PublicSite';
import {getLang,t} from '../lib/i18n';
import {PRIVACY} from '../lib/legal/privacy';
import {CONTACT,TERMS} from '../lib/legal/terms';
import type {LegalLang} from '../lib/legal/types';

const DOCS={privacy:PRIVACY,terms:TERMS,contact:CONTACT};
export type LegalKind=keyof typeof DOCS;

/** Plain text with URLs and e-mail addresses turned into links (the texts are our own, never user input). */
function Rich({text}:{text:string}){
 const parts=text.split(/(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+\w)/g);
 return <>{parts.map((p,i)=>/^https?:\/\//.test(p)?<a key={i} href={p} target={p.startsWith('https://www.lingavio.com')?undefined:'_blank'} rel="noopener noreferrer">{p}</a>:/@/.test(p)&&/^[\w.+-]+@/.test(p)?<a key={i} href={'mailto:'+p}>{p}</a>:<Fragment key={i}>{p}</Fragment>)}</>
}

export function LegalPage({kind,forced}:{kind:LegalKind;forced?:LegalLang|null}){
 const lang:LegalLang=forced||(getLang()==='nl'?'nl':'en');const doc=DOCS[kind][lang];
 return <div className="pub legal">
  <PublicHeader/>
  <main className="pub-wrap legal-main">
   <div className="legal-langs" aria-label={t("Taal van deze pagina")}>
    <Link href={'/'+kind+'?lang=nl'} aria-current={lang==='nl'?'true':undefined}>{'Nederlands'}</Link><span aria-hidden="true">{'·'}</span><Link href={'/'+kind+'?lang=en'} aria-current={lang==='en'?'true':undefined}>{'English'}</Link>
   </div>
   <article className="legal-doc" lang={lang}>
    <h1>{doc.title}</h1>
    {doc.intro.map((p,i)=><p key={i} className="legal-intro"><Rich text={p}/></p>)}
    {kind==='privacy'&&<nav className="legal-toc" aria-label={t("Inhoud")}><ol>{doc.sections.filter(s=>s.id&&!/^\d+\.\d/.test(s.h)).map(s=><li key={s.id}><a href={'#'+s.id}>{s.h.replace(/^\d+\.\s*/,'')}</a></li>)}</ol></nav>}
    {doc.sections.map((s,i)=><section key={i} id={s.id} className={/^\d+\.\d/.test(s.h)?'sub':undefined}>
     {/^\d+\.\d/.test(s.h)?<h3>{s.h}</h3>:<h2>{s.h}</h2>}
     {s.p?.map((p,j)=><p key={j}><Rich text={p}/></p>)}
     {s.list&&<ul>{s.list.map((x,j)=><li key={j}><Rich text={x}/></li>)}</ul>}
     {s.table&&<div className="legal-table"><table><thead><tr>{s.table.head.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{s.table.rows.map((r,j)=><tr key={j}>{r.map((c,k)=><td key={k}><Rich text={c}/></td>)}</tr>)}</tbody></table></div>}
     {s.after?.map((p,j)=><p key={j}><Rich text={p}/></p>)}
    </section>)}
   </article>
  </main>
  <PublicFooter/>
 </div>
}
