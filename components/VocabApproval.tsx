'use client';
// v148: the teacher's part of the word list — where new words come from, which ones are added, and their forms.
import {useCallback, useEffect, useState} from 'react';
import {Check, RotateCcw, Sparkles, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {authedPost} from '../lib/learning';
import {getLang, t as tt} from '../lib/i18n';
import type {Grammar, Part} from '../lib/vocab/detect';
import {grammarLabel, posIcon, posKindOf, POS_GROUP_ORDER, POS_GROUP_TITLE, type PosKind} from '../lib/vocab/grammar';
import {finishForms, formFields, otherWord, posOf, readForm, withArticle, writeForm} from '../lib/vocab/forms';
import {recordingsOn, vocabUnit} from '../lib/vocab/unit';
import {useAuth} from './Auth';
import {Sel} from './Dropdown';
import {InfoTip} from './InfoTip';

const optionText = (o: string) => o === 'H' ? 'hebben' : o === 'Z' ? 'zijn' : o === 'H/Z' ? 'hebben / zijn' : o === 'yes' ? tt('ja') : o === 'no' ? tt('nee') : o;
const labelFor = (g: Grammar, lang: string) => grammarLabel({pos: g.pos || 'other', article: g.article, plural: g.plural}, getLang() === lang ? 'en' : getLang(), lang);

/** The forms of one word, editable. Exercises are checked against exactly these forms. */
export function WordForms({term, grammar, pos, lang, onSave}: {term: string; grammar?: Grammar | null; pos?: string | null; lang: string; onSave: (x: {term: string; grammar: Grammar; pos: string}) => Promise<void> | void}) {
  const [open, setOpen] = useState(false), [g, setG] = useState<Grammar>({}), [err, setErr] = useState('');
  const start = () => { const k = posOf(grammar, pos); setG({...(grammar || {}), pos: k}); setErr(''); setOpen(true); };
  if (!open) return <button type="button" className="linklike small" onClick={start}>{tt('Vormen bewerken')}</button>;
  const kind = (g.pos || 'other') as PosKind, fields = formFields(kind, lang);
  async function save() {
    const same = kind === posOf(grammar, pos), done = finishForms(same ? g : {pos: kind, ...Object.fromEntries(fields.map(f => [f.key, readForm(g, f.key)]).filter(([k]) => !/^p[123m]$/.test(k))), ...(kind === 'verb' ? {conj_present: g.conj_present} : {})}, grammar || null, lang);
    if (!done) { setErr(tt('Vul alle vormen van de tegenwoordige tijd in, of laat ze allemaal leeg.')); return; }
    await onSave({term: withArticle(term, done.article || ''), grammar: done, pos: labelFor(done, lang)}); setOpen(false);
  }
  return <div className="word-forms" role="group" aria-label={tt('Vormen van {0}', term)}>
    <div><span>{tt('Woordsoort')}</span><Sel className="field" value={kind} aria-label={tt('Woordsoort')} onChange={e => setG({...g, pos: e.target.value})}>{POS_GROUP_ORDER.filter(k => k !== 'sentence').map(k => <option key={k} value={k}>{tt(POS_GROUP_TITLE[k])}</option>)}</Sel></div>
    {fields.map(f => f.options
      ? <div key={f.key}><span>{tt(f.label)}</span><Sel className="field" value={readForm(g, f.key)} aria-label={tt(f.label)} onChange={e => setG(writeForm(g, f.key, e.target.value))}><option value="">–</option>{f.options.map(o => <option key={o} value={o}>{optionText(o)}</option>)}</Sel></div>
      : <label key={f.key}><span>{tt(f.label)}</span><input className="field" value={readForm(g, f.key)} maxLength={80} onChange={e => setG(writeForm(g, f.key, e.target.value))}/></label>)}
    {err && <p className="notice" role="alert">{err}</p>}
    <div className="row wrap"><button type="button" className="button small" onClick={() => void save()}><Check size={13}/> {tt('Vormen opslaan')}</button><button type="button" className="button small secondary" onClick={() => setOpen(false)}>{tt('Annuleren')}</button></div>
  </div>;
}

/** One line with the most important forms: "het · mv. waters", "zwom / zwommen · gezwommen (hebben)". */
export function formLine(g?: Grammar | null) {
  if (!g) return '';
  if (g.pos === 'noun') return [g.article, g.plural && tt('mv.') + ' ' + g.plural].filter(Boolean).join(' · ');
  if (g.pos === 'verb') return [g.conj_present ? [...new Set(g.conj_present)].join(' / ') : g.present, [g.past_sg, g.past_pl].filter(Boolean).join(' / '), g.participle && g.participle + (g.aux ? ' (' + optionText(g.aux) + ')' : ''), g.separable === 'yes' && tt('scheidbaar'), g.reflexive === 'yes' && tt('met zich'), g.prep && '+ ' + g.prep].filter(Boolean).join(' · ');
  if (g.pos === 'adjective') return [g.base, g.inflected].filter(Boolean).join(' / ');
  return '';
}

/** Where new words come from (per student) and what happens to words found by AI (per teacher). */
export function VocabSources({studentId, onChange}: {studentId: string; onChange: (s: {canvas: boolean}) => void}) {
  const {user} = useAuth(), uid = user?.id, old = recordingsOn(user?.user_metadata);
  const [s, setS] = useState<{canvas: boolean; reports: boolean; auto: boolean} | null>(null), [err, setErr] = useState('');
  useEffect(() => { if (!uid) return; let off = false; const db = supabase()!;
    void Promise.all([db.from('vocab_sources').select('from_canvas,from_reports').eq('student_id', studentId).maybeSingle(), db.from('vocab_prefs').select('auto_add').eq('teacher_id', uid).maybeSingle()]).then(([a, b]) => {
      if (off || a.error || b.error) return;   // v148.sql not run yet: nothing to choose, everything works as before
      const x = {canvas: a.data?.from_canvas ?? true, reports: a.data?.from_reports ?? old, auto: b.data?.auto_add ?? true /* v207: words come in by themselves */}; setS(x); onChange({canvas: x.canvas}); });
    return () => { off = true; }; }, [studentId, uid, old, onChange]);
  if (!s) return null;
  async function set(p: Partial<NonNullable<typeof s>>) {
    const prev = s!, next = {...prev, ...p}, at = new Date().toISOString(); setS(next); setErr(''); onChange({canvas: next.canvas});
    const r = 'auto' in p ? await supabase()!.from('vocab_prefs').upsert({teacher_id: uid, auto_add: next.auto, updated_at: at})
      : await supabase()!.from('vocab_sources').upsert({student_id: studentId, from_canvas: next.canvas, from_reports: next.reports, updated_at: at});
    if (r.error) { setS(prev); onChange({canvas: prev.canvas}); setErr(tt('Opslaan is niet gelukt. Probeer het opnieuw.')); }
  }
  return <div className="vocab-sources small">
    <div className="row wrap" role="group" aria-label={tt('Bronnen voor nieuwe woorden')}><span className="muted">{tt('Nieuwe woorden komen van:')}</span>
      <label className="row small"><input type="checkbox" checked={s.canvas} onChange={e => void set({canvas: e.target.checked})}/> {tt('het canvas')}</label>
      <label className="row small"><input type="checkbox" checked={s.reports} onChange={e => void set({reports: e.target.checked})}/> {tt('lesverslagen')}</label>
      <InfoTip text={tt('Dit geldt voor deze leerling. Van het canvas komen de woorden en uitdrukkingen die je opschrijft. Uit een lesverslag alleen woorden die je uitlegde of waar je leerling moeite mee had, nooit zinnen (hoogstens 15 per les).')}/></div>
    <div className="row wrap" role="group" aria-label={tt('Woorden die AI vindt')}><span className="muted">{tt('Woorden die AI vindt:')}</span>
      {([[false, tt('eerst goedkeuren')], [true, tt('direct toevoegen')]] as const).map(([v, l]) => <label key={l} className="row small"><input type="radio" name="vocab-auto" checked={s.auto === v} onChange={() => void set({auto: v})}/> {l}</label>)}
      <InfoTip text={tt('Dit geldt voor al je leerlingen.')}/></div>
    {err && <p className="notice" role="alert">{err}</p>}
  </div>;
}

type Sug = {id: string; term: string; translation: string; example: string; pos: string | null; kind: 'word' | 'expression'; lang: string | null; origin: 'canvas' | 'analysis'; lesson_date: string | null; lesson_id: string | null; source_page: string | null;
  grammar?: Grammar | null; parts?: Part[] | null; /** as it came from the database */ was?: string; edited?: boolean};
const loose = (s: Sug) => vocabUnit(s.term, {lang: s.lang, pos: s.pos}) === 'phrase';
/** Words from the canvas or a lesson report that wait for the teacher, and the rejected ones (they never come back by themselves). */
export function Suggestions({studentId, lang, canScan, onAdded, quiet}: {/** v230: nothing waits = nothing to see */ quiet?: boolean; studentId: string; lang: string; canScan: boolean; onAdded: () => void}) {
  const [rows, setRows] = useState<Sug[] | null>(null), [no, setNo] = useState<Sug[] | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await supabase()!.from('vocab_suggestions').select('*').eq('student_id', studentId).eq('status', 'pending').order('created_at');
    if (r.error) { setRows([]); if (!/vocab_suggestions|PGRST205/.test(r.error.message)) setMsg(r.error.message); return; }
    setRows(((r.data || []) as Sug[]).map(s => ({...s, was: s.term})));
  }, [studentId]);
  const loadNo = useCallback(async () => { const r = await supabase()!.from('vocab_suggestions').select('*').eq('student_id', studentId).eq('status', 'rejected').order('decided_at', {ascending: false}).limit(200); setNo((r.data || []) as Sug[]); }, [studentId]);
  useEffect(() => { void load(); }, [load]);
  async function scan() {
    setBusy(true); setMsg('');
    try {
      const r = await authedPost<{added: number; suggested?: number; scannedPages?: number; direct?: boolean}>(supabase()!, '/api/vocab/detect', {studentId});
      const parts = [r.suggested ? tt('{0} nieuwe woorden gevonden. Controleer ze hieronder.', r.suggested) : '', r.added ? (r.direct ? tt('{0} nieuwe woorden toegevoegd aan de woordenlijst. Je kunt ze hieronder aanpassen of verwijderen.', r.added) : tt('{0} nieuwe woorden gevonden. Controleer ze hieronder.', r.added)) : ''].filter(Boolean);
      setMsg(parts.join(' ') || (r.scannedPages ? tt('Geen nieuwe woorden gevonden op het canvas.') : tt('Het canvas is leeg of niet veranderd sinds de vorige keer.'))); await load(); if (r.direct) onAdded();
    } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }
  const itemOf = (s: Sug) => { const other = !s.edited && otherWord(s.term, s.was || s.term);   // changed into another word: the old forms do not belong to it
    return {term: s.term.trim(), translation: s.translation.trim(), example: s.example, kind: vocabUnit(s.term, {lang: s.lang}) === 'word' ? 'word' : 'expression', pos: other ? null : s.pos, grammar: other ? null : s.grammar || null, own: loose(s)}; };
  async function approve(list: Sug[], separate = false) {
    setBusy(true); setMsg(''); const db = supabase()!; let added = 0, fail = '';
    for (const s of list) {
      const items = separate ? s.parts || [] : [itemOf(s)];
      const r = await db.rpc('vocab_decide', {p_id: s.id, p_accept: true, p_items: items});
      if (!r.error) { added += (r.data as number) || 0; continue; }
      if (r.error.code !== 'PGRST202') { fail = r.error.message; break; }
      // v148.sql not run yet: the previous way
      const {own, grammar: _g, ...w} = itemOf(s); void _g;
      const i = await db.from('vocab_items').insert({...w, student_id: studentId, lang: s.lang, source: own ? 'teacher' : s.origin === 'analysis' ? 'ai' : 'canvas', lesson_date: s.lesson_date, lesson_id: s.lesson_id, source_page: s.source_page});
      if (!i.error) added++; await db.from('vocab_suggestions').update({status: 'accepted', decided_at: new Date().toISOString()}).eq('id', s.id);
    }
    setMsg(fail || (added === 1 ? tt('1 woord toegevoegd aan de woordenlijst.') : tt('{0} woorden toegevoegd aan de woordenlijst.', added))); setBusy(false); await load(); onAdded();
  }
  async function status(s: Sug, to: 'rejected' | 'pending') { const r = await supabase()!.from('vocab_suggestions').update({status: to, decided_at: to === 'pending' ? null : new Date().toISOString()}).eq('id', s.id); if (r.error) setMsg(r.error.message); await load(); if (no) await loadNo(); }
  const up = (id: string, p: Partial<Sug>) => setRows(x => x?.map(r => r.id === id ? {...r, ...p} : r) || null);
  if (!rows) return null;
  if (quiet && !rows.length && !msg) return null;
  const clear = rows.filter(s => !loose(s) && !s.parts?.length);
  return <section className="vocab-suggest">
    <div className="row between wrap"><h4><Sparkles size={15} aria-hidden/> {tt('Voorgestelde woorden')} {rows.length > 0 && <span className="tag">{rows.length}</span>}</h4>
      <div className="row wrap">{canScan && <button type="button" className="button small secondary" disabled={busy} onClick={() => void scan()}>{tt('Woorden van het canvas herkennen')}</button>}
        {clear.length > 1 && <button type="button" className="button small" disabled={busy} onClick={() => void approve(clear)}><Check size={14}/> {tt('Alles goedkeuren ({0})', clear.length)}</button>}</div></div>
    {msg && <p className="muted" role="status">{msg}</p>}
    {rows.length ? POS_GROUP_ORDER.map(k => [k, rows.filter(s => posKindOf(s.pos) === k)] as const).filter(([, g]) => g.length).map(([k, g]) => <div key={k}>
      <h5>{posIcon(g[0].pos)} {tt(POS_GROUP_TITLE[k])} <small className="muted">{g.length}</small></h5>
      <ul className="phrase-list">{g.map(s => <li key={s.id}>
        <div className="phrase-fields"><input className="field" value={s.term} aria-label={tt('Woord')} onChange={e => up(s.id, {term: e.target.value})}/><input className="field" value={s.translation} aria-label={tt('Betekenis')} placeholder={tt('Betekenis')} onChange={e => up(s.id, {translation: e.target.value})}/></div>
        <p className="muted small-print">{[s.origin === 'analysis' ? tt('Lesverslag') : tt('Canvas') + (s.source_page ? ': ' + s.source_page : ''), formLine(s.grammar)].filter(Boolean).join(' · ')}</p>
        {loose(s) && <span className="tag uncertain">{tt('losse zin of woordgroep: maak er een woord van')}</span>}
        {s.parts?.length ? <><p className="small">{tt('Moet je leerling dit als geheel leren, of als losse woorden?')}</p>
          <div className="row wrap"><button type="button" className="button small" disabled={busy || !s.term.trim()} onClick={() => void approve([s])}>{tt('Als geheel')}</button><button type="button" className="button small" disabled={busy} onClick={() => void approve([s], true)}>{tt('Los: {0}', s.parts.map(p => p.term).join(', '))}</button><button type="button" className="button small secondary" disabled={busy} onClick={() => void status(s, 'rejected')}><X size={13}/> {tt('Afwijzen')}</button></div></>
        : <div className="row wrap"><button type="button" className="button small" disabled={busy || !s.term.trim()} onClick={() => void approve([s])}><Check size={13}/> {tt('Goedkeuren')}</button><button type="button" className="button small secondary" disabled={busy} onClick={() => void status(s, 'rejected')}><X size={13}/> {tt('Afwijzen')}</button>
          <WordForms term={s.term} grammar={s.grammar} pos={s.pos} lang={(s.lang || lang).slice(0, 2)} onSave={x => up(s.id, {...x, edited: true})}/></div>}
      </li>)}</ul></div>)
    : <p className="muted small-print">{tt('Geen voorstellen. Getypte tekst op het canvas wordt herkend; handgeschreven tekst op het bord niet, omdat die niet betrouwbaar te lezen is.')}</p>}
    {!quiet && <details onToggle={e => { if (e.currentTarget.open) void loadNo(); }}><summary className="small muted">{tt('Afgewezen en verwijderde woorden')}</summary>
      <p className="muted small-print">{tt('Deze woorden worden niet opnieuw voorgesteld.')}</p>
      {no && (no.length ? <ul className="vocab-no">{no.map(s => <li key={s.id}><span>{s.term}</span><button type="button" className="linklike small" onClick={() => void status(s, 'pending')}><RotateCcw size={12} aria-hidden/> {tt('Toch voorstellen')}</button></li>)}</ul> : <p className="muted small">{tt('Nog geen.')}</p>)}</details>}
  </section>;
}
