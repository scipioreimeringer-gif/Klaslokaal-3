'use client';
import {Logo} from './Logo';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {Fragment,createContext,useContext,useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {LayoutDashboard,UsersRound,Video,CalendarDays,Sparkles,Library,Settings,BookOpen,Menu,LogOut,Presentation,Gamepad2,Wallet,TrendingUp,PanelLeftClose,PanelLeftOpen,Globe,ShieldCheck} from 'lucide-react';
import {Bell} from './Bell';
import {ChatButton} from './Chat';
import {ChildChooser,ChildSwitch,FamilyFromUrl} from './Family';
import {LanguagePicker} from './I18n';
import {useAuth} from './Auth';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {AssistantLauncher} from './Assistant';
import {Avatar} from './Avatar';
import {SideLanguages} from './Languages';
import {Suspense} from 'react';
import {t as tt} from '../lib/i18n';
import {useSideSwipe} from '../lib/sideSwipe';
import {PullRefresh} from './PullRefresh';
import {refreshPolled} from './usePolled';
import {expire} from '../lib/keep';

// v97: the collapsed sidebar is one shared state (localStorage + a class on <html> set before first paint by app/layout.tsx).
// Every page renders its own <Nav>, so a per-mount useState(false) showed the open sidebar for a frame on each navigation.
const SIDE_KEY='teachy-side';const sideSubs=new Set<()=>void>();
const readSide=()=>{try{return localStorage.getItem(SIDE_KEY)==='collapsed'}catch{return false}};
function subscribeSide(f:()=>void){sideSubs.add(f);const st=(e:StorageEvent)=>{if(e.key===SIDE_KEY){document.documentElement.classList.toggle('side-min',readSide());f()}};window.addEventListener('storage',st);return()=>{sideSubs.delete(f);window.removeEventListener('storage',st)}}
let animTimer:ReturnType<typeof setTimeout>|undefined;
/** Only a deliberate toggle animates (html.side-anim for the length of the transition). */
function writeSide(v:boolean){try{localStorage.setItem(SIDE_KEY,v?'collapsed':'open')}catch{/* private mode */}const h=document.documentElement;h.classList.add('side-anim');clearTimeout(animTimer);animTimer=setTimeout(()=>h.classList.remove('side-anim'),260);h.classList.toggle('side-min',v);sideSubs.forEach(f=>f())}

function Frame({children,focus}:{children:React.ReactNode;focus?:boolean}){
 const path=usePathname()||'/';
 const {user,role,mode,setMode,canTeach,studentLinks,family,child}=useAuth();
 // v56: AI lesson reports catch up by themselves — whenever a teacher opens Lingavio (at most every 10 minutes per
 // device) recordings with consent but without a report are processed, failed ones retried, waiting drafts published
 useEffect(()=>{if(!user||!canTeach||mode!=='teacher')return;const k='teachy-report-catchup-'+user.id;try{const last=+(localStorage.getItem(k)||0);if(Date.now()-last<10*60e3)return;localStorage.setItem(k,String(Date.now()))}catch{/* private mode */}
  const db=supabase();if(db)void authFetch(db,'/api/ai/backfill',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>{/* next visit */})},[user?.id,canTeach,mode,path]);
const router=useRouter();const [open,setOpen]=useState(false);const collapsed=useSyncExternalStore(subscribeSide,readSide,()=>false);
 const isMobile=()=>typeof window!=='undefined'&&window.matchMedia('(max-width: 900px)').matches;
 function persist(v:boolean){writeSide(v)}
 /** The menu button is the only toggle: desktop only (v228); on a phone Meer or a swipe opens the drawer (closes on outside click / Esc). */
 function toggleSide(){if(isMobile())setOpen(o=>!o);else persist(!collapsed)}
 useEffect(()=>{if(!open)return;const k=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[open]);
 const side=useRef<HTMLElement>(null);useSideSwipe(side,open,setOpen);
 // v162 (owner): one flat list for the teacher, nothing folds open. What belongs together is ONE item: v182: the material is
 // one page; connections and the account are under Instellingen. v176: the admin has Accounts beheren here too.
 const work=[{href:'/',icon:LayoutDashboard,label:tt('Dashboard')},{href:'/leerlingen',icon:UsersRound,label:tt('Leerlingen')},{href:'/agenda',icon:CalendarDays,label:tt('Agenda')},{href:'/leerlijnen',icon:Library,label:tt('Lesmateriaal')},{href:'/agenda/proeflessen',icon:Globe,label:tt('Proeflessen')},{href:'/betalingen',icon:Wallet,label:tt('Betalingen')},...(role==='admin'?[{href:'/beheer',icon:ShieldCheck,label:tt('Accounts beheren')}]:[]),{href:'/account',icon:Settings,label:tt('Instellingen')}];
 // v173 (owner): one place per question. Homework is not a separate item any more: it is in the language (number of open
 // assignments behind the language), on Overzicht and under the bell. v231 (owner): no Mijn lessen: a lesson that is over opens from the agenda.
 const studentNav=[{href:'/',icon:LayoutDashboard,label:tt('Dashboard')},{href:'/oefenen',icon:Gamepad2,label:tt('Oefenen')},{href:'/agenda',icon:CalendarDays,label:tt('Agenda')},{href:'/voortgang',icon:TrendingUp,label:tt('Voortgang')},{href:'/klaslokaal/live',icon:Video,label:tt('Klaslokaal')},{href:'/bibliotheek',icon:Library,label:tt('Lesmateriaal')}];
 const studentAccount=[{href:'/docenten',icon:UsersRound,label:tt('Mijn docenten')},{href:'/betalingen',icon:Wallet,label:tt('Betalingen')},{href:'/account',icon:Settings,label:tt('Instellingen')}];
 const [roomHref,setRoomHref]=useState('/klaslokaal/live');useEffect(()=>{try{const id=localStorage.getItem('teachy-last-room');if(id&&/^[0-9a-f-]{36}$/i.test(id))setRoomHref('/klaslokaal/live?student='+id)}catch{/* private mode */}},[path]);
 const links=mode==='teacher'?work:studentNav;
 // v228 (owner): a phone has ONE menu, the bar at the bottom. What is in the bar is not repeated under Meer (.in-bar), and there is no menu button in the top bar.
 // v242 (owner): the same places for the teacher and in the learning environment, in the menu and in the bar: Dashboard first, Agenda third (the middle of the bar).
 const bar=mode==='teacher'?work.slice(0,3):BAR.flatMap(h=>studentNav.filter(x=>x.href===h));const inBar=(href:string)=>bar.some(x=>x.href===href);
 const openAi=()=>window.dispatchEvent(new Event('teachy-assistant'));
 const item=({href,icon:Icon,label}:(typeof work)[number])=><Link className={(active(href)?'active':'')+(inBar(href)?' in-bar':'')} href={href} key={href} title={collapsed?label:undefined} aria-label={label} onClick={()=>setOpen(false)}><Icon size={18}/><span className="nl">{label}</span></Link>;
 const both=canTeach&&studentLinks.length>0;
 const meta=(user?.user_metadata||{}) as {avatar_url?:string;picture?:string};const avatar=meta.avatar_url||meta.picture||'';
 const active=(href:string)=>href==='/'?path==='/':href==='/agenda'?path==='/agenda'||path.startsWith('/agenda/google'):href==='/leerlijnen'?MATERIAL.test(path):path.startsWith(href);
 function switchTo(m:'teacher'|'student'){setMode(m);setOpen(false);router.push('/')}
 const choose=mode==='student'&&family.length>1&&!child&&!/^\/(agenda|account|klaslokaal|betalingen|meldingen)/.test(path);
 const at=bar.findIndex(x=>active(x.href)),spots=bar.length+(user&&mode==='teacher'?2:1);
 return <div className={'shell'+(collapsed?' side-collapsed':'')+(mode==='teacher'?' is-teacher':'')+(focus&&!choose?' is-focus':'')}>
  <aside ref={side} className={'side'+(open?' open':'')}>
   <div className="side-head"><Link className="brand" href="/" onClick={()=>setOpen(false)}><Logo size={34}/><span>{tt("Lingavio")}</span></Link><button type="button" className="iconbtn side-fold" onClick={()=>persist(!collapsed)} title={collapsed?tt('Menu uitklappen'):tt('Menu inklappen tot iconen')} aria-label={collapsed?tt('Menu uitklappen'):tt('Menu inklappen tot iconen')}>{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button></div>
   <div className="navlabel">{mode==='teacher'?tt('Docent'):tt('Mijn leeromgeving')}</div>
   <nav className="navlinks">{links.map(item)}{user&&mode!=='teacher'&&<button type="button" className="side-ai" onClick={()=>{setOpen(false);openAi()}}><Sparkles size={18}/><span className="nl">{tt('AI-assistent')}</span></button>}</nav>
   {mode!=='teacher'&&<Suspense fallback={null}><SideLanguages onNavigate={()=>setOpen(false)}/></Suspense>}
   {mode!=='teacher'&&<div className="side-account"><div className="navlabel">{tt('Mijn account')}</div><nav className="navlinks" aria-label={tt('Mijn account')}>{studentAccount.map(item)}</nav></div>}
   <div className="sidebottom"><Link className="sideaccount" href="/account" title={tt('Instellingen')} onClick={()=>setOpen(false)}><Avatar className="teacheravatar" userId={user?.id} name={user?.email||'?'} size={34} google={avatar}/><div className="sideuser"><strong>{mode==='teacher'?(role==='admin'?tt("Beheerder"):tt('Docent')):tt('Leerling')}</strong><small>{user?.email||''}</small></div></Link><button className="iconbtn" title={tt('Uitloggen')} aria-label={tt('Uitloggen')} onClick={()=>void supabase()?.auth.signOut()}><LogOut size={17}/></button></div>
  </aside>
  {open&&<div className="side-scrim" onClick={()=>setOpen(false)}/>}
  <main className="main">
   <header className="topbar">
    <Link className="top-logo" href="/" aria-label={tt("Lingavio")}><Logo size={32}/></Link>
    <button className="iconbtn menu-btn" aria-label={tt("Menu openen of sluiten")} title={tt("Menu openen of sluiten")} aria-expanded={open||!collapsed} onClick={toggleSide}><Menu size={20}/></button>
    <span className="topbar-title">{mode==='teacher'?tt('Jouw onderwijsruimte'):tt('Jouw leeromgeving')}</span>
    <div className="topbar-actions">{user&&<button type="button" className="iconbtn top-ai" onClick={openAi} title={tt('AI-assistent')} aria-label={tt('AI-assistent openen')}><Sparkles size={19}/></button>}
     {mode==='student'&&<ChildSwitch/>}
     {both&&<div className="mode-switch" role="group" aria-label={tt("Profiel kiezen")}><button aria-pressed={mode==='teacher'} onClick={()=>switchTo('teacher')}><Presentation size={15}/><span>{tt('Docent')}</span></button><button aria-pressed={mode==='student'} onClick={()=>switchTo('student')}><BookOpen size={15}/><span>{tt('Mijn leeromgeving')}</span></button></div>}
     {/* v115: the classroom is a place you go to, not a page: one button top right (the last student's room; choose
         another student in the classroom before joining). Not connected until you press Deelnemen. */}
     {mode==='teacher'&&canTeach&&<Link className="top-room" href={roomHref} onClick={()=>setOpen(false)}><Video size={16}/><span>{tt('Klaslokaal')}</span></Link>}
     {/* v149: tasks and notifications together under the bell; chat per student next to it */}
     {/* v238: the key closes an open panel when you go to another page */}<Fragment key={path}>{user&&<ChatButton/>}{user&&<Bell/>}</Fragment>
     <LanguagePicker/>
    </div>
   </header>
   {mode==='student'&&family.length>1&&<FamilyFromUrl/>}
   {/* v131: brothers/sisters on one account: first who is learning; agenda, account and classroom are for the whole family */}
   <div className="page">{choose?<ChildChooser/>:children}</div>
  </main>
  <AssistantLauncher key={'a'+path}/>
  <nav className="bottomnav" aria-label={tt("Snelmenu")} style={{'--at':at<0?spots-1:at,'--spots':spots} as React.CSSProperties}><span className="bn-pill" aria-hidden/>{bar.map(({href,icon:Icon,label})=><Link key={href} href={href} className={active(href)?'active':''}><Icon size={20}/><span>{label}</span></Link>)}{/* v170/v228: the AI button never floats over a text: teacher in this bar, student under Meer, computer in the top bar */}{user&&mode==='teacher'&&<button type="button" onClick={openAi} aria-label={tt('AI-assistent openen')}><Sparkles size={20}/><span>{'AI'}</span></button>}<button type="button" aria-expanded={open} className={bar.some(x=>active(x.href))?'':'active'} onClick={()=>setOpen(true)}><Menu size={20}/><span>{tt("Meer")}</span></button></nav>
 </div>
}
const MATERIAL=/^\/(leerlijnen|bibliotheek)/;
/** v228: the student's bar on a phone; everything else is under Meer. */
const BAR=['/','/oefenen','/agenda','/voortgang'];
/** v223: focus = the page has the whole screen (the daily exercises): no menu, top bar or bar at the bottom. */
export default function Nav({children,focus}:{children:React.ReactNode;focus?:boolean}){
 const host=useContext(Host);useLayoutEffect(()=>{host?.(!!focus)},[host,focus]);
 return host?<>{children}</>:<Frame focus={focus}>{children}</Frame>}
/** v238: the menu and the bars stay where they are while you go from page to page; only the page itself changes. Before, every page brought
 *  its own copy, so everything was built again on each tap. In app/layout.tsx. Not for the classroom, the public pages and signing in:
 *  a page that is not named here still shows its own menu. */
const Host=createContext<((focus:boolean)=>void)|null>(null);
export const HOSTED=/^\/($|(agenda|oefenen|voortgang|leerlingen|leerlijnen|bibliotheek|betalingen|account|docenten|mijn-profiel|meldingen|taken|beheer|portugees)(\/|$))/;
export function NavHost({children}:{children:React.ReactNode}){
 const {user,mode,studentLinks,refresh}=useAuth();const path=usePathname()||'/';const [focus,setFocus]=useState(false);
 // v245: pulling down starts the page itself again, so it asks the database for what is new. Nothing is made again by AI; the menu stays.
 const [turn,setTurn]=useState(0);const again=async()=>{if(mode==='student'&&!studentLinks.length)await refresh()/* waiting for a teacher */;expire();refreshPolled();setTurn(n=>n+1)};
 if(!user||!HOSTED.test(path))return <>{children}</>;
 return <Host.Provider value={setFocus}><Frame focus={focus}><PullRefresh key={path} off={focus} onRefresh={again}/><Fragment key={turn}>{children}</Fragment></Frame></Host.Provider>}
