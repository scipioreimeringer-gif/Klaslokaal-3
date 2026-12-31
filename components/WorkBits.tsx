'use client';
// v170: the shared pieces of homework and exercises: one name, colour and icon per kind, the data, and the answers.
import {useCallback, useEffect, useRef, useState} from 'react';
import {BookOpen, Flame, Gamepad2, Pencil, Sparkles} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale, getLang} from '../lib/i18n';
import {judge} from '../lib/exercise';
import {laterRight} from '../lib/homework/fair';
import {dailySet, packAnswer, promptOf} from '../lib/homework/daily';
import {noteIn} from './ExplainLang';
import {hwAnswers} from '../lib/homework';
import {findRow, wrongFirst, type Assignment, type Row, type Session, type Submission, type Verdict, type WorkKind} from '../lib/work';
import {useQueryParam} from '../lib/useQuery';
import {useArrived} from './useNotes';
import {Gapped} from './ExerciseBits';
import type {ExerciseItem} from './Learning';

export const KIND_ICON = {daily: Flame, homework: BookOpen, self: Sparkles, unknown: Gamepad2};
export function KindIcon({kind, size = 20}: {kind: WorkKind; size?: number}) { const I = KIND_ICON[kind]; return <span className={'wk-ic k-' + kind} aria-hidden><I size={size}/></span>; }
/** teacher = the viewer is the teacher; from = name of the teacher (for the student). */
export function kindText(kind: WorkKind, teacher: boolean, from = ''): string {
  return kind === 'daily' ? t('Dagelijkse oefeningen') : kind === 'self' ? t('Zelf geoefend') : kind === 'unknown' ? t('Spelletjes') : teacher ? t('Huiswerk van jou') : from ? t('Huiswerk van {0}', from) : t('Huiswerk van je docent');
}
export const KindChip = ({kind, teacher, from}: {kind: WorkKind; teacher: boolean; from?: string}) => <span className={'wk-chip k-' + kind}>{kindText(kind, teacher, from)}</span>;
export const Score = ({score, total}: {score: number; total: number}) => total > 0 ? <b className={'wk-score' + (score / total < 0.7 ? ' low' : '')}>{t('{0} van {1} goed', score, total)}</b> : null;

export const dayText = (day: string, o: Intl.DateTimeFormatOptions = {day: 'numeric', month: 'long'}) => new Date(day + 'T12:00:00').toLocaleDateString(locale(), o);
/** In the time zone of the person who is looking. */
export function when(at: string, now = new Date()): string {
  const d = new Date(at), key = (x: Date) => x.toLocaleDateString('en-CA'), y = new Date(now); y.setDate(y.getDate() - 1);
  const time = d.toLocaleTimeString(locale(), {hour: '2-digit', minute: '2-digit'});
  if (key(d) === key(now)) return t('vandaag {0}', time); if (key(d) === key(y)) return t('gisteren {0}', time);
  return d.toLocaleDateString(locale(), {day: 'numeric', month: 'long', ...(d.getFullYear() !== now.getFullYear() ? {year: 'numeric'} : {})}) + ' ' + time;
}
export const dueText = (at: string) => new Date(at).toLocaleDateString(locale(), {day: 'numeric', month: 'long'});

export type WorkData = {assignments: Assignment[]; submissions: Submission[]; sessions: Session[]; busy: Map<string, string[]>};
/** All homework and exercises of one student; RLS decides who may read it. */
export function useWork(studentId: string) {
  const [d, setD] = useState<WorkData | null>(null), [err, setErr] = useState('');
  const load = useCallback(async () => {
    const db = supabase(); if (!db) return;
    const [a, s] = await Promise.all([db.from('assignments').select('id,student_id,title,instructions,published_at,created_at,exercises,origin,due_at').eq('student_id', studentId).order('created_at', {ascending: false}).limit(300),
      db.from('practice_sessions').select('id,kind,score,total,created_at,duration_seconds,assignment_id,details').eq('student_id', studentId).order('created_at', {ascending: false}).limit(600)]);
    if (a.error || s.error) { setErr(t('Er ging iets mis. Probeer het opnieuw.')); return; }
    const assignments = (a.data || []) as Assignment[], ids = assignments.map(x => x.id);
    const [h, p] = ids.length ? await Promise.all([db.from('homework_submissions').select('id,assignment_id,answer,file_path,file_name,submitted_at,teacher_feedback,feedback_published_at').in('assignment_id', ids).order('submitted_at', {ascending: false}).limit(600),
      db.from('homework_progress').select('assignment_id,answers').in('assignment_id', ids)]) : [{data: [], error: null}, {data: [], error: null}];
    if (h.error) { setErr(t('Er ging iets mis. Probeer het opnieuw.')); return; }
    setErr(''); setD({assignments, sessions: (s.data || []) as Session[], submissions: (h.data || []) as Submission[], busy: new Map(p.error ? [] /* before v170.sql */ : ((p.data || []) as {assignment_id: string; answers: string[]}[]).map(x => [x.assignment_id, x.answers]))});
  }, [studentId]);
  useEffect(() => { setD(null); void load(); }, [load]);
  return {d, err, load};
}

/** v175: ?werk=… → the row that must open. A link clicked while the page is already open first loads the newest data.
 *  missing = it was deleted (never said when loading failed). `n` changes with every link, also to the same homework. */
export function useWorkLink(ready: boolean, rows: Row[], load: () => Promise<void>) {
  const ref = useQueryParam('werk'), note = useQueryParam('melding'), want = ref ? ref + '|' + (note || '') : '';
  const [loaded, setLoaded] = useState(want), [hit, setHit] = useState<{key: string; day?: string; n: string} | null>(null), [missing, setMissing] = useState(false), went = useRef('');
  useEffect(() => { if (!want || want === loaded) return; let off = false; setMissing(false); void load().then(() => { if (!off) setLoaded(want); }); return () => { off = true; }; }, [want, loaded, load]);
  useEffect(() => { if (!ready || !want || loaded !== want || went.current === want) return; went.current = want; const f = findRow(rows, ref); setHit(f && {...f, n: want}); setMissing(!f); }, [ready, want, loaded, ref, rows]);
  useArrived(!!want && (missing || hit?.n === want));
  return {hit, missing};
}
export const GoneNotice = () => <p className="notice small" role="status">{t('Dit onderdeel bestaat niet meer. Misschien is het verwijderd.')}</p>;

/* ------------------------------------------------------------------ answers */
export type Line = {n: number; verdict: Verdict; prompt: string; passage?: string; options?: string[]; given: string; correct: string; note?: string; id?: string; /** v236 */ skipped?: boolean; /** v243: marked wrong before, right (or almost) by the rules of today */ later?: 'correct' | 'near'};
const OPEN = new Set(['write', 'make_sentence', 'reading']);
/** The answers of homework or a self-made exercise. */
export function linesOf(row: Row, lang = ''): Line[] {
  if (row.kind === 'self') return (row.session?.details?.items || []).map((x, i) => ({n: i, verdict: (x.result as Verdict) || null, prompt: x.prompt || '', given: x.given || '', correct: x.result === 'near' && x.spelling || x.answer || ''}));
  const items = (row.assignment?.exercises?.items || []) as ExerciseItem[]; if (!row.submission || !items.length) return [];
  const fixed = dailySet(items), secs = row.assignment?.exercises?.sections;
  return hwAnswers(items, row.session?.details as never, row.submission.answer).map((a, i) => {
    const it = items[i]; let v: Verdict = a.result;
    // older submissions have no stored result: closed items are judged here like the player does
    if (!v && !OPEN.has(it.type) && !it.open && a.given && it.answer) { const j = judge(a.given, [it.answer, ...(it.accept || [])]); v = j === 'correct' || j === 'accent' ? j : it.type === 'correct_error' || it.type === 'translate' ? null : 'wrong'; }
    // v243: homework of the daily exercises: the sentence as it was asked, the explanation in the language of the screen
    if (fixed) { const e = fixed[i], s = row.session?.details?.items?.[i]; return {n: i, verdict: v, prompt: s?.prompt || promptOf(e, t), options: e.options.length ? e.options : undefined, given: a.given === '—' ? '' : a.given, correct: s?.answer || packAnswer(e.answers[0]), note: e.notes[0] && noteIn(e.notes[0], getLang()) || undefined}; }
    const later = v === 'wrong' && a.given ? laterRight(it, a.given, lang, secs?.[it.block ?? -1]?.instruction) : null;
    return {n: i, verdict: v, ...(later ? {later} : {}), prompt: it.prompt, passage: it.passage || (OPEN.has(it.type) && i === items.findIndex(x => x.block === it.block) ? row.assignment?.exercises?.sections?.[it.block ?? -1]?.passage : '') || undefined, options: it.type === 'multiple_choice' ? it.options : undefined, given: a.given, ...(a.skipped ? {skipped: true} : {}), correct: v === 'near' && row.session?.details?.items?.[i]?.spelling || it.answer, note: it.explanation};
  });
}
const RESULTS = [['correct', 'Goed'], ['near', 'Bijna goed'], ['wrong', 'Fout']] as const;
const verdictText = (l: Line) => (l.verdict === 'correct' ? t('Goed') : l.verdict === 'near' || l.verdict === 'accent' ? t('Bijna goed') : l.verdict === 'wrong' ? t('Fout') : l.given ? t('Nog niet beoordeeld') : t('Niet ingevuld'));
/** Mistakes first. With onMark the teacher can change a result; the score follows. */
export function Answers({lines, onMark}: {lines: Line[]; onMark?: (l: Line, r: 'correct' | 'near' | 'wrong') => Promise<string | null>}) {
  const [edit, setEdit] = useState<number | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  async function mark(l: Line, r: 'correct' | 'near' | 'wrong') { if (!onMark) return; setBusy(true); const e = await onMark(l, r); setBusy(false); setErr(e || ''); if (!e) setEdit(null); }
  return <>{err && <p className="notice small" role="alert">{err}</p>}<ol className="wk-answers">{wrongFirst(lines).map(l => <li key={l.id || l.n} className={'v-' + (l.verdict || 'open')}>
    {l.passage && <blockquote className="passage">{l.passage}</blockquote>}
    <p className="wk-q"><span className="wk-n">{l.n + 1}.</span> <Gapped text={l.prompt}/></p>
    {!!l.options?.length && <p className="muted small">{l.options.join(' · ')}</p>}
    <div className="wk-a"><b className="wk-v">{l.skipped ? t('Overgeslagen') : verdictText(l)}</b><span className="wk-given">{l.skipped ? t('Deze vraag klopte niet en telt niet mee.') : l.given || '—'}</span></div>
    {l.verdict !== 'correct' && l.correct && !l.skipped && <p className="wk-right"><small>{l.verdict === 'near' || l.verdict === 'accent' ? t('De juiste spelling is:') : l.verdict === null ? t('Voorbeeldantwoord:') : t('Juist antwoord')+':'}</small> <b>{l.correct}</b></p>}
    {l.note && l.verdict !== 'correct' && !l.skipped && <p className="muted small">{l.note}</p>}
    {onMark && l.later && edit !== l.n && <p className="wk-later"><span>{t(l.later === 'near' ? 'Dit antwoord is bijna goed: alleen een schrijffout.' : 'Dit antwoord is ook goed.')}</span> <button type="button" className="button secondary small" disabled={busy} onClick={() => void mark(l, l.later!)}>{t(l.later === 'near' ? 'Bijna goed rekenen' : 'Goed rekenen')}</button></p>}
    {onMark && !l.skipped && (edit === l.n ? <div className="wk-mark" role="group" aria-label={t('Beoordeling aanpassen')}>{RESULTS.map(([k, x]) => <button key={k} type="button" disabled={busy} aria-pressed={k === (l.verdict === 'accent' ? 'near' : l.verdict)} onClick={() => void mark(l, k)}>{t(x)}</button>)}</div>
      : <button type="button" className="linklike small" onClick={() => { setErr(''); setEdit(l.n); }}><Pencil size={13} aria-hidden/> {t('Beoordeling aanpassen')}</button>)}
  </li>)}</ol></>;
}
