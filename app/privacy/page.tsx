// v93: public page (no account needed) — server-rendered so visitors and Google can read it.
import type {Metadata} from 'next';
import {LegalPage} from '../../components/LegalPage';
export const metadata:Metadata={title:'Privacy Policy · Lingavio',description:'How Lingavio processes personal data, including Google user data (Google Sign-In and Google Calendar), recordings and AI features.'};
export default async function Page({searchParams}:{searchParams:Promise<{lang?:string}>}){const {lang}=await searchParams;return <LegalPage kind="privacy" forced={lang==='nl'||lang==='en'?lang:null}/>}
