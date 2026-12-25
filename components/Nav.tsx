'use client';
import {Logo} from './Logo';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useEffect,useState,useSyncExternalStore} from 'react';
import {LayoutDashboard,UsersRound,Video,CalendarDays,Sparkles,Library,ShieldCheck,BookOpen,Menu,LogOut,Presentation,Home,Route,Gamepad2,ClipboardList,Wallet,TrendingUp,ChevronDown,PanelLeftClose,PanelLeftOpen,Globe} from 'lucide-react';
import {Bell} from './Bell';
import {ChatButton} from './Chat';
import {HomeworkBadge} from './OpenHomework';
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

// v97: the collapsed sidebar is one shared state (localStorage + a class on <html> set before first paint by app/layout.tsx).
// Every page renders its own <Nav>, so a per-mount useState(false) showed the open sidebar for a frame on each navigation.
const SIDE_KEY='teachy-side';const sideSubs=new Set<()=>void>();
const readSide=()=>{try{return localStorage.getItem(SIDE_KEY)==='collapsed'}catch{return false}};
function subscribeSide(f:()=>void){sideSubs.add(f);const st=(e:StorageEvent)=>{if(e.key===SIDE_KEY){document.documentElement.classList.toggle('side-min',readSide());f()}};window.addEventListener('storage',st);return()=>{sideSubs.delete(f);window.removeEventListener('storage',st)}}
let animTimer:ReturnType<typeof setTimeout>|undefined;
/** Only a deliberate toggle animates (html.side-anim for the length of the transition). */
function writeSide(v:boolean){try{localStorage.setItem(SIDE_KEY,v?'collapsed':'open')}catch{/* private mode */}const h=document.documentElement;h.classList.add('side-anim');clearTimeout(animTimer);animTimer=setTimeout(()=>h.classList.remove('side-anim'),260);h.classList.toggle('side-min',v);sideSubs.forEach(f=>f())}
/** Open nav groups, cached per page load so a navigation does not re-open/close them for a frame. */
let groupCache:Record<string,boolean>|null=null;

function Frame({children}:{children:React.ReactNode}){
 const {user,role,mode,setMode,canTeach,studentLinks,family,child}=useAuth();
 // v56: AI lesson reports catch up by themselves — whenever a teacher opens Lingavio (at most every 10 minutes per
 // device) recordings with consent but without a report are processed, failed ones retried, waiting drafts published
 useEffect(()=>{if(!user||!canTeach||mode!=='teacher')return;const k='teachy-report-catchup-'+user.id;try{const last=+(localStorage.getItem(k)||0);if(Date.now()-last<10*60e3)return;localStorage.setItem(k,String(Date.now()))}catch{/* private mode */}
  const db=supabase();if(db)void authFetch(db,'/api/ai/backfill',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>{/* next visit */})},[user?.id,canTeach,mode]);
 const path=usePathname()||'/';const router=useRouter();const [open,setOpen]=useState(false);const collapsed=useSyncExternalStore(subscribeSide,readSide,()=>false);
 const isMobile=()=>typeof window!=='undefined'&&window.matchMedia('(max-width: 900px)').matches;
 function persist(v:boolean){writeSide(v)}
 /** The menu button is the only toggle: desktop collapses fully (no reserved space), mobile opens/closes the drawer (also closes on outside click / Esc). */
 function toggleSide(){if(isMobile())setOpen(o=>!o);else persist(!collapsed)}
 useEffect(()=>{if(!open)return;const k=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[open]);
 // v73: compact navigation. Teacher: daily work always visible, the rest in collapsible groups (the group of the active
 // page opens by itself; own choices are remembered). Student: six main items (tasks live on the dashboard).
 const work=[{href:'/',icon:LayoutDashboard,label:tt('Dashboard')},{href:'/agenda',icon:CalendarDays,label:tt('Agenda')},{href:'/leerlingen',icon:UsersRound,label:tt('Leerlingen')}];
 const groups:{id:string;label:string;items:typeof work}[]=[
  {id:'material',label:tt('Lesmateriaal'),items:[{href:'/leerlijnen',icon:Route,label:tt('Leerlijnen')},{href:'/tools',icon:Sparkles,label:tt('AI & tools')},{href:'/bibliotheek',icon:Library,label:tt('Bibliotheek')}]},
  {id:'admin',label:tt('Administratie'),items:[{href:'/betalingen',icon:Wallet,label:tt('Betalingen')},{href:'/agenda/proeflessen',icon:Globe,label:tt('Proeflessen')}]},
  ...(role==='admin'?[{id:'beheer',label:tt('Beheer'),items:[{href:'/beheer',icon:ShieldCheck,label:tt('Docenten beheren')}]}]:[])];
 // v114: homework has its own menu item with the number of open assignments (was hidden in Mijn lessen → Huiswerk)
 const studentNav=[{href:'/',icon:Home,label:tt('Overzicht')},{href:HW_HREF,icon:ClipboardList,label:tt('Huiswerk')},{href:'/oefenen',icon:Gamepad2,label:tt('Oefenen')},{href:'/mijn-profiel',icon:BookOpen,label:tt('Mijn lessen')},{href:'/voortgang',icon:TrendingUp,label:tt('Voortgang')},{href:'/agenda',icon:CalendarDays,label:tt('Agenda')},{href:'/klaslokaal/live',icon:Video,label:tt('Klaslokaal')}];
 const links=mode==='teacher'?work:studentNav;
 const [gOpen,setGOpen]=useState<Record<string,boolean>>(()=>groupCache||{});
 useEffect(()=>{if(groupCache)return;try{groupCache=JSON.parse(localStorage.getItem('teachy-nav-groups')||'{}')||{};setGOpen(groupCache!)}catch{/* private mode */}},[]);
 const flip=(id:string,cur:boolean)=>setGOpen(g=>{const n={...g,[id]:!cur};groupCache=n;document.documentElement.classList.toggle('ng-'+id,!!n[id]);try{localStorage.setItem('teachy-nav-groups',JSON.stringify(n))}catch{/* private mode */}return n});
 const item=({href,icon:Icon,label}:(typeof work)[number])=><Link className={active(href)?'active':''} href={href} key={href} title={collapsed?label:undefined} aria-label={label} onClick={()=>setOpen(false)}><Icon size={18}/><span className="nl">{label}</span>{href===HW_HREF&&user&&<HomeworkBadge/>}</Link>;
 const both=canTeach&&studentLinks.length>0;
 const meta=(user?.user_metadata||{}) as {avatar_url?:string;picture?:string};const avatar=meta.avatar_url||meta.picture||'';
 const [roomHref,setRoomHref]=useState('/klaslokaal/live');useEffect(()=>{try{const id=localStorage.getItem('teachy-last-room');if(id&&/^[0-9a-f-]{36}$/i.test(id))setRoomHref('/klaslokaal/live?student='+id)}catch{/* private mode */}},[path]);
 const [hwTab,setHwTab]=useState(false);useEffect(()=>{setHwTab(/[?&]tab=huiswerk\b/.test(window.location.search))},[path]);
 const active=(href:string)=>href==='/'?path==='/':href===HW_HREF?path==='/mijn-profiel'&&hwTab:href==='/mijn-profiel'?path.startsWith(href)&&!hwTab:href==='/agenda'?path==='/agenda'||path.startsWith('/agenda/google'):path.startsWith(href);
 function switchTo(m:'teacher'|'student'){setMode(m);setOpen(false);router.push('/')}
 return <div className={'shell'+(collapsed?' side-collapsed':'')}>
  <aside className={'side'+(open?' open':'')}>
   <div className="side-head"><Link className="brand" href="/" onClick={()=>setOpen(false)}><Logo size={34}/><span>{tt("Lingavio")}</span></Link><button type="button" className="iconbtn side-fold" onClick={()=>persist(!collapsed)} title={collapsed?tt('Menu uitklappen'):tt('Menu inklappen tot iconen')} aria-label={collapsed?tt('Menu uitklappen'):tt('Menu inklappen tot iconen')}>{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button></div>
   <div className="navlabel">{mode==='teacher'?tt('Docent'):tt('Mijn leeromgeving')}</div>
   <nav className="navlinks">{links.map(item)}</nav>
   {mode==='teacher'&&groups.map(g=>{const here=g.items.some(i=>active(i.href));const isOpen=collapsed||here||!!gOpen[g.id];
    return <div className={'navgroup'+(isOpen?' open':'')} data-g={g.id} key={g.id}><button type="button" className="navgroup-head" aria-expanded={isOpen} onClick={()=>flip(g.id,isOpen)} title={collapsed?g.label:undefined}><span className="nl">{g.label}</span><ChevronDown size={14} className="chev" aria-hidden/></button>
     <nav className="navlinks">{g.items.map(item)}</nav></div>})}
   {mode!=='teacher'&&<Suspense fallback={null}><SideLanguages onNavigate={()=>setOpen(false)}/></Suspense>}
   <div className="sidebottom"><Link className="sideaccount" href="/account" title={tt("Mijn profiel en profielfoto")} onClick={()=>setOpen(false)}><Avatar className="teacheravatar" userId={user?.id} name={user?.email||'?'} size={34} google={avatar}/><div className="sideuser"><strong>{mode==='teacher'?(role==='admin'?tt("Beheerder"):tt('Docent')):tt('Leerling')}</strong><small>{user?.email||''}</small></div></Link><button className="iconbtn" title={tt('Uitloggen')} aria-label={tt('Uitloggen')} onClick={()=>void supabase()?.auth.signOut()}><LogOut size={17}/></button></div>
  </aside>
  {open&&<div className="side-scrim" onClick={()=>setOpen(false)}/>}
  <main className="main">
   <header className="topbar">
    <button className="iconbtn menu-btn" aria-label={tt("Menu openen of sluiten")} title={tt("Menu openen of sluiten")} aria-expanded={open||!collapsed} onClick={toggleSide}><Menu size={20}/></button>
    <span className="topbar-title">{mode==='teacher'?tt('Jouw onderwijsruimte'):tt('Jouw leeromgeving')}</span>
    <div className="topbar-actions">
     {mode==='student'&&<ChildSwitch/>}
     {both&&<div className="mode-switch" role="group" aria-label={tt("Profiel kiezen")}><button aria-pressed={mode==='teacher'} onClick={()=>switchTo('teacher')}><Presentation size={15}/><span>{tt('Docent')}</span></button><button aria-pressed={mode==='student'} onClick={()=>switchTo('student')}><BookOpen size={15}/><span>{tt('Mijn leeromgeving')}</span></button></div>}
     {/* v115: the classroom is a place you go to, not a page: one button top right (the last student's room; choose
         another student in the classroom before joining). Not connected until you press Deelnemen. */}
     {mode==='teacher'&&canTeach&&<Link className="top-room" href={roomHref} onClick={()=>setOpen(false)}><Video size={16}/><span>{tt('Klaslokaal')}</span></Link>}
     {/* v149: tasks and notifications together under the bell; chat per student next to it */}
     {user&&<ChatButton/>}{user&&<Bell/>}
     <LanguagePicker/>
    </div>
   </header>
   {mode==='student'&&family.length>1&&<FamilyFromUrl/>}
   {/* v131: brothers/sisters on one account: first who is learning; agenda, account and classroom are for the whole family */}
   <div className="page">{mode==='student'&&family.length>1&&!child&&!/^\/(agenda|account|klaslokaal)/.test(path)?<ChildChooser/>:children}</div>
  </main>
  <AssistantLauncher/>
  <nav className="bottomnav" aria-label={tt("Snelmenu")}>{links.slice(0,4).map(({href,icon:Icon,label})=><Link key={href} href={href} className={active(href)?'active':''}><Icon size={20}/><span>{label}</span></Link>)}<button onClick={()=>setOpen(true)}><Menu size={20}/><span>{tt("Meer")}</span></button></nav>
 </div>
}
const HW_HREF='/mijn-profiel?tab=huiswerk';
export default function Nav({children}:{children:React.ReactNode}){return <Frame>{children}</Frame>}
