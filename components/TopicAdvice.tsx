'use client';
// v170: score per topic of the last 14 days and at most two recommendations, from stored answers only (no AI).
// v220 (owner): the card always recommends something, shows what is in the daily exercises, and the teacher can add any topic.
import {useCallback, useEffect, useState} from 'react';
import {BookOpen, Check, Flame, Plus, Target, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale, getLang} from '../lib/i18n';
import {advice, DAYS, hasEnough, MAX_ACTIVE, topicScores, withTopic, type Goal, type Session, type TopicScore} from '../lib/work';
import {hasTopics, LEVELS, readyTopics, TOPICS} from '../lib/wordex/topics';
import {loadFocus, type Focus} from '../lib/wordex/mistakes';
import {dailyTopic, MAX_SUGGEST, suggestDaily, topicLevel, type Suggestion} from '../lib/topicPick';
import {goalTitle, isStaged, recommendTopics, REC_LABEL, visibleGoals} from '../lib/curriculum/topics';
import type {AttemptRow} from '../lib/practiceResults';
import type {GrammarMode} from '../lib/dailyGrammar';

type LineGoal = Goal & {level: string; skill: string; sort: number; status: string; hidden: boolean; updated_at?: string | null; lesson_date?: string | null; /** the teacher's own name for this student */ own?: string | null};
/** Which grammar comes back in the daily exercises. Two ways exist: the learning-line choice (everybody) and, once the new
 *  word exercises are switched on for a student, their own list. The button uses the one this student really gets. */
type Active = {way: 'line'; mode: GrammarMode; note: string; ids: string[]} | {way: 'words'; ids: string[]};

export function TopicAdvice({studentId, lang, level, sessions, name, onHomework}: {studentId: string; lang: string; level?: string | null; sessions: Session[]; name: string; onHomework: (topic: string) => void}) {
  const [rows, setRows] = useState<AttemptRow[] | null>(null), [goals, setGoals] = useState<LineGoal[]>([]), [focus, setFocus] = useState<Focus[]>([]), [pick, setPick] = useState(''), [open, setOpen] = useState(false), [active, setActive] = useState<Active | null>(null), [full, setFull] = useState<{id: string; /** tapped in the list "choose yourself": ask there, not at the recommendation above */ list: boolean} | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(false);
  const load = useCallback(async () => {
    const db = supabase()!;
    const [a, g, d, w, s, p] = await Promise.all([db.from('practice_attempts').select('created_at,day,source,item_kind,ref,vocab_id,topic,topic_key,qtype,direction,prompt,answer,answer2,correct,accepted,result,hint,explanation,seconds').eq('student_id', studentId).gte('created_at', new Date(Date.now() - DAYS * 864e5).toISOString()).order('created_at', {ascending: false}).limit(1000),
      db.from('curriculum_goals').select('id,code,title,level,skill,sort').eq('subject', lang).order('level').order('sort').limit(1000), db.from('daily_grammar').select('mode,goal_ids,note').eq('student_id', studentId).maybeSingle(),
      db.from('word_practice').select('enabled').eq('student_id', studentId).maybeSingle(), db.from('student_topics').select('topic').eq('student_id', studentId),
      db.from('student_goal_progress').select('goal_id,status,hidden,title_override,updated_at,lesson_date').eq('student_id', studentId)]);
    setErr(!!a.error); setRows(a.error ? [] : (a.data || []) as AttemptRow[]); 
    const pr = new Map(((p.data || []) as {goal_id: string; status: string; hidden: boolean; title_override: string | null; updated_at: string; lesson_date: string | null}[]).map(x => [x.goal_id, x]));
    setGoals(((g.data || []) as LineGoal[]).map(x => { const y = pr.get(x.id); return {...x, status: y?.status || 'not_started', hidden: !!y?.hidden, updated_at: y?.updated_at, lesson_date: y?.lesson_date, own: y?.title_override}; }));
    if (!w.error && w.data?.enabled && hasTopics(lang)) {
      setFocus(await loadFocus(db, studentId, [], lang, new Date().toLocaleDateString('en-CA')));
      setActive({way: 'words', ids: readyTopics((s.data || []).map(x => String(x.topic)), lang)});
    }
    else if (d.error) setActive(null);
    else { const x = d.data as {mode: GrammarMode; goal_ids: string[]; note: string} | null; setActive({way: 'line', mode: x?.mode || 'ai', note: x?.note || '', ids: x && x.mode !== 'ai' ? x.goal_ids : []}); }
  }, [studentId, lang]);
  useEffect(() => { void load(); }, [load, sessions]);
  if (!rows) return <div className="loader small"/>;
  const scores = topicScores(rows, sessions, goals), adv = advice(scores), shown = scores.filter(x => x.enough).slice(0, 8);
  const words = active?.way === 'words', own = topicLevel(level);
  const nameOf = (g: LineGoal) => goalTitle(g, g.own, getLang());
  const idOf = (x: TopicScore) => (words ? dailyTopic(x.topic, lang) : x.goal);
  const titleOf = (id: string) => { if (words) return t(TOPICS.find(x => x.code === id)?.title || id); const g = goals.find(x => x.id === id); return g ? nameOf(g) : t('Eigen onderwerp'); };
  /** Everything the teacher can choose: the topics with fixed sentences, or the grammar of the learning line while the AI writes the questions. */
  const all: {id: string; level: string}[] = words ? TOPICS.filter(x => x.lang === lang && x.ready).map(x => ({id: x.code, level: x.level})) : visibleGoals(goals, lang).filter(x => !x.hidden && (isStaged(x.code, lang) || x.skill === 'grammatica'));
  const levels = LEVELS.filter(l => all.some(x => x.level === l)), shownLevel = levels.includes(pick) ? pick : levels.includes(own) ? own : levels[0];
  const taken = adv.map(idOf).filter((x): x is string => !!x), places = Math.max(0, MAX_SUGGEST - adv.length);
  const more: (Suggestion & {why?: string})[] = !active ? [] : words ? suggestDaily({lang, level, active: active.ids, focus, scores, skip: taken}, places)
    : recommendTopics(goals.filter(g => all.some(x => x.id === g.id)), {level: own, exclude: new Set([...active.ids, ...taken])}, places).map(r => ({id: r.id, why: t(REC_LABEL[r.reason])}));
  async function save(next: string[], done: (when: unknown) => string) {
    if (!active || busy) return;
    const mode: GrammarMode = active.way === 'words' ? 'mix' : !next.length ? 'ai' : active.mode === 'ai' ? 'mix' : active.mode;
    setBusy(true); setMsg(''); const db = supabase()!;
    const r = active.way === 'words' ? await db.rpc('set_practice_topics', {p_student: studentId, p_topics: next}) : await db.rpc('set_daily_grammar', {p_student: studentId, p_mode: mode, p_goals: next, p_note: active.note});
    setBusy(false); if (r.error) { setMsg(t('Opslaan is niet gelukt. Probeer het opnieuw.')); return; }
    setFull(null); setActive(active.way === 'words' ? {...active, ids: next} : {...active, ids: next, mode}); setMsg(done(r.data));
  }
  async function on(id: string, drop?: string, list = false) {
    if (!active) return; const next = withTopic(active.ids, id, drop); if (!next) { setFull({id, list}); setMsg(''); return; }
    await save(next, when => (when === 'tomorrow' ? t('{0} komt vanaf morgen in de dagelijkse oefeningen.', titleOf(id)) : t('{0} komt in de volgende dagelijkse oefeningen.', titleOf(id))));
  }
  const off = (id: string) => save(active!.ids.filter(x => x !== id), () => t('{0} komt niet meer in de dagelijkse oefeningen.', titleOf(id)));
  const swap = (id: string, list = false) => full?.id === id && full.list === list && active && <div className="wk-swap" role="group" aria-label={t('Welk onderwerp mag eruit?')}><p>{t('Er staan al {0} onderwerpen aan. Welk onderwerp mag eruit?', active.ids.length)}</p>{active.ids.map(d => <button key={d} type="button" className="button secondary small" disabled={busy} onClick={() => void on(id, d)}>{titleOf(d)}</button>)}<button type="button" className="linklike small" onClick={() => setFull(null)}>{t('Annuleren')}</button></div>;
  const daily = (id: string, title?: string) => <button type="button" className="button small" disabled={busy} onClick={() => void on(id)}><Flame size={15} aria-hidden/> {title ? t('Dagelijks oefenen: {0}', title) : t('Dagelijks oefenen')}</button>;
  const list = (w: string[]) => new Intl.ListFormat(locale(), {type: 'conjunction'}).format(w);
  return <section className="wk-side" aria-label={t('Per onderwerp')}>
    <div className="card wk-topics"><h3>{t('Per onderwerp')} <small className="muted">{t('laatste {0} dagen', DAYS)}</small></h3>
      {err ? <p className="muted small" role="alert">{t('Er ging iets mis. Probeer het opnieuw.')}</p> : shown.length ? <ul>{shown.map(x => <li key={x.key}><span>{x.word ? t('Woordenschat') : x.topic}</span><b>{x.pct}%</b><i className={x.pct < 70 ? 'low' : ''} aria-hidden><span style={{width: x.pct + '%'}}/></i></li>)}</ul> : <p className="muted small">{t('Er zijn nog te weinig antwoorden voor een score per onderwerp.')}</p>}</div>
    {!err && <div className="card wk-advice"><h3><Target size={17} aria-hidden/> {t('Aanbevolen om te oefenen')}</h3>
      {adv.map(x => { const id = idOf(x), isOn = !!id && !!active?.ids.includes(id); return <article key={x.key}><b>{x.topic}</b>
        <p>{t('{0} van de {1} keer fout', x.wrong, x.answered)}{x.often.length > 0 && ', ' + t('vooral bij {0}', list(x.often))}</p>
        <div className="row">{id && active && (isOn ? <span className="wk-on"><Check size={15} aria-hidden/> {t('Staat aan bij de dagelijkse oefeningen')}</span> : daily(id, words && titleOf(id) !== t(x.topic) ? titleOf(id) : undefined))}
          <button type="button" className="button secondary small" onClick={() => onHomework(x.topic)}><BookOpen size={15} aria-hidden/> {t('Als huiswerk geven')}</button></div>
        {id && swap(id)}
      </article>; })}
      {!adv.length && !more.length && <p className="muted small">{hasEnough(scores) ? t('Geen onderwerp dat nu extra oefening nodig heeft.') : t('Er zijn nog te weinig antwoorden voor een advies. Daarvoor heeft {0} minstens 5 antwoorden over één onderwerp nodig.', name)}</p>}
      {more.map(x => <article key={x.id}><b>{titleOf(x.id)}</b>
        <p>{x.count ? <>{x.count === 1 ? t('1 fout uit de les:') : t('{0} fouten uit de les:', x.count)} {x.original} → <b>{x.corrected}</b></> : x.why || t('Past bij niveau {0}', x.level || own)}</p>
        <div className="row">{daily(x.id)}</div>{swap(x.id)}</article>)}
      {active && <div className="wk-daily"><h4>{t('In de dagelijkse oefeningen ({0} van {1})', active.ids.length, Math.max(MAX_ACTIVE, active.ids.length))}</h4>
        {active.ids.length ? <div className="gram-pick">{active.ids.map(id => <button key={id} type="button" className="on" disabled={busy} aria-label={t('Verwijderen') + ': ' + titleOf(id)} onClick={() => void off(id)}>{titleOf(id)}<X size={14} aria-hidden/></button>)}</div> : <p className="muted small">{t('Nog geen grammatica gekozen.')}</p>}
        {msg && <p className="small" role="status">{msg}</p>}
        {levels.length > 0 && <><button type="button" className="linklike small" aria-expanded={open} onClick={() => setOpen(!open)}><Plus size={14} aria-hidden/> {t('Zelf een onderwerp kiezen')}</button>
          {open && <div className="wk-pick"><div className="chipbar" role="group" aria-label={t('Niveau')}>{levels.map(l => <button key={l} type="button" aria-pressed={l === shownLevel} onClick={() => { setPick(l); setFull(null); }}>{l}</button>)}</div>
            {full && swap(full.id, true)}
            <div className="gram-pick">{all.filter(x => x.level === shownLevel && !active.ids.includes(x.id)).map(x => <button key={x.id} type="button" disabled={busy} onClick={() => void on(x.id, undefined, true)}><Plus size={14} aria-hidden/><span>{titleOf(x.id)}</span></button>)}</div>
            </div>}</>}</div>}
      {!active && msg && <p className="small" role="status">{msg}</p>}</div>}
  </section>;
}
