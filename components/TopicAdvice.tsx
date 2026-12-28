'use client';
// v170: score per topic of the last 14 days and at most two recommendations, from stored answers only (no AI).
import {useCallback, useEffect, useState} from 'react';
import {BookOpen, Check, Flame, Target} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale} from '../lib/i18n';
import {advice, DAYS, hasEnough, topicScores, withTopic, type Goal, type Session, type TopicScore} from '../lib/work';
import {hasTopics, readyTopics, TOPICS} from '../lib/wordex/topics';
import type {AttemptRow} from '../lib/practiceResults';
import type {GrammarMode} from '../lib/dailyGrammar';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Which grammar comes back in the daily exercises. Two ways exist: the learning-line choice (everybody) and, once the new
 *  word exercises are switched on for a student, their own list. The button uses the one this student really gets. */
type Active = {way: 'line'; mode: GrammarMode; note: string; ids: string[]} | {way: 'words'; ids: string[]};

export function TopicAdvice({studentId, lang, sessions, name, onHomework}: {studentId: string; lang: string; sessions: Session[]; name: string; onHomework: (topic: string) => void}) {
  const [rows, setRows] = useState<AttemptRow[] | null>(null), [goals, setGoals] = useState<Goal[]>([]), [active, setActive] = useState<Active | null>(null), [full, setFull] = useState<string | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(false);
  const load = useCallback(async () => {
    const db = supabase()!;
    const [a, g, d, w, s] = await Promise.all([db.from('practice_attempts').select('created_at,day,source,item_kind,ref,vocab_id,topic,topic_key,qtype,direction,prompt,answer,answer2,correct,accepted,result,hint,explanation,seconds').eq('student_id', studentId).gte('created_at', new Date(Date.now() - DAYS * 864e5).toISOString()).order('created_at', {ascending: false}).limit(1000),
      db.from('curriculum_goals').select('id,code,title').eq('subject', lang).limit(1000), db.from('daily_grammar').select('mode,goal_ids,note').eq('student_id', studentId).maybeSingle(),
      db.from('word_practice').select('enabled').eq('student_id', studentId).maybeSingle(), db.from('student_topics').select('topic').eq('student_id', studentId)]);
    setErr(!!a.error); setRows(a.error ? [] : (a.data || []) as AttemptRow[]); setGoals((g.data || []) as Goal[]);
    if (!w.error && w.data?.enabled && hasTopics(lang)) setActive({way: 'words', ids: readyTopics((s.data || []).map(x => String(x.topic)), lang)});
    else if (d.error) setActive(null);
    else { const x = d.data as {mode: GrammarMode; goal_ids: string[]; note: string} | null; setActive({way: 'line', mode: x?.mode || 'ai', note: x?.note || '', ids: x && x.mode !== 'ai' ? x.goal_ids : []}); }
  }, [studentId, lang]);
  useEffect(() => { void load(); }, [load, sessions]);
  if (!rows) return <div className="loader small"/>;
  const scores = topicScores(rows, sessions, goals), adv = advice(scores), shown = scores.filter(x => x.enough).slice(0, 8);
  const idOf = (x: TopicScore) => (active?.way === 'words' ? TOPICS.find(y => y.lang === lang && y.ready && same(y.title, x.topic))?.code || null : x.goal);
  const titleOf = (id: string) => (active?.way === 'words' ? t(TOPICS.find(x => x.code === id)?.title || id) : goals.find(g => g.id === id)?.title || t('Eigen onderwerp'));
  async function on(id: string, drop?: string) {
    if (!active) return; const next = withTopic(active.ids, id, drop); if (!next) { setFull(id); setMsg(''); return; }
    setBusy(true); const db = supabase()!;
    const r = active.way === 'words' ? await db.rpc('set_practice_topics', {p_student: studentId, p_topics: next}) : await db.rpc('set_daily_grammar', {p_student: studentId, p_mode: active.mode === 'ai' ? 'mix' : active.mode, p_goals: next, p_note: active.note});
    setBusy(false); if (r.error) { setMsg(t('Opslaan is niet gelukt. Probeer het opnieuw.')); return; }
    setFull(null); setActive(active.way === 'words' ? {...active, ids: next} : {...active, ids: next, mode: active.mode === 'ai' ? 'mix' : active.mode});
    setMsg(active.way === 'line' && r.data === 'tomorrow' ? t('{0} komt vanaf morgen in de dagelijkse oefeningen.', titleOf(id)) : t('{0} komt in de volgende dagelijkse oefeningen.', titleOf(id)));
  }
  const list = (w: string[]) => new Intl.ListFormat(locale(), {type: 'conjunction'}).format(w);
  return <section className="wk-side" aria-label={t('Per onderwerp')}>
    <div className="card wk-topics"><h3>{t('Per onderwerp')} <small className="muted">{t('laatste {0} dagen', DAYS)}</small></h3>
      {err ? <p className="muted small" role="alert">{t('Er ging iets mis. Probeer het opnieuw.')}</p> : shown.length ? <ul>{shown.map(x => <li key={x.key}><span>{x.word ? t('Woordenschat') : x.topic}</span><b>{x.pct}%</b><i className={x.pct < 70 ? 'low' : ''} aria-hidden><span style={{width: x.pct + '%'}}/></i></li>)}</ul> : <p className="muted small">{t('Er zijn nog te weinig antwoorden voor een score per onderwerp.')}</p>}</div>
    {!err && <div className="card wk-advice"><h3><Target size={17} aria-hidden/> {t('Aanbevolen om te oefenen')}</h3>
      {adv.map(x => { const id = idOf(x), isOn = !!id && !!active?.ids.includes(id); return <article key={x.key}><b>{x.topic}</b>
        <p>{t('{0} van de {1} keer fout', x.wrong, x.answered)}{x.often.length > 0 && ', ' + t('vooral bij {0}', list(x.often))}</p>
        <div className="row">{id && active && (isOn ? <span className="wk-on"><Check size={15} aria-hidden/> {t('Staat aan bij de dagelijkse oefeningen')}</span> : <button type="button" className="button small" disabled={busy} onClick={() => void on(id)}><Flame size={15} aria-hidden/> {t('Dagelijks oefenen')}</button>)}
          <button type="button" className="button secondary small" onClick={() => onHomework(x.topic)}><BookOpen size={15} aria-hidden/> {t('Als huiswerk geven')}</button></div>
        {full === id && id && active && <div className="wk-swap" role="group" aria-label={t('Welk onderwerp mag eruit?')}><p>{t('Er staan al {0} onderwerpen aan. Welk onderwerp mag eruit?', active.ids.length)}</p>{active.ids.map(d => <button key={d} type="button" className="button secondary small" disabled={busy} onClick={() => void on(id, d)}>{titleOf(d)}</button>)}<button type="button" className="linklike small" onClick={() => setFull(null)}>{t('Annuleren')}</button></div>}
      </article>; })}
      {!adv.length && <p className="muted small">{hasEnough(scores) ? t('Geen onderwerp dat nu extra oefening nodig heeft.') : t('Er zijn nog te weinig antwoorden voor een advies. Daarvoor heeft {0} minstens 5 antwoorden over één onderwerp nodig.', name)}</p>}
      {msg && <p className="small" role="status">{msg}</p>}</div>}
  </section>;
}
