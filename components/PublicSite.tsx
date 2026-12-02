'use client';
// v93: header and footer of the public pages (landing, /privacy, /terms, /contact) — readable without an account.
import Link from 'next/link';
import {GraduationCap} from 'lucide-react';
import {LanguagePicker} from './I18n';
import {t} from '../lib/i18n';
import {SITE} from '../lib/legal/site';

export function PublicHeader({home=false}:{home?:boolean}){
 return <header className="pub-head"><div className="pub-wrap pub-head-in">
  <Link className="pub-brand" href="/"><span className="brandmark"><GraduationCap size={20}/></span><span>{t("Lingavio")}</span></Link>
  {home&&<nav className="pub-nav" aria-label={t("Hoofdmenu")}><a href="#functies">{t("Functies")}</a><a href="#voor-wie">{t("Voor wie")}</a><a href="#gegevens">{t("Privacy")}</a></nav>}
  <div className="pub-actions"><LanguagePicker compact/><Link className="button secondary" href="/login">{t("Inloggen")}</Link><Link className="button pub-cta-sm" href="/login?nieuw=1">{t("Registreren")}</Link></div>
 </div></header>
}

export function PublicFooter(){
 return <footer className="pub-foot"><div className="pub-wrap pub-foot-in">
  <div className="pub-foot-brand"><Link className="pub-brand light" href="/"><span className="brandmark"><GraduationCap size={18}/></span><span>{t("Lingavio")}</span></Link>
   <p>{t("Het online klaslokaal voor taaldocenten en hun leerlingen.")}</p></div>
  <nav className="pub-foot-links" aria-label={t("Juridisch en contact")}>
   <Link href="/privacy">{t("Privacybeleid")}</Link><Link href="/terms">{t("Gebruiksvoorwaarden")}</Link><Link href="/contact">{t("Contact")}</Link>
  </nav>
  <p className="pub-copy">{'© '+new Date().getFullYear()+' '+SITE.name+' · '+SITE.owner}</p>
 </div></footer>
}
