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
export const metadata:Metadata={title:'TeachyRooms',description:'Jouw online klaslokaal: per leerling een eigen bord, notities, woorden en huiswerk.',
 icons:{icon:'/icons/icon-192.png',apple:'/icons/apple-touch-icon.png'},appleWebApp:{capable:true,title:'TeachyRooms',statusBarStyle:'default'}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#0C4853'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="nl" className={sans.variable+' '+display.variable}><body><AuthProvider><ErrorReporter/><LanguageProvider><AuthGate>{children}</AuthGate></LanguageProvider></AuthProvider></body></html>}
