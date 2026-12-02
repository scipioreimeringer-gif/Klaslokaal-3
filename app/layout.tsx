import './style.css';
import type {Metadata,Viewport} from 'next';
import {Lexend,Bricolage_Grotesque} from 'next/font/google';
import {AuthProvider,AuthGate} from '../components/Auth';
import {LanguageProvider} from '../components/I18n';
import {ErrorReporter} from '../components/ErrorReporter';
// v88: Lexend (made for readability — text, buttons, forms) + Bricolage Grotesque (character — titles, big numbers, brand).
// Both self-hosted by next/font (no requests to Google, no layout shift).
const sans=Lexend({subsets:['latin','latin-ext'],display:'swap',variable:'--font-sans',weight:['400','500','600','700']});
const display=Bricolage_Grotesque({subsets:['latin','latin-ext'],display:'swap',variable:'--font-display',weight:['500','600','700','800']});
export const metadata:Metadata={title:'Lingavio',description:'Lingavio is het online klaslokaal voor taaldocenten en hun leerlingen: live lessen, huiswerk, persoonlijke oefeningen, AI-lesanalyse, voortgang en agenda.',metadataBase:new URL('https://www.lingavio.com'),
 icons:{icon:'/icons/icon-192.png',apple:'/icons/apple-touch-icon.png'},appleWebApp:{capable:true,title:'Lingavio',statusBarStyle:'default'}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#0C4853'};
// v93: a saved session (or a sign-in returning to the page) → <html class="has-session">: "/" then shows a loader instead
// of flashing the public landing page before the dashboard. Reads only whether the key exists, never its value.
const SESSION_HINT="try{var h=document.documentElement,u=location.href;if(/[?&#](code|access_token)=/.test(u))h.classList.add('has-session');else for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&/^sb-.*-auth-token$/.test(k)){h.classList.add('has-session');break}}}catch(e){}";
export default function Layout({children}:{children:React.ReactNode}){return <html lang="nl" className={sans.variable+' '+display.variable} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:SESSION_HINT}}/></head><body><AuthProvider><ErrorReporter/><LanguageProvider><AuthGate>{children}</AuthGate></LanguageProvider></AuthProvider></body></html>}
