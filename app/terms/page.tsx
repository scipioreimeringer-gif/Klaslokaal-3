// v93: public page (no account needed) — server-rendered so visitors and Google can read it.
import type {Metadata} from 'next';
import {LegalPage} from '../../components/LegalPage';
export const metadata:Metadata={title:'Terms of Service · Lingavio',description:'The terms of use of Lingavio, the online classroom for language teachers and their students.'};
export default async function Page({searchParams}:{searchParams:Promise<{lang?:string}>}){const {lang}=await searchParams;return <LegalPage kind="terms" forced={lang==='nl'||lang==='en'?lang:null}/>}
