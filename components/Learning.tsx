'use client';
import {useArrived,useSeen} from './useNotes';
import {planBlocks,type Focus,type Why} from '../lib/homework/plan';
import {Sel} from './Dropdown';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Plus,Trash2,Search,Check,X,RotateCcw,Shuffle,Eye,Sparkles,Layers,ListChecks,Keyboard,Puzzle,Trophy,Flag,BookOpen,ChevronDown,Settings2,SlidersHorizontal} from 'lucide-react';
import {niceDate} from '../lib/data';
import {supabase} from '../lib/supabase';
import {addVocab,authedPost,loadVocab,loadGlosses,withMeaning,LEVELS,VOCAB_STATUS_LABEL,type VocabItem} from '../lib/learning';
import {nearAnswer,isFormTopic} from '../lib/nearly';
import {checkText,mcOptions,normAnswer,practiceOrder} from '../lib/answers';
import {wordDeck,quizOptions,quizAnswer,grammarQuiz,matchDeck,flashFace,sentenceSet,conjugationSet,correctionSet,addGrammar,progressOf,levelNum,rng,shuffle,DECK,MATCH,type Lvl,type OwnWord,type Card,type TItem,type FormItem,type SessionRow,ownConjugations,bareForm} from '../lib/practice';
import {answerVariants,SMALL_WORD} from '../lib/quiz';
import {focusKeysOf} from '../lib/curriculum/focus';
import {useExplainLang,ExplainLangSelect,NoteList} from './ExplainLang';
import {Gapped,WordTiles,ConjInfo,SpotFix} from './ExerciseBits';
import {fairItem,skipOld} from '../lib/homework/fair';
import {orderTiles,sameAnswer,fixEligible} from '../lib/exercise';
import {grammarBank,type GItem,type Note} from '../lib/grammar';
import {hasBank,loadBank,type BankItem} from '../lib/wordbank';
import {ownMistakes} from '../lib/wordex/mistakes';
import {withRule} from '../lib/wordex/sameRule';
import type {TopicCode} from '../lib/wordex/topics';
import {playedWord,type PlayedWord} from '../lib/gameWords';
import {logPractice,type Attempt} from '../lib/practiceLog';
import {useMoved,type Seen} from './PracticeMode';
import {Listen} from './Listen';
import {Waiting} from './PracticeMode';
import {bankIn,ownGlosses} from '../lib/wordex/meanings';
import {flashStart,flashAnswer,resting} from '../lib/wordSelect';
import {mistakeRests} from '../lib/daily';
const hasGrammar=(lang:string)=>grammarBank(lang).length>0;
import {PenLine,Repeat,Wrench,CalendarDays,Clock3,Languages} from 'lucide-react';
import {WaitBar} from './PrepLoader';
import {Select} from './Select';
import {InfoTip} from './InfoTip';
import {ICON,posIcon,posKindOf,POS_GROUP_ORDER,POS_GROUP_TITLE} from '../lib/vocab/grammar';
import {filterVocab,vocabFacets,vocabGroup,type VocabFilter} from '../lib/vocab/filter';
import {coreOf,practisable,vocabUnit} from '../lib/vocab/unit';
import {useAuth} from './Auth';
import {Suggestions,WordForms} from './VocabApproval';
import {otherWord} from '../lib/vocab/forms';
import {t as tt, tIn, translated, locale} from '../lib/i18n';

/* ========================= Vocabulary ========================= */
/* v62: grammar of a word from the central word bank — compact line, full conjugation only when unfolded */
type Gram={pos?:string;article?:string;plural?:string;gender?:string;present?:string;past_sg?:string;past_pl?:string;participle?:string;aux?:string;aux_note?:string;separable?:string;conj_present?:string[];conj_past?:string[];inflected?:string;comparative?:string;superlative?:string};
const auxTip=(aux?:string,note?:string)=>(aux==='H'?tt('Voltooide tijd met hebben'):aux==='Z'?tt('Voltooide tijd met zijn (beweging met richting of verandering van toestand)'):tt('hebben of zijn, afhankelijk van de betekenis: zijn bij een richting of verandering, anders hebben'))+(note?' — '+note:'');
const isNlVerb=(v:{grammar?:unknown})=>{const g=v.grammar as Gram|null|undefined;return !!g&&g.pos==='verb'&&!!g.aux};
function GrammarInfo({g}:{g?:Gram|null}){
 if(!g)return null;
 // v65: Dutch verbs (H/Z) — past sg / past pl · participle (H/Z), with a short explanation on hover; no translation
 if(g.pos==='verb'&&g.aux)return <small className="block gram nl-verb">{[[g.past_sg,g.past_pl].filter(Boolean).join(' / '),g.participle?g.participle+' ':''].filter(Boolean).join(' · ')}{g.participle&&<abbr className="aux" title={auxTip(g.aux,g.aux_note)}>({g.aux})</abbr>}{g.separable==='yes'?' · '+tt('scheidbaar'):''}
  {(g.conj_present||g.conj_past)&&<details><summary>{tt('Vervoeging')}</summary>{g.conj_present&&<p>{g.conj_present.join(' · ')}</p>}{g.conj_past&&<p>{g.conj_past.join(' · ')}</p>}</details>}</small>;
 const line=g.pos==='noun'?[g.article,g.gender&&'('+g.gender+')',g.plural&&tt('mv.')+' '+g.plural].filter(Boolean).join(' ')
  :g.pos==='verb'?[g.present,[g.past_sg,g.past_pl].filter(Boolean).join(' / '),g.participle&&g.participle+(g.aux?' ('+g.aux+')':''),g.separable==='yes'?tt('scheidbaar'):g.separable==='no'?tt('onscheidbaar'):''].filter(Boolean).join(' · ')
  :g.pos==='adjective'?[g.inflected,g.comparative,g.superlative].filter(Boolean).join(' · '):'';
 if(!line&&!g.conj_present)return null;
 return <small className="block muted gram">{line}{g.aux==='H/Z'&&g.aux_note?' — '+g.aux_note:''}
  {(g.conj_present||g.conj_past)&&<details><summary>{tt('Vervoeging')}</summary>{g.conj_present&&<p>{g.conj_present.join(' · ')}</p>}{g.conj_past&&<p>{g.conj_past.join(' · ')}</p>}</details>}</small>
}
/** v113: sentences and loose combinations that are already in the list. Nothing is removed or changed automatically: the
 *  teacher shortens, keeps or deletes them; until then they are not used in games, exercises or homework. */
type Phrase=VocabItem&{gloss?:unknown;grammar?:unknown};
function PhraseReview({rows,onSaved}:{rows:Phrase[];onSaved:()=>void}){
 const [open,setOpen]=useState(false);const [edit,setEdit]=useState<Record<string,{term?:string;translation?:string}>>({});const [msg,setMsg]=useState('');const [busy,setBusy]=useState('');
 async function save(v:Phrase,keep:boolean){const e=edit[v.id]||{},term=(keep?v.term:e.term??v.term).trim(),translation=(keep?v.translation:e.translation??v.translation).trim();if(!term)return;
  setBusy(v.id);setMsg('');const changed=term!==v.term.trim(),tr=translation!==(v.translation||'').trim();
  // the old meaning, word class and grammar belong to the old sentence: cleared when the word changes
  const p:Record<string,unknown>={source:'teacher',updated_at:new Date().toISOString(),...(changed?{term,kind:vocabUnit(term,{lang:v.lang})==='word'?'word':'expression',pos:null,...('grammar' in v?{grammar:null}:{})}:{}),...(changed||tr?{translation:tr?translation:'',...('gloss' in v?{gloss:{}}:{})}:{})};
  const r=await supabase()!.from('vocab_items').update(p).eq('id',v.id);setBusy('');
  if(r.error){setMsg(r.error.code==='23505'?tt('"{0}" staat al in de lijst. Je kunt deze zin verwijderen.',term):r.error.message);return}onSaved()}
 async function del(v:Phrase){if(!confirm(tt("\"{0}\" verwijderen?",v.term)))return;const r=await supabase()!.from('vocab_items').delete().eq('id',v.id);if(r.error)setMsg(r.error.message);else onSaved()}
 return <section className="vocab-suggest vocab-phrases">
  <div className="row between wrap"><h4><ListChecks size={15} aria-hidden/> {tt('Zinnen om na te kijken')} <span className="tag">{rows.length}</span></h4><button type="button" className="button small secondary" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?tt('Sluiten'):tt('Nakijken')}</button></div>
  <p className="muted small-print">{tt('Dit zijn zinnen of losse stukken zin, geen woorden of vaste uitdrukkingen. Ze doen niet mee in spellen en oefeningen tot je ze hebt nagekeken.')}{rows.some(v=>v.foreign)&&' '+tt('Woorden uit een andere taal staan er ook bij. Maak er een woord in de lestaal van of verwijder ze.')}</p>
  {msg&&<p className="notice" role="status">{msg}</p>}
  {open&&<ul className="phrase-list">{rows.map(v=>{const e=edit[v.id]||{},core=coreOf(v.term,v.lang),term=e.term??v.term,up=(p:{term?:string;translation?:string})=>setEdit(x=>({...x,[v.id]:{...x[v.id],...p}})),dirty=term.trim()!==v.term.trim()||(e.translation??v.translation)!==v.translation;return <li key={v.id}>
   <div className="phrase-fields"><input className="field" value={term} aria-label={tt('Woord of uitdrukking')} onChange={x=>up({term:x.target.value})}/><input className="field" value={e.translation??v.translation} aria-label={tt('Betekenis')} placeholder={tt('Betekenis')} onChange={x=>up({translation:x.target.value})}/></div>
   <div className="row wrap">{v.foreign&&<span className="tag">{tt('Andere taal')}</span>}{!v.foreign&&core&&term===v.term&&<button type="button" className="button small secondary" onClick={()=>up({term:core,translation:''})}>{tt('Maak er "{0}" van',core)}</button>}
    {dirty?<button type="button" className="button small" disabled={busy===v.id||!term.trim()} onClick={()=>void save(v,false)}><Check size={13}/> {tt('Opslaan')}</button>:<button type="button" className="button small secondary" disabled={busy===v.id} onClick={()=>void save(v,true)}>{tt('Zo houden')}</button>}
    <button type="button" className="iconbtn danger" title={tt('Verwijderen')} aria-label={tt('Verwijderen')} onClick={()=>void del(v)}><Trash2 size={14}/></button></div></li>})}</ul>}
 </section>
}
export function VocabManager({studentId,viewer,lang}:{studentId:string;viewer:'teacher'|'student';lang:string}){
 const [todo,setTodo]=useState(false);const before=useRef('');
 const [items,setItems]=useState<VocabItem[]|null>(null);const [err,setErr]=useState('');const [q,setQ]=useState('');const [filter,setFilter]=useState<'all'|VocabItem['status']>('all');
 const [term,setTerm]=useState('');const [tr,setTr]=useState('');const [ex,setEx]=useState('');
 const [fx,setFx]=useState<VocabFilter>({lang:'all',pos:'all',level:'all',lesson:'all'});
 const [links,setLinks]=useState<Map<string,string[]>>(new Map());
 const load=useCallback(async()=>{const db=supabase()!;const r=await loadVocab(db,studentId);if(r.error)setErr(/vocab_items/.test(r.error)?tt("Database-update v28 ontbreekt: voer supabase/v28.sql uit."):r.error);setItems(r.items)
  // v46: every lesson a word appeared in (v47 table; without it: the word's own lesson date)
  const l=await db.from('vocab_lessons').select('vocab_id,lesson_date').eq('student_id',studentId);const m=new Map<string,string[]>();if(!l.error)for(const x of (l.data||[]) as {vocab_id:string;lesson_date:string}[])m.set(x.vocab_id,[...(m.get(x.vocab_id)||[]),x.lesson_date]);setLinks(m)},[studentId]);
 useEffect(()=>{void load()},[load]);
 // v175: the learner looks at the list: the notification about these words is read (words that come later stay news)
 useSeen(viewer==='student'&&items?.length&&!err?{student:studentId,kinds:['words_added'],ref:studentId,until:items[0].created_at}:null);useArrived(viewer==='student'&&!!items&&!err);
 // v65: Dutch verbs imported earlier get their forms (past tense, participle, H/Z) once — only the missing ones, in
 // batches of 40, in the background; nothing is overwritten (no-op for other languages)
 const [filling,setFilling]=useState('');
 useEffect(()=>{if(viewer!=='teacher'||!items)return;const k='teachy-verbfill-'+studentId;try{if(sessionStorage.getItem(k))return}catch{}
  const need=items.some(i=>{const g=(i as {grammar?:Gram|null}).grammar;return g?(g.pos==='verb'&&(!g.aux||!g.past_pl)&&!(g as {checked?:boolean}).checked):(vocabUnit(i.term,{lang:'nl',pos:i.pos})==='word'||/^(ww|v\.|verb)/i.test(i.pos||''))});if(!need)return;
  try{sessionStorage.setItem(k,'1')}catch{}
  void(async()=>{let rounds=0,upd=0;try{while(rounds++<6){setFilling(tt('Woordvormen aanvullen…'));const r=await authedPost<{updated:number;remaining:number}>(supabase()!,'/api/vocab/detect',{studentId,action:'fill'});upd+=r.updated||0;if(!r.remaining)break}}catch{/* next visit */}
   setFilling(upd?tt('Vormen van {0} woorden aangevuld',upd):'');if(upd)await load()})()},[items,viewer,studentId,load]);
 const [panel,setPanel]=useState<''|'add'|'filter'|'setup'>('');const [openWord,setOpenWord]=useState('');
 const canEdit=(v:VocabItem)=>viewer==='teacher'||v.source==='student';
 const [unit,setUnit]=useState<'all'|'word'|'expression'>('all');const [note,setNote]=useState('');
 const refill=()=>{try{sessionStorage.removeItem('teachy-verbfill-'+studentId)}catch{}}; // v148: a new or changed word gets its forms too
 async function add(){if(!term.trim())return;setNote('');refill();const r=await addVocab(supabase()!,studentId,[{term,translation:tr,example:ex}],viewer==='teacher'?'teacher':'student');if(!r.added)setErr(tt("Dit woord staat al in de lijst."));else{setErr('');if(vocabUnit(term)==='phrase')setNote(tt('"{0}" is toegevoegd. Het lijkt een zin: een los woord of een vaste uitdrukking is makkelijker te oefenen.',term.trim()));setTerm('');setTr('');setEx('')}await load()}
 async function patch(v:VocabItem,p:Partial<VocabItem>){setItems(x=>x?.map(i=>i.id===v.id?{...i,...p}:i)||null);const r=await supabase()!.from('vocab_items').update({...p,updated_at:new Date().toISOString()}).eq('id',v.id);if(r.error)setErr(r.error.message)}
 // v148: another word → the old forms and word class no longer fit
 const rename=(v:VocabItem,term:string)=>{if(!term.trim()||term===before.current)return term.trim()?undefined:void load();const other=viewer==='teacher'&&otherWord(term,before.current);if(other)refill();void patch(v,{term:term.trim(),...(other?{pos:null,...('grammar' in v?{grammar:null}:{}),...('gloss' in v?{gloss:{}}:{})}:{})} as Partial<VocabItem>)};
 // v194: "Ken ik" in the word list counts like the button on a flashcard (twice = a month of rest)
 const [pressed,setPressed]=useState<Set<string>>(new Set());
 async function know(v:VocabItem){setPressed(x=>new Set(x).add(v.id));await logPractice(supabase()!,studentId,{source:'flashcards',result:'self_known',item_kind:'word',vocab_id:v.id,qtype:'list',direction:'passive',prompt:v.term,correct:v.translation},true);await load()}
 async function del(v:VocabItem){if(!confirm(viewer==='teacher'?tt('"{0}" verwijderen? Het wordt niet opnieuw voorgesteld.',v.term):tt("\"{0}\" verwijderen?", v.term)))return;await supabase()!.from('vocab_items').delete().eq('id',v.id);await load()}
 if(!items)return <div className="loader small"/>;
 // v113: words, fixed expressions and (apart) sentences that still have to be checked
 const all=items.map(i=>({...i,...vocabGroup(i)})),phrases=all.filter(i=>i.review),listed=all.filter(i=>!i.review); // v226: the learner does not see them either: sentences and words of another language wait for the teacher
 const counts={new:listed.filter(i=>i.status==='new').length,practicing:listed.filter(i=>i.status==='practicing').length,mastered:listed.filter(i=>i.status==='mastered').length};
 // v44: filters on the ONE central word list (same rows as the word list of a lesson; one row per word)
 const rows=listed.map(i=>({...i,lesson_dates:links.get(i.id)||(i.lesson_date?[i.lesson_date]:[])}));
 const facets=vocabFacets(rows);
 // v148: own words of the student and level words wait for the teacher (null = not approved; undefined = v148.sql not run)
 const waits=(v:VocabItem)=>viewer==='teacher'&&v.approved_at===null,nTodo=rows.filter(waits).length;
 const teacher=viewer==='teacher',nFx=[unit!=='all',filter!=='all',fx.lang!=='all',fx.pos!=='all',fx.level!=='all',fx.lesson!=='all'].filter(Boolean).length,flip=(p:typeof panel)=>setPanel(x=>x===p?'':p);
 const shown=filterVocab(rows,{...fx,status:filter,q}).filter(i=>!todo||!nTodo||waits(i)).filter(i=>unit==='all'||(!i.review&&(i.unit==='word')===(unit==='word')));
 const nUnit=(u:'word'|'expression')=>rows.filter(i=>!i.review&&(i.unit==='word')===(u==='word')).length;
 return <div>
  {err&&<div className="notice">{err}</div>}
  {filling&&<p className="muted small" role="status">{filling}</p>}
  {/* v230 (owner: far too much at once): the list first; adding, filters and settings each behind one button */}
  {teacher&&<div className="vt"><h3><Languages size={17} aria-hidden/> {tt('Woorden')} <span className="pl-n">{listed.length}</span></h3>
   <button type="button" className="button small" aria-expanded={panel==='add'} onClick={()=>flip('add')}><Plus size={15}/> {tt('Woord toevoegen')}</button>
   <button type="button" className="button small secondary" aria-expanded={panel==='filter'} onClick={()=>flip('filter')}><SlidersHorizontal size={15}/> {tt('Filters')}{nFx>0&&<span className="pl-n">{nFx}</span>}</button>
   <button type="button" className="button small secondary" aria-expanded={panel==='setup'} aria-label={tt('Instellingen')} title={tt('Instellingen')} onClick={()=>flip('setup')}><Settings2 size={16}/></button></div>}
  {teacher&&<Suggestions quiet={panel!=='setup'} studentId={studentId} lang={lang} onAdded={()=>{refill();void load()}}/>}
  {viewer==='teacher'&&phrases.length>0&&<PhraseReview rows={phrases as Phrase[]} onSaved={()=>void load()}/>}
  {(!teacher||panel==='filter')&&<div className={teacher?'vt-panel':undefined}>
  <div className="chipbar" role="group" aria-label={tt('Woorden of uitdrukkingen')}>{([['all',tt('Alles ({0})',rows.length)],['word',tt('Woorden ({0})',nUnit('word'))],['expression',tt('Uitdrukkingen ({0})',nUnit('expression'))]] as const).map(([k,l])=><button key={k} type="button" aria-pressed={unit===k} onClick={()=>setUnit(k)}>{l}</button>)}</div>
  <div className="chipbar"><button aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>{tt("Alle ({0})", listed.length)}</button>{(['new','practicing','mastered'] as const).map(s=><button key={s} aria-pressed={filter===s} onClick={()=>setFilter(s)}>{VOCAB_STATUS_LABEL[s]} ({counts[s]})</button>)}</div>
  <div className="vocab-filters" role="group" aria-label={tt("Filters")}>
   {facets.langs.length>1&&<Select size="sm" label={tt("Lestaal")} value={fx.lang} onChange={v=>setFx({...fx,lang:v})} options={[{value:'all',label:tt("Alle talen")},...facets.langs.map(l=>({value:l,label:l.toUpperCase()}))]}/>}
   <Select size="sm" label={tt("Woordsoort")} value={fx.pos} onChange={v=>setFx({...fx,pos:v})} options={[{value:'all',label:tt("Alle woordsoorten")},...facets.pos.map(p=>({value:p,label:tt(POS_GROUP_TITLE[p])}))]}/>
   {facets.levels.length>0&&<Select size="sm" label={tt("Niveau")} value={fx.level} onChange={v=>setFx({...fx,level:v})} options={[{value:'all',label:tt("Alle niveaus")},...facets.levels.map(l=>({value:l,label:l}))]}/>}
   {facets.lessons.length>0&&<Select size="sm" label={tt("Les")} value={fx.lesson} onChange={v=>setFx({...fx,lesson:v})} options={[{value:'all',label:tt("Alle lessen")},...facets.lessons.map(d=>({value:d,label:niceDate(d)}))]}/>}
   {(fx.lang!=='all'||fx.pos!=='all'||fx.level!=='all'||fx.lesson!=='all')&&<button type="button" className="linklike" onClick={()=>setFx({lang:'all',pos:'all',level:'all',lesson:'all'})}>{tt("Filters wissen")}</button>}
   <span className="muted small-print">{tt("{0} van {1} woorden",shown.length,listed.length)}</span>
  </div>
  </div>}
  {teacher&&nTodo>0&&<div className="chipbar"><button aria-pressed={todo} onClick={()=>setTodo(!todo)}>{tt('Nog goedkeuren ({0})',nTodo)}</button></div>}
  {(!teacher||panel==='add')&&<form className="row vocab-add" onSubmit={e=>{e.preventDefault();void add()}}><input className="field" placeholder={tt("Woord of uitdrukking")} value={term} onChange={e=>setTerm(e.target.value)}/><input className="field" placeholder={tt("Betekenis")} value={tr} onChange={e=>setTr(e.target.value)}/><input className="field grow" placeholder={tt("Voorbeeldzin (optioneel)")} value={ex} onChange={e=>setEx(e.target.value)}/><button className="button small" type="submit"><Plus size={15}/> {tt("Toevoegen")}</button></form>}
  {note&&<p className="muted small" role="status">{note}</p>}
  <label className="searchbox"><Search size={16}/><input placeholder={tt("Zoeken…")} value={q} onChange={e=>setQ(e.target.value)}/></label>
  {!shown.length?<p className="muted">{tt("Nog geen woorden. Woorden uit de live les, goedgekeurde AI-analyses en woorden die je hier toevoegt, komen in deze lijst.")}</p>:
  <table className={teacher?'vocab vt-table':'vocab'}><thead><tr><th>{tt("Woord")}</th><th>{tt("Betekenis")}</th><th>{tt("Voorbeeld")}</th><th>{tt("Status")}</th><th>{tt("Les")}</th><th>{tt("Bron")}</th><th/></tr></thead>{/* v46: grouped per word class */}{POS_GROUP_ORDER.map(k=>[k,shown.filter(v=>v.group===k)] as const).filter(([,g])=>g.length).map(([k,g])=><tbody key={k}><tr className="pos-group"><th colSpan={7}>{ICON[k]} {tt(POS_GROUP_TITLE[k])} <small className="muted">{g.length}</small></th></tr>{g.map(v=><tr key={v.id} className={openWord===v.id?'open':undefined}>
   <td>{canEdit(v)?<input className="cell" value={v.term} onChange={e=>setItems(x=>x?.map(i=>i.id===v.id?{...i,term:e.target.value}:i)||null)} onFocus={e=>{before.current=e.target.value}} onBlur={e=>rename(v,e.target.value)}/>:<b>{v.term}</b>}<GrammarInfo g={(v as {grammar?:Gram|null}).grammar}/>{viewer==='teacher'&&'grammar' in v&&<WordForms term={v.term} grammar={v.grammar as never} pos={v.pos} lang={(v.lang||lang).slice(0,2)} onSave={x=>patch(v,x as Partial<VocabItem>)}/>}{waits(v)&&<div><button type="button" className="button small" onClick={()=>void patch(v,{approved_at:new Date().toISOString()})}><Check size={13}/> {tt('Goedkeuren')}</button></div>}</td>
   <td>{isNlVerb(v as {grammar?:unknown})?<details className="tr-hidden"><summary className="muted small">{tt('vertaling')}</summary>{canEdit(v)?<input className="cell" value={v.translation} onChange={e=>setItems(x=>x?.map(i=>i.id===v.id?{...i,translation:e.target.value}:i)||null)} onBlur={e=>void patch(v,{translation:e.target.value})}/>:v.translation}</details>:canEdit(v)?<input className="cell" value={v.translation} onChange={e=>setItems(x=>x?.map(i=>i.id===v.id?{...i,translation:e.target.value}:i)||null)} onBlur={e=>void patch(v,{translation:e.target.value})}/>:v.translation}</td>
   <td className="muted">{canEdit(v)?<input className="cell" placeholder={teacher?tt("Voorbeeldzin (optioneel)"):undefined} value={v.example} onChange={e=>setItems(x=>x?.map(i=>i.id===v.id?{...i,example:e.target.value}:i)||null)} onBlur={e=>void patch(v,{example:e.target.value})}/>:v.example}</td>
   <td>{viewer==='teacher'?<Sel className="cell" value={v.status} onChange={e=>void patch(v,{status:e.target.value as VocabItem['status']})}>{(['new','practicing','mastered'] as const).map(s=><option key={s} value={s}>{VOCAB_STATUS_LABEL[s]}</option>)}</Sel>:<span className={'vstat vs-'+v.status}>{VOCAB_STATUS_LABEL[v.status]}</span>}<small className="muted block">{v.correct_count}✓ {v.wrong_count}✗</small>{viewer==='student'&&(resting(v)?<small className="muted block">{tt('Terug op {0}',niceDate(v.due_at.slice(0,10)))}</small>:pressed.has(v.id)?<small className="muted block">{tt('Nog één keer “Ken ik” op een later moment')}</small>:<button type="button" className="button small secondary" onClick={()=>void know(v)}><Check size={13}/> {tt('Ken ik')}</button>)}</td>
   <td className="muted small-print">{v.lesson_date?niceDate(v.lesson_date):niceDate(v.created_at)}{v.lesson_dates.length>1&&<small className="block">{tt('in {0} lessen',v.lesson_dates.length)}</small>}{v.pos?<small className="block">{(posIcon(v.pos)+' '+v.pos).trim()}</small>:null}</td>
   <td><span className="tag">{v.source==='lesson'?tt("les"):v.source==='ai'?tt("lesverslag"):v.source==='canvas'?tt("canvas"):v.source==='level'?tt("nieuw van het niveau"):v.source==='student'?tt("zelf"):tt("docent")}</span>{v.difficult&&<span className="tag uncertain">{tt('moeilijk')}</span>}{viewer==='teacher'&&v.approved_at&&<small className="block muted"><Check size={11} aria-hidden/> {tt('goedgekeurd')}</small>}{viewer==='teacher'&&<button className="iconbtn" title={v.difficult?tt('Niet meer als moeilijk markeren'):tt('Markeren als moeilijk')} onClick={()=>void patch(v,{difficult:!v.difficult})}><Flag size={13}/></button>}</td>
   <td>{teacher&&<button type="button" className="iconbtn vt-open" aria-expanded={openWord===v.id} aria-label={tt('Meer over {0}',v.term)} onClick={()=>setOpenWord(openWord===v.id?'':v.id)}><ChevronDown size={17}/></button>}{canEdit(v)&&<button className="iconbtn danger" title={tt("Verwijderen")} aria-label={tt("Verwijderen")} onClick={()=>void del(v)}><Trash2 size={14}/></button>}</td></tr>)}</tbody>)}</table>}
 </div>
}

/* ========================= Games ========================= */
/* v54: one set of question builders (lib/practice.ts) per learning language and CEFR level. Own words first; the
   built-in word bank and grammar only when needed, and then marked as such. Results per student (= per language
   relation), per game, with language and level in the details. Nothing can start with an empty or broken question. */
type GameKind='flashcards'|'quiz'|'typing'|'match'|'sentence'|'conjugate'|'errors';
const WHOLE=20;
const GAME_KINDS:GameKind[]=['flashcards','quiz','typing','match','sentence','conjugate','errors'];
export type Ctx={studentId:string|null;lang:string;level:Lvl;/* v67: explanation language of the feedback */ex:string;/* v170: who started it: the daily route or (default) the student */by?:'daily'|'student';/* v76: daily route — called once per answered item (v106: flashcards once per card that leaves the round, with its key) */onStep?:(ok:boolean,key?:string)=>void;/* v223: daily route — the answer, to look at once more (now = no feedback in between) */onSeen?:(a:Seen,now?:boolean)=>void};
/** v252: details.words = what was on the cards, so the teacher can see it (also words of the bank, which are not logged one by one). */
async function saveGameSession(ctx:Ctx,kind:string,score:number,total:number,started:number,details:Record<string,unknown>,assignmentId?:string|null){
 if(!ctx.studentId)return; // self-study without a teacher: nothing to store results with (no student record)
 const db=supabase()!;const {data:{user}}=await db.auth.getUser();if(!user)return;
 await db.from('practice_sessions').insert({student_id:ctx.studentId,user_id:user.id,kind,score,total,duration_seconds:Math.round((Date.now()-started)/1000),details:{...details,lang:ctx.lang,level:ctx.level,by:ctx.by||'student',day:new Date().toLocaleDateString('en-CA')},assignment_id:assignmentId||null});
}
type Info=Omit<Attempt,'source'|'result'>&{source:Attempt['source'];result?:Attempt['result']};
/** v106: ONE call per answer — practice log + the shared spaced repetition (own word → word bank, passive or active;
 *  grammar / own mistake → practice_items). Bank words are not in the student's list: nothing to remember. */
function recordItem(ctx:Ctx,x:{vocabId?:string;itemKey?:string;label?:string;key?:string},ok:boolean,a:Info,o:{step?:boolean;srs?:boolean|null;notes?:Note[]}={}){
 const card=a.source==='flashcards';ctx.onSeen?.({prompt:a.prompt||'',given:a.answer,right:a.correct||'',ok,card,notes:o.notes,explain:a.explanation,ex:ctx.ex,lang:ctx.lang,say:card?a.direction==='passive'?a.prompt:a.correct:a.direction==='passive'?undefined:a.correct},card||a.source==='match');
 if(o.step!==false)ctx.onStep?.(ok,x.key);
 if(!ctx.studentId)return;
 const item=x.itemKey&&/^(gr|err):/.test(x.itemKey)?x.itemKey.slice(0,200):null;
 if(!x.vocabId&&!item)return;
 void logPractice(supabase()!,ctx.studentId,{...a,result:a.result||(ok?'correct':'wrong'),vocab_id:x.vocabId||null,ref:x.vocabId?null:item,item_kind:x.vocabId?'word':item!.startsWith('err:')?'mistake':'grammar',topic:x.label||a.topic||null},o.srs===undefined?ok:o.srs);
}
const BankTag=({on}:{on:boolean})=>on?<span className="tag pr-bank" title={tt('Niet uit je eigen woordenlijst')}>{tt('uit de oefenbank')}</span>:null;

/** v76: the ONE source of all game decks (own words first, learning-line grammar, own kept mistakes) — used by the game
 *  grid, the daily route and the mixed practice, so there is never a second version of a game. */
export function useGameSets(studentId:string|null,lang:string,level:Lvl,seed:number,exIn?:string){
 const [exDef]=useExplainLang(lang,studentId||undefined);const ex=exIn||exDef; // v95: translation language of word meanings
 const [focusKeys,setFocusKeys]=useState<string[]>([]);
 const [own,setOwn]=useState<OwnWord[]|null>(null);const [bank,setBank]=useState<BankItem[]>([]);const [errs,setErrs]=useState<{key:string;original:string;corrected:string;why?:string;later?:boolean;streak?:number;said?:string;topic?:TopicCode}[]>([]);
 const [sessions,setSessions]=useState<SessionRow[]>([]);const [due,setDue]=useState(0);const [failed,setFailed]=useState(false); // v232: a load that breaks off says so, instead of waiting for ever
 const load=useCallback(async()=>{setFailed(false);try{const db=supabase()!;
  // v218: a language without a built-in word list (English, …) plays with the checked words and sentences of its daily exercises
  const [g,{withSentence}]=await Promise.all([lang==='nl'?null:import('../lib/wordex/gameBank'),import('../lib/wordex/example')]);if(g)addGrammar(lang,g.gameGrammar(lang)); // v253: Portuguese too
  setBank(hasBank(lang)?bankIn(lang,await loadBank(lang),ex,level):g!.gameWords(lang,ex))
  if(!studentId){setOwn([]);setErrs([]);setSessions([]);return}
  // v232: everything at the same time, not one after the other
  const [r,gl0,s,ps,fk]=await Promise.all([loadVocab(db,studentId),loadGlosses(db,studentId,ex),db.rpc('student_lesson_summaries',{sid:studentId}),db.from('practice_items').select('item_key,streak,due_at').eq('student_id',studentId).like('item_key','err:%').limit(3000),focusKeysOf(db,studentId)]);
  if(r.error)throw new Error(r.error); // no connection: not a day without words
  r.items=practisable(r.items,lang); /* v113: words and expressions only */setDue(r.items.filter(i=>i.translation&&new Date(i.due_at).getTime()<=Date.now()).length);
  const gl=ownGlosses(gl0,r.items,lang);const shown=withMeaning(r.items.filter(i=>i.translation||gl.glosses[i.id]),gl,level); // v95: A1 translation, from A2 meaning + translation as help
  // own mistakes: only those the teacher approved (never "for later" material), each unique mistake once
  const st=new Map(((ps.data||[]) as {item_key:string;streak:number;due_at:string}[]).map(x=>[x.item_key,x])); // v194: known twice = rests a month
  setErrs(ownMistakes((s.data||[]) as {id:string;final:unknown}[],lang)
   .filter(e=>!mistakeRests(st.get(e.key))).map(e=>({...e,streak:st.get(e.key)?.streak,later:(st.get(e.key)?.streak||0)>0&&new Date(st.get(e.key)!.due_at).getTime()>Date.now()})));
  setFocusKeys(fk.focus); // v68: learning-line topics in development / recent lesson topics first
  // v209: the words last: the sets are made (and today's route is planned) as soon as they are there, so the mistakes must be known by then
  setOwn(withSentence(practiceOrder(shown),lang)/* v259: only sentences made for the word */.map(i=>({...i,grammar:(i as {grammar?:unknown}).grammar as never}))); // v106: + spaced-repetition fields for the shared word selector
  const p=await db.from('practice_sessions').select('kind,score,total,created_at,details').eq('student_id',studentId).in('kind',GAME_KINDS).order('created_at',{ascending:false}).limit(300);
  setSessions(p.error?[]:(p.data||[]) as SessionRow[])}catch(e){console.warn('game sets',e);setFailed(true)}},[studentId,lang,ex,level]);
 useEffect(()=>{setOwn(null);void load()},[load]);
 // all sets for the chosen language and level; a new seed per round = different questions each time
 const sets=useMemo(()=>{if(!own)return null;const n=DECK[level];
  // v106: the matching game avoids the words of the flashcards/translation deck when the word bank is big enough
  const words=wordDeck(own,bank,level,n,seed),pairsRaw=wordDeck(own,bank,level,MATCH[level]*2,seed+1,own.length>=n+MATCH[level]*2?{exclude:new Set(words.cards.map(c=>c.vocabId||''))}:{});
  // v67: match = unique, unambiguous pairs of one coherent group; quiz = vocabulary + grammar of the level (~40%)
  const pairs={...pairsRaw,cards:matchDeck(pairsRaw.cards,MATCH[level],seed+1)};
  return {words,pairs,quizPool:[...own.map(w=>({key:'v:'+w.id,term:w.term,meaning:w.translation,pos:w.pos||undefined,source:'own' as const})),...wordDeck([],bank,level,60,seed+2).cards],gquiz:grammarQuiz(lang,level,Math.round(n*0.4),seed,focusKeys),
   sentence:sentenceSet(own.filter(w=>!resting(w)),lang,level,10,seed),conjugate:(()=>{const mine=ownConjugations(own as Parameters<typeof ownConjugations>[0],lang,level,4,seed);return [...mine,...conjugationSet(lang,level,10-mine.length,seed)]})(),errors:withRule(correctionSet(errs,lang,level,8,seed),new Map(errs.map(e=>[e.key,e.topic])),lang,level,seed)/* v237: + a good sentence about the same rule */}},[own,bank,errs,lang,level,seed,focusKeys]);
 return {sets,own,errs,sessions,due,load,failed};
}
export type GameSets=NonNullable<ReturnType<typeof useGameSets>['sets']>;

export function VocabGames({studentId,lang,level,start}:{studentId:string|null;lang:string;level:Lvl;start?:string|null}){
 const [ex,setEx]=useExplainLang(lang);
 const ctx:Ctx={studentId,lang,level,ex};
 const [game,setGame]=useState<GameKind|null>(null);const [whole,setWhole]=useState<number|null>(null);const [page,setPage]=useState(0);const [seed,setSeed]=useState(()=>Date.now()%2147483647);const [result,setResult]=useState('');
 const {sets,own,errs,sessions,due,load,failed}=useGameSets(studentId,lang,level,seed,ex);
 const autoStarted=useRef(false);
 // v76: a recommendation can open any game directly (?spel=flashcards|quiz|typing|match|sentence|conjugate|errors)
 useEffect(()=>{if(start&&(GAME_KINDS as string[]).includes(start)&&sets&&sets.words.cards.length>=2&&!autoStarted.current){autoStarted.current=true;setGame(start as GameKind)}},[start,sets]);
 if(!sets)return failed?<Waiting failed/>:<div className="loader small"/>;
 const prog=progressOf(sessions,lang) as Record<string,{sessions:number;answered:number;correct:number;last:string;pct:number|null;often:string[]}>;
 const done=(label:string)=>{setResult(label);setGame(null);if(whole!==null){setPage(p=>(p+1)*WHOLE<(own?.length||0)?p+1:0);setWhole(null)}setSeed(x=>(x*48271+11)%2147483647);void load()};
 const W=sets.words.cards;
 if(game==='flashcards')return <Flashcards deck={W} ctx={ctx} onDone={done}/>;
 // v106: manual practice of the whole word bank (mastered words included), 20 cards at a time, least recently seen first
 if(whole!==null)return <Flashcards key={'w'+whole} deck={wordDeck(own||[],[],level,WHOLE,seed,{whole}).cards} ctx={ctx} onDone={done}/>;
 if(game==='quiz')return <Quiz deck={W.slice(0,Math.max(4,W.length-sets.gquiz.length))} pool={sets.quizPool} extra={sets.gquiz} ctx={ctx} onDone={done}/>;
 if(game==='typing')return <Typing deck={W} ctx={ctx} onDone={done}/>;
 if(game==='match')return <Match deck={sets.pairs.cards} ctx={ctx} onDone={done}/>;
 if(game==='sentence')return <TypeGame title={tt("Zinnen aanvullen")} intro={tt("Vul het ontbrekende woord in. De hint helpt je op weg.")} kind="sentence" items={sets.sentence} ctx={ctx} onDone={done}/>;
 if(game==='conjugate')return <TypeGame title={tt("Werkwoorden vervoegen")} intro={tt("Schrijf de juiste vorm van het werkwoord. Je ziet het hele werkwoord, de tijd en de persoon.")} kind="conjugate" items={sets.conjugate} ctx={ctx} onDone={done} conj/>;
 if(game==='errors')return <TypeGame title={tt("Fouten verbeteren")} intro={tt("Schrijf het opnieuw, zonder fout.")} kind="errors" items={sets.errors} ctx={ctx} onDone={done} long/>;
 const fromBank=sets.words.fromBank;
 // v199: the bar shows how much went well; a game that was never played says so
 const info=(k:GameKind)=>{const p=prog[k];return p?<span className="gt-stat">{p.pct!==null&&<i className="gt-bar" aria-hidden><i style={{width:p.pct+'%'}}/></i>}<small className="pr-stat">{p.pct!==null?tt('{0}% goed',p.pct)+' · ':''}{tt('{0}× geoefend',p.sessions)}{p.last?' · '+new Date(p.last).toLocaleDateString(locale(),{day:'numeric',month:'short'}):''}</small></span>:<span className="gt-stat"><small className="gt-new">{tt('Nog niet geoefend')}</small></span>};
 const often=[...new Set(Object.values(prog).flatMap(p=>p.often))].slice(0,8);
 // v212 (owner): only the games that can be played now; one line names what comes later
 const tile=(k:GameKind,icon:React.ReactNode,title:string,sub:string)=><button key={k} className={'game-tile gt-'+k} onClick={()=>setGame(k)}><span className="gt-ic" aria-hidden>{icon}</span><b>{title}</b><small>{sub}</small>{info(k)}</button>;
 const has:Record<GameKind,boolean>={flashcards:W.length>=2,quiz:W.length>=4,typing:W.length>=2,match:sets.pairs.cards.length>=3,sentence:sets.sentence.length>0,conjugate:sets.conjugate.length>0,errors:sets.errors.length>0};
 const later=([['flashcards','Flashcards'],['quiz','Meerkeuzequiz'],['typing','Vertaalspel'],['match','Woorden koppelen'],...(hasGrammar(lang)?[]:[['sentence','Zinnen aanvullen']])] as [GameKind,string][]).filter(([k])=>!has[k]).map(([,l])=>tt(l));
 const wordsNow=has.flashcards||has.quiz||has.typing||has.match||!!studentId&&own!.length>0;
 return <div>
  {result&&<div className="game-result"><Trophy size={18}/> {result}</div>}
  <div className="oef-line">{studentId&&own!.length>0&&<p className="muted">{tt("{0} woorden staan klaar om te herhalen.", due)} <InfoTip text={tt("Twee keer “Ken ik” (of goed) en een woord rust een maand. Fout? Dan komt het snel terug.")}/></p>}<ExplainLangSelect value={ex} onChange={setEx}/></div>
  {fromBank>0&&<p className="muted small pr-note"><Sparkles size={14}/> {own!.length?tt('Je woordenlijst heeft op dit niveau te weinig woorden; {0} woorden komen uit de oefenbank.',fromBank):tt('Nog geen eigen woorden: je oefent met woorden uit de oefenbank.')}</p>}
  {!studentId&&<p className="muted small pr-note">{tt('Zelfstudie: je oefent met de oefenbank. Resultaten worden bewaard zodra je een docent hebt voor deze taal.')}</p>}
  {wordsNow&&<><h3 className="gt-h">{tt('Woorden')}</h3>
  <div className="game-grid">
   {has.flashcards&&tile('flashcards',<Layers size={24}/>,tt("Flashcards"),tt("Omdraaien en zelf beoordelen"))}
   {studentId&&own!.length>0&&<button key="whole" className="game-tile whole" onClick={()=>setWhole(page)}><span className="gt-ic" aria-hidden><BookOpen size={24}/></span><b>{tt("Hele woordenbank")}</b><small>{tt("Alle woorden, ook beheerste: {0}–{1} van {2}",page*WHOLE+1,Math.min(own!.length,(page+1)*WHOLE),own!.length)}</small></button>}
   {has.quiz&&tile('quiz',<ListChecks size={24}/>,tt("Meerkeuzequiz"),levelNum(level)>=4?tt("Betekenis, uitdrukkingen en register"):tt("Kies de juiste vertaling"))}
   {has.typing&&tile('typing',<Keyboard size={24}/>,tt("Vertaalspel"),tt("Schrijf het woord bij de betekenis"))}
   {has.match&&tile('match',<Puzzle size={24}/>,tt("Woorden koppelen"),tt("Verbind woord en betekenis"))}
  </div></>}
  {(has.sentence||has.conjugate||has.errors)&&<><h3 className="gt-h">{tt('Zinnen en grammatica')}</h3>
  <div className="game-grid">
   {has.sentence&&tile('sentence',<PenLine size={24}/>,tt("Zinnen aanvullen"),tt("Vul het ontbrekende woord in"))}
   {has.conjugate&&tile('conjugate',<Repeat size={24}/>,tt("Werkwoorden vervoegen"),levelNum(level)<=1?tt("Tegenwoordige tijd"):levelNum(level)===2?tt("Tegenwoordige en verleden tijden"):tt("Alle tijden, in zinnen"))}
   {has.errors&&tile('errors',<Wrench size={24}/>,tt("Fouten verbeteren"),errs.length?tt("Je eigen fouten uit goedgekeurde lesanalyses"):tt("Veelgemaakte fouten op jouw niveau"))}
  </div></>}
  {later.length>0&&<p className="gt-later"><Sparkles size={15} aria-hidden/> <span>{tt('Met meer woorden uit je lessen komt hier ook bij: {0}.',later.join(', '))}</span></p>}
  {often.length>0&&<div className="pr-often"><h4>{tt('Vaak fout')}</h4><ul className="chips">{often.map(w=><li key={w}>{w}</li>)}</ul></div>}
 </div>
}

/** v177: practise only the words of one lesson. The same games, results and spaced repetition as everywhere else. */
export function LessonWordGames({studentId,lang,level,ids}:{studentId:string;lang:string;level:Lvl;ids:string[]}){
 const [ex]=useExplainLang(lang);const [seed]=useState(()=>Date.now()%2147483647);const {sets,own,failed}=useGameSets(studentId,lang,level,seed,ex);
 const [game,setGame]=useState<'flashcards'|'quiz'|'typing'|null>(null);const [result,setResult]=useState('');
 // a round keeps its cards: loading the words again must not change the question on the screen
 const deck=useMemo(()=>{const mine=new Set(ids);return wordDeck((own||[]).filter(w=>mine.has(w.id)),[],level,ids.length||1,seed,{whole:0}).cards},[own,ids.join(',')]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!sets)return failed?<Waiting failed/>:<div className="loader small"/>;
 const ctx:Ctx={studentId,lang,level,ex},done=(s:string)=>{setResult(s);setGame(null)};
 if(game==='flashcards')return <Flashcards deck={deck} ctx={ctx} onDone={done}/>;
 if(game==='quiz')return <Quiz deck={deck} pool={sets.quizPool} extra={NO_GRAMMAR} ctx={ctx} onDone={done}/>;
 if(game==='typing')return <Typing deck={deck} ctx={ctx} onDone={done}/>;
 if(deck.length<2)return <p className="muted">{tt('Van deze les zijn er te weinig woorden met een vertaling om te oefenen.')}</p>;
 return <div>{result&&<div className="game-result"><Trophy size={18}/> {result}</div>}<div className="game-grid">
  {([['flashcards',Layers,'Flashcards','Omdraaien en zelf beoordelen'],['quiz',ListChecks,'Meerkeuzequiz','Kies de juiste vertaling'],['typing',Keyboard,'Vertaalspel','Schrijf het woord bij de betekenis']] as const).filter(g=>g[0]!=='quiz'||deck.length>=4).map(([k,Icon,title,sub])=><button key={k} type="button" className="game-tile" onClick={()=>setGame(k)}><Icon size={24}/><b>{tt(title)}</b><small>{tt(sub)}</small></button>)}</div></div>
}
const NO_GRAMMAR:GItem[]=[];

function GameShell({title,i,n,onQuit,children,intro}:{title:string;i:number;n:number;onQuit:()=>void;children:React.ReactNode;intro?:string}){
 useMoved(i);
 return <div className="game"><div className="row between"><b>{title}</b><div className="row"><span className="muted">{Math.min(i+1,n)} / {n}</span><button className="iconbtn" title={tt("Stoppen")} aria-label={tt("Stoppen")} onClick={onQuit}><X size={16}/></button></div></div>
  <div className="game-progress" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={i} aria-label={tt('Voortgang')}><span style={{width:`${(i/Math.max(1,n))*100}%`}}/></div>{intro&&<p className="muted small pr-intro">{intro}</p>}{children}</div>
}

/* v42: both directions — lesson language → meaning (passive) and meaning → lesson language (active); from B1 the harder
   direction by default. v106: spaced repetition per direction — "Ken ik" takes the card out of the round and lengthens
   its interval (v194: tomorrow, then 30 · 60 · 120 days); "Nog oefenen" brings it back a few cards later (at most twice, so a round
   always ends) and shortens the interval. The score counts cards known at first sight (no reward for retries). */
export function Flashcards({deck,ctx,onDone}:{deck:Card[];ctx:Ctx;onDone:(s:string)=>void}){
 const [round,setRound]=useState(()=>flashStart(deck.map(c=>c.key)));const [flip,setFlip]=useState(false);
 const [rev,setRevRaw]=useState(()=>{try{const v=localStorage.getItem('teachy-flash-dir');return v?v==='from-en':levelNum(ctx.level)>=3}catch{return false}});
 const setRev=(r:boolean)=>{setRevRaw(r);setFlip(false);try{localStorage.setItem('teachy-flash-dir',r?'from-en':'to-en')}catch{}};const started=useRef(Date.now());const shownAt=useRef(Date.now());const busy=useRef(false);
 const byKey=useMemo(()=>new Map(deck.map(c=>[c.key,c])),[deck]);
 const k=round.queue[0];const v=k?byKey.get(k):undefined;
 const seen=round.known.length+round.left.length;
 // v67: some cards ask a grammatical form of the word (past tense, participle + hebben/zijn, article, plural)
 const f=v?flashFace(v,ctx.level,deck.indexOf(v)*7+v.term.length+deck.length,rev):null;
 async function answer(ok:boolean){if(!v||!f||busy.current)return;busy.current=true;
  const again=(round.again[v.key]||0)>0,next=flashAnswer(round,v.key,ok),leaves=ok||next.left.includes(v.key);
  // the repetition changes once per card and round outcome: the first "Nog oefenen" shortens, "Ken ik" after a miss = relearned (1 day)
  recordItem(ctx,v,ok&&!again,{source:'flashcards',result:ok?'self_known':'self_again',qtype:'flash',direction:rev||f.ask!=='Woord → vertaling'?'active':'passive',prompt:f.front,correct:f.back,seconds:(Date.now()-shownAt.current)/1000},{step:leaves,srs:ok?true:again?null:false});
  setRound(next);setFlip(false);shownAt.current=Date.now();busy.current=false;
  if(!next.queue.length){const score=next.firstKnown.length;await saveGameSession(ctx,'flashcards',score,deck.length,started.current,{wrong:next.left.concat(Object.keys(next.again)).map(x=>byKey.get(x)?.term||'').filter((x,i,a)=>x&&a.indexOf(x)===i),words:deck.map(c=>playedWord(c.term,c.meaning,next.firstKnown.includes(c.key)))});
   onDone(tt('Flashcards: {0} van {1} gekend',score,deck.length))}}
 if(!v||!f)return null;
 return <GameShell title={tt("Flashcards")} i={seen} n={deck.length} onQuit={()=>onDone('')} intro={tt("Bedenk het antwoord, draai de kaart om en wees eerlijk.")}>
  <div className="seg flash-dir" role="group" aria-label={tt('Richting')}><button type="button" aria-pressed={!rev} onClick={()=>setRev(false)}>{tt('Woord → betekenis')}</button><button type="button" aria-pressed={rev} onClick={()=>setRev(true)}>{tt('Betekenis → woord')}</button></div>
  <p className="muted small center pr-ask">{tt(f.ask)}{(round.again[v.key]||0)>0&&<span className="tag flash-again"> {tt('nog een keer')}</span>}</p>
  {/* v214: a new element per card: the next card comes in fresh and never shows its answer while turning back */}
  <div className="fc-deck"><button key={v.key+':'+seen+':'+(round.again[v.key]||0)} className={'flipcard fc-'+(deck.indexOf(v)%4)+(flip?' flipped':'')} onClick={()=>setFlip(!flip)} aria-live="polite"><span className="face front"><strong>{f.front}</strong><small><Eye size={14}/> {tt("tik om om te draaien")}</small></span><span className="face back"><strong>{f.back}</strong>{v.example&&<small>{v.example}</small>}</span></button></div>
  <div className="row center">{/* v211: only the side in the language you learn, and never the answer before the card is turned */}<Listen text={(flip?f.ask==='Woord → vertaling'?f.front:f.back:f.ask==='Vertaling → woord'?'':f.front)} lang={ctx.lang}/><BankTag on={v.source==='bank'}/>{v.state==='difficult'&&<span className="tag uncertain">{tt('moeilijk')}</span>}{v.state==='new'&&v.source==='own'&&<span className="tag">{tt('nieuw')}</span>}</div>
  <div className="fc-answer"><button className="button secondary" onClick={()=>void answer(false)}><RotateCcw size={15}/> {tt("Nog oefenen")}</button><button className="button" onClick={()=>void answer(true)}><Check size={15}/> {tt("Ken ik")}</button></div>
 </GameShell>
}

type QuizQ={key:string;card?:Card;q:string;ask:string;options:string[];right:string;notes?:Note[];source:'own'|'bank';itemKey?:string;label?:string};
export function Quiz({deck,pool,extra,ctx,onDone}:{deck:Card[];pool:Card[];extra:GItem[];ctx:Ctx;onDone:(s:string)=>void}){
 // v67: four options per question (validated); vocabulary and grammar mixed; an invalid question is left out
 const qs=useMemo<QuizQ[]>(()=>shuffle([...deck.map((c,k)=>({key:c.key,card:c,q:c.term,ask:tt('Wat betekent dit?'),options:quizOptions(c,pool,ctx.level,k*31+c.term.length+deck.length),right:quizAnswer(c),source:c.source})),
  ...extra.map(g=>({key:g.key,q:g.prompt,ask:tt(g.sub)+(g.hint&&!g.exact?' '+g.hint:''),options:g.options||[],right:g.answers[0],notes:g.notes,source:'bank' as const,itemKey:g.key,label:g.label}))].filter(x=>(x.options.length===4||x.key.includes(':vast-')&&x.options.length===3)&&x.options.filter(o=>o===x.right).length===1),rng(deck.length*13+extra.length)),[deck,pool,extra,ctx.level]);
 const [i,setI]=useState(0);const [picked,setPicked]=useState<string|null>(null);const score=useRef(0);const started=useRef(Date.now());const wrong=useRef<string[]>([]);const played=useRef<PlayedWord[]>([]);
 const v=qs[i];
 function pick(o:string){if(picked)return;setPicked(o);const ok=o===v.right;recordItem(ctx,v.card||{itemKey:v.itemKey,label:v.label},ok,{source:'quiz',qtype:'mc',direction:v.card?'passive':null,prompt:v.q,answer:o,correct:v.right},{notes:v.notes});played.current.push(playedWord(v.q,v.right,ok));if(ok)score.current++;else wrong.current.push(v.q)}
 async function next(){setPicked(null);if(i+1>=qs.length){await saveGameSession(ctx,'quiz',score.current,qs.length,started.current,{wrong:wrong.current,words:played.current});onDone(tt('Quiz: {0} van {1} goed',score.current,qs.length))}else setI(i+1)}
 if(!v)return null;
 return <GameShell title={tt("Meerkeuzequiz")} i={i} n={qs.length} onQuit={()=>onDone('')} intro={tt("Kies het juiste antwoord.")}>
  <div className="quiz-q">{v.ask&&<small className="muted">{v.ask}</small>}<strong><Gapped text={v.q}/></strong><BankTag on={v.source==='bank'}/></div>
  <div className="quiz-opts">{v.options.map(o=><button key={o} className={'quiz-opt'+(picked?o===v.right?' right':o===picked?' wrong':'':'')} disabled={!!picked} onClick={()=>pick(o)}>{o}</button>)}</div>
  {picked&&<Feedback ok={picked===v.right} right={v.right} notes={v.notes} ex={ctx.ex}/>}
  {picked&&<div className="row center"><button className="button" autoFocus onClick={()=>void next()}>{tt("Volgende")}</button></div>}
 </GameShell>
}

function Feedback({ok,accent,near,right,notes,ex,say}:{/* v211: the language to read the right answer in */say?:string;ok:boolean;accent?:boolean;/* v170 */near?:string|null;right:string;notes?:Note[];ex:string}){
 return <div className={'drill-result '+(ok?accent||near?'accent':'correct':'wrong')} role="status">
  <p>{ok?<><Check size={16}/> {near?<>{tt('Bijna goed. De juiste spelling is:')} <b>{near}</b></>:accent?<>{tt("Bijna: let op de accenten →")} <b>{right}</b></>:<>{tt("Goed!")} <b>{right}</b></>}</>:<><X size={16}/> {tt("Juist is:")} <b>{right}</b></>}</p>
  {say&&<Listen text={right} lang={say}/>}
  {!!notes?.length&&<NoteList className="pr-notes" notes={ok?notes.slice(0,1):notes} ex={ex}/>}
 </div>
}

export function Typing({deck,ctx,onDone}:{deck:Card[];ctx:Ctx;onDone:(s:string)=>void}){
 const [i,setI]=useState(0);const [val,setVal]=useState('');const [res,setRes]=useState<null|'correct'|'accent'|'wrong'>(null);const score=useRef(0);const started=useRef(Date.now());const wrong=useRef<string[]>([]);const played=useRef<PlayedWord[]>([]);const inp=useRef<HTMLInputElement>(null);
 const v=deck[i];const L=levelNum(ctx.level);
 async function submit(e:React.FormEvent){e.preventDefault();if(res){setRes(null);setVal('');if(i+1>=deck.length){await saveGameSession(ctx,'typing',score.current,deck.length,started.current,{wrong:wrong.current,words:played.current});onDone(tt('Vertaalspel: {0} van {1} goed',score.current,deck.length))}else{setI(i+1);setTimeout(()=>inp.current?.focus(),0)}return}
  if(!val.trim())return;const r=checkText(val,answerVariants(v.term));setRes(r);const ok=r!=='wrong';recordItem(ctx,v,ok,{source:'typing',qtype:'type',direction:'active',prompt:v.meaning,answer:val,correct:v.term,accepted:answerVariants(v.term)});played.current.push(playedWord(v.term,v.meaning,ok));if(ok)score.current++;else wrong.current.push(v.term)}
 return <GameShell title={tt("Vertaalspel")} i={i} n={deck.length} onQuit={()=>onDone('')} intro={tt("Schrijf het woord in de taal die je leert.")}>
  <form className="drill-card" onSubmit={e=>void submit(e)}><div className="drill-q"><small className="muted">{tt("Schrijf in de doeltaal")}</small><strong>{v.meaning}</strong>{L<=1&&!res&&<small className="muted">{tt('Begint met "{0}"',v.term.replace(SMALL_WORD,'').charAt(0))}</small>}{v.example&&res&&<small className="muted">{v.example}</small>}<BankTag on={v.source==='bank'}/></div>
   <div className="row"><input ref={inp} autoFocus className="field grow" aria-label={tt('Jouw antwoord')} autoComplete="off" autoCapitalize="off" spellCheck={false} value={val} readOnly={!!res} onChange={e=>setVal(e.target.value)}/><button className="button" type="submit" disabled={!res&&!val.trim()}>{res?tt("Volgende"):tt("Controleer")}</button></div>
   {res&&<Feedback ok={res!=='wrong'} accent={res==='accent'} right={v.term} ex={ctx.ex} say={ctx.lang}/>}</form>
 </GameShell>
}

export function TypeGame({title,intro,kind,items,ctx,onDone,long:all,conj}:{title:string;intro:string;kind:string;items:TItem[];ctx:Ctx;onDone:(s:string)=>void;long?:boolean;conj?:boolean}){
 const [near,setNear]=useState<string|null>(null); // v170: right grammar, one spelling slip
 const [i,setI]=useState(0);const [val,setVal]=useState('');const [res,setRes]=useState<null|'correct'|'accent'|'wrong'>(null);const score=useRef(0);const started=useRef(Date.now());const wrong=useRef<string[]>([]);const played=useRef<PlayedWord[]>([]);const inp=useRef<HTMLInputElement&HTMLTextAreaElement>(null);
 const it=items[i];const long=!!all&&!it?.rule; // v237: a sentence about the rule has a gap
 const norm=(s:string)=>conj?bareForm(s):long?s.replace(/[.,!?;:"“”'’¿¡]/g,'').replace(/\s+/g,' ').trim():s;
 async function submit(e:React.FormEvent){e.preventDefault();if(res){setRes(null);setVal('');if(i+1>=items.length){await saveGameSession(ctx,kind,score.current,items.length,started.current,{wrong:wrong.current,words:played.current,own:items.filter(x=>x.source==='own').length,bank:items.filter(x=>x.source==='bank').length});onDone(tt('{0}: {1} van {2} goed',title,score.current,items.length))}else{setI(i+1);setTimeout(()=>inp.current?.focus(),0)}return}
  if(!val.trim())return;const said=normAnswer(val),form=it as FormItem,c0=form.wrong?.some(w=>normAnswer(w)===said)||long&&said===normAnswer(it.prompt)?'wrong':checkText(norm(val),it.answers.map(norm)),r0=c0==='wrong'&&long&&norm(val).toLowerCase()!==norm(it.prompt).toLowerCase()&&sameAnswer(val,it.answers,ctx.lang)?'correct':c0/* v218: "we" for "wij", "does not" for "doesn't" */,nr=r0==='wrong'&&!conj&&!form.exact?nearAnswer(val,it.answers,{type:long?'correct':'fill',topic:it.vocabId?null:it.label,prompt:it.prompt}):null,r=nr?'correct':r0;setNear(nr);setRes(r);const ok=r!=='wrong';recordItem(ctx,it,ok,{result:nr?'near':undefined,source:kind as Attempt['source'],qtype:long?'correct':'fill',direction:it.vocabId?'active':null,prompt:it.prompt,answer:val,correct:it.answers[0],accepted:it.answers.slice(1),hint:it.hint,explanation:it.explain},{notes:it.notes});played.current.push(playedWord(it.prompt,it.answers[0],ok));if(ok)score.current++;else wrong.current.push(it.answers[0])}
 // v194: "Deze fout ken ik": counts like a right answer; the right sentence is shown, so the learner can check
 const mine=!!it?.itemKey?.startsWith('err:');
 function known(){if(!it||res)return;setNear(null);setRes('correct');score.current++;played.current.push(playedWord(it.prompt,it.answers[0],true));recordItem(ctx,it,true,{result:'self_known',source:kind as Attempt['source'],qtype:long?'correct':'fill',prompt:it.prompt,correct:it.answers[0]})}
 if(!it)return null;
 const fix=!!long&&fixEligible(it.prompt,it.answers[0]); // v221: tap what is wrong instead of typing the sentence again
 const [verb,tense,person]=conj?it.hint.split(' · '):[];const cj=it.conj||(conj&&verb&&tense&&person?{verb,tense,person}:null); // v102: + meaning in the translation language
 return <GameShell title={title} i={i} n={items.length} onQuit={()=>onDone('')} intro={it.rule?tt('Dezelfde regel, een andere zin.'):fix?tt('Tik op wat fout is en verbeter alleen dat.'):intro}>
  <form className="drill-card" onSubmit={e=>void submit(e)}><div className="drill-q">
   {conj&&cj?<ConjInfo conj={cj} lang={ctx.lang} ex={ctx.ex} tr={tIn}/>:it.rule?<small className="muted"><b>{tt(it.label)}</b> · {tt(it.ask||'')} ({[it.hint,...(it.tags||[]).map(x=>tt(x))].filter(Boolean).join(' · ')})</small>:it.hint?<small className="muted">{it.hint}</small>:null}
   {!fix&&<strong className={long?'long':''}>{conj&&cj&&it.prompt===cj.verb?<Gapped text={cj.person+' ___'}/>:<Gapped text={it.prompt}/>}</strong>}{it.said&&<small className="muted">{tt('Je zei: “{0}”',it.said)}</small>}<BankTag on={it.source==='bank'&&!it.rule}/></div>
   {fix&&<SpotFix key={it.key+i} sentence={it.prompt} disabled={!!res} onChange={setVal}/>}
   <div className="row">{fix?null:long?<textarea ref={inp} autoFocus className="field grow" rows={2} spellCheck={false} aria-label={tt('Jouw antwoord')} value={val} readOnly={!!res} onChange={e=>setVal(e.target.value)} placeholder={tt("Schrijf de verbeterde zin…")}/>:<input ref={inp} autoFocus className="field grow" aria-label={tt('Jouw antwoord')} autoComplete="off" autoCapitalize="off" spellCheck={false} value={val} readOnly={!!res} onChange={e=>setVal(e.target.value)}/>}<button className="button" type="submit" disabled={!res&&!val.trim()}>{res?tt("Volgende"):tt("Controleer")}</button></div>
   {mine&&!res&&<button type="button" className="linklike" onClick={known}><Check size={14}/> {tt('Deze fout ken ik')}</button>}
   {res&&<Feedback ok={res!=='wrong'} accent={res==='accent'} near={near} right={it.answers[0]} notes={it.notes} ex={ctx.ex} say={long?ctx.lang:undefined}/>}</form>
 </GameShell>
}

export function Match({deck,ctx,onDone}:{deck:Card[];ctx:Ctx;onDone:(s:string)=>void}){
 const right=useMemo(()=>shuffle(deck.map(d=>d.meaning),rng(deck.length*97+deck[0].term.length)).filter((x,i,a)=>a.indexOf(x)===i),[deck]);
 const [sel,setSel]=useState<string|null>(null);const [matched,setMatched]=useState<string[]>([]);const [flash,setFlash]=useState('');const mistakes=useRef(0);const started=useRef(Date.now());const wrongs=useRef<string[]>([]);
 function pickRight(t:string){if(!sel)return;const v=deck.find(d=>d.key===sel)!;const ok=v.meaning===t;recordItem(ctx,v,ok,{source:'match',qtype:'match',direction:'passive',prompt:v.term,answer:t,correct:v.meaning});if(ok){const m=[...matched,v.key];setMatched(m);setSel(null);if(m.length===deck.length){void saveGameSession(ctx,'match',Math.max(0,deck.length-mistakes.current),deck.length,started.current,{mistakes:mistakes.current,wrong:wrongs.current,words:deck.map(c=>playedWord(c.term,c.meaning,!wrongs.current.includes(c.term)))}).then(()=>onDone(tt('Woorden koppelen klaar met {0} fout(en)',mistakes.current)))}}else{mistakes.current++;wrongs.current.push(v.term);setFlash(t);setTimeout(()=>setFlash(''),500)}}
 const doneMeanings=deck.filter(d=>matched.includes(d.key)).map(d=>d.meaning);
 // v95: from A2 the meaning is a short explanation in the new language; the translation is there as help when really needed
 const helpOf=useMemo(()=>new Map(deck.filter(d=>d.help).map(d=>[d.meaning,d.help!])),[deck]);const [showHelp,setShowHelp]=useState(false);
 return <GameShell title={tt("Woorden koppelen")} i={matched.length} n={deck.length} onQuit={()=>onDone('')} intro={tt("Kies links een woord en daarna rechts de betekenis.")}>
  {helpOf.size>0&&<button type="button" className="button secondary small match-helpbtn" aria-pressed={showHelp} onClick={()=>setShowHelp(x=>!x)}>{showHelp?tt("Vertaling verbergen"):tt("Vertaling tonen")}</button>}
  <div className="match"><div>{deck.map(d=><button key={d.key} disabled={matched.includes(d.key)} aria-pressed={sel===d.key} className={'match-item'+(sel===d.key?' sel':'')+(matched.includes(d.key)?' done':'')} onClick={()=>setSel(d.key)}>{d.term}</button>)}</div>
   <div>{right.map(t=><button key={t} disabled={doneMeanings.includes(t)} className={'match-item'+(flash===t?' wrong':'')+(doneMeanings.includes(t)?' done':'')} onClick={()=>pickRight(t)}>{t}{showHelp&&helpOf.get(t)?<small className="match-help">{helpOf.get(t)}</small>:null}</button>)}</div></div>
 </GameShell>
}

/** homework/self-made exercise sets (unchanged) */
export async function saveSession(studentId:string,kind:string,score:number,total:number,started:number,details:unknown,assignmentId?:string|null){
 const db=supabase()!;const {data:{user}}=await db.auth.getUser();if(!user)return;
 await db.from('practice_sessions').insert({student_id:studentId,user_id:user.id,kind,score,total,duration_seconds:Math.round((Date.now()-started)/1000),details,assignment_id:assignmentId||null});
}

/* ========================= Exercises (AI) ========================= */
export type ExerciseItem={type:'multiple_choice'|'fill_in'|'translate'|'conjugate'|'correct_error'|'make_sentence'|'write'|'reading'|'order';prompt:string;passage:string;options:string[];answer:string;accept:string[];explanation:string;
 /* v64 */ block?:number;topic?:string|null;open?:boolean;/** v243: a fixed sentence of the daily exercises (lib/homework/daily.ts) */wx?:string};
export type ExerciseSection={title:string;instruction:string;example:string;passage:string;topic:string|null;start:number;/* v110 */why?:Why[]};
export type PlanEntry={i:number;role:string;type:string;count:number;topic:string|null};
export type ExerciseSet={title:string;items:ExerciseItem[];sections?:ExerciseSection[];/* v66 */plan?:PlanEntry[];level?:string;minutes?:number;focus?:string;/* v236: the language of the exercises */lang?:string};
const KIND_LABELS:Record<string,string>=translated({woordenschat:'Woordenschat',grammatica:'Grammatica',vertalen:'Vertalen',invullen:'Invulzinnen',meerkeuze:'Meerkeuze',werkwoorden:'Werkwoorden vervoegen',fouten:'Fouten verbeteren',zinnen:'Zinnen maken',schrijven:'Schrijven',lezen:'Begrijpend lezen',gemengd:'Gemengde herhaling'});void KIND_LABELS;
/* v64: the teacher chooses only level, duration and (optionally) a focus; the rest comes from the student's own data */
/* v66: five focus options; "Zelf onderwerpen kiezen" picks topics from the learner's own learning line */
/* v68: "Geselecteerde lesonderwerpen" = the topics chosen / covered for the latest lesson */
type ShownFocus='auto'|'last_lesson'|'mix'|'developing'|'lesson'|'choose';
const FOCUS_LABEL:Record<ShownFocus,string>=translated({auto:'Automatisch gepersonaliseerd',last_lesson:'Laatste les herhalen',mix:'Mix van alles',developing:'Onderwerpen in ontwikkeling',lesson:'Geselecteerde lesonderwerpen',choose:'Zelf onderwerpen kiezen'});
const DURATIONS=[5,10,15,20,30,45];
const exCache=new Map<string,ExerciseSet>();
export function ExerciseForm({studentId,defaultLevel,onReady,teacher,initialTopic,auto}:{/** v170: a click elsewhere already asked for this topic: start at once */auto?:boolean;studentId:string;defaultLevel?:string|null;onReady:(s:ExerciseSet)=>void;teacher?:boolean;initialTopic?:string}){
 const [focus,setFocus]=useState<ShownFocus>(initialTopic?'choose':'auto');const [picked,setPicked]=useState<string[]>(initialTopic?[initialTopic]:[]);const [instruction,setInstruction]=useState('');
 const [line,setLine]=useState<{title:string;status:string}[]|null>(null);
 const [level,setLevel]=useState<string>(defaultLevel&&LEVELS.includes(defaultLevel as typeof LEVELS[number])?defaultLevel:'A2');const [topic,setTopic]=useState(initialTopic||'');const [minutes,setMinutes]=useState(10);const [words,setWords]=useState<'canvas'|'all'>('canvas');
 const [lessons,setLessons]=useState<{date:string;report:boolean}[]|null>(null);const [lessonDate,setLessonDate]=useState('');const [busy,setBusy]=useState(false);const [err,setErr]=useState('');const [reused,setReused]=useState(false);const inFlight=useRef(false);
 const [started,setStarted]=useState(0);const [tick,setTick]=useState(0);
 useEffect(()=>{let c=false;const db=supabase()!;void Promise.all([db.from('lesson_entries').select('lesson_date').eq('student_id',studentId).order('lesson_date',{ascending:false}).limit(30),db.rpc('student_lesson_summaries',{sid:studentId})]).then(([l,s])=>{if(c)return;
  const rep=new Set(((s.data||[]) as {lesson_date:string}[]).map(x=>x.lesson_date));const dates=Array.from(new Set([...rep,...((l.data||[]) as {lesson_date:string}[]).map(x=>x.lesson_date)])).sort().reverse().slice(0,30);
  setLessons(dates.map(d=>({date:d,report:rep.has(d)})));setLessonDate(d=>d||dates[0]||'')});return()=>{c=true}},[studentId]);
 // v66: the learner's own learning line (topics in progress / to review first) for "Zelf onderwerpen kiezen"
 useEffect(()=>{if(focus!=='choose'||line)return;let c=false;void supabase()!.from('student_goal_progress').select('status,curriculum_goals(title)').eq('student_id',studentId).then(r=>{if(c)return;const ord:Record<string,number>={in_progress:0,review:1,covered:2,mastered:3,not_started:4};
  const rows=((r.data||[]) as unknown as {status:string;curriculum_goals:{title:string}|null}[]).filter(x=>x.curriculum_goals?.title).map(x=>({title:x.curriculum_goals!.title,status:x.status})).sort((a,b)=>(ord[a.status]??5)-(ord[b.status]??5));setLine(rows)});return()=>{c=true}},[focus,line,studentId]);
 useEffect(()=>{if(!busy)return;const i=setInterval(()=>setTick(x=>x+1),500);return()=>clearInterval(i)},[busy]);
 const plan=planBlocks(minutes,level,focus as Focus);
 const chosen=focus==='choose'?[...picked,...topic.split(';').map(x=>x.trim()).filter(Boolean)]:[];
 const params={focus:focus as Focus,level,minutes,lessonDate:focus==='last_lesson'?lessonDate||undefined:undefined,topics:focus==='choose'?chosen:undefined,instruction:instruction.trim()||undefined,words};
 const key=studentId+'|'+JSON.stringify(params);
 async function go(force=false){if(inFlight.current)return;setErr('');setReused(false);
  if(!force&&exCache.has(key)){setReused(true);onReady(exCache.get(key)!);return}
  inFlight.current=true;setBusy(true);setStarted(Date.now());try{const r=await authedPost<ExerciseSet>(supabase()!,'/api/ai/exercises',{studentId,...params});exCache.set(key,r);onReady(r)}catch(e){setErr(e instanceof Error?e.message:String(e))}inFlight.current=false;setBusy(false)}
 const began=useRef(false);useEffect(()=>{if(auto&&initialTopic&&!began.current){began.current=true;void go()}},[]);// eslint-disable-line react-hooks/exhaustive-deps
 const secs=busy?Math.round((Date.now()-started)/1000):0;void tick;
 return <div className="hw-card hw64">
  <div className="hw-head"><b><Sparkles size={16}/> {teacher?tt("Oefeningen voor je leerling"):tt("Zelf extra oefenen")}</b></div>
  <div className="hw-row">
   <Select<ShownFocus> label={tt("Focus")} value={focus} onChange={setFocus} options={(Object.keys(FOCUS_LABEL) as ShownFocus[]).map(k=>({value:k,label:FOCUS_LABEL[k]}))} icon={<ListChecks size={15}/>}/>
   <Select<string> size="sm" label={tt("Niveau")} value={level} onChange={setLevel} options={LEVELS.map(l=>({value:l,label:l}))}/>
   <Select<'canvas'|'all'> label={tt("Woorden uit")} value={words} onChange={setWords} icon={<Languages size={14}/>} options={[{value:'canvas',label:tt('Canvas van de lessen')},{value:'all',label:tt('Canvas + opnames')}]}/>
   <Select<number> size="sm" label={tt("Duur")} value={minutes} onChange={setMinutes} icon={<Clock3 size={14}/>} options={DURATIONS.map(m=>({value:m,label:`${m} ${tt("min")}`}))}/>
  </div>
  {focus==='last_lesson'&&(lessons&&!lessons.length?<span className="muted small">{tt("Nog geen lessen opgeslagen.")}</span>:
   <Select<string> label={tt("Les")} value={lessonDate||null} placeholder={tt("Les kiezen…")} onChange={setLessonDate} icon={<CalendarDays size={15}/>} options={(lessons||[]).map(x=>({value:x.date,label:niceDate(x.date),hint:x.report?tt("met lesverslag"):tt("alleen notities")}))}/>)}
  {focus==='choose'&&<div className="hw-topics">
   {line&&line.length>0&&<div className="hw-chips" role="group" aria-label={tt("Onderwerpen uit de leerlijn")}>{line.slice(0,40).map(g=>{const on=picked.includes(g.title);return <button type="button" key={g.title} className={'hw-chip'+(on?' on':'')+' st-'+g.status} aria-pressed={on} onClick={()=>setPicked(p=>on?p.filter(x=>x!==g.title):[...p,g.title].slice(0,6))}>{g.title}</button>})}</div>}
   {line&&!line.length&&<span className="muted small">{tt("Nog geen onderwerpen in de leerlijn; typ ze hieronder.")}</span>}
   <input className="field compact" placeholder={tt("Ander onderwerp, bijv. perfectum; bijzinnen")} value={topic} onChange={e=>setTopic(e.target.value)} aria-label={tt("Onderwerp")}/></div>}
  <input className="field compact" maxLength={300} placeholder={tt("Extra instructie (optioneel), bijv. thema boodschappen")} value={instruction} onChange={e=>setInstruction(e.target.value)} aria-label={tt("Extra instructie")}/>
  <p className="hw-plan muted small">{tt("{0} oefenblok(ken)",plan.reduce((n,b)=>n+b.weight,0))}{plan.some(b=>b.type==='reading')?' · '+tt('met leestekst en open vragen'):''}{plan.some(b=>b.type==='write')?' · '+tt('met schrijfopdracht'):''}</p>
  <div className="hw-actions"><button className="button" disabled={busy||(focus==='choose'&&!chosen.length)||(focus==='last_lesson'&&lessons!==null&&!lessons.length)} onClick={()=>void go()}><Sparkles size={15}/> {busy?tt("Oefeningen maken…"):tt("Genereer oefeningen")}</button>
   {reused&&<button type="button" className="textlink" onClick={()=>void go(true)}>{tt("Opnieuw genereren")}</button>}
   <InfoTip text={tt("Gebaseerd op de eigen lessen, fouten, woordenlijst en leerlijn van de leerling (40% recente grammatica, 30% zwakke punten, 20% herhaling, 10% woordenschat). De tijd bepaalt de hoeveelheid (ongeveer 5 vragen per 5 minuten), het niveau het soort oefening. Elke oefening wordt automatisch gecontroleerd; afgekeurde onderdelen worden opnieuw gemaakt. Door AI gemaakt.")}/></div>
  {busy&&<div className="hw-progress" role="status"><WaitBar fast={Math.max(6,Math.round((8+plan.length*4)*0.6))}/><small className="muted">{tt("{0} oefenblokken worden tegelijk gemaakt en gecontroleerd… ({1} s)",plan.length,secs)}</small></div>}
  {reused&&<p className="muted small">{tt("Dezelfde keuzes als eerder: je ziet dezelfde oefeningen (geen nieuwe AI-aanvraag).")}</p>}
  {err&&<p className="notice">{err}</p>}
 </div>
}

/** Interactive player with feedback; stores the result as a practice session. v64: instruction + example per block,
 *  open answers checked by AI (several correct formulations accepted) with what went well / what to improve / a
 *  correct example / the rule. */
type Fb={index:number;ok:boolean;/* v170 */near?:boolean;spelling?:string;good:string;improve:string;example:string;rule:string};
const RECHECK=new Set(['correct_error','translate']);
export function ExercisePlayer({set:given,lang,origin,studentId,kind='exercise',assignmentId,initial,onProgress,onFinish}:{set:ExerciseSet;/** v236 */lang?:string;origin?:string|null;studentId:string;kind?:'exercise'|'homework';assignmentId?:string|null;/** v170: saved answers of unfinished homework */initial?:string[];onProgress?:(answers:string[])=>void;onFinish:(score:number,total:number,answers:string[])=>void}){
 // v236: what else is right counts as right; an old question that nobody can answer fairly is not asked (the stored homework stays as it is)
 const l=lang||given.lang||'',[set]=useState<ExerciseSet>(()=>({...given,items:given.items.map(it=>fairItem(it,l,given.sections?.[it.block??-1]?.instruction))}));
 const [skip]=useState(()=>{const s=given.items.map(it=>skipOld(it,l,origin));return s.every(Boolean)?s.map(()=>false):s});
 const [init]=useState(()=>set.items.map((_,i)=>String(initial?.[i]??'')));const [answers,setAnswers]=useState<string[]>(init);const [checked,setChecked]=useState(false);
 // v170: unfinished answers are saved while typing (at most once per second) and when the page is left
 const progress=useRef({answers,saved:init.join('\u0000'),checked,onProgress});progress.current={...progress.current,answers,checked,onProgress};
 useEffect(()=>{const p=progress,save=()=>{const x=p.current,k=x.answers.join('\u0000');if(x.checked||!x.onProgress||k===x.saved)return;x.saved=k;x.onProgress(x.answers)};const tm=setTimeout(save,1000);return()=>clearTimeout(tm)},[answers]);
 useEffect(()=>{const p=progress,save=()=>{const x=p.current,k=x.answers.join('\u0000');if(x.checked||!x.onProgress||k===x.saved)return;x.saved=k;x.onProgress(x.answers)};const hide=()=>{if(document.visibilityState==='hidden')save()};document.addEventListener('visibilitychange',hide);return()=>{document.removeEventListener('visibilitychange',hide);save()}},[]);
const started=useRef(Date.now());
 const [fb,setFb]=useState<Record<number,Fb>>({});const [fbBusy,setFbBusy]=useState(false);
 const isOpen=(it:ExerciseItem)=>!!it.open||it.type==='write'||it.type==='make_sentence'||it.type==='reading';
 const nears=set.items.map((it,i)=>!isOpen(it)&&checkText(answers[i],[it.answer,...(it.accept||[])])==='wrong'?nearAnswer(answers[i],[it.answer,...(it.accept||[])],it):null); // v170: Bijna goed
 const results=set.items.map((it,i)=>!isOpen(it)?nears[i]?'near' as const:checkText(answers[i],[it.answer,...(it.accept||[])]):null);
 // v102: word order = clickable tiles (truly shuffled once per item), never retyping the sentence
 const tiles=useMemo(()=>set.items.map(it=>it.type==='order'?orderTiles(it.prompt,it.answer,it.accept||[],'',it.prompt+'|'+set.title):null),[set]);
 // v108: a closed SENTENCE answer (correction, translation) that matches none of the stored answers is not marked wrong
 // right away: it goes to the same batched feedback check as the open answers (other correct formulations count)
 const recheck=(it:ExerciseItem,i:number,r=results)=>!skip[i]&&!isOpen(it)&&RECHECK.has(it.type)&&r[i]==='wrong'&&!!answers[i].trim();
 const verdict=(i:number,f:Record<number,Fb>)=>{const it=set.items[i];if(skip[i])return null;if(isOpen(it))return f[i]?f[i].ok:null;if(results[i]!=='wrong')return true;return f[i]?f[i].ok:false};
 const count=(f:Record<number,Fb>)=>{let sc=0,tot=0;set.items.forEach((it,i)=>{const v=verdict(i,f);if(v===null)return;tot++;if(v)sc++});return{sc,tot}};
 const {sc:score,tot:total}=count(fb);
 async function check(){setChecked(true);
  const open=set.items.map((it,i)=>({it,i})).filter(({it,i})=>(isOpen(it)&&answers[i].trim())||recheck(it,i));const fbs:Record<number,Fb>={};
  if(open.length){setFbBusy(true);try{const r=await authedPost<{feedback:Fb[]}>(supabase()!,'/api/ai/exercises',{studentId,action:'feedback',items:open.map(({it,i})=>({type:it.type,topic:it.topic||'',accept:it.accept||[],prompt:(set.sections?.[it.block??-1]?.passage?'['+tt('leestekst')+'] ':'')+it.prompt,answer:it.answer,given:answers[i]}))});
   for(const x of r.feedback||[]){const o=open[x.index];if(o)fbs[o.i]=x.near&&isFormTopic(o.it.topic)?{...x,ok:false,near:false}:x.near?{...x,ok:true}:x}setFb(fbs)}catch{/* model answers are still shown */}setFbBusy(false)}
  const {sc,tot}=count(fbs);
  await saveSession(studentId,kind,sc,tot,started.current,{title:set.title,items:set.items.map((it,i)=>({prompt:it.prompt,given:answers[i],answer:it.answer,topic:it.topic||null,...(skip[i]?{skipped:true}:{}),...(nears[i]||fbs[i]?.near?{spelling:nears[i]||fbs[i].spelling}:{}),result:skip[i]?null:results[i]&&results[i]!=='wrong'?results[i]:fbs[i]?(fbs[i].near?'near':fbs[i].ok?'correct':'wrong'):results[i]}))},assignmentId);onFinish(sc,tot,answers)}
 return <div className="exercise-player"><h3>{set.title}</h3>
  {set.items.map((it,i)=>{const sec=it.block!=null&&set.sections?set.sections[it.block]:null;const first=sec&&set.sections!.findIndex(x=>x===sec)===it.block&&(i===0||set.items[i-1].block!==it.block);const f=fb[i];
   return <div key={i}>{first&&<div className="ex-section"><h4>{sec!.title}</h4><p>{sec!.instruction}</p>{sec!.example&&<p className="ex-example"><b>{tt("Voorbeeld:")}</b> {sec!.example}</p>}{sec!.passage&&<blockquote className="passage">{sec!.passage}</blockquote>}</div>}
   {skip[i]?<div className="ex-item"><div className="ex-num">{i+1}</div><p className="muted small">{tt('Deze vraag klopte niet. Je hoeft hem niet te maken.')}</p></div>:<div className={'ex-item'+(checked&&results[i]&&!f?' r-'+results[i]:'')+(f?' r-'+(f.near?'near':f.ok?'correct':'wrong'):'')}>
   <div className="ex-num">{i+1}</div><div className="grow">
    {it.passage&&<blockquote className="passage">{it.passage}</blockquote>}
    {it.type!=='order'&&!(it.type==='correct_error'&&!checked&&fixEligible(it.prompt,it.answer))&&<p className="ex-prompt"><Gapped text={it.prompt}/></p>}
    {it.type==='order'&&tiles[i]?<WordTiles words={tiles[i]!.tiles} end={tiles[i]!.end} disabled={checked} initial={init[i]} onChange={v=>setAnswers(a=>a.map((x,j)=>j===i?v:x))}/>
     :it.type==='multiple_choice'&&it.options.length?<div className="quiz-opts small">{it.options.map(o=><button key={o} disabled={checked} className={'quiz-opt'+(answers[i]===o?' chosen':'')+(checked&&o===it.answer?' right':'')} onClick={()=>setAnswers(a=>a.map((x,j)=>j===i?o:x))}>{o}</button>)}</div>
     :it.type==='correct_error'&&!checked&&fixEligible(it.prompt,it.answer)?<><small className="muted block">{tt("Tik op wat fout is en verbeter alleen dat.")}</small><SpotFix sentence={it.prompt} initial={init[i]} onChange={v=>setAnswers(a=>a.map((x,j)=>j===i?v:x))}/></>
     :(isOpen(it)||it.type==='correct_error')?<textarea className="field" rows={it.type==='write'?7:it.type==='reading'?3:2} disabled={checked} value={answers[i]} onChange={e=>setAnswers(a=>a.map((x,j)=>j===i?e.target.value:x))}/>
     :<input className="field" disabled={checked} value={answers[i]} onChange={e=>setAnswers(a=>a.map((x,j)=>j===i?e.target.value:x))}/>}
    {checked&&!isOpen(it)&&!(results[i]==='wrong'&&(f||fbBusy)&&RECHECK.has(it.type))&&<p className="ex-feedback">{results[i]==='correct'?tt("✓ Goed"):results[i]==='accent'?tt("≈ Bijna (accenten)"):results[i]==='near'?<>{tt('≈ Bijna goed. De juiste spelling is:')} <b>{nears[i]}</b></>:<>{tt("✗ Juist:")} <b>{it.answer}</b></>}{it.explanation&&<small className="block">{it.explanation}</small>}</p>}
    {checked&&(isOpen(it)||(results[i]==='wrong'&&RECHECK.has(it.type)&&(f||fbBusy)))&&(f?<div className="ex-fb">{f.near?<b className="near">{tt('≈ Bijna goed. De juiste spelling is:')} {f.spelling}</b>:f.ok?<b className="ok">{tt("✓ Goed")}</b>:<b className="bad">{tt("Nog niet helemaal")}</b>}{f.good&&<p><b>{tt("Wat goed ging:")}</b> {f.good}</p>}{f.improve&&<p><b>{tt("Wat beter kan:")}</b> {f.improve}</p>}{f.example&&<p><b>{tt("Voorbeeld:")}</b> <i>{f.example}</i></p>}{f.rule&&<p className="muted small">{f.rule}</p>}</div>
     :<p className="ex-feedback">{fbBusy?tt("Feedback wordt gemaakt…"):<>{tt("Voorbeeldantwoord:")} <i>{it.answer}</i></>}{it.explanation&&<small className="block">{it.explanation}</small>}</p>)}
   </div></div>}</div>})}
  {!checked?<button className="button" onClick={()=>void check()}><Check size={16}/> {tt("Nakijken")}</button>:<div className="game-result"><Trophy size={18}/> {tt("{0} van {1} goed",score,total)}</div>}
 </div>
}

export function SelfPractice({studentId,level,topic}:{studentId:string;level?:string|null;topic?:string}){
 const [set,setSet]=useState<ExerciseSet|null>(null);
 return set?<div><ExercisePlayer set={set} studentId={studentId} onFinish={()=>{}}/><button className="button secondary" onClick={()=>setSet(null)}><Shuffle size={15}/> {tt("Nieuwe oefeningen")}</button></div>:<ExerciseForm studentId={studentId} defaultLevel={level} onReady={setSet} initialTopic={topic}/>
}
