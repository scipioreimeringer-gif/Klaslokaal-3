// v93: public page (no account needed) — server-rendered so visitors and Google can read it.
import type {Metadata} from 'next';
import {LegalPage} from '../../components/LegalPage';
export const metadata:Metadata={title:'Contact · Lingavio',description:'How to contact Lingavio.'};
export default async function Page({searchParams}:{searchParams:Promise<{lang?:string}>}){const {lang}=await searchParams;return <LegalPage kind="contact" forced={lang==='nl'||lang==='en'?lang:null}/>}
