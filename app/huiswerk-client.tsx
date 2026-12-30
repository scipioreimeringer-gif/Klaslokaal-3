'use client';
// Homework and exercises of one student. v170: the teacher sees what was made, the student sees what is ready.
import {useEffect,useState} from 'react';
import {useAuth} from '../components/Auth';
import {supabase} from '../lib/supabase';
import {StudentWork} from '../components/StudentWork';
import {StudentReady} from '../components/StudentReady';
import {t} from '../lib/i18n';

export default function Homework({studentId,teacher,lang='',level}:{studentId:string;teacher:boolean;lang?:string;level?:string|null}){
 const {studentLinks}=useAuth();const [name,setName]=useState<string|null>(null);
 useEffect(()=>{let off=false;setName(null);void supabase()!.from('students').select('name').eq('id',studentId).maybeSingle().then(r=>{if(!off)setName(String(r.data?.name||''))});return()=>{off=true}},[studentId]);
 if(name===null)return <section className="card"><div className="loader small"/></section>;
 const first=name.trim().split(/\s+/)[0]||'';
 return teacher?<StudentWork key={studentId} studentId={studentId} name={first||t('je leerling')} lang={lang} level={level}/>
  :<StudentReady key={studentId} studentId={studentId} lang={lang} first={first} from={(studentLinks.find(l=>l.id===studentId)?.teacher_name||'').trim().split(/\s+/)[0]||''}/>;
}
