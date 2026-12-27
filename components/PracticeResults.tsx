'use client';
// v106: "Oefenresultaten" in the teacher's student profile — what the student practised on their own, from stored
// answers only (POST /api/practice/results; own teacher only). Compact: four views, recurring errors easy to spot, and
// from every work point one click to homework on that topic. Official statuses are shown, never changed here.
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {Dumbbell,CalendarCheck,Clock3,CheckCircle2,RotateCcw,AlertTriangle,TrendingUp,TrendingDown,Minus,ClipboardList,Languages,HelpCircle,Layers} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {authedPost,GOAL_STATUS_LABEL,type GoalStatus} from '../lib/learning';
import {t,locale} from '../lib/i18n';
import {BarChart,LineChart,ChartCard,StatTile,CHART} from './Charts';
import type {PracticeResults as PR,AttemptRow,TopicStat} from '../lib/practiceResults';

type View='overzicht'|'grammatica'|'woorden'|'fouten';
const VIEWS:[View,string][]=[['overzicht','Overzicht'],['grammatica','Grammatica'],['woorden','Woordenschat'],['fouten','Foutdetails']];
const SOURCE:Record<string,string>={daily:'Dagelijkse oefeningen',flashcards:'Flashcards',quiz:'Meerkeuzequiz',typing:'Vertaalspel',match:'Woorden koppelen',sentence:'Zinnen aanvullen',conjugate:'Werkwoorden vervoegen',errors:'Fouten verbeteren'};
const RESULT:Record<string,string>={wrong:'Fout antwoord',unknown:'Weet ik niet',self_again:'Flashcard: nog oefenen',second:'Goed bij 2e poging',other:'Correct, andere constructie'};
const pctTxt=(v:number|null)=>v===null?'—':v+'%';
const date=(s:string)=>new Date(s).toLocaleDateString(locale(),{day:'numeric',month:'short'});

export function PracticeResults({studentId}:{studentId:string}){
 const [d,setD]=useState<(PR&{migration?:boolean})|null>(null);const [err,setErr]=useState('');const [view,setView]=useState<View>('overzicht');
 useEffect(()=>{let off=false;setD(null);setErr('');authedPost<PR&{migration?:boolean}>(supabase()!,'/api/practice/results',{studentId}).then(r=>{if(!off)setD(r)},e=>{if(!off)setErr(e instanceof Error?e.message:String(e))});return()=>{off=true}},[studentId]);
 if(err)return <p className="notice">{err}</p>;
 if(!d)return <div className="loader small"/>;
 const hw=(topic:string)=>`/leerlingen?student=${encodeURIComponent(studentId)}&tab=huiswerk&onderwerp=${encodeURIComponent(topic)}`;
 return <div className="pres">
  {d.migration&&<p className="notice">{t('De oefenresultaten per vraag zijn beschikbaar zodra supabase/v106.sql is uitgevoerd. Hieronder staan alleen de opgeslagen totalen.')}</p>}
  <div className="seg pres-tabs" role="tablist" aria-label={t('Oefenresultaten')}>{VIEWS.map(([k,l])=><button key={k} role="tab" aria-selected={view===k} aria-pressed={view===k} onClick={()=>setView(k)}>{t(l)}</button>)}</div>
  {view==='overzicht'&&<Overview d={d} hw={hw}/>}
  {view==='grammatica'&&<Grammar d={d} hw={hw}/>}
  {view==='woorden'&&<Words d={d} hw={hw}/>}
  {view==='fouten'&&<Errors rows={d.errors}/>}
 </div>
}

function Overview({d,hw}:{d:PR;hw:(t:string)=>string}){
 const o=d.overview;
 const answered=o.perWeek.map(w=>({key:w.key,label:w.label,value:w.answered}));
 const first=o.perWeek.filter(w=>w.answered>0).map(w=>({key:w.key,label:w.label,value:w.value}));
 return <>
  <div className="statgrid compact pres-tiles">
   <StatTile icon={Dumbbell} value={o.exercises} label={t('Oefenrondes voltooid')} hint={t('{0} vragen beantwoord',o.answered)}/>
   <StatTile icon={CalendarCheck} tone="sky" value={o.daily} label={t('Dagelijkse oefeningen')}/>
   <StatTile icon={Clock3} tone="mint" value={o.minutes?t('{0} u {1} min',Math.floor(o.minutes/60),o.minutes%60):'—'} label={t('Gemeten oefentijd')}/>
   <StatTile icon={CheckCircle2} tone="mint" value={pctTxt(o.first)} label={t('Goed bij 1e poging')}/>
   <StatTile icon={RotateCcw} tone="yellow" value={pctTxt(o.second)} label={t('Goed na 2e poging')} hint={o.unknown?t('{0}× “Weet ik niet”',o.unknown):undefined}/>
  </div>
  <table className="vocab pres-trend"><thead><tr><th/><th>{t('7 dagen')}</th><th>{t('30 dagen')}</th><th>{t('90 dagen')}</th></tr></thead><tbody>
   <tr><th>{t('Beantwoord')}</th><td>{o.trend.d7.answered}</td><td>{o.trend.d30.answered}</td><td>{o.trend.d90.answered}</td></tr>
   <tr><th>{t('1e poging')}</th><td>{pctTxt(o.trend.d7.first)}</td><td>{pctTxt(o.trend.d30.first)}</td><td>{pctTxt(o.trend.d90.first)}</td></tr>
   <tr><th>{t('Na 2e poging')}</th><td>{pctTxt(o.trend.d7.second)}</td><td>{pctTxt(o.trend.d30.second)}</td><td>{pctTxt(o.trend.d90.second)}</td></tr></tbody></table>
  <div className="grid2 pres-charts">
   <ChartCard title={t('Beantwoorde vragen per week')} empty={!o.answered} emptyText={t('Nog geen oefeningen per vraag opgeslagen')} table={answered}><BarChart data={answered}/></ChartCard>
   <ChartCard title={t('Goed bij 1e poging per week')} empty={first.length<2} emptyText={t('Te weinig gegevens voor een trend')} table={first}><LineChart data={first} color={CHART.violet} unit="%"/></ChartCard>
  </div>
  <div className="grid2">
   <section><h4 className="stats-h">{t('Werkpunten')}</h4>
    {o.focus.length?<ul className="pres-focus">{o.focus.map(f=><li key={f.topic}><AlertTriangle size={15} className="tone-coral-ic"/><span><b>{f.topic}</b><small className="muted">{t('{0}% goed bij 1e poging · {1} antwoorden',f.first??0,f.answered)}</small></span>
      <Link className="button small secondary" href={hw(f.topic)}><ClipboardList size={13}/> {t('Huiswerk klaarzetten')}</Link></li>)}</ul>
     :<p className="muted small">{o.answered?t('Geen opvallende werkpunten: geen onderwerp met minstens {0} antwoorden en minder dan 60% goed.',5):t('Nog te weinig gegevens.')}</p>}
    {d.vocab.difficult>0&&<p className="small"><Languages size={14}/> {t('{0} moeilijke woorden',d.vocab.difficult)} · <Link className="linklike" href={hw(t('Woorden: {0}',d.vocab.hard.slice(0,6).map(h=>h.term).join(', ')))}>{t('Woordoefening klaarzetten')}</Link></p>}</section>
   <section><h4 className="stats-h">{t('Meest geoefend')}</h4>
    {o.topTopics.length?<ul className="chips">{o.topTopics.map(x=><li key={x.topic}>{x.topic} <small className="muted">{x.answered}</small></li>)}</ul>:<p className="muted small">{t('Nog te weinig gegevens.')}</p>}
    {o.tests.length>0&&<><h4 className="stats-h">{t('Huiswerk en toetsen')}</h4><ul className="pres-tests">{o.tests.map(x=><li key={x.date}><span>{date(x.date)}</span><b>{x.score}/{x.total}</b>{x.pct!==null&&<small className="muted">{x.pct}%</small>}</li>)}</ul></>}</section>
  </div>
  {o.since&&<p className="muted small">{t('Gegevens per vraag sinds {0}.',new Date(o.since).toLocaleDateString(locale()))}</p>}
 </>
}

const Trend=({t:x}:{t:TopicStat['trend']})=>x==='up'?<TrendingUp size={14} className="ok-ic" aria-label={t('Stijgend')}/>:x==='down'?<TrendingDown size={14} className="tone-coral-ic" aria-label={t('Dalend')}/>:x==='flat'?<Minus size={14} aria-label={t('Gelijk')}/>:null;
function Grammar({d,hw}:{d:PR;hw:(t:string)=>string}){
 const [all,setAll]=useState(false);const list=all?d.topics:d.topics.filter(x=>x.answered>0).slice(0,14);
 if(!d.topics.length&&!d.legacy.length)return <p className="muted">{t('Nog geen grammatica-oefeningen opgeslagen.')}</p>;
 return <>
  <p className="muted small">{t('Per onderwerp van de leerlijn: resultaten uit de dagelijkse oefeningen en de spellen. De officiële status zet alleen jij.')}</p>
  <div className="pres-topics">{list.map(x=><article key={x.key} className={'pres-topic'+(x.attention?' attn':x.good?' good':'')}>
   <header><b>{x.topic}</b>{x.goal&&<span className="tag">{x.goal.level}</span>}{x.goal?.status&&<span className="tag soft">{GOAL_STATUS_LABEL[x.goal.status as GoalStatus]||x.goal.status}</span>}<Trend t={x.trend}/></header>
   {!x.enough?<p className="muted small">{t('Te weinig gegevens ({0} antwoorden).',x.answered)}</p>:<>
    <div className="pres-bar" aria-label={t('{0}% goed bij 1e poging',x.first??0)}><span className="b1" style={{width:(x.first??0)+'%'}}/><span className="b2" style={{width:Math.max(0,(x.second??0)-(x.first??0))+'%'}}/></div>
    <p className="small">{t('{0}× geoefend · {1}% 1e poging · {2}% na 2e poging',x.answered,x.first??0,x.second??0)}{x.unknown?' · '+t('{0}× “Weet ik niet”',x.unknown):''} · <span className="muted">{date(x.last)}</span></p></>}
   {x.recurring.length>0&&<ul className="pres-rec">{x.recurring.map(r=><li key={r.given+r.correct}><s>{r.given}</s> → <b>{r.correct}</b> <small className="muted">{r.n}×</small></li>)}</ul>}
   {x.enough&&<p className="small pres-verdict">{x.attention?<><AlertTriangle size={13}/> {t('Heeft aandacht nodig')}</>:x.good?<><CheckCircle2 size={13}/> {t('Gaat goed')}</>:t('In ontwikkeling')}</p>}
   {(x.attention||x.recurring.length>0)&&<Link className="button small secondary" href={hw(x.topic)}><ClipboardList size={13}/> {t('Huiswerk klaarzetten')}</Link>}
  </article>)}</div>
  {!all&&d.topics.length>list.length&&<button className="linklike" onClick={()=>setAll(true)}>{t('Alle {0} onderwerpen tonen',d.topics.length)}</button>}
  {d.legacy.length>0&&<details className="pres-legacy"><summary>{t('Eerdere oefeningen (alleen totalen, zonder datum)')}</summary><ul className="chips">{d.legacy.map(x=><li key={x.label}>{x.label} <small className="muted">{x.correct}✓ {x.wrong}✗</small></li>)}</ul></details>}
 </>
}

function Words({d,hw}:{d:PR;hw:(t:string)=>string}){
 const v=d.vocab;
 if(!v.total)return <p className="muted">{t('Nog geen woorden in de woordenbank.')}</p>;
 return <>
  <div className="statgrid compact pres-tiles">
   <StatTile icon={Layers} tone="sky" value={v.new} label={t('Nieuw')}/>
   <StatTile icon={Dumbbell} value={v.known} label={t('In ontwikkeling')}/>
   <StatTile icon={AlertTriangle} tone="coral" value={v.difficult} label={t('Moeilijk')}/>
   <StatTile icon={CheckCircle2} tone="mint" value={v.mastered} label={t('Beheerst')}/>
   <StatTile icon={Clock3} tone="yellow" value={v.dueSoon} label={t('Binnenkort herhalen')} hint={t('binnen 3 dagen')}/>
  </div>
  <div className="pres-know"><span><b>{v.passive}</b> {t('passief: herkent de betekenis')}</span><span><b>{v.active}</b> {t('actief: kan het woord zelf geven')}</span><span className="muted">{t('van {0} woorden',v.total)}</span></div>
  {v.hard.length>0&&<><h4 className="stats-h">{t('Moeilijke woorden')}</h4><table className="vocab pres-hard"><tbody>{v.hard.map(h=><tr key={h.term}><td><b>{h.term}</b></td><td className="muted">{h.translation}</td><td className="num">{h.wrong}✗ {h.correct}✓</td></tr>)}</tbody></table>
   <Link className="button small secondary" href={hw(t('Woorden: {0}',v.hard.slice(0,6).map(h=>h.term).join(', ')))}><ClipboardList size={13}/> {t('Woordoefening klaarzetten')}</Link></>}
 </>
}

function Errors({rows}:{rows:AttemptRow[]}){
 const [f,setF]=useState<'all'|'wrong'|'unknown'|'self_again'|'second'>('all');const [n,setN]=useState(20);
 const list=useMemo(()=>rows.filter(r=>f==='all'||r.result===f||(f==='second'&&r.result==='other')),[rows,f]);
 if(!rows.length)return <p className="muted">{t('Nog geen fouten opgeslagen.')}</p>;
 return <>
  <div className="chipbar" role="group" aria-label={t('Filter')}>{(['all','wrong','unknown','self_again','second'] as const).map(k=><button key={k} aria-pressed={f===k} onClick={()=>{setF(k);setN(20)}}>{k==='all'?t('Alle ({0})',rows.length):t(RESULT[k])}</button>)}</div>
  <ul className="pres-errors">{list.slice(0,n).map((r,i)=><li key={r.created_at+i} className={'r-'+r.result}>
   <div className="pres-e-head"><span className="tag">{t(SOURCE[r.source]||r.source)}</span>{r.topic&&<span className="tag soft">{r.topic}</span>}<span className={'tag res-'+r.result}>{r.result==='unknown'?<HelpCircle size={12}/>:null} {t(RESULT[r.result]||r.result)}</span><small className="muted">{new Date(r.created_at).toLocaleString(locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></div>
   {r.prompt&&<p className="pres-e-q">{r.prompt}</p>}
   <dl className="pres-e-a">
    {r.result!=='self_again'&&r.result!=='unknown'&&r.answer!=null&&<><dt>{r.answer2!=null?t('1e poging'):t('Antwoord')}</dt><dd><s>{r.answer||'—'}</s></dd></>}
    {r.answer2!=null&&<><dt>{t('2e poging')}</dt><dd>{r.answer2||'—'}</dd></>}
    {r.correct&&<><dt>{t('Juist')}</dt><dd><b>{r.correct}</b>{!!r.accepted?.length&&<small className="muted"> · {t('ook goed:')} {r.accepted.join(' · ')}</small>}</dd></>}
    {r.hint&&<><dt>{t('Hint')}</dt><dd className="muted">{r.hint}</dd></>}
    {r.explanation&&<><dt>{t('Uitleg')}</dt><dd className="muted">{r.explanation}</dd></>}
   </dl></li>)}</ul>
  {list.length>n&&<button className="button small secondary" onClick={()=>setN(n+20)}>{t('Meer tonen')}</button>}
 </>
}
