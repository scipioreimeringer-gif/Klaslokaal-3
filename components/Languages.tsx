'use client';
import {useEffect,useMemo,useState} from 'react';
import {Sel} from './Dropdown';
import {usePathname} from 'next/navigation';
import {useQueryParam} from '../lib/useQuery';
import {loadStudents} from '../lib/data';
import Link from 'next/link';
import {Plus,X,BookOpen,BookOpenCheck,Flame,GraduationCap,Trash2} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {useAuth} from './Auth';
import {useLearnerPrefs} from './LearnerPrefs';
import {Flag} from './Flag';
import {HomeworkBadge} from './OpenHomework';
import {summarize,useStats} from './Progress';
import {Avatar,usePeople} from './Avatar';
import {LANGUAGES,LEVELS,languageName,ownLearningCards,type LanguageCard,type SelfLanguage} from '../lib/languages';
import type {StudentRecord} from '../lib/data';
import {forChild} from '../lib/family';
import {t} from '../lib/i18n';



export function AddLanguage({existing,onClose,onAdded,ready}:{existing:LanguageCard[];onClose:()=>void;onAdded:()=>void;ready:boolean}){
 const [code,setCode]=useState('');const [level,setLevel]=useState('');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 const have=new Set(existing.map(c=>c.code));
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose]);
 async function add(){if(!code)return;if(have.has(code)){setMsg(t("{0} staat al in je talen.", languageName(code)));return}setBusy(true);const {error}=await supabase()!.from('student_languages').insert({language:code,level:level||null});setBusy(false);
  if(error){setMsg(/duplicate|unique/i.test(error.message)?t("Deze taal staat al in je talen."):/student_languages/.test(error.message)?t("De database-update v29 is nog niet uitgevoerd."):error.message);return}onAdded()}
 return <div className="modal-scrim" onClick={onClose}><div className="modal card" role="dialog" aria-modal="true" aria-label={t("Taal toevoegen")} onClick={e=>e.stopPropagation()}>
  <div className="row between"><h3>{t("Een taal toevoegen die ik zelf leer")}</h3><button className="iconbtn" aria-label={t("Sluiten")} onClick={onClose}><X size={18}/></button></div>
  <p className="muted">{t("Dit voegt alleen een leertaal toe aan je eigen leerlingprofiel. Talen die je als docent geeft, beheer je in je docentprofiel en verschijnen hier niet.")} {t("Je kunt een taal ook zonder docent toevoegen. Een docent kan je later uitnodigen voor dezelfde taal.")}</p>
  <div className="lang-pick">{LANGUAGES.map(l=><button key={l.code} type="button" aria-pressed={code===l.code} disabled={have.has(l.code)} onClick={()=>{setCode(l.code);setMsg('')}}><Flag code={l.code} size={30}/><span>{l.name}</span>{have.has(l.code)&&<small>{t("al toegevoegd")}</small>}</button>)}</div>
  <label className="stack"><span className="label">{t("Mijn niveau (optioneel)")}</span><Sel className="field" value={level} onChange={e=>setLevel(e.target.value)}><option value="">{t("Weet ik nog niet")}</option>{LEVELS.map(l=><option key={l} value={l}>{l}</option>)}</Sel></label>
  {msg&&<p className="notice" role="status">{msg}</p>}
  <div className="row"><button className="button" disabled={!code||busy||!ready} onClick={()=>void add()}>{busy?t("Toevoegen…"):t("Toevoegen")}</button><button className="button secondary" onClick={onClose}>{t("Annuleren")}</button></div>
 </div></div>
}

/** v180: two teachers for one language: choose whose lessons, words and progress. Also on Oefenen and Voortgang. */
export function TeacherTabs({card,current,teacherName,onPick}:{card:LanguageCard<StudentRecord>;current:{id:string}|null;teacherName:(id:string)=>string;onPick:(id:string)=>void}){
 const people=usePeople();
 if(card.relations.length<2)return null;
 return <div className="teacher-tabs" role="tablist" aria-label={t("Kies je docent")}>{card.relations.map(r=>{const tp=people.get(r.teacher_id);return <button key={r.id} role="tab" aria-selected={current?.id===r.id} onClick={()=>onPick(r.id)}><Avatar userId={r.teacher_id} name={teacherName(r.id)||'D'} size={26}/><span>{teacherName(r.id)||t("Docent")}</span>{tp?.teaching_languages?.length?<small>{tp.teaching_languages.map(languageName).join(', ')}</small>:null}</button>})}</div>
}
/** Header of one language environment: flag, level, teachers (switch between relations). */
export function LanguageHeader({card,current,teacherName,onPick}:{card:LanguageCard<StudentRecord>;current:StudentRecord|null;teacherName:(id:string)=>string;onPick:(id:string)=>void}){
 const {d}=useStats(current?[current.id]:[]);const s=d?summarize(d,'all'):null;const name=current?teacherName(current.id):'';
 return <div className="lang-hero">
  <Flag code={card.code} size={52}/>
  <div className="grow"><p className="eyebrow-dark">{t("MIJN TAAL")}</p><h1>{languageName(card.code)}</h1><div className="sd-pills">
   {/* v174: the facts of this language in one line (same data as Voortgang); before they were three separate blocks */}
   <span className="pill"><GraduationCap size={14}/> {current?.level||card.level||t("Niveau nog onbekend")}</span>
   {current?<span className="pill"><Avatar userId={current.teacher_id} name={name||'D'} size={18}/> {name||t("Docent")}</span>:<span className="pill">{t("zelfstudie")}</span>}
   {s&&<><span className="pill"><BookOpenCheck size={14}/> {s.les.count} {s.les.count===1?t("les"):t("lessen")}</span><span className="pill"><BookOpen size={14}/> {t("{0} woorden",s.voc.total)}</span>
    {s.st.current>0&&<span className="pill tone-gold"><Flame size={14}/> {s.st.current===1?t("1 dag op rij"):t("{0} dagen op rij",s.st.current)}</span>}</>}
  </div></div>
  <TeacherTabs card={card} current={current} teacherName={teacherName} onPick={onPick}/>
 </div>
}

/** A language that is BOTH taught by a teacher and added as self-study: remove only the self-study entry. */
export function SelfStudyExtra({card}:{card:LanguageCard<StudentRecord>}){
 const [msg,setMsg]=useState('');
 if(!card.self||!card.relations.length)return null;
 async function remove(){if(!confirm(t('De zelfstudie-markering voor {0} verwijderen? Je lessen, woorden, huiswerk en opnames bij je docent blijven bewaard.',languageName(card.code))))return;
  const {error}=await supabase()!.from('student_languages').delete().eq('id',card.self!.id);if(error)setMsg(error.message);else languagesChanged()}
 return <div className="notice self-extra"><span>{t('Je hebt {0} ook zelf als zelfstudietaal toegevoegd. Dat is niet nodig: je lessen bij je docent staan hier al.',languageName(card.code))}</span> <button className="button small secondary" onClick={()=>void remove()}><Trash2 size={14}/> {t('Alleen zelfstudie verwijderen')}</button>{msg&&<small className="danger-text">{msg}</small>}</div>
}

/** Language without teacher: level + what to do next. */
export function SelfStudy({card,onChanged}:{card:LanguageCard<StudentRecord>;onChanged:()=>void}){
 const [level,setLevel]=useState(card.self?.level||'');const [msg,setMsg]=useState('');
 async function save(v:string){setLevel(v);const {error}=await supabase()!.from('student_languages').update({level:v||null}).eq('id',card.self!.id);setMsg(error?error.message:t("Niveau opgeslagen."));onChanged()}
 async function remove(){if(!card.self||!confirm(t("{0} uit je talen halen? Lessen bij docenten blijven bestaan.", languageName(card.code))))return;const {error}=await supabase()!.from('student_languages').delete().eq('id',card.self.id);if(error)setMsg(error.message);else{onChanged();languagesChanged()}}
 return <div className="grid2">
  <section className="card"><h3>{t("Zelfstudie")}</h3><p className="muted">{t("Je leert {0} nu zonder docent. Zodra een docent je uitnodigt voor deze taal (met het e-mailadres van dit account), verschijnen hier je lessen, woorden, huiswerk en opnames.", languageName(card.code))}</p>
   <label className="stack"><span className="label">{t("Mijn niveau")}</span><Sel className="field" value={level} onChange={e=>void save(e.target.value)}><option value="">{t("Weet ik nog niet")}</option>{LEVELS.map(l=><option key={l} value={l}>{l}</option>)}</Sel></label>
   {msg&&<p className="muted" role="status">{msg}</p>}</section>
  <section className="card"><h3>{t("Oefenen")}</h3><p className="muted">{card.code==='pt'?t("Bereid je voor met de Portugese basis en de werkwoordoefeningen."):t("Oefenmateriaal komt beschikbaar zodra je een docent hebt of woorden toevoegt in een les.")}</p>
   <div className="row">{card.code==='pt'&&<Link className="button small" href="/portugees">{t("Portugees voorbereiden")}</Link>}<Link className="button secondary small" href="/oefenen">{t("Naar Oefenen")}</Link></div>
   {card.self&&<button className="button secondary small danger-text" onClick={()=>void remove()}><Trash2 size={14}/> {t("Taal verwijderen")}</button>}</section>
 </div>
}

/* ---------------- sidebar: the logged-in student's own learning languages ---------------- */
// Same source as "Mijn talen" on the dashboard: the student's linked teacher relations (students.user_id = me,
// RLS-protected) plus self-study languages. Nothing hard-coded: a new language appears automatically.
const LANG_EVENT='teachy-languages-changed';
/** Call after a language was added/removed so the sidebar refreshes at once. */
export const languagesChanged=()=>{if(typeof window!=='undefined')window.dispatchEvent(new Event(LANG_EVENT))};
let sideCache:{uid:string;rows:StudentRecord[];self:SelfLanguage[];selfReady:boolean}|null=null;
/** The logged-in account's own learning languages (single source for dashboard cards, sidebar and "Mijn lessen"). */
export function useMyLanguageCards(){
 const {user,studentLinks,child}=useAuth();
 const cached=user&&sideCache?.uid===user.id?sideCache:null;
 const [data,setData]=useState<{rows:StudentRecord[];self:SelfLanguage[]}>(()=>cached||{rows:[],self:[]});const [loaded,setLoaded]=useState(!!cached);const [selfReady,setSelfReady]=useState(cached?cached.selfReady:true);
 const [tick,setTick]=useState(0);
 useEffect(()=>{const f=()=>setTick(x=>x+1);window.addEventListener(LANG_EVENT,f);return()=>window.removeEventListener(LANG_EVENT,f)},[]);
 useEffect(()=>{const db=supabase();if(!user||!db)return;let off=false;void(async()=>{
  const [r,s]=await Promise.all([loadStudents(db,{userId:user.id}),db.from('student_languages').select('id,language,level').order('created_at')]);
  if(off)return;const d={rows:r.data,self:(s.error?[]:(s.data||[])) as SelfLanguage[]};sideCache={uid:user.id,...d,selfReady:!s.error};setData(d);setSelfReady(!s.error);setLoaded(true)})();return()=>{off=true}},[user?.id,studentLinks.length,tick]);
 // v131: with brothers/sisters on this account only the profiles of the child who is learning now
 const cards=useMemo(()=>{const mine=new Set(forChild(studentLinks,child).map(l=>l.id));return ownLearningCards(data.rows.filter(r=>!child||mine.has(r.id)),data.self,user?.id||'')},[data,studentLinks,child,user?.id]);
 return {cards,loaded,selfReady,reload:languagesChanged};
}
export function SideLanguages({onNavigate}:{onNavigate:()=>void}){
 const {pendingLinks}=useAuth();const {cards}=useMyLanguageCards();const path=usePathname()||'';const taal=useQueryParam('taal');const sid=useQueryParam('student');
 // v54: the ACTIVE learning language stays highlighted everywhere (practice, lessons, …) until the student picks another
 const prefs=useLearnerPrefs();const onLang=path.startsWith('/mijn-profiel');
 const active=cards.some(c=>c.code===prefs.active)?prefs.active:cards[0]?.code||'';
 const current=path==='/'?''/* v174: Overzicht is about all languages */:onLang?(taal||cards.find(c=>c.relations.some(r=>r.id===sid))?.code||active):active;
 return <div className="side-langs">
  <div className="navlabel">{t('Mijn talen')}</div>
  <nav className="navlinks" aria-label={t('Mijn talen')}>
   {cards.map(c=><Link key={c.code} href={'/mijn-profiel?taal='+c.code} className={current===c.code?'active':''} aria-current={current===c.code?'page':undefined} onClick={()=>{prefs.setActive(c.code);onNavigate()}}>
    <Flag code={c.code} size={20}/><span className="grow">{languageName(c.code)}</span>{c.relations.length>1&&<small className="side-count" title={t('{0} docenten',c.relations.length)}>{c.relations.length}</small>}{!c.relations.length?<small className="side-self">{t('zelfstudie')}</small>:<HomeworkBadge ids={c.relations.map(r=>r.id)}/>}</Link>)}
   {pendingLinks.length>0&&<Link href="/" className="side-invite" onClick={onNavigate}><span className="side-dot" aria-hidden/>{t('{0} uitnodiging(en) om te accepteren',pendingLinks.length)}</Link>}
   {/* v198: the languages are no longer on the dashboard; adding one is in Instellingen */}
   <Link href="/account#talen" className="side-addlang" onClick={onNavigate}><Plus size={18}/><span className="grow">{t('Taal toevoegen')}</span></Link>
  </nav>
 </div>
}
