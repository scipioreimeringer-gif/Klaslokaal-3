'use client';
// v145 (owner): which grammar comes back in the daily practice — the AI chooses, together, or the teacher chooses.
// Suggestions come from the same rules as the learning line (no AI call).
import {useCallback, useEffect, useMemo, useState} from 'react';
import {Check, Plus, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, getLang} from '../lib/i18n';
import {goalTitle, isStaged, recommendTopics, REC_LABEL, visibleGoals} from '../lib/curriculum/topics';
import {canvasTopics, mistakeFocus, topicOfMistake, type CanvasPage} from '../lib/grammarFocus';
import {errorsOf} from '../lib/analysis/core';
import {notAnError} from '../lib/exercise';
import {heardWrong} from '../lib/wordex/mistakes';
import {MAX_GRAMMAR, type GrammarMode} from '../lib/dailyGrammar';

type G = {id: string; code: string | null; title: string; level: string; skill: string; sort: number; status: string; hidden: boolean; updated_at?: string | null; lesson_date?: string | null};
type Err = {id: string; original: string; corrected: string; category: string; category_key: string; repeats: number; lesson_date: string};
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const MODES: [GrammarMode, string, string][] = [['ai', 'AI kiest', 'De AI kiest: eerst de grammaticafouten uit de lessen, dan de canvas en de leerlijn.'], ['mix', 'Samen', 'Jouw onderwerpen komen elke dag terug. De AI vult de rest aan.'], ['teacher', 'Ik kies', 'Alleen jouw onderwerpen, met vragen van de AI.']];

export function GrammarChoice({studentId, subject, level}: {studentId: string; subject: string; level?: string | null}) {
  const [goals, setGoals] = useState<G[] | null>(null), [errs, setErrs] = useState<Err[]>([]), [pages, setPages] = useState<CanvasPage[]>([]), [missing, setMissing] = useState(false);
  const [mode, setMode] = useState<GrammarMode>('ai'), [ids, setIds] = useState<string[]>([]), [note, setNote] = useState(''), [stored, setStored] = useState(''), [q, setQ] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const state = JSON.stringify([mode, ids, note.trim()]);
  const load = useCallback(async () => {
    const db = supabase()!;
    const [d, g, p, s, cv] = await Promise.all([db.from('daily_grammar').select('mode,goal_ids,note').eq('student_id', studentId).maybeSingle(),
      db.from('curriculum_goals').select('id,code,title,level,skill,sort').eq('subject', subject).order('level').order('sort'),
      db.from('student_goal_progress').select('goal_id,status,hidden,title_override,updated_at,lesson_date').eq('student_id', studentId),
      db.rpc('student_lesson_summaries', {sid: studentId}), db.from('classroom_states').select('canvas').eq('student_id', studentId).maybeSingle()]);
    if (d.error) { setMissing(true); return; }
    const pr = new Map(((p.data || []) as {goal_id: string; status: string; hidden: boolean; title_override: string | null; updated_at: string; lesson_date: string | null}[]).map(x => [x.goal_id, x]));
    setGoals(visibleGoals((g.data || []) as Omit<G, 'status' | 'hidden'>[], subject).filter(x => isStaged(x.code, subject) || x.skill === 'grammatica')
      .map(x => { const s = pr.get(x.id); return {...x, title: goalTitle(x, s?.title_override, getLang()), status: s?.status || 'not_started', hidden: !!s?.hidden, updated_at: s?.updated_at, lesson_date: s?.lesson_date}; }));
    // the same mistakes as the practice itself uses (certain, not removed by the teacher)
    setErrs(((s.error ? [] : s.data || []) as {lesson_date: string; final: unknown}[]).flatMap(r => errorsOf(r.final as never).filter(e => e.status !== 'rejected' && !e.later && e.certainty === 'certain' && e.kind === 'error' && e.original && e.corrected && !notAnError(e.original, e.corrected, subject) && !heardWrong(e, subject)).map(e => ({...e, lesson_date: r.lesson_date}))));
    setPages(((cv.error ? null : cv.data?.canvas) as {pages?: CanvasPage[]} | null)?.pages || []);
    const c = d.data as {mode: GrammarMode; goal_ids: string[]; note: string} | null;
    setMode(c?.mode || 'ai'); setIds(c?.goal_ids || []); setNote(c?.note || ''); setStored(JSON.stringify([c?.mode || 'ai', c?.goal_ids || [], c?.note || '']));
  }, [studentId, subject]);
  useEffect(() => { void load(); }, [load]);
  const byId = useMemo(() => new Map((goals || []).map(g => [g.id, g])), [goals]);
  const rules = useMemo(() => mistakeFocus(errs, today()).slice(0, 6), [errs]), lv = level || 'A1';
  // suggestions: topics of the mistakes, then what is on the canvas, then the learning line
  const recs = useMemo(() => {
    const out = new Map<string, string>(), all = goals || [];
    for (const r of rules) { const g = topicOfMistake({category_key: r.key, category: r.label}, all, lv); if (g && !out.has(g.id)) out.set(g.id, t('{0}× fout', r.count)); }
    for (const c of canvasTopics(pages, all, lv)) if (!out.has(c.goal.id)) out.set(c.goal.id, t('Van de canvas'));
    for (const r of recommendTopics(all, {level: lv}, 6)) if (!out.has(r.id)) out.set(r.id, t(REC_LABEL[r.reason]));
    return [...out].slice(0, 8).map(([id, why]) => ({id, why}));
  }, [goals, lv, rules, pages]);
  const picked = ids.filter(id => byId.has(id)), full = picked.length >= MAX_GRAMMAR, term = q.trim().toLowerCase();
  const found = term.length > 1 ? (goals || []).filter(g => !g.hidden && (g.title + ' ' + g.level).toLowerCase().includes(term)) : [];
  const add = (id: string) => { setMsg(''); setIds([...picked, id]); };
  /** A topic that is not in the learning line yet: it becomes the teacher's own topic there. */
  async function addOwn() {
    const title = q.trim().slice(0, 120); setBusy(true); setMsg(''); const db = supabase()!, {data: {user}} = await db.auth.getUser();
    const r = await db.from('curriculum_goals').insert({subject, level: /^(A1|A2|B1|B2|C1|C2)$/.test(lv) ? lv : 'A1', skill: 'grammatica', title, owner_teacher: user!.id, sort: 999}).select('id,code,title,level,skill,sort').single();
    setBusy(false); if (r.error) { setMsg(r.error.message); return; }
    setGoals(x => [...(x || []), {...(r.data as Omit<G, 'status' | 'hidden'>), status: 'not_started', hidden: false}]); add((r.data as {id: string}).id); setQ('');
  }
  async function save() {
    setBusy(true); setMsg('');
    const {data, error} = await supabase()!.rpc('set_daily_grammar', {p_student: studentId, p_mode: mode, p_goals: picked, p_note: note.trim()});
    setBusy(false); if (error) { setMsg(error.message); return; }
    setIds(picked); setStored(JSON.stringify([mode, picked, note.trim()]));
    setMsg(t(data === 'tomorrow' ? 'Opgeslagen. Je leerling is vandaag al begonnen, dus dit geldt vanaf morgen.' : 'Opgeslagen. Dit geldt vanaf de volgende dagelijkse oefeningen.'));
  }
  if (missing) return <p className="muted small">{t('Grammatica kiezen: voer eerst supabase/v145.sql uit.')}</p>;
  if (!goals) return null;
  const chip = (g: G, why?: string) => <button key={g.id} type="button" disabled={full} onClick={() => add(g.id)}><Plus size={14} aria-hidden/><span>{g.title} <small className="muted">{[g.level !== '-' && g.level, why].filter(Boolean).join(' · ')}</small></span></button>;
  return <div className="gram">
    <h4>{t('Fouten waar je leerling op oefent')}</h4>
    {rules.length ? <ul className="gram-errs">{rules.map(r => <li key={r.key}><b>{t(r.label)}</b> <span className="muted">{r.count}×</span><small>{r.items[0].original} → <b>{r.items[0].corrected}</b></small></li>)}</ul> : <p className="muted small">{t('Nog geen grammaticafouten uit een lesverslag. Tot die tijd komt de grammatica van de canvas en de leerlijn.')}</p>}
    <h4 id="gram-h">{t('Wie kiest de grammatica?')}</h4>
    <div className="gram-modes" role="radiogroup" aria-labelledby="gram-h">{MODES.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => { setMsg(''); setMode(k); }}>{t(l)}</button>)}</div>
    <p className="muted small">{t(MODES.find(m => m[0] === mode)![2])} {t('Woorden en eigen fouten blijven erbij.')}</p>
    {mode !== 'ai' && <>
      <h4>{t('Jouw onderwerpen ({0} van {1})', picked.length, MAX_GRAMMAR)}</h4>
      {picked.length ? <div className="gram-pick">{picked.map(id => <button key={id} type="button" className="on" aria-label={t('Verwijderen') + ': ' + byId.get(id)!.title} onClick={() => { setMsg(''); setIds(picked.filter(x => x !== id)); }}>{byId.get(id)!.title}<X size={14} aria-hidden/></button>)}</div> : <p className="muted small">{t('Tik hieronder op een onderwerp.')}</p>}
      {recs.some(r => !picked.includes(r.id)) && <><h4>{t('De AI stelt voor')}</h4><div className="gram-pick">{recs.filter(r => !picked.includes(r.id)).map(r => chip(byId.get(r.id)!, r.why))}</div></>}
      <input className="field" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Zoek grammatica of typ een eigen onderwerp')} aria-label={t('Zoek grammatica of typ een eigen onderwerp')}/>
      {term.length > 1 && (found.length ? <div className="gram-pick">{found.filter(g => !picked.includes(g.id)).slice(0, 10).map(g => chip(g))}</div> : <p className="muted small">{t('Niets gevonden.')}</p>)}
      {term.length > 2 && !full && !(goals || []).some(g => g.title.toLowerCase() === term) && <div><button type="button" className="linklike" disabled={busy} onClick={() => void addOwn()}>{t('“{0}” als eigen onderwerp toevoegen', q.trim())}</button></div>}
      <label className="stack small">{t('Wens voor de AI (mag leeg)')}<textarea className="field" rows={2} maxLength={600} value={note} onChange={e => setNote(e.target.value)} placeholder={t('Bijvoorbeeld: vooral de ik- en wij-vorm, met zinnen over reizen.')}/></label></>}
    {state !== stored && <div className="row"><button type="button" className="button small" disabled={busy || mode !== 'ai' && !picked.length} onClick={() => void save()}><Check size={14}/> {t('Opslaan')}</button></div>}
    {msg && <p className="notice small" role="status">{msg}</p>}
  </div>;
}
