'use client';
// v93: the public homepage (no account needed). Server-rendered as part of "/" so Google and visitors can read what
// Lingavio is; signed-in users get the dashboard instead (app/page.tsx). Texts via t() like the rest of the app.
import Link from 'next/link';
import {ArrowRight,BookOpen,CalendarDays,Check,ClipboardCheck,GraduationCap,Lock,MessageCircleMore,Mic,PenLine,Presentation,Sparkles,Target,TrendingUp,Video} from 'lucide-react';
import {useLanguage} from './I18n';
import {LESSON_DEMO,parts} from '../lib/landing/lessonDemo';
import {LandingTry} from './LandingTry';
import {PublicFooter,PublicHeader} from './PublicSite';
import {t} from '../lib/i18n';

const FEATURES=[
 {icon:Video,tone:'teal',title:"Interactief klaslokaal",text:"Video en audio, een gedeeld canvas en whiteboard, scherm delen, reacties en taalspelletjes. Alles in de browser, zonder installatie."},
 {icon:Target,tone:'violet',title:"Persoonlijke oefeningen",text:"Elke dag een korte leerroute op basis van de laatste lessen, met woorden die terugkomen op het juiste moment."},
 {icon:Sparkles,tone:'blue',title:"AI-lesanalyse",text:"Na een opgenomen les (alleen met toestemming) maakt Lingavio een verslag met nieuwe woorden, verbeterpunten en oefeningen. De docent controleert en past aan."},
 {icon:TrendingUp,tone:'gold',title:"Voortgang",text:"Leerdoelen per niveau, oefenresultaten, reeksen en werkpunten laten zien wat al beheerst wordt en wat extra aandacht nodig heeft."},
 {icon:ClipboardCheck,tone:'green',title:"Huiswerk",text:"Docenten maken opdrachten zelf of met AI-hulp; leerlingen leveren in en krijgen feedback op dezelfde plek."},
 {icon:CalendarDays,tone:'teal',title:"Agenda",text:"Lessen plannen en verplaatsen, en desgewenst synchroniseren met Google Agenda, zodat je planning overal klopt."},
] as const;
const TEACHERS=["Alle leerlingen, lessen en materialen op één plek","Lesverslagen en huiswerk in minuten in plaats van uren","Lesprijzen, betalingen en verdiensten overzichtelijk bij elkaar","Leerlijnen (zoals NT2 A0–C1) om voortgang te volgen"];
const STUDENTS=["Elke les terugkijken: woorden, notities en het bord","Dagelijks een korte, persoonlijke oefenroute","Duidelijk zien wat je al kunt en waar je aan werkt","Werkt op computer, tablet en telefoon"];
const PRIVACY=["Lessen worden alleen opgenomen als de leerling daar zelf toestemming voor geeft.","Docenten zien alleen hun eigen leerlingen; leerlingen alleen hun eigen gegevens.","Google Agenda is optioneel. Lingavio gebruikt die toegang alleen om je Lingavio-lessen in je agenda te zetten en bij te werken.","Geen advertenties, geen trackingcookies en we verkopen geen gegevens."];

/** v99: the classroom as on the owner's picture — two video tiles and the shared canvas with an example lesson in the
 *  visitor's language (lib/landing/lessonDemo.ts). Photos: public/landing (from the owner's design). One image with one label. */
function ClassroomMock(){
 const {lang}=useLanguage();const d=LESSON_DEMO[lang]||LESSON_DEMO.nl;
 return <figure className="lp-class" role="img" aria-label={t("Voorbeeld van een les in het Lingavio-klaslokaal")}>
  <div className="lp-class-bar" aria-hidden="true"><i/><i/><i/></div>
  <div className="lp-class-body" aria-hidden="true">
   <div className="lp-class-videos">
    <div className="lp-cam"><img src="/landing/docent.jpg" alt="" width={513} height={296} fetchPriority="high"/><span className="lp-cam-tag">{t("Docent")}<i><Mic size={14}/></i></span></div>
    <div className="lp-cam"><img src="/landing/leerling.jpg" alt="" width={513} height={309}/><span className="lp-cam-tag">{t("Leerling")}<i><Mic size={14}/></i></span></div>
   </div>
   <div className="lp-class-panel">
    <div className="lp-class-tabs"><span className="on"><PenLine size={16}/>{t("Canvas")}</span><span><BookOpen size={16}/>{t("Nieuwe woorden")}</span><span><GraduationCap size={16}/>{t("Grammatica")}</span></div>
    <div className="lp-class-canvas">
     <h3>{d.title}</h3><p className="lp-class-skills">{d.skills.join(" · ")}</p><span className="lp-class-stroke"/>
     <div className="lp-class-goal"><Target size={20}/><div><b>{t("Doel van de les")}</b><p>{d.goal}</p></div></div>
     <p className="lp-class-h"><MessageCircleMore size={18}/>{t("Voorbeeldzinnen")}</p>
     <ul className="lp-class-sent">{d.sentences.map(x=><li key={x}>{parts(x).map((p,i)=>p.mark?<mark key={i}>{p.text}</mark>:<span key={i}>{p.text}</span>)}</li>)}</ul>
    </div>
   </div>
  </div>
  <div className="lp-class-float" aria-hidden="true"><Sparkles size={17}/>{t("AI-lesverslag klaar")}</div>
 </figure>
}

export function Landing(){
 return <div className="pub lp">
  <PublicHeader home/>
  <main>
   <section className="lp-hero"><div className="pub-wrap lp-hero-in">
    <div className="lp-hero-text">
     <p className="lp-eyebrow">{t("ONLINE TAALLESSEN · 1-OP-1")}</p>
     <h1>{t("Het online klaslokaal voor taaldocenten en hun leerlingen")}</h1>
     <p className="lp-lead">{t("Lingavio brengt je live lessen, huiswerk, oefeningen en voortgang samen op één plek. Gemaakt door een taaldocent, voor Nederlands, Braziliaans Portugees en andere talen.")}</p>
     <div className="lp-ctas"><Link className="button lp-big" href="/login?nieuw=1">{t("Account aanmaken")} <ArrowRight size={17}/></Link><Link className="button secondary lp-big" href="/login">{t("Ik heb al een account")}</Link></div>
    </div>
    <ClassroomMock/>
   </div></section>

   <section className="lp-section" id="functies"><div className="pub-wrap">
    <h2>{t("Alles wat je nodig hebt voor goede taallessen")}</h2>
    <p className="lp-sub">{t("Van de live les tot de oefening van morgen: alles sluit op elkaar aan.")}</p>
    <div className="lp-features">{FEATURES.map(f=><article key={f.title} className={'lp-card tone-'+f.tone}><span className="lp-icon"><f.icon size={22}/></span><h3>{t(f.title)}</h3><p>{t(f.text)}</p></article>)}</div>
   </div></section>

   <section className="lp-section lp-try" id="proberen"><div className="pub-wrap lp-try-in">
    <div><h2>{t("Probeer zelf een oefening")}</h2><p className="lp-sub">{t("Drie korte vragen, zonder account. Zo voelt een oefenronde.")}</p></div>
    <LandingTry/>
   </div></section>

   <section className="lp-section alt" id="voor-wie"><div className="pub-wrap">
    <h2>{t("Voor docenten én leerlingen")}</h2>
    <div className="lp-two">
     <article className="lp-panel"><span className="lp-icon tone-teal"><Presentation size={22}/></span><h3>{t("Voor docenten")}</h3><ul className="lp-checks">{TEACHERS.map(x=><li key={x}><Check size={16}/>{t(x)}</li>)}</ul></article>
     <article className="lp-panel"><span className="lp-icon tone-green"><BookOpen size={22}/></span><h3>{t("Voor leerlingen")}</h3><ul className="lp-checks">{STUDENTS.map(x=><li key={x}><Check size={16}/>{t(x)}</li>)}</ul></article>
    </div>
   </div></section>

   <section className="lp-section" id="gegevens"><div className="pub-wrap lp-privacy">
    <div><span className="lp-icon tone-blue"><Lock size={22}/></span><h2>{t("Jouw gegevens, zorgvuldig behandeld")}</h2>
     <Link className="textlink" href="/privacy">{t("Lees ons privacybeleid")} <ArrowRight size={15}/></Link></div>
    <ul className="lp-checks">{PRIVACY.map(x=><li key={x}><Check size={16}/>{t(x)}</li>)}</ul>
   </div></section>

   <section className="lp-cta"><div className="pub-wrap lp-cta-in">
    <div><h2>{t("Klaar om te beginnen?")}</h2><p>{t("Maak een account aan met Google of met je e-mailadres. Leerlingen worden uitgenodigd door hun docent; nieuwe docenten melden zich aan en worden daarna goedgekeurd.")}</p></div>
    <div className="lp-ctas"><Link className="button lp-big light" href="/login?nieuw=1">{t("Account aanmaken")}</Link><Link className="button secondary lp-big" href="/login">{t("Inloggen")}</Link></div>
   </div></section>
  </main>
  <PublicFooter/>
 </div>
}
