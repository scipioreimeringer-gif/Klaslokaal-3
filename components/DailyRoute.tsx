'use client';
// v76: the daily learning route — ONE central session per relation (= learning language) and local day, shared by
// Overzicht and Oefenen. Round 1 is the personal daily challenge (keeps the streak); the next rounds open the EXISTING
// games with a frozen deck. Progress (round, position inside it, results) is stored in daily_runs.route, so a refresh,
// a new login or another device continues exactly there; nothing is generated again when a route is resumed.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {Sparkles,Play,Flame,Zap,CheckCircle2,ArrowRight,Clock3,Shuffle,PartyPopper,RotateCcw} from 'lucide-react';
import {t} from '../lib/i18n';
import {forget,keep,keptOf} from '../lib/keep';
import {supabase} from '../lib/supabase';
import {useExplainLang} from './ExplainLang';
import {useGameSets,Flashcards,Quiz,Typing,TypeGame,Match,type Ctx,type GameSets} from './Learning';
import {DailyPlayer,useDaily,useAutoPrepare} from './DailyPractice';
import {WordDaily,useWordPractice} from './WordDaily';
import {fillDay,endSession,startSession,WordRound} from './WordSession';
import {WordPlayer,type Row} from './WordExercises';
import {Reminder} from './Reminder';
import {toRedo} from '../lib/wordex/session';
import {isWx,lastWx} from '../lib/wordex/session';
import {topicTitle} from '../lib/wordex/topics';
import {feedbackOf,type After} from '../lib/wordex/adapt';
import {loadResults} from '../lib/wordex/results';
import {useStats} from './Progress';
import {motivationOf,useWeekGoal} from './Motivation';
import {asLvl} from '../lib/practice';
import {seedOf} from '../lib/daily';
import {levelOf} from '../lib/motivation';
import {planRoute,roundXp,routeProgress,routeMinutes,routeXpMax,ROUND_LABEL,type RouteState,type Round,type RoundKind} from '../lib/route';
import type {Card,TItem} from '../lib/practice';
import {PracticeScreen,toneOf,useSeen,Waiting} from './PracticeMode';

const today=()=>new Date().toLocaleDateString('en-CA');
const lsKey=(sid:string,day:string)=>'teachy-route-'+sid+'-'+day;
type R=RouteState&{rs?:number;topics?:string[];words?:string[];/* v207: words and topics that went wrong in the exercise rounds */miss?:string[];missed?:string[];/* v211: the exercises that went wrong, and whether they were done again */redo?:string[];redone?:boolean;/* v106: cards of the current round already done (flashcards come back inside a round) */dk?:string[]};

/** Today's route of one relation: the server copy (daily_runs.route) first, this device as fallback. */
export function useRoute(studentId:string){
 const day=today();const [route,setRoute]=useState<R|null|undefined>(undefined);
 const load=useCallback(async()=>{
  const r=await supabase()!.from('daily_runs').select('route').eq('student_id',studentId).eq('day',day).maybeSingle();
  let srv=!r.error&&r.data?(r.data as {route:R|null}).route:null;
  let loc:R|null=null;try{loc=JSON.parse(localStorage.getItem(lsKey(studentId,day))||'null')}catch{/* private mode */}
  if(loc&&srv&&(loc.cur>srv.cur||(loc.cur===srv.cur&&loc.pos>srv.pos)))srv=loc; // the furthest copy wins (offline answers)
  setRoute(srv||loc||null);return srv||loc||null},[studentId,day]);
 useEffect(()=>{load().catch(()=>setRoute(null))},[load]);
 const save=useCallback((next:R)=>{setRoute(next);forget('day:'+studentId);try{localStorage.setItem(lsKey(studentId,day),JSON.stringify(next))}catch{/* private mode */}
  void supabase()!.from('daily_runs').update({route:next,updated_at:new Date().toISOString()}).eq('student_id',studentId).eq('day',day).then(()=>undefined,()=>undefined)},[studentId,day]);
 return {route,save,reload:load,day};
}
/** v207: a grammar round is called after its topic. */
const roundName=(r:Pick<Round,'kind'|'topic'>)=>r.topic?t(topicTitle(r.topic)):t(ROUND_LABEL[r.kind]);
function available(s:GameSets):Partial<Record<RoundKind,unknown[]>>{
 const W=s.words.cards;
 return {flashcards:W.slice(0,5),typing:W.slice(5,9).length>=3?W.slice(5,9):W.slice(0,4),quiz:W.slice(0,6),conjugate:s.conjugate,match:s.pairs.cards,sentence:s.sentence,errors:s.errors};
}

export function DailyRoute({studentId,lang,level,userId,mode='daily',autoStart=false}:{studentId:string;lang:string;level?:string|null;userId:string;mode?:'daily'|'mixed';autoStart?:boolean}){
 const day=today();const lvl=asLvl(level||'A1');
 const [seed,setSeed]=useState(()=>mode==='daily'?seedOf(studentId+'|'+day)%2147483647:Date.now()%2147483647);
 const {sets,own,failed}=useGameSets(studentId,lang,lvl,seed);
 const daily=useRoute(studentId);const [mixed,setMixed]=useState<R|null>(null);
 const r=mode==='daily'?daily.route:mixed;
 const save=(x:R)=>mode==='daily'?daily.save(x):setMixed(x);
 const [ex]=useExplainLang(lang,studentId);const wp=useWordPractice(studentId,lang); // v160: the new exercises replace the ten questions once they are switched on
 const [again,setAgain]=useState(false); // v211
 const [between,setBetween]=useState<{name:string;score:number;total:number;xp:number}|null>(null);const planning=useRef(false);
 // v232: putting the exercises ready (server) and reading the word lists happen at the same time, not one after the other
 const fill=useRef<ReturnType<typeof fillDay>|undefined>(undefined);const [broken,setBroken]=useState(false);const fresh=mode==='daily'&&daily.route===null&&!!wp?.enabled;
 useEffect(()=>{if(fresh&&!fill.current){fill.current=fillDay(studentId,day);fill.current.catch(()=>undefined)}},[fresh,studentId,day]);
 // plan once: today's route is stored and reused; a mixed practice gets a fresh plan (new seed) every time
 useEffect(()=>{if(!sets)return;
  if(mode==='daily'&&daily.route===null&&wp){const old=()=>save(planRoute(day,available(sets),{level:lvl,ownErrors:sets.errors.filter(x=>x.source==='own').length}));
   // v207: with the new exercises the whole session is planned at once: cards, words, a round per grammar topic, mistakes of the lesson
   if(!wp.enabled)old();else if(!planning.current){planning.current=true;void startSession({studentId,lang,perDay:wp.per_day,day,ex,sets,own:own||[],fill:fill.current}).then(async x=>{if(x)save(x);else if(!await daily.reload())old()})
    .catch(async e=>{console.warn('session',e);if(!await daily.reload().catch(()=>null))setBroken(true)/* v232: say so and let the learner try again, not the old questions */})}}
  if(mode==='mixed'&&!mixed)setMixed(planRoute(day,available(sets),{level:lvl,mixed:true}))},[sets,daily.route,mixed,wp]);// eslint-disable-line react-hooks/exhaustive-deps
 const startPos=useRef<{cur:number;pos:number;dk?:string[]}|null>(null);
 if(r&&(!startPos.current||startPos.current.cur!==r.cur))startPos.current={cur:r.cur,pos:r.pos,dk:r.dk};
 const live=useRef(r);live.current=r;const seen=useSeen(); // v223: the previous answer
 function step(ok:boolean,kind:RoundKind,key?:string,miss?:string,redo?:string){const x=live.current;if(!x||x.done)return;if(kind==='match'&&!ok)return;
  const next={...x,pos:x.pos+1,rs:(x.rs||0)+(ok?1:0),...(key?{dk:[...(x.dk||[]),key]}:{}),...(miss?{miss:[...(x.miss||[]),miss]}:{}),...(redo?{redo:[...(x.redo||[]),redo]}:{})};live.current=next;save(next)}
 function finish(score:number,total:number,first=false,topics?:string[]){const x=live.current;if(!x||x.done)return;seen.moved();const rd=x.rounds[x.cur];
  const xp=roundXp(rd.kind,total,first||isWx(rd.kind)&&x.cur===lastWx(x));const cur=x.cur+1;const done=cur>=x.rounds.length;
  if(isWx(rd.kind)&&x.cur===lastWx(x)){const nums=x.rounds.map((y,i)=>isWx(y.kind)?i===x.cur?{score,total}:x.res[i]:null).filter(Boolean) as {score:number;total:number}[],miss=[...new Set(x.miss||[])];
   void endSession({studentId,userId,day,route:x,score:nums.reduce((a,b)=>a+b.score,0),total:nums.reduce((a,b)=>a+b.total,0),wrong:miss.filter(m=>!m.startsWith('#')),grammar:miss.filter(m=>m.startsWith('#')).map(m=>topicTitle(m.slice(1)))}).catch(()=>undefined)}
  const words=rd.kind==='words'?(rd.items as Row[]).map(c=>c.term):rd.kind==='flashcards'||rd.kind==='match'||rd.kind==='typing'?(rd.items as Card[]).map(c=>c.term):[];
  const next:R={...x,cur,pos:0,rs:0,dk:[],done,res:[...x.res,{score,total,xp}],topics:[...(x.topics||[]),...(topics||[])],words:[...(x.words||[]),...words]};
  live.current=next;save(next);setBetween({name:roundName(rd),score,total,xp})}
 const name=mode==='daily'?t('Dagelijkse oefeningen'):t('Gemengde oefening');
 // v232: a day that is planned already starts at once; only the quiz still needs the word lists (its wrong options)
 if(!r||!sets&&r.rounds[r.cur]?.kind==='quiz')return <PracticeScreen title={name}><Waiting failed={failed||broken}/></PracticeScreen>;
 const prog=routeProgress(r);const rd=r.rounds[r.cur];
 // v223: the whole screen; one part of the bar per round, and every round its own colour
 const screen=(children:React.ReactNode)=><PracticeScreen title={name} sub={!r.done&&rd?t('Ronde {0} van {1}',r.cur+1,r.rounds.length)+' · '+roundName(rd):undefined} tone={rd&&!r.done?toneOf(rd.kind,rd.topic,r.cur):'violet'}
  ask={again||!r.done?mode==='daily'&&!again?t('Je voortgang blijft bewaard. Straks ga je verder waar je was.'):t('Deze oefening begint dan de volgende keer opnieuw.'):''}
  extra={<span className="route-xp"><Zap size={14}/> {prog.xp} {t('XP')}</span>}
  bar={<div className="route-bar parts" role="progressbar" aria-label={t('Voortgang')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={prog.pct}>{r.rounds.map((x,n)=><span key={n}><i style={{width:(r.done||n<r.cur?100:n===r.cur?Math.min(100,r.pos/Math.max(1,x.n)*100):0)+'%'}}/></span>)}</div>}>{children}</PracticeScreen>;
 if(between&&!r.done){const nx=r.rounds[r.cur];return screen(<div className="route-between">
  <CheckCircle2 size={30} className="ok-ic"/><h3>{between.name}: {t('{0} van {1} goed',between.score,between.total)}</h3>
  {between.xp>0&&<p className="xp-earned"><Zap size={15}/> {t('+{0} XP',between.xp)}</p>}
  <p className="muted">{t('Volgende: {0}',roundName(nx))}</p>{nx.easy&&<p className="small">{t('Dit was de vorige keer lastig. Daarom zitten er makkelijkere oefeningen bij.')}</p>}
  <button className="button big" autoFocus onClick={()=>setBetween(null)}>{t('Volgende ronde')} <ArrowRight size={16}/></button></div>)}
 const redo=r.done&&mode==='daily'&&!r.redone?toRedo<Row>(r):[];
 // v211: the mistakes of today once more, at once. Nothing is stored: the first answer counts and decides when it comes back
 if(again&&redo.length)return screen(<div className="route-again-in"><h3 className="route-redo">{t('Je fouten van vandaag, nog een keer')}</h3><WordPlayer items={redo} lang={lang} studentId={studentId} onEnd={()=>{setAgain(false);if(live.current)save({...live.current,redone:true})}} onReport={async e=>{const x=await supabase()!.rpc('report_word_exercise',{p_id:e.id,p_note:''});if(x.error)throw new Error(x.error.message)}}/></div>);
 if(r.done)return screen(<RouteEnd studentId={studentId} lang={lang} r={r} mode={mode} redo={redo.length} onRedo={()=>setAgain(true)} again={()=>{setBetween(null);setSeed(s=>(s*48271+11)%2147483647);setMixed(null)}}/>);
 const ctx:Ctx={studentId,lang,level:lvl,ex,by:mode==='daily'?'daily':'student',onStep:(ok,k)=>step(ok,rd.kind,k),onSeen:seen.shown};
 const from=startPos.current?.pos||0;const doneKeys=new Set(startPos.current?.dk||[]); // snapshot at the start of the round (the deck stays stable while playing)
 const items=rd.kind==='flashcards'&&startPos.current?.dk?(rd.items as Card[]).filter(c=>!doneKeys.has(c.key)):(rd.items||[]).slice(from);const quit=(label:string)=>{if(label==='')window.location.assign('/oefenen');};
 const done=(label:string)=>{if(label===''){quit('');return}finish(live.current?.rs||0,rd.n)};
 const key=r.cur+'-'+from;
 // v106: a flashcard round whose cards were all done before a refresh simply continues with the next round
 if(rd.kind!=='daily'&&!items.length)return screen(<AutoNext go={()=>finish(live.current?.rs||0,rd.n)}/>);
 return screen(<>
  {rd.kind==='daily'?wp===undefined?<Waiting/>:(old=>wp.enabled?<WordDaily studentId={studentId} lang={lang} userId={userId} perDay={wp.per_day} autoStart={autoStart} old={old} onRoundDone={(s,tot,first,topics)=>finish(s,tot,first,topics)}/>:old)(<DailyPlayer studentId={studentId} level={level} lang={lang} userId={userId} autoStart={autoStart} onRoundDone={(s,tot,first,topics)=>finish(s,tot,first,topics)}/>)
  :isWx(rd.kind)?<WordRound key={key} items={rd.items as Row[]} from={from} lang={lang} studentId={studentId} day={day} carded={new Set(r.rounds.filter(x=>x.kind==='flashcards').flatMap(x=>(x.items as Card[]).map(c=>c.vocabId||'')))}
    onStep={ok=>{const e=(rd.items as Row[])[live.current?.pos||0];step(ok,rd.kind,undefined,ok||!e?undefined:e.topic?'#'+e.topic:e.term,ok||!e?undefined:e.id)}} onDone={()=>finish(live.current?.rs||0,rd.n,false,rd.topic?[t(topicTitle(rd.topic))]:[])}/>
  :rd.kind==='flashcards'?<Flashcards key={key} deck={items as Card[]} ctx={ctx} onDone={done}/>
  :rd.kind==='typing'?<Typing key={key} deck={items as Card[]} ctx={ctx} onDone={done}/>
  :rd.kind==='quiz'?<Quiz key={key} deck={items as Card[]} pool={sets!.quizPool} extra={sets!.gquiz.slice(0,2)} ctx={ctx} onDone={done}/>
  :rd.kind==='match'?<Match key={key} deck={items as Card[]} ctx={ctx} onDone={done}/>
  :rd.kind==='conjugate'?<TypeGame key={key} title={t('Werkwoorden vervoegen')} intro={t('Schrijf de juiste vorm van het werkwoord. Je ziet het hele werkwoord, de tijd en de persoon.')} kind="conjugate" items={items as TItem[]} ctx={ctx} onDone={done} conj/>
  :rd.kind==='sentence'?<TypeGame key={key} title={t('Zinnen aanvullen')} intro={t('Vul het ontbrekende woord in. De hint helpt je op weg.')} kind="sentence" items={items as TItem[]} ctx={ctx} onDone={done}/>
  :<TypeGame key={key} title={t('Fouten verbeteren')} intro={t('Schrijf het opnieuw, zonder fout.')} kind="errors" items={items as TItem[]} ctx={ctx} onDone={done} long/>}
 </>)
}

function AutoNext({go}:{go:()=>void}){const once=useRef(false);useEffect(()=>{if(!once.current){once.current=true;go()}},[go]);return <div className="loader small"/>}

function RouteEnd({studentId,lang,r,mode,again,redo,onRedo}:{redo:number;onRedo:()=>void;studentId:string;lang:string;r:R;mode:'daily'|'mixed';again:()=>void}){
 const {d}=useStats([studentId]);const [goal]=useWeekGoal(lang);const m=useMemo(()=>d?motivationOf(d,goal):null,[d,goal]);
 /* v254: per topic how it went, and what that means for the next time */
 const [after,setAfter]=useState<After[]>([]);
 useEffect(()=>{if(mode!=='daily')return;let off=false;const miss=new Set(r.redo||[]),done=r.rounds.filter(x=>x.kind==='grammar'&&x.topic).map(x=>({topic:x.topic!,oks:((x.items||[]) as Row[]).map(e=>!miss.has(e.id))}));if(!done.length)return;
  void loadResults(supabase()!,studentId,lang,r.day).then(b=>{if(!off)setAfter(feedbackOf(b,done))}).catch(()=>undefined);return()=>{off=true}},[studentId,lang,mode,r.day,r.rounds,r.redo]);
 const answered=r.res.reduce((a,b)=>a+b.total,0),correct=r.res.reduce((a,b)=>a+b.score,0),xp=r.res.reduce((a,b)=>a+b.xp,0);const lv=m?levelOf(m.xp.total):null;
 return <div className="route-end">
  <PartyPopper size={36} className="dp-party" aria-hidden/>
  <h2>{mode==='daily'?t('Dagdoel bereikt!'):t('Gemengde oefening klaar!')}</h2>
  <div className="route-end-nums"><span><b>{answered}</b><small>{t('vragen beantwoord')}</small></span><span><b>{correct}</b><small>{t('goed')}</small></span><span className="tone-violet"><b>+{xp}</b><small>{t('XP')}</small></span>{m&&<span className="tone-gold"><b>{m.s.st.current}</b><small>{t('dagen op rij')}</small></span>}</div>
  {lv&&<div className="route-lv"><small>{t('Level {0}',lv.level)} · {t('Nog {0} XP tot level {1}',lv.toNext,lv.level+1)}</small><div className="bar"><span style={{width:(lv.into/lv.need*100)+'%'}}/></div></div>}
  {redo>0&&<div className="route-again"><p>{redo===1?t('Eén oefening ging nog niet goed.'):t('{0} oefeningen gingen nog niet goed.',redo)}</p><button type="button" className="button" autoFocus onClick={onRedo}><RotateCcw size={15} aria-hidden/> {t('Nog een keer doen')}</button></div>}
  {r.redone&&<p className="small" role="status"><CheckCircle2 size={15} className="ok-ic" aria-hidden/> {t('Je hebt je fouten nog een keer geoefend.')}</p>}
  {after.length>0&&<div className="dp-list route-after"><h4>{t('Zo ging de grammatica')}</h4><ul>{after.map(x=><li key={x.topic}><b>{t(topicTitle(x.topic))}</b> <span className="muted">{t('{0} van {1} goed',x.right,x.total)}</span><small>{t(x.text)}</small></li>)}</ul></div>}
  {!after.length&&!!r.topics?.length&&<div className="dp-list"><h4>{t('Geoefende grammatica')}</h4><ul className="chips">{[...new Set(r.topics)].slice(0,6).map(x=><li key={x}>{x}</li>)}</ul></div>}
  {!!r.words?.length&&<div className="dp-list"><h4>{t('Geoefende woorden')}</h4><ul className="chips">{[...new Set(r.words)].slice(0,10).map(x=><li key={x}>{x}</li>)}</ul></div>}
  <div className="row">{mode==='mixed'?<button className="button" onClick={again}><Shuffle size={15}/> {t('Nog een gemengde oefening')}</button>:<Link className={'button'+(redo?' secondary':'')} href={'/oefenen/dagelijks?student='+encodeURIComponent(studentId)+'&mix=1'}><Shuffle size={15}/> {t('Verder oefenen')}</Link>}
   <Link className="button secondary" href="/">{t('Terug naar Dashboard')}</Link></div>
  {mode==='daily'&&<p className="muted small">{t('Morgen staan er nieuwe oefeningen voor je klaar.')}</p>}
  {mode==='daily'&&<Reminder/>}
 </div>
}

/** Today's daily exercises of one relation in one state (v174: the card and the rows on Overzicht and the language page read the same).
 *  prepare=false: only look, never have questions made (Overzicht shows several languages at once). */
export function useDayRoute(studentId:string,lang:string,level?:string|null,prepare=true){
 const {route}=useRoute(studentId);const {d}=useDaily(studentId,level,lang);const wp=useWordPractice(studentId,lang);const [ex]=useExplainLang(lang,studentId);
 // v106: today's personal questions are prepared in the background as soon as the dashboard opens (once per day)
 useAutoPrepare(studentId,ex,prepare&&wp!==undefined&&!wp.enabled/* v160: no AI questions needed */&&route!==undefined&&!!d?.hasMaterial&&!d.doneToday&&!(route&&(route.cur>0||route.pos>0)));
 const p=routeProgress(route);const started=!!route&&(route.cur>0||route.pos>0)||!!d?.doneToday;
 const state:'wait'|'none'|'open'|'busy'|'done'=route===undefined||!d?'wait':!d.hasMaterial&&!wp?.enabled?'none':route?.done?'done':started?'busy':'open';
 const base='/oefenen/dagelijks?student='+encodeURIComponent(studentId);const rounds=route?route.rounds.length:6;
 const kk=`day:${studentId}:${lang}:${today()}`,now={state,p,streak:d?.streak||0,rounds,round:Math.min(p.roundsDone+1,rounds),minutes:route?routeMinutes(route):wp?.enabled?12:16,xpMax:route?routeXpMax(route):wp?.enabled?40:70,href:state==='done'?base+'&mix=1':state==='busy'?base:base+'&start=1'};
 return state==='wait'?keptOf<typeof now>(kk)||now:keep(kk,now); // v238: the last known state until the new one is there; a finished round forgets it (useRoute.save)
}
/** The same route card on Oefenen and the language page: not started · in progress · done (green, compact). */
export function RouteCard({studentId,lang,level}:{studentId:string;lang:string;level?:string|null}){
 const {state,p,streak,rounds,round,minutes,xpMax,href}=useDayRoute(studentId,lang,level);const started=state==='busy';
 /* v257 (owner): the waiting bar is only in the exercises themselves; here the card stands ready without one */
 if(state==='wait')return <section className="sd-card sd-daily sd-wait" aria-busy="true"><div className="sd-daily-top"><span className="sd-daily-ic"><Sparkles size={22}/></span><h2>{t('Dagelijkse oefeningen')}</h2></div></section>;
 if(state==='none')return <section className="sd-card sd-daily"><Sparkles size={20}/><p>{t('Na je eerste lessen staan hier je dagelijkse oefeningen.')}</p></section>;
 if(state==='done')return <section className="sd-card sd-daily done"><CheckCircle2 size={28}/><div><b>{t('Dagdoel bereikt!')}</b><p>⚡ {t('+{0} XP vandaag',p.xp)} · <Flame size={13}/> {t('{0} dagen op rij',streak)}</p><small>{t('Morgen staan er nieuwe oefeningen voor je klaar.')}</small>
  <Link className="button small light" href={href}>{t('Verder oefenen')}</Link></div></section>;
 return <section className="sd-card sd-daily"><div className="sd-daily-top"><span className="sd-daily-ic"><Sparkles size={22}/></span><div><span className="eyebrow">{t('Dagelijkse oefeningen')}</span><h2>{started?t('Ronde {0} van {1}',round,rounds):t('{0} korte oefenrondes',rounds)}</h2></div></div>
  <div className="sd-daily-facts"><span><Clock3 size={14}/> {t('± {0} min',minutes)}</span><span><Zap size={14}/> {started?t('{0} van {1} XP',p.xp,xpMax):t('+{0} XP',xpMax)}</span><span><Flame size={14}/> {streak>0?streak===1?t('1 dag op rij'):t('{0} dagen op rij',streak):t('Start vandaag je reeks')}</span></div>
  <div className="route-bar light" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.pct}><span style={{width:p.pct+'%'}}/></div>
  <Link className="button light big" href={href}><Play size={16}/> {started?t('Verder oefenen'):t('Nu beginnen')}</Link></section>
}
