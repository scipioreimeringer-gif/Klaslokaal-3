'use client';
import {useClassroomPrefs} from '../../../components/ClassroomPrefs';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Suspense,useCallback,useEffect,useMemo,useRef,useState} from 'react';

/** App CSS for the games inside the classroom tab: copied into a shadow root, so it never touches the classroom page's own styles. */
function appCss(){let css='';for(const sh of Array.from(document.styleSheets)){try{css+=Array.from(sh.cssRules).map(r=>r.cssText).join('\n')}catch{/* cross-origin sheet */}}
 const b=getComputedStyle(document.body);
 return css.replace(/:root\b/g,':host')+`\n[data-mount]{font-family:${b.fontFamily};color:${b.color};font-size:15px;line-height:1.45;height:100%}\n[data-mount] .games-panel{position:static;width:auto;max-height:none;border:0;border-radius:0;box-shadow:none;margin:0 auto;max-width:720px;padding:16px}`+GAME_STAGE}
/** v69: in the classroom a game uses (almost) the whole work area: bigger card, words, timer, score and buttons.
 *  Sizes follow the panel width (container units), so it also fits next to other material or on a phone. */
const GAME_STAGE=`
[data-mount]{container-type:inline-size}
[data-mount] .games-panel{max-width:min(1160px,100%);min-height:100%;box-sizing:border-box;padding:clamp(14px,2.6cqi,34px);display:flex;flex-direction:column;gap:clamp(10px,1.6cqi,20px)}
[data-mount] .gx-top{padding:clamp(8px,1.1cqi,14px) clamp(12px,2cqi,22px);gap:clamp(12px,2cqi,24px)}
[data-mount] .gx-ring{width:clamp(64px,9cqi,104px);height:clamp(64px,9cqi,104px)}
[data-mount] .gx-ring svg{width:100%;height:100%}
[data-mount] .gx-ring b{font-size:clamp(20px,3cqi,34px)}
[data-mount] .gx-tag{font-size:clamp(12.5px,1.4cqi,15px)}
[data-mount] .gx-score span{font-size:clamp(12.5px,1.4cqi,15px);padding:4px 12px}
[data-mount] .gx-score b{font-size:clamp(15px,2.2cqi,24px)}
[data-mount] .gx-cards{grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:clamp(8px,1.2cqi,14px)}
[data-mount] .gx-card{padding:clamp(9px,1.3cqi,14px) clamp(12px,1.8cqi,18px);gap:8px}
[data-mount] .games-panel{overflow:visible}[data-mount] .gx-top{position:sticky;top:0;z-index:3}
[data-mount] .gx-word{font-size:clamp(13px,calc(150cqi / var(--len,10)),28px)}
[data-mount] .gx-forbidden{font-size:clamp(12.5px,1.4cqi,15px)}
[data-mount] .gx-guess{padding:clamp(22px,5cqi,64px) 16px}
[data-mount] .gx-guess strong{font-size:clamp(26px,4.4cqi,48px)}
[data-mount] .gx-flip{min-height:clamp(220px,34cqi,440px);width:100%}
[data-mount] .gx-flip .face strong{font-size:clamp(14px,min(150cqi / var(--len,10),900px / var(--tot,20) + 16px),64px)}
[data-mount] .gx-flip .face small{font-size:clamp(13px,2cqi,17px)}
[data-mount] .gx-counter{font-size:clamp(13px,1.5cqi,16px)}
[data-mount] .gx-play-actions{gap:clamp(8px,1.2cqi,14px)}
[data-mount] .gx-start,[data-mount] .gx-good,[data-mount] .gx-bad{min-height:clamp(42px,5.4cqi,54px);font-size:clamp(14.5px,1.7cqi,17px);padding:0 clamp(16px,2.4cqi,26px)}
[data-mount] .gx-good.small,[data-mount] .gx-ticked{min-height:clamp(40px,4cqi,44px);font-size:clamp(13px,1.4cqi,15px)}
[data-mount] .gx-round{width:clamp(40px,5cqi,52px);height:clamp(40px,5cqi,52px)}
[data-mount] .gx-foot{margin-top:auto}
[data-mount]{overflow-x:hidden;min-width:0}
[data-mount] .games-panel,[data-mount] .gx-top,[data-mount] .gx-card,[data-mount] .gx-flip{min-width:0;max-width:100%}
[data-mount] .gx-guess strong,[data-mount] .gx-flip .face strong{overflow-wrap:anywhere;hyphens:auto;line-height:1.12}
[data-mount] .gx-top{flex-wrap:wrap}
[data-mount] .gx-play-actions{flex-wrap:wrap}
[data-mount] .gx-card{border-radius:clamp(14px,1.8cqi,22px)}
[data-mount] .gx-ring b{font-variant-numeric:tabular-nums}
@container (max-width:460px){[data-mount] .gx-top{justify-content:center;text-align:center}[data-mount] .gx-play-actions>*{flex:1 1 100%}[data-mount] .gx-ring{width:72px;height:72px}}`;
/** v41: @font-face rules are ignored inside a shadow root, so the app font (Plus Jakarta Sans, self-hosted by next/font) is also registered in the classroom document once. */
function fontFaces(){let css='';for(const sh of Array.from(document.styleSheets)){try{css+=Array.from(sh.cssRules).filter(r=>r instanceof CSSFontFaceRule).map(r=>r.cssText).join('\n')}catch{/* cross-origin sheet */}}return css}
const frameCall=(fn:string,...a:unknown[])=>{try{const w=(document.querySelector('iframe.live-frame') as HTMLIFrameElement|null)?.contentWindow as unknown as Record<string,(...x:unknown[])=>void>|null;w?.[fn]?.(...a)}catch{/* classroom not ready */}};
import {ArrowLeft,Video,X,CalendarDays} from 'lucide-react';
import {PageIcon} from '../../../components/PageIcon';
import {levelClass,toneOf} from '../../../lib/tone';
import {Avatar} from '../../../components/Avatar';
import {useAuth} from '../../../components/Auth';
import Nav from '../../../components/Nav';
import {PrivateNotes} from '../../../components/StudentData';
import {LessonTopics} from '../../../components/LessonTopics';
import {AssistantPanel} from '../../../components/Assistant';
import {GamesPanel} from '../../../components/Games';
import {usePhoto} from '../../../components/Avatar';
import {supabase} from '../../../lib/supabase';
import {useQueryParam} from '../../../lib/useQuery';
import {createStudentBridge,createTeacherBridge,createTestBridge,TEST_ROOM,type RoomRow} from '../../../lib/classroomBridge';
import {isMissingMigration,loadStudents,MIGRATION_HINT,type StudentRecord} from '../../../lib/data';
import {t, getLang, isLang, locale} from '../../../lib/i18n';
import {useLanguage} from '../../../components/I18n';
import {childOf,forChild,isForKid,lessonKids,type FamilyRow} from '../../../lib/family';
import {useMyLanguageCards} from '../../../components/Languages';
import {Flag} from '../../../components/Flag';
import {NextLessonPanel} from '../../../components/Agenda';
import {nextStarts,startText,useNextStarts} from '../../../components/useNextStarts';
import {LESSON_COLUMNS,type Lesson} from '../../../lib/lessons';
import {languageName,relationLanguage} from '../../../lib/languages';

type Room={student:StudentRecord;as:'teacher'|'student'};
type Found={id:string|null;starts_at:string|null;ends_at?:string|null};
/** The planned lesson this classroom belongs to: the one in the link, else one happening now (15 min margin). Without one the classroom still works.
 *  v183: also a lesson for both brothers/sisters, planned with the other child: the same timer, but no lesson id, so a recording
 *  or report never lands with the wrong child. */
async function findLesson(db:ReturnType<typeof supabase>&{},sid:string,param:string|null):Promise<Found|null>{
 const rows=await family(db,sid),ids=rows.length?lessonKids({student_id:sid},rows).map(r=>r.id):[sid];
 const own=(l?:Lesson):Found|null=>!l||!(rows.length?isForKid(l,sid,rows):l.student_id===sid)?null:{id:l.student_id===sid?l.id:null,starts_at:l.starts_at,ends_at:l.ends_at};
 // v42: also the planned start (same single query), for the lesson timer
 if(param&&/^[0-9a-f-]{36}$/i.test(param)){const r=await db.from('lessons').select(LESSON_COLUMNS).eq('id',param).in('student_id',ids).maybeSingle();const l=own(r.data as Lesson|undefined);if(l)return l}
 const now=Date.now();const r=await db.from('lessons').select(LESSON_COLUMNS).in('student_id',ids).neq('status','cancelled').lte('starts_at',new Date(now+60*60e3).toISOString()).gte('ends_at',new Date(now-15*60e3).toISOString()).order('starts_at').limit(5);
 return r.error?null:((r.data||[]) as Lesson[]).map(own).find(Boolean)||null;
}
/** v250: the student menu at the top left of the classroom: who has a lesson first stands on top. */
async function roomRows(teacherId:string):Promise<RoomRow[]>{const rows=(await loadStudents(supabase()!,{teacherId})).data.filter(s=>!s.archived_at),next=await nextStarts(rows).catch(()=>new Map<string,string>());
 return [...rows].sort((a,b)=>(next.get(a.id)||'9').localeCompare(next.get(b.id)||'9')||a.name.localeCompare(b.name)).map(s=>({id:s.id,name:s.name,sub:[s.subject,s.level].filter(Boolean).join(' · '),next:next.get(s.id)?startText(next.get(s.id)!):''}))}
/** v250: the name of the test classroom at the connection server: made up on this device, so nobody can guess it. */
function testRoom(){const k='teachy-test-room';try{const v=localStorage.getItem(k);if(v)return v;const n='test'+crypto.randomUUID().replace(/-/g,'');localStorage.setItem(k,n);return n}catch{return 'test'+crypto.randomUUID().replace(/-/g,'')}}
type Kin=FamilyRow&{email:string};
/** The profiles this account may see, once per classroom (the timer looks every minute). */
const kin=new Map<string,Promise<Kin[]>>();
function family(db:ReturnType<typeof supabase>&{},sid:string){let p=kin.get(sid);if(!p){p=(async()=>{const s=await db.from('students').select('email,teacher_id').eq('id',sid).maybeSingle();const me=s.data as {email:string;teacher_id:string}|null;if(!me?.email)return [];const r=await db.from('students').select('id,name,email,teacher_id,curriculum_subject,subject,lesson_language,archived_at').eq('teacher_id',me.teacher_id).ilike('email',me.email.replace(/[%_\\]/g,'\\$&'));return (r.data||[]) as Kin[]})().catch(()=>[]);kin.set(sid,p)}return p}

function Picker(){
 const {user,mode,studentLinks,child}=useAuth();const [items,setItems]=useState<StudentRecord[]|null>(null);const {cards}=useMyLanguageCards();
 useEffect(()=>{if(user&&mode==='teacher')void loadStudents(supabase()!,{teacherId:user.id}).then(r=>setItems(r.data))},[user?.id,mode]);
 const rows=useMemo(()=>mode==='teacher'?(items||[]).filter(s=>!s.archived_at):cards.flatMap(c=>c.relations),[mode,items,cards]);
 /* v115/v214: the next planned lesson per card, for the learner too, so the lesson you have now is easy to find */
 const next=useNextStarts(rows);
 const list=mode==='teacher'?rows.map(s=>({id:s.id,title:s.name,sub:[s.subject,s.level].filter(Boolean).join(' · '),uid:s.user_id as string|null,look:levelClass(s.level),flag:''}))
  :forChild(studentLinks,child).map(s=>{const code=cards.find(c=>c.relations.some(r=>r.id===s.id))?.code||'';return {id:s.id,title:s.child||(code?languageName(code):s.subject)||t("Les"),sub:(s.child?(code?languageName(code):s.subject||'')+' · ':'')+t("Docent: ")+(s.teacher_name||t("onbekend")),uid:null,look:'tone-'+toneOf(s.id),flag:code}});
 const sorted=[...list].sort((a,b)=>(next.get(a.id)||'9').localeCompare(next.get(b.id)||'9')||a.title.localeCompare(b.title));
 return <Nav><div className="page-head ph tone-teal"><PageIcon icon={Video}/><div><h1>{t("Live klaslokaal")}</h1><p className="muted">{mode==='teacher'?t("Kies de leerling met wie je les hebt. Elke leerling heeft een eigen klaslokaal: bord, canvas, notities, woorden en videoruimte."):t("Kies je les.")}</p></div></div>
  {!!list.length&&<div className="ov-next room-top"><NextLessonPanel mode={mode==='teacher'?'teacher':'student'} compact/></div>}
  <div className="profile-grid room-grid">{sorted.map(s=>{const n=next.get(s.id);return <Link className={'profile-student room-card '+s.look} key={s.id} href={'/klaslokaal/live?student='+s.id}>{s.flag?<span className="room-flag"><Flag code={s.flag} size={30}/></span>:<Avatar className="avatar" userId={s.uid} name={s.title} size={42}/>}<span className="grow"><strong>{s.title}</strong><small>{s.sub}</small>{n&&<small className="room-next"><CalendarDays size={12} aria-hidden/> {startText(n)}</small>}</span><span className="room-go"><Video size={17}/></span></Link>})}</div>
  {mode==='teacher'&&!items?<div className="loader small"/>:!list.length&&<div className="card"><p className="muted">{mode==='teacher'?<>{t("Nog geen leerlingen.")} <Link href="/leerlingen?nieuw=1">{t("Voeg een leerling toe")}</Link>.</>:t("Nog geen les gekoppeld aan je account.")}</p></div>}</Nav>
}

const frameDoc=()=>(document.querySelector('iframe.live-frame') as HTMLIFrameElement|null)?.contentDocument||null;
function LiveRoom({studentId,lessonParam,asParam,panel,canvasOnly}:{studentId:string;lessonParam:string|null;asParam?:string|null;panel?:string|null;canvasOnly?:boolean}){
 const {user,canTeach,mode,studentLinks}=useAuth();const router=useRouter();const [room,setRoom]=useState<Room|null>(null);const [error,setError]=useState('');const [ready,setReady]=useState(false);const [privOpen,setPrivOpen]=useState(false);
 const [lessonRef,setLessonRef]=useState<{id:string;day:string}|null>(null);
 const [assistOpen,setAssistOpen]=useState(false);const [gamesOpen,setGamesOpen]=useState(false);const [gamesHost,setGamesHost]=useState<Element|null>(null);const [frameLoads,setFrameLoads]=useState(0);
 const [kids,setKids]=useState<{id:string;name:string}[]>([]);const carry=useRef('');const direct=useRef('');
 const prefsReady=useClassroomPrefs(); // v74: personal video settings per account and role
  useEffect(()=>{if(!user)return;let cancelled=false;setRoom(null);setReady(false);setError('');setKids([]);void(async()=>{
  const db=supabase()!;const goRoom={list:()=>roomRows(user.id),open:(id:string)=>canvasOnly?router.push('/klaslokaal/live?student='+encodeURIComponent(id)+'&modus=canvas'):goKid(id)};
  if(studentId===TEST_ROOM){
   if(!canTeach){setError(t("Geen toegang tot dit klaslokaal."));return}
   const name=t('Testlokaal'),b=createTestBridge(db,name);b.rooms=goRoom;b.uiLang=getLang();b.teacherName=String(user.user_metadata?.full_name||'').trim()||String(user.email||'').split('@')[0];
   b.ui={setLang:(l:string)=>{if(isLang(l))setLangRef.current(l)},back:()=>router.push('/'),dashboard:()=>router.push('/'),assistant:()=>setAssistOpen(true)};window.teachyBridge=b;
   setLessonRef(null);direct.current=carry.current;carry.current='';setRoom({student:{id:TEST_ROOM,name,teacher_id:user.id,user_id:null,room_code:testRoom()} as unknown as StudentRecord,as:'teacher'});setReady(true);return}
  const r=await db.from('students').select('id,teacher_id,user_id,name,email,subject,notes,goals,homework,history,level,lesson_language,about,room_code').eq('id',studentId).maybeSingle();
  if(cancelled)return;
  if(r.error){setError(isMissingMigration(r.error)?t(MIGRATION_HINT):r.error.message);return}
  if(!r.data){setError(t("Deze les bestaat niet of je hebt er geen toegang toe."));return}
  const s=r.data as StudentRecord;const isTeacher=s.teacher_id===user.id&&canTeach;const isStudent=s.user_id===user.id;
  // Someone who is both (teaching themselves for a test) follows the selected profile.
  // v57: a link from the central agenda says which role (als=docent|leerling); it is only honoured where that role is real
  const as:Room['as']|null=isTeacher&&isStudent?(asParam==='leerling'?'student':asParam==='docent'?'teacher':mode==='student'?'student':'teacher'):isTeacher?'teacher':isStudent?'student':null;
  if(!as){setError(t("Geen toegang tot dit klaslokaal."));return}
  if(!s.room_code){setError(t(MIGRATION_HINT));return}
  // v66: teacher AND student know the planned lesson → the same timer (countdown, elapsed, overrun)
  const lesson=await findLesson(db,s.id,lessonParam);const lessonId=lesson?.id||null;if(cancelled)return;
  setLessonRef(lesson?.id?{id:lesson.id,day:new Date(lesson.starts_at||Date.now()).toLocaleDateString('en-CA')}:null);
  window.teachyBridge=as==='teacher'?createTeacherBridge(db,{teacherId:user.id,userId:user.id,studentId:s.id,studentName:s.name,lessonId,lessonStartsAt:lesson?.starts_at||null,onSwitch:id=>router.push('/klaslokaal/live?student='+id)}):createStudentBridge(db,{studentId:s.id,studentName:s.name});
  // One combined top bar: page actions are offered inside the classroom's own ⋯ menu.
  window.teachyBridge.uiLang=getLang();
  // v85: the classroom shows the real teacher's name (video label, lesson report) instead of a fixed name
  window.teachyBridge.teacherName=as==='teacher'?(String(user.user_metadata?.full_name||'').trim()||String(user.email||'').split('@')[0]):(studentLinks.find(x=>x.id===s.id)?.teacher_name||'');
  {const tb=window.teachyBridge as unknown as {lessonStartsAt?:string|null;lessonEndsAt?:string|null};tb.lessonStartsAt=lesson?.starts_at||null;tb.lessonEndsAt=lesson?.ends_at||null;}
  window.teachyBridge.ui={setLang:(l:string)=>{if(isLang(l))setLangRef.current(l)},back:()=>router.push(as==='teacher'?'/leerlingen?student='+s.id:'/mijn-profiel?student='+s.id),dashboard:()=>router.push('/'),privateNotes:as==='teacher'?()=>setPrivOpen(o=>!o):undefined,assistant:()=>setAssistOpen(true),games:()=>frameCall('__klasTab','games','user')};
  if(as==='teacher')window.teachyBridge.rooms=goRoom;
  direct.current=carry.current;carry.current='';setRoom({student:s,as});setReady(true);
  // v131: brothers/sisters on the same account: one click to the other one
  if(as==='teacher'&&!canvasOnly&&s.user_id){const k=await db.from('students').select('id,name,teacher_id,curriculum_subject,subject,lesson_language').eq('teacher_id',user.id).eq('user_id',s.user_id).is('archived_at',null);
   const m=childOf((k.data||[]) as FamilyRow[]);const same=((k.data||[]) as FamilyRow[]).filter(x=>x.id===s.id||(m.has(x.id)&&m.get(x.id)!==m.get(s.id)&&relationLanguage(x)===relationLanguage(s)));
   if(!cancelled)setKids(m.has(s.id)&&same.length>1?same.map(x=>({id:x.id,name:x.name})):[])}
 })();return()=>{cancelled=true}},[studentId,lessonParam,asParam,user?.id,canTeach,mode,router]);
 useEffect(()=>()=>{delete window.teachyBridge},[]);
 // v131: the teacher in the lesson tells where; the family's own screen follows to the same child, camera and microphone as they were
 const goKid=useCallback((id:string)=>{try{const d=frameDoc();const off=(b:string)=>!!d?.getElementById(b)?.classList.contains('off');carry.current=d?.getElementById('leaveBtn')?.hidden===false?`&direct=1${off('camBtn')?'&cam=0':''}${off('micBtn')?'&mic=0':''}`:''}catch{carry.current=''}router.push(id===TEST_ROOM?'/klaslokaal/live':'/klaslokaal/live?student='+encodeURIComponent(id))},[router]);
 const roomId=room?.student.id,roomAs=room?.as,sharedAccount=!!studentLinks.find(l=>l.id===roomId)?.child;
 useEffect(()=>{if(!ready||!roomId||canvasOnly)return;const db=supabase()!;
  if(roomAs==='teacher'){if(kids.length<2)return;let last=0;const here=()=>{if(frameDoc()?.getElementById('leaveBtn')?.hidden!==false||Date.now()-last<40e3)return;last=Date.now();void db.rpc('room_here',{p_student:roomId}).then(()=>{},()=>{})};const i=setInterval(here,1000);return()=>clearInterval(i)}
  if(!sharedAccount)return;let off=false;const look=()=>void db.rpc('family_room',{p_student:roomId}).then(r=>{if(!off&&!r.error&&r.data&&r.data!==roomId){off=true;goKid(r.data as string)}},()=>{});look();const i=setInterval(look,4000);return()=>{off=true;clearInterval(i)}
 },[ready,roomId,roomAs,kids,sharedAccount,canvasOnly,goKid]);
 // the classroom shows the two names next to each other in its top bar
 useEffect(()=>{if(!ready||kids.length<2)return;const f=document.querySelector('iframe.live-frame') as HTMLIFrameElement|null;try{(f?.contentWindow as unknown as {__klasKids?:(k:{id:string;name:string}[],go:(id:string)=>void)=>void}|null)?.__klasKids?.(kids,goKid)}catch{/* next load */}},[ready,kids,frameLoads,goKid]);
 useEffect(()=>{if(!ready||!room||room.student.id===TEST_ROOM)return;const i=setInterval(()=>{const tb=window.teachyBridge as unknown as {lessonStartsAt?:string|null;lessonEndsAt?:string|null}|undefined;if(!tb)return;void findLesson(supabase()!,room.student.id,lessonParam).then(l=>{if(l&&window.teachyBridge){tb.lessonStartsAt=l.starts_at;tb.lessonEndsAt=l.ends_at||null}})},60000);return()=>clearInterval(i)},[ready,room,lessonParam]);
 // v36: mount point for the games inside the classroom's work panel (re-attached after every classroom reload)
 useEffect(()=>{if(!ready)return;let stop=false;setGamesHost(null);const attach=()=>{if(stop)return;const el=(document.querySelector('iframe.live-frame') as HTMLIFrameElement|null)?.contentDocument?.getElementById('gamesHost');if(!el){setTimeout(attach,400);return}
  const fd=el.ownerDocument;if(!fd.querySelector('style[data-app-fonts]')){const fs=fd.createElement('style');fs.setAttribute('data-app-fonts','');fs.textContent=fontFaces();fd.head.appendChild(fs)}
  const root=el.shadowRoot||el.attachShadow({mode:'open'});if(!root.querySelector('style[data-app]')){const st=document.createElement('style');st.setAttribute('data-app','');st.textContent=appCss();root.appendChild(st)}
  let m=root.querySelector('div[data-mount]');if(!m){m=document.createElement('div');m.setAttribute('data-mount','');root.appendChild(m)}setGamesHost(m)};attach();return()=>{stop=true}},[ready,frameLoads,room?.student.id,room?.as]);
 // interface language: app → classroom (the classroom page is not reloaded, so a running lesson continues)
 const {lang,setLang}=useLanguage();const setLangRef=useRef(setLang);setLangRef.current=setLang;
 useEffect(()=>{if(window.teachyBridge)window.teachyBridge.uiLang=lang;const f=document.querySelector('iframe.live-frame') as HTMLIFrameElement|null;try{(f?.contentWindow as unknown as {__klasSetLang?:(l:string)=>void}|null)?.__klasSetLang?.(lang)}catch{/* not loaded yet: it reads bridge.uiLang */}},[lang]);
 // photo of the other participant in the classroom top bar
 const peerId=room?(room.as==='teacher'?room.student.user_id:room.student.teacher_id):null;const peerPhoto=usePhoto(peerId);
 useEffect(()=>{if(!ready||!window.teachyBridge)return;window.teachyBridge.peerAvatar=peerPhoto;const f=document.querySelector('iframe.live-frame') as HTMLIFrameElement|null;try{(f?.contentWindow as unknown as {__klasAvatar?:(u:string)=>void}|null)?.__klasAvatar?.(peerPhoto)}catch{/* frame not ready: it reads bridge.peerAvatar at start */}},[peerPhoto,ready]);
 if(error)return <Nav><div className="notice">{error}</div><Link className="button secondary" href="/klaslokaal/live"><ArrowLeft size={15}/> {t("Terug")}</Link></Nav>;
 if(!room||!ready)return <div className="live-page"><div className="loader"/></div>;
 const s=room.student;const myName=(sharedAccount?s.name:'')||(user?.user_metadata?.full_name as string|undefined)||s.name;
 // b=<commit>: every deploy gets a new classroom URL, so no browser can keep showing an old cached copy
 const build=encodeURIComponent(process.env.NEXT_PUBLIC_BUILD_SHA||'');
 // ?relay=1 on the classroom URL: TURN test mode (connection only via the TURN server)
 const relay=typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('relay')==='1'?'&relay=1':'';
 const src=room.as==='teacher'
  ?`/legacy/index.html?sb=1&b=${build}&kamer=${encodeURIComponent(s.room_code!)}&student=${encodeURIComponent(s.id)}${relay}${panel==='cv'?'&paneel=cv':''}${canvasOnly?'&modus=canvas':''}${direct.current}`
  :`/legacy/index.html?sb=1&b=${build}&rol=leerling&kamer=${encodeURIComponent(s.room_code!)}&naam=${encodeURIComponent(myName)}${relay}${direct.current}`;
 return <main className="live-page bar-hidden">
  <div className="live-body">
   {prefsReady&&<iframe key={s.id+room.as+(canvasOnly?'-cv':'')} title={t("Klaslokaal ")+s.name} src={src} allow="camera; microphone; display-capture; fullscreen; autoplay" className="live-frame" onLoad={()=>setFrameLoads(n=>n+1)}/>}
   {/* v68: the lesson topics (add, remove, mark as covered, observation) in the teacher's existing side panel */}
   {privOpen&&room.as==='teacher'&&<aside className="live-private"><button className="iconbtn" aria-label={t("Sluiten")} onClick={()=>setPrivOpen(false)}><X size={16}/></button><LessonTopics studentId={s.id} lessonId={lessonRef?.id||null} lessonDate={lessonRef?.day||new Date().toLocaleDateString('en-CA')}/><PrivateNotes studentId={s.id}/></aside>}
   {assistOpen&&<div className="live-assistant"><AssistantPanel studentId={s.id===TEST_ROOM?null:s.id} onClose={()=>setAssistOpen(false)}/></div>}
   {/* always mounted: receives the game state even while closed (the student's panel opens when a game starts) */}
   {s.id!==TEST_ROOM&&<GamesPanel studentId={s.id} role={room.as} open={gamesOpen||!!gamesHost} mount={gamesHost} onOpen={()=>{if(gamesHost)frameCall('__klasTab','games','content');else setGamesOpen(true)}} onClose={()=>{if(gamesHost)frameCall('__klasToggle','games',false);else setGamesOpen(false)}}/>}
  </div>
 </main>;
}

/** v250 (owner): a teacher who opens the classroom comes in the test classroom and picks the student at the top left. */
function Live(){const {mode,canTeach}=useAuth();const studentId=useQueryParam('student')||(mode==='teacher'&&canTeach?TEST_ROOM:null);const lesson=useQueryParam('lesson');const als=useQueryParam('als');const panel=useQueryParam('paneel');const modus=useQueryParam('modus');/* v101: ?modus=canvas = only the Canvas, no lesson (teacher) */return studentId?<LiveRoom studentId={studentId} lessonParam={lesson} asParam={als} panel={panel} canvasOnly={modus==='canvas'}/>:<Picker/>}
export default function LivePage(){return <Suspense fallback={<div className="live-page"><div className="loader"/></div>}><Live/></Suspense>}
