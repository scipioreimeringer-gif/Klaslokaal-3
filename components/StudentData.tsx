'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Sel} from './Dropdown';
import {BookOpenCheck,Clock3,ClipboardList,Languages,Lock,Mic,Trash2,Play,Search,History,NotebookPen,PenLine,House,Route,MoreHorizontal,Brain} from 'lucide-react';
import {MemoryPanel} from './Memory';
import {useAuth} from './Auth';
import {StudentDash} from './StudentDash';
import {StudentLessons} from './StudentLessons';
import {supabase} from '../lib/supabase';
import {allWords,deleteRecording,duration,loadStudentBundle,niceDate,recordingUrl,type BoardData,type ClassroomState,type LessonEntry,type Recording} from '../lib/data';
import Homework from '../app/huiswerk-client';
import {BarChart,CHART,ChartCard,LineChart,StatTile} from './Charts';
import {TeacherAnalyses,StudentSummaries} from './Analysis';
import {LessonCards,LessonDetail,useLessonCards} from './LessonCards';
import {ProgressHub,StatsView,Werkpunten} from './Progress';
import {TeacherDailyOverview} from './DailyPractice';
import {DailyDone} from './DailyDone';
import {GrammarChoice} from './GrammarChoice';
import {WordExercises} from './WordExercises';
import {SelfPractice,VocabGames,VocabManager} from './Learning';
import {asLvl} from '../lib/practice';
import {useQueryParam} from '../lib/useQuery';
import {LearningPath} from './LearningPath';
import {subjectOf,authedPost} from '../lib/learning';
import {Sparkles,Target,Gamepad2,TrendingUp,Video,Dumbbell} from 'lucide-react';
import {PracticeResults} from './PracticeResults';
import {cumulativeWords,isEmptySeries,lessonsPerMonth,mergeLessons} from '../lib/stats';
import {t, locale} from '../lib/i18n';
import {compactAnalysis} from '../lib/analysis/compact';
import {CATEGORY_LABEL,type CorrectionCategory} from '../lib/analysisTypes';
import type {AnalysisV2} from '../lib/analysis/pipeline';

type Bundle=Awaited<ReturnType<typeof loadStudentBundle>>;
type Progress=Bundle['progress'];

export function ProgressCards({p}:{p:Progress}){
 return <div className="statgrid">
  <StatTile icon={BookOpenCheck} value={p.lessons} label={t("Lessen")} hint={p.lessonsThisMonth+t(" deze maand")}/>
  <StatTile icon={Languages} tone="mint" value={p.words} label={t("Woorden")} hint={t("in de woordenlijst")}/>
  <StatTile icon={ClipboardList} tone="sky" value={`${p.homeworkDone}/${p.homeworkPublished}`} label={t("Huiswerk gemaakt")} hint={t("van verstuurde opdrachten")}/>
  <StatTile icon={Clock3} tone="coral" value={p.lastLesson?new Date(p.lastLesson+'T12:00:00').toLocaleDateString(locale(),{day:'numeric',month:'short'}):'—'} label={t("Laatste les")} hint={p.lastLesson?t("opgeslagen"):t("nog geen les")}/>
 </div>
}

/** v39: the key facts in one compact row (always visible above the tabs): 4 small stat cards + focus points. */
export function FactsBar({p,focus}:{p:Progress;focus:string[]}){
 const open=Math.max(0,p.homeworkPublished-p.homeworkDone);
 const last=p.lastLesson?new Date(p.lastLesson+'T12:00:00').toLocaleDateString(locale(),{day:'numeric',month:'short'}):'—';
 const facts:[typeof BookOpenCheck,React.ReactNode,string,string][]=[
  [BookOpenCheck,p.lessons,t("lessen"),t("{0} deze maand",p.lessonsThisMonth)],
  [Languages,p.words,t("woorden"),t("in de woordenlijst")],
  [ClipboardList,`${p.homeworkDone}/${p.homeworkPublished}`,open?t("huiswerk · {0} open",open):t("huiswerk"),t("gemaakt van verstuurd")],
  [Clock3,last,t("laatste les"),p.lastLesson?t("opgeslagen"):t("nog geen les")],
 ];
 return <div className="facts">
  <div className="facts-grid">{facts.map(([Icon,v,l,tip],i)=><div key={i} className="fact" title={tip}><Icon size={15} aria-hidden/><strong>{v}</strong><span>{l}</span></div>)}</div>
  {!!focus.length&&<p className="facts-focus"><Target size={14} aria-hidden/> <b>{t("Aandachtspunten:")}</b> {focus.join(' · ')}</p>}
 </div>
}

/** v144: the newest words of the word list (older students without a list: the words in the lesson notes). */
const recentWords=(b:Bundle)=>(b.vocab.length?b.vocab.map(v=>({nl:v.term,uit:v.translation||''})):allWords(b.lessons)).slice(0,24);

/** Per-student charts inside the workspace overview (teacher and student view). */
function StudentCharts({lessons,given,vocab}:{lessons:LessonEntry[];given:Bundle['given'];vocab:Bundle['vocab']}){
 const L=lessons.map(l=>({student_id:l.student_id,lesson_date:l.lesson_date,words:l.words}));
 // v144: lessons as given in the agenda (a recording is not needed); words from the real word list
 const W=vocab.length?vocab.map(v=>({student_id:v.student_id,lesson_date:v.created_at.slice(0,10),words:[v.term]})):L;
 const perMonth=lessonsPerMonth(given,6),growth=cumulativeWords(W,6);
 return <div className="chart-grid two">
  <ChartCard title={t("Lessen per maand")} subtitle={t("Afgelopen 6 maanden")} empty={isEmptySeries(perMonth)} emptyText={t("Nog geen lessen gegeven.")} table={perMonth}><BarChart data={perMonth} color={CHART.teal}/></ChartCard>
  <ChartCard title={t("Woordenschat")} subtitle={t("Totaal aantal woorden")} empty={growth[growth.length-1].value===0} emptyText={t("Nog geen woorden.")} table={growth}><LineChart data={growth} color={CHART.violet}/></ChartCard>
 </div>
}

export function LessonHistory({lessons}:{lessons:LessonEntry[]}){
 if(!lessons.length)return <p className="muted">{t("Nog geen lessen opgeslagen. Lesnotities, woorden en huiswerk uit het live klaslokaal verschijnen hier automatisch.")}</p>;
 return <div className="lesson-list">{lessons.map((l,i)=><details key={l.id} open={i===0} className="lesson-item"><summary><span className="lesson-date">{niceDate(l.lesson_date)}</span><span className="lesson-meta">{(l.words||[]).length} {t("woorden")}{l.homework?t(" · huiswerk"):''}</span></summary>
  <div className="lesson-body">{l.notes?<><h4>{t("Lesnotities")}</h4><p className="pre">{l.notes}</p></>:<p className="muted">{t("Geen notities.")}</p>}
  {!!(l.words||[]).length&&<><h4>{t("Woorden")}</h4><ul className="chips">{(l.words||[]).map((w,j)=><li key={j}><b>{w.nl}</b>{w.uit?<span> · {w.uit}</span>:null}</li>)}</ul></>}
  {l.homework&&<><h4>{t("Huiswerk")}</h4><p className="pre">{l.homework}</p></>}</div></details>)}</div>
}

export function VocabList({lessons}:{lessons:LessonEntry[]}){
 const [q,setQ]=useState('');const words=useMemo(()=>allWords(lessons),[lessons]);
 const shown=words.filter(w=>(w.nl+' '+w.uit).toLowerCase().includes(q.toLowerCase()));
 if(!words.length)return <p className="muted">{t("Nog geen woorden. Woorden die de docent tijdens de les toevoegt, komen hier terecht.")}</p>;
 return <div><label className="searchbox"><Search size={16}/><input placeholder={t("Zoek in {0} woorden…", words.length)} value={q} onChange={e=>setQ(e.target.value)}/></label>
  <table className="vocab"><thead><tr><th>{t("Woord")}</th><th>{t("Betekenis")}</th><th>{t("Les")}</th></tr></thead><tbody>{shown.map(w=><tr key={w.nl+w.date}><td><b>{w.nl}</b></td><td>{w.uit||<span className="muted">—</span>}</td><td className="muted">{new Date(w.date+'T12:00:00').toLocaleDateString(locale(),{day:'numeric',month:'short'})}</td></tr>)}</tbody></table></div>
}

/** Per recording: transcription + AI analysis with visible progress and errors (OpenAI via /api/ai/analyze).
 *  Needs the AI consent of BOTH participants; each can give their own consent afterwards. */
function RecordingAI({rec,viewer,onChange,onOpenAnalyses}:{rec:Recording;viewer:'teacher'|'student';onChange:()=>void;onOpenAnalyses?:()=>void}){
 const [a,setA]=useState<{id:string;status:string;error:string|null}|null|undefined>(undefined);const [busy,setBusy]=useState(false);const [err,setErr]=useState('');
 const consentT=!!rec.ai_consent_teacher_at,consentS=!!rec.ai_consent_student_at;
 const loadA=useCallback(async()=>{if(viewer!=='teacher'){setA(null);return}const {data,error}=await supabase()!.from('lesson_analyses').select('id,status,error').eq('recording_id',rec.id).maybeSingle();setA(error?null:(data as {id:string;status:string;error:string|null}|null))},[rec.id,viewer]);
 useEffect(()=>{void loadA()},[loadA]);
 // poll while processing
 useEffect(()=>{if(!a||(a.status!=='processing'&&a.status!=='queued'))return;const i=setInterval(()=>void loadA(),4000);return()=>clearInterval(i)},[a,loadA]);
 async function consent(){setBusy(true);setErr('');const {error}=await supabase()!.rpc('grant_ai_consent',{p_recording:rec.id});setBusy(false);if(error)setErr(/function/i.test(error.message)?t('De agenda is nog niet ingesteld: voer supabase/v30.sql uit.'):error.message);else onChange()}
 async function start(){setBusy(true);setErr('');try{await authedPost(supabase()!,'/api/ai/analyze',{recordingId:rec.id});await loadA()}catch(e){setErr(e instanceof Error?e.message:String(e))}setBusy(false)}
 if(viewer==='student')return consentS?(consentT?<small className="rec-ai muted">{t('Toestemming voor AI-analyse: jij en je docent ✓')}</small>:<small className="rec-ai muted">{t('Jouw toestemming voor AI-analyse is gegeven; je docent moet nog toestemming geven.')}</small>):
  <div className="rec-ai"><small className="muted">{t('Je docent kan deze opname laten transcriberen en analyseren als jij daar toestemming voor geeft.')}</small><button className="button small secondary" disabled={busy} onClick={()=>void consent()}>{t('Toestemming geven voor AI-analyse')}</button>{err&&<small className="danger-text">{err}</small>}</div>;
 if(a===undefined)return null;
 const st=a?.status;
 return <div className="rec-ai">
  {st==='processing'||st==='queued'?<span className="rec-progress"><span className="spinner" aria-hidden/> {t('Bezig met transcriberen en analyseren… dit kan een paar minuten duren.')}</span>:
   st==='ready'?<span>{t('Transcriptie en conceptverslag klaar.')} <button className="linklike" onClick={onOpenAnalyses}>{t('Bekijken en goedkeuren')}</button></span>:
   st==='approved'?<span>{t('Analyse goedgekeurd en gedeeld.')} <button className="linklike" onClick={onOpenAnalyses}>{t('Bekijken')}</button></span>:
   <>{st==='failed'&&<small className="danger-text">{t('Analyse mislukt: {0}',a?.error||t('Onbekende fout'))}</small>}
    {!consentT&&<button className="button small secondary" disabled={busy} onClick={()=>void consent()}>{t('Mijn toestemming voor AI-analyse geven')}</button>}
    {consentT&&!consentS&&<small className="muted">{t('Wacht op toestemming van de leerling (de leerling kan die geven bij Opnames in het eigen profiel).')}</small>}
    <button className="button small" disabled={busy||!consentT||!consentS} onClick={()=>void start()}><Sparkles size={14}/> {busy?t('Starten…'):st==='failed'?t('Opnieuw transcriberen en analyseren'):t('Transcriberen en analyseren')}</button></>}
  {err&&<small className="danger-text" role="alert">{err}</small>}
 </div>
}

export function RecordingList({items,onChange,viewer='teacher',onOpenAnalyses}:{items:Recording[];onChange:()=>void;viewer?:'teacher'|'student';onOpenAnalyses?:()=>void}){
 const [urls,setUrls]=useState<Record<string,string>>({});const [msg,setMsg]=useState('');
 if(!items.length)return <p className="muted">{t("Nog geen opnames. Een opname start je in het live klaslokaal; de leerling moet daar eerst toestemming geven.")}</p>;
 return <div className="rec-list">{msg&&<p className="muted" role="status">{msg}</p>}{items.map(r=><div className="rec-item" key={r.id}><div className="rec-icon"><Mic size={18}/></div><div className="rec-info"><strong>{niceDate(r.created_at)}</strong><small>{duration(r.duration_seconds)} · {(r.size_bytes/1048576).toFixed(1)} {t("MB · toestemming leerling")} {new Date(r.student_consent_at).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'})}</small>{urls[r.id]&&<audio controls src={urls[r.id]} preload="metadata"/>}<RecordingAI rec={r} viewer={viewer} onChange={onChange} onOpenAnalyses={onOpenAnalyses}/></div>
  {!urls[r.id]&&<button className="button small secondary" onClick={async()=>{const u=await recordingUrl(supabase()!,r.storage_path);if(u.url)setUrls(x=>({...x,[r.id]:u.url!}));else setMsg(u.error||t("Niet beschikbaar"))}}><Play size={15}/> {t("Afspelen")}</button>}
  <button className="iconbtn danger" title={t("Opname verwijderen")} aria-label={t("Opname verwijderen")} onClick={async()=>{if(!confirm(t("Deze opname definitief verwijderen? Dit kan niet ongedaan worden gemaakt.")))return;const e=await deleteRecording(supabase()!,r);setMsg(e||t("Opname verwijderd"));onChange()}}><Trash2 size={16}/></button></div>)}</div>
}

/** Read-only rendering of the stored drawn whiteboards (same coordinate system as the live classroom). */
export function BoardPreview({board}:{board:BoardData|null}){
 const keys=(board?.list||[]).filter(k=>(board?.objs?.[k]||[]).length);const [i,setI]=useState(0);
 if(!board||!keys.length)return <p className="muted">{t("Er is nog geen whiteboard opgeslagen voor deze leerling.")}</p>;
 const k=keys[Math.min(i,keys.length-1)];const objs=board.objs[k]||[];const H=7500;
 return <div className="board-preview"><div className="row between"><span className="muted">{t("Bord {0} van {1}", Math.min(i,keys.length-1)+1, keys.length)}</span><div className="row"><button className="button small secondary" disabled={i===0} onClick={()=>setI(i-1)}>‹</button><button className="button small secondary" disabled={i>=keys.length-1} onClick={()=>setI(i+1)}>›</button></div></div>
  <svg viewBox={`0 0 10000 ${H}`} role="img" aria-label={t("Opgeslagen whiteboard")}>{objs.map(o=>{if(o.ty==='tx')return <text key={o.id} x={o.x||0} y={(o.y||0)*H/1e4} fill={o.c} fontSize={340} fontWeight={600} dominantBaseline="hanging">{String(o.txt||'').split('\n').map((line,j)=><tspan key={j} x={o.x||0} dy={j?420:0}>{line}</tspan>)}</text>;const p=o.p||[];if(p.length<2)return null;let d=`M${p[0]} ${p[1]*H/1e4}`;for(let j=2;j<p.length;j+=2)d+=`L${p[j]} ${p[j+1]*H/1e4}`;if(p.length===2)d+='l1 0';return <path key={o.id} d={d} fill="none" stroke={o.c==='hl'?'rgba(255,225,77,.45)':o.c} strokeWidth={(o.c==='hl'?200:38)*(o.sz||1)} strokeLinecap="round" strokeLinejoin="round"/>})}</svg></div>
}

function sanitizeCanvas(html:string){
 if(typeof window==='undefined')return '';
 const doc=new DOMParser().parseFromString('<div>'+html+'</div>','text/html');const allowed=new Set(['DIV','P','B','STRONG','I','EM','U','S','STRIKE','SPAN','MARK','BR','UL','OL','LI']);
 const walk=(el:Element)=>{for(const c of Array.from(el.children)){if(!allowed.has(c.tagName)){c.replaceWith(...Array.from(c.childNodes).filter(n=>n.nodeType===3||n.nodeType===1));continue}
  const color=(c as HTMLElement).style?.color,bg=(c as HTMLElement).style?.backgroundColor;const dt=c.getAttribute('data-t');
  // v40: font size, underline/strikethrough, bold, italic from the new canvas toolbar (read BEFORE attributes are removed)
  const el=c as HTMLElement;const fs=el.style?.fontSize,td=el.style?.textDecorationLine,fw=el.style?.fontWeight,fi=el.style?.fontStyle;
  for(const a of Array.from(c.attributes))c.removeAttribute(a.name);
  if(dt&&/^[a-z][a-z0-9]{0,3}$/.test(dt)){c.setAttribute('data-t',dt);c.setAttribute('class','b')}
  const st=[color&&/^[#a-z0-9(),.\s%]+$/i.test(color)?`color:${color}`:'',bg&&/^[#a-z0-9(),.\s%]+$/i.test(bg)?`background-color:${bg}`:'',fs&&/^(1[0-9]|[2-5][0-9]|6[0-4])px$/.test(fs)?`font-size:${fs}`:'',td&&/^(underline|line-through|underline line-through)$/.test(td)?`text-decoration:${td}`:'',fw&&/^(bold|[6-9]00)$/.test(fw)?`font-weight:${fw}`:'',fi==='italic'?'font-style:italic':''].filter(Boolean).join(';');if(st)c.setAttribute('style',st);walk(c)}};
 const root=doc.body.firstElementChild!;walk(root);return root.innerHTML;
}
export function CanvasPreview({state}:{state:ClassroomState|null}){
 const pages=state?.canvas?.pages||[];const [i,setI]=useState(0);const html=useMemo(()=>sanitizeCanvas(pages[i]?.html||''),[pages,i]);
 if(!pages.length||!pages.some(p=>p.html))return <p className="muted">{t("Er zijn nog geen canvaspagina's opgeslagen.")}</p>;
 return <div><div className="row between"><Sel className="field" value={i} onChange={e=>setI(+e.target.value)}>{pages.map((p,j)=><option key={p.id||j} value={j}>{j+1}. {p.title}</option>)}</Sel></div><div className="canvas-preview" dangerouslySetInnerHTML={{__html:html||'<p class="muted">Lege pagina</p>'}}/></div>
}

export function PrivateNotes({studentId}:{studentId:string}){
 const [notes,setNotes]=useState('');const [saved,setSaved]=useState('');const [status,setStatus]=useState('Laden…');const [ready,setReady]=useState(false);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{setReady(false);let c=false;void supabase()!.from('teacher_private_notes').select('notes').eq('student_id',studentId).maybeSingle().then(({data,error})=>{if(c)return;if(error){setStatus(t("Niet beschikbaar: ")+error.message);return}const n=data?.notes||'';setNotes(n);setSaved(n);setReady(true);setStatus(t("Alleen zichtbaar voor jou"))});return()=>{c=true}},[studentId]);
 useEffect(()=>{if(!ready||notes===saved)return;if(timer.current)clearTimeout(timer.current);setStatus(t("Wijzigingen…"));timer.current=setTimeout(async()=>{const {error}=await supabase()!.from('teacher_private_notes').upsert({student_id:studentId,notes,updated_at:new Date().toISOString()},{onConflict:'student_id'});if(error)setStatus(t("Opslaan mislukt: ")+error.message);else{setSaved(notes);setStatus(t("Opgeslagen ✓ · alleen zichtbaar voor jou"))}},800);return()=>{if(timer.current)clearTimeout(timer.current)}},[notes,saved,ready,studentId]);
 return <div className="private-notes"><div className="row between"><h3><Lock size={16}/> {t("Privénotities")}</h3><small className="muted" role="status">{status}</small></div><textarea className="field" disabled={!ready} value={notes} onChange={e=>setNotes(e.target.value)} placeholder={t("Observaties, aandachtspunten, plan voor de volgende les… De leerling kan dit nooit zien.")}/></div>
}

type Tab='overzicht'|'lessen'|'woorden'|'huiswerk'|'doelen'|'voortgang'|'oefenen'|'bord'|'opnames'|'prive'|'geheugen'|'stats'|'resultaten';
type WsStudent={id:string;subject:string;level:string|null;lesson_language:string|null;curriculum_subject?:string|null};
type TabDef=[Tab,string,typeof History];
/** v44: five main tabs per role; everything else under "Meer" (no function removed). */
export function workspaceTabs(viewer:'teacher'|'student'):{main:TabDef[];more:TabDef[]}{
 return viewer==='teacher'
  ?{main:[['overzicht','Home',House],['lessen','Lessen',History],['woorden','Woorden',Languages],['huiswerk','Huiswerk',ClipboardList],['doelen','Leerlijn',Route]],
    more:[['resultaten','Oefenresultaten',Dumbbell],['stats','Statistieken',TrendingUp],['geheugen','AI-geheugen',Brain],['bord','Bord',PenLine],['opnames','Opnames',Mic],['prive','Privé',Lock]]}
  :{main:[['overzicht','Home',House],['lessen','Mijn lessen',History],['woorden','Woorden',Languages],['huiswerk','Huiswerk',ClipboardList],['voortgang','Voortgang',TrendingUp]],
    more:[['oefenen','Oefenen',Gamepad2],['bord','Bord',PenLine],['opnames','Opnames',Mic]]};
}
/** Old deep links keep working: tab=analyses → Lessen (reports live in their lesson), tab=doelen for a student → Voortgang. */
export function normalizeTab(t:string|null|undefined,viewer:'teacher'|'student'):Tab{
 const x=t==='analyses'?'lessen':t==='taken'?'huiswerk':t||'overzicht';
 if(viewer==='student'&&x==='doelen')return 'voortgang';
 if(viewer==='teacher'&&(x==='voortgang'||x==='oefenen'))return x==='voortgang'?'doelen':'overzicht';
 if(viewer==='student'&&(x==='prive'||x==='geheugen'||x==='resultaten'))return 'overzicht';
 const {main,more}=workspaceTabs(viewer);return [...main,...more].some(d=>d[0]===x)?x as Tab:'overzicht';
}
export function StudentWorkspace({studentId,viewer,intro,student,initialTab,teacherName=''}:{teacherName?:string;studentId:string;viewer:'teacher'|'student';intro?:React.ReactNode;student?:WsStudent;initialTab?:string|null}){
 const [b,setB]=useState<Bundle|null>(null);const [tab,setTabState]=useState<Tab>('overzicht');const [picked,setLesson]=useState<string|null>(null);
 // v177: a lesson of the learner is in the address (?les=…), so the back button, a bookmark and a message work per lesson
 const les=useQueryParam('les'),lesson=viewer==='student'?les:picked;
 const address=(tab:Tab,key?:string)=>{const u=new URL(location.href);for(const k of ['werk','melding','les'])u.searchParams.delete(k);u.searchParams.set('student',studentId);u.searchParams.set('tab',tab);if(key)u.searchParams.set('les',key);window.history.pushState(null,'',u.pathname+u.search)};
 const [manage,setManage]=useState(false);
 const setTab=(k:Tab)=>{setTabState(k);setLesson(null);if(viewer==='student'&&les)address(k)};
 const load=useCallback(async()=>{setB(await loadStudentBundle(supabase()!,studentId))},[studentId]);
 useEffect(()=>{setB(null);void load()},[load]);
 useEffect(()=>{setTabState(normalizeTab(les&&viewer==='student'?'lessen':initialTab,viewer));setLesson(null);setManage(initialTab==='analyses')},[studentId,initialTab,viewer,les]);
 const {main,more:moreTabs}=workspaceTabs(viewer);
 const ws:WsStudent=student||{id:studentId,subject:'',level:null,lesson_language:null};
 const focus=useMemo(()=>b?.latestAnalysis?.final?compactAnalysis(b.latestAnalysis.final as AnalysisV2,{max:3,label:k=>CATEGORY_LABEL[k as CorrectionCategory]||k}).points.map(x=>x.label):[],[b]);
 const cards=useLessonCards({studentId,viewer,entries:b?.lessons||EMPTY_LESSONS,sessions:b?b.sessions:null,recordings:b?.recordings||EMPTY_RECS});
 const card=lesson&&cards?cards.find(c=>c.key===lesson)||null:null;
 const openLesson=(k:string)=>{setTabState('lessen');setLesson(k);if(viewer==='student')address('lessen',k);window.scrollTo?.({top:0,behavior:'smooth'})};
 const [more,setMore]=useState(false);const activeMore=moreTabs.find(x=>x[0]===tab);
 useEffect(()=>{if(!more)return;const off=(e:MouseEvent)=>{if(!(e.target as Element).closest?.('.tabs-more'))setMore(false)};const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setMore(false)};document.addEventListener('mousedown',off);document.addEventListener('keydown',esc);return()=>{document.removeEventListener('mousedown',off);document.removeEventListener('keydown',esc)}},[more]);
 const lang=subjectOf(ws);const {user,child}=useAuth();const first=child||String(user?.user_metadata?.full_name||user?.user_metadata?.name||'').split(' ')[0];
 return <div className="workspace compact-ws">
  {b&&viewer==='teacher'&&<FactsBar p={b.progress} focus={[]}/>}
  <nav className="tabs tabs44" role="tablist" aria-label={t("Onderdelen")}>{main.map(([k,l,Icon])=><button key={k} role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}><Icon size={15}/><span className="tab-lbl">{t(l)}</span>
   {k==='lessen'&&focus.length>0&&<span className="tab-badge" title={t("Aandachtspunten:")+' '+focus.join(' · ')} aria-label={t("{0} aandachtspunten",focus.length)}>{focus.length}</span>}</button>)}
   <span className="tabs-more"><button type="button" aria-haspopup="menu" aria-expanded={more} aria-selected={!!activeMore} onClick={()=>setMore(m=>!m)}><MoreHorizontal size={15}/><span className="tab-lbl">{activeMore?t(activeMore[1]):t("Meer")}</span></button>
    {more&&<span className="tabs-more-menu" role="menu">{moreTabs.map(([k,l,Icon])=><button key={k} role="menuitem" aria-current={tab===k||undefined} onClick={()=>{setTab(k);setMore(false)}}><Icon size={15}/>{t(l)}</button>)}</span>}</span>
   <a className="tabs-live" href={'/klaslokaal/live?student='+encodeURIComponent(studentId)} title={viewer==='teacher'?t("Les starten"):t("Naar de les")}><Video size={15}/><span className="tab-lbl">{viewer==='teacher'?t("Les starten"):t("Naar de les")}</span></a></nav>
  {!b?<div className="card"><div className="loader small"/></div>:<>
  {b.error&&<div className="notice">{b.error}</div>}
  {tab==='overzicht'&&viewer==='student'&&<StudentDash studentId={studentId} lang={lang} level={ws.level} first={first} from={teacherName} last={cards?.[0]||null} onLesson={openLesson} onTab={setTab}>{intro}</StudentDash>}
  {tab==='overzicht'&&viewer==='teacher'&&<><div className="grid2"><section className="card"><h3><History size={16}/> {t("Laatste les")}</h3>{cards&&!cards.length&&b.progress.lastLesson?<p className="muted">{t('Laatste les in de agenda: {0}. Van deze les is geen verslag.',niceDate(b.progress.lastLesson))}</p>:<LessonCards cards={cards} viewer={viewer} lang={lang} level={ws.level} onOpen={c=>openLesson(c.key)} limit={1}/>}</section><section className="card"><h3><NotebookPen size={16}/> {t("Recente woorden")}</h3><ul className="chips">{recentWords(b).map(w=><li key={w.nl}><b>{w.nl}</b>{w.uit?<span> · {w.uit}</span>:null}</li>)}</ul>{!recentWords(b).length&&<p className="muted">{t("Nog geen woorden.")}</p>}</section></div><section className="card"><h3><Sparkles size={16}/> {t("Dagelijkse oefeningen")}</h3><DailyDone studentId={studentId} teacher/><GrammarChoice studentId={studentId} subject={lang} level={ws.level}/><TeacherDailyOverview studentId={studentId}/></section>{lang==='nl'&&<WordExercises studentId={studentId} lang={lang}/>}{intro}<StudentCharts lessons={b.lessons} given={b.given} vocab={b.vocab}/></>}
  {tab==='lessen'&&<section className="card">{viewer==='teacher'&&(card?<LessonDetail card={card} studentId={studentId} viewer={viewer} entries={b.lessons} lang={lang} level={ws.level} onBack={()=>setLesson(null)} onHomework={()=>setTab('huiswerk')}/>:<>
   <h3>{t("Lessen")}</h3><LessonCards cards={cards} viewer={viewer} lang={lang} level={ws.level} onOpen={c=>openLesson(c.key)}/>
   <details className="manage-reports" open={manage} onToggle={e=>setManage((e.currentTarget as HTMLDetailsElement).open)}><summary><Sparkles size={15}/> {t("Alle AI-verslagen en opnames beheren")}</summary><TeacherAnalyses studentId={studentId} lessonLang={lang}/></details></>)}
   {viewer==='student'&&<StudentLessons openKey={les} entries={b.lessons} studentId={studentId} cards={cards} lang={lang} level={ws.level} teacherName={teacherName} onOpen={openLesson} onBack={()=>address('lessen')} onRecordings={()=>setTab('opnames')} onHomework={()=>setTab('huiswerk')} empty={<StudentSummaries studentId={studentId} lessonLang={lang}/>}/>}</section>}
  {tab==='woorden'&&<section className="card"><h3>{t("Woorden")}</h3><VocabManager studentId={studentId} viewer={viewer} lang={lang}/></section>}
  {tab==='doelen'&&viewer==='teacher'&&<section className="card"><h3><Target size={17}/> {t("Leertraject")}</h3><LearningPath student={ws} viewer={viewer}/></section>}
  {/* v73: the same Voortgang as the main page (Statistieken · Mijn leerlijn · Werkpunten) */}
   {tab==='voortgang'&&viewer==='student'&&<ProgressHub student={ws}/>}
   {/* v73: the teacher sees the SAME statistics (one calculation) plus the recurring points */}
   {tab==='stats'&&viewer==='teacher'&&<><section className="card"><h3><TrendingUp size={17}/> {t("Statistieken")}</h3><StatsView ids={[studentId]}/></section><section className="card"><h3><Target size={17}/> {t("Werkpunten")}</h3><Werkpunten studentId={studentId}/></section></>}
  {/* v106: what the student practised on their own — own teacher only (API + RLS) */}
  {tab==='resultaten'&&viewer==='teacher'&&<section className="card"><h3><Dumbbell size={17}/> {t("Oefenresultaten")}</h3><PracticeResults studentId={studentId}/></section>}
  {tab==='oefenen'&&viewer==='student'&&<><section className="card"><h3><Gamepad2 size={17}/> {t("Oefenen & spelletjes")}</h3><VocabGames studentId={studentId} lang={lang} level={asLvl(ws.level)}/></section><section className="card"><h3><Sparkles size={17}/> {t("Zelf extra oefenen")}</h3><SelfPractice studentId={studentId} level={ws.level}/></section></>}
  {tab==='huiswerk'&&<Homework studentId={studentId} teacher={viewer==='teacher'} lang={lang} level={ws.level}/>}
  {tab==='bord'&&<div className="grid2"><section className="card"><h3>{t("Whiteboard")}</h3><BoardPreview board={b.state?.board||null}/></section><section className="card"><h3>{t("Canvas")}</h3><CanvasPreview state={b.state}/></section></div>}
  {tab==='opnames'&&<section className="card"><h3>{t("Lesopnames")}</h3><RecordingList items={b.recordings} viewer={viewer} onChange={()=>void load()} onOpenAnalyses={()=>{setTab('lessen');setManage(true)}}/></section>}
  {tab==='geheugen'&&viewer==='teacher'&&<MemoryPanel studentId={studentId}/>}
  {tab==='prive'&&viewer==='teacher'&&<section className="card private"><PrivateNotes studentId={studentId}/></section>}
  </>}
 </div>
}
const EMPTY_LESSONS:LessonEntry[]=[];const EMPTY_RECS:Recording[]=[];
