'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {Sel} from '../../components/Dropdown';
import {ChevronRight,Plus,Trash2,Route} from 'lucide-react';
import Nav from '../../components/Nav';
import {useAuth} from '../../components/Auth';
import {supabase} from '../../lib/supabase';
import {LEVELS,SKILLS,SUBJECTS,type Goal} from '../../lib/learning';
import {getLang,t} from '../../lib/i18n';
import {goalTitle,visibleGoals} from '../../lib/curriculum/topics';
import {LessonButtons,useTopicLessons} from '../../components/TopicLessons';

export default function Leerlijnen(){
 const {user,canTeach,mode}=useAuth();const [subject,setSubject]=useState('nl');const [level,setLevel]=useState('A1');const lessons=useTopicLessons(canTeach&&mode==='teacher');const [goals,setGoals]=useState<Goal[]>([]);const [err,setErr]=useState('');const [nt,setNt]=useState({title:'',description:'',level:'A1',skill:'grammatica'});
 const load=useCallback(async()=>{const r=await supabase()!.from('curriculum_goals').select('*').eq('subject',subject).order('sort');if(r.error){setErr(/curriculum_goals/.test(r.error.message)||r.error.code==='PGRST205'?t("Database-update v28 ontbreekt: voer supabase/v28.sql uit."):r.error.message);return}setErr('');setGoals((r.data||[]) as Goal[])},[subject]);
 useEffect(()=>{void load()},[load]);
 const shown=useMemo(()=>visibleGoals(goals,subject),[goals,subject]);   // v179: like the learning path of a student: no older doubles
 async function add(){if(!nt.title.trim()||!user)return;const r=await supabase()!.from('curriculum_goals').insert({subject,level:nt.level,skill:nt.skill,title:nt.title.trim(),description:nt.description.trim(),owner_teacher:user.id,sort:999});if(r.error)setErr(r.error.message);else{setNt({...nt,title:'',description:''});await load()}}
 async function del(g:Goal){if(!confirm(t("Eigen leerdoel \"{0}\" verwijderen? De voortgang van leerlingen op dit doel wordt ook verwijderd.", g.title)))return;await supabase()!.from('curriculum_goals').delete().eq('id',g.id);await load()}
 async function rename(g:Goal,title:string){if(!title.trim()||title===g.title)return;await supabase()!.from('curriculum_goals').update({title:title.trim()}).eq('id',g.id);await load()}
 if(!canTeach||mode!=='teacher')return <Nav><div className="notice">{t("Leerlijnen beheer je in je docentprofiel.")}</div></Nav>;
 return <Nav>
  <div className="page-head"><div><p className="eyebrow-dark">{t("DOCENT")}</p><h1><Route size={24}/> {t("Leerlijnen")}</h1><p className="muted">{t("Standaardleerlijn op basis van het ERK/CEFR (A0 optioneel, voorbereidend) aangevuld met je eigen leerdoelen. Voortgang per leerling zet je in het leerlingprofiel, tab Leerdoelen.")}</p></div>
   <Sel className="field" value={subject} onChange={e=>setSubject(e.target.value)}>{Object.entries(SUBJECTS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</Sel></div>
  {err&&<div className="notice">{err}</div>}
  <section className="card"><h3><Plus size={17}/> {t("Eigen leerdoel toevoegen")}</h3>
   <form className="row" onSubmit={e=>{e.preventDefault();void add()}}><input className="field grow" placeholder={t("Titel, bijv. 'Gesprek bij de huisarts'")} value={nt.title} onChange={e=>setNt({...nt,title:e.target.value})}/><input className="field grow" placeholder={t("Toelichting (optioneel)")} value={nt.description} onChange={e=>setNt({...nt,description:e.target.value})}/><Sel className="field" value={nt.level} onChange={e=>setNt({...nt,level:e.target.value})}>{LEVELS.map(l=><option key={l}>{l}</option>)}</Sel><Sel className="field" value={nt.skill} onChange={e=>setNt({...nt,skill:e.target.value})}>{SKILLS.map(s=><option key={s}>{s}</option>)}</Sel><button className="button" type="submit">{t("Toevoegen")}</button></form></section>
  {LEVELS.map(l=>{const its=shown.filter(g=>g.level===l),rest=lessons.rest(subject,l);if(!its.length&&!rest.length)return null;const n=its.reduce((a,g)=>a+(lessons.of(g.code).length?1:0),0);
   return <details key={subject+l} className="card lib-level ll-level" open={level===l} onToggle={e=>{const o=e.currentTarget.open;setLevel(c=>o?l:c===l?'':c)}}><summary><ChevronRight size={17}/><strong>{l}</strong>{!!its.length&&<span className="muted">{t('{0} onderwerpen',its.length)}</span>}{n+rest.length>0&&<span className="pill">{t('{0} lessen',new Set([...its.flatMap(g=>lessons.of(g.code)),...rest].map(x=>x.id)).size)}</span>}</summary>
   {l==='A0'&&<p className="muted small">{t("· voorbereidend, geen officieel ERK-niveau")}</p>}
   {SKILLS.map(sk=>{const s=its.filter(g=>g.skill===sk);if(!s.length)return null;return <div key={sk} className="goal-skill"><span className="tag">{sk}</span><ul>{s.map(g=>{const ls=lessons.of(g.code);return <li key={g.id} className="goal">
    {g.owner_teacher===user?.id?<input className="cell grow" defaultValue={g.title} onBlur={e=>void rename(g,e.target.value)}/>:ls.length?<button type="button" className="ll-topic grow" onClick={()=>lessons.open(ls[0])}><b>{goalTitle(g,null,getLang())}</b></button>:<span className="grow"><b>{goalTitle(g,null,getLang())}</b></span>}
    <LessonButtons lessons={ls} onOpen={lessons.open}/>
    {g.owner_teacher&&<><span className="tag own">{t("eigen doel")}</span><button className="iconbtn danger" title={t("Verwijderen")} aria-label={t("Verwijderen")+': '+g.title} onClick={()=>void del(g)}><Trash2 size={14}/></button></>}</li>})}</ul></div>})}
   {!!rest.length&&<div className="goal-skill"><span className="tag">{t(its.length?'Andere lessen':'Lessen')}</span><ul>{rest.map(i=><li key={i.id} className="goal"><button type="button" className="ll-topic grow" onClick={()=>lessons.open(i)}><b>{i.title}</b></button><LessonButtons lessons={[i]} onOpen={lessons.open}/></li>)}</ul></div>}
  </details>})}
  {lessons.viewer}
 </Nav>
}
