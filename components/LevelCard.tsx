'use client';
// v254 (owner): the teacher sees which level the daily exercises have, where the app went one step back and when another level fits
// better. Everything is counted from stored answers (no AI). The app never changes the level of the learner: that is one tap here.
import {useCallback, useEffect, useState} from 'react';
import {Check, Gauge} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {ENOUGH, levelAdvice, levelName, type Result} from '../lib/wordex/adapt';
import {loadResults} from '../lib/wordex/results';
import {hasTopics, readyTopics, TOPICS, topicTitle} from '../lib/wordex/topics';

type Data = {results: Result[]; on: boolean; chosen: number; topics: boolean};
export function LevelCard({studentId, lang, level, name}: {studentId: string; lang: string; level?: string | null; name: string}) {
  const [d, setD] = useState<Data | null>(null), [now, setNow] = useState(level || ''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => { setNow(level || ''); }, [level]);
  const load = useCallback(async () => {
    const db = supabase()!, [results, w, s] = await Promise.all([loadResults(db, studentId, lang, new Date().toLocaleDateString('en-CA'), false), db.from('word_practice').select('enabled').eq('student_id', studentId).maybeSingle(), db.from('student_topics').select('topic').eq('student_id', studentId)]);
    setD({results, on: !w.error && !!w.data?.enabled, topics: !w.error && hasTopics(lang), chosen: readyTopics((s.data || []).map(x => String(x.topic)), lang).length});
  }, [studentId, lang]);
  useEffect(() => { void load().catch(() => undefined); }, [load]);
  if (!d) return null;
  if (!now) return <div className="card wk-advice wk-level"><h3><Gauge size={17} aria-hidden/> {t('Niveau van de oefeningen')}</h3><p>{t('Kies bij Instellingen eerst een niveau voor {0}. Tot die tijd zijn de oefeningen op A1.', name)}</p></div>;
  const x = levelAdvice(d.results, now), title = (k: string) => t(TOPICS.some(y => y.code === k) ? topicTitle(k) : k);
  async function toLevel(l: string) {
    setBusy(true); setMsg(''); const r = await supabase()!.from('students').update({level: l}).eq('id', studentId).select('id'); setBusy(false);
    if (r.error || !r.data?.length) { setMsg(t('Opslaan is niet gelukt. Probeer het opnieuw.')); return; } setNow(l); setMsg(t('{0} staat nu op {1}. De volgende dagelijkse oefeningen zijn op dat niveau.', name, l));
  }
  async function fixedOn() {
    setBusy(true); setMsg(''); const r = await supabase()!.rpc('set_word_practice_enabled', {p_student: studentId, p_on: true}); setBusy(false);
    if (r.error) { setMsg(t('Opslaan is niet gelukt. Probeer het opnieuw.')); return; } setD({...d!, on: true}); setMsg(t('Aangezet. {0} krijgt ze vanaf de volgende dagelijkse oefeningen.', name));
  }
  return <div className="card wk-advice wk-level"><h3><Gauge size={17} aria-hidden/> {t('Niveau van de oefeningen')} <span className="tag">{levelName(now)}</span></h3>
    <p>{x.seen ? t('Zinnen op {0}: {1} van de laatste {2} goed.', x.level, x.right, x.seen) : t('Nog geen antwoorden op zinnen van {0}.', x.level)}{!x.advice && x.seen < ENOUGH && <> <span className="muted">{t('Na {0} antwoorden zie je hier of dit niveau past.', ENOUGH)}</span></>}</p>
    {x.advice && x.to && <article><b>{x.advice === 'up' ? t('{0} lijkt klaar voor {1}', name, x.to) : t('{0} is nog lastig voor {1}', x.level, name)}</b>
      <p>{x.advice === 'up' ? t('Bijna alles op {0} gaat goed.', x.level) : t('Meer dan de helft gaat fout. Kijk of {0} beter past.', x.to)}</p>
      <div className="row"><button type="button" className="button small" disabled={busy} onClick={() => void toLevel(x.to!)}>{t('Zet op {0}', x.to)}</button></div></article>}
    {d.on && x.hard.slice(0, 4).map(h => <article key={h.topic}><b>{title(h.topic)}</b><p>{t('{0} van de laatste {1} fout. {2} krijgt hier nu makkelijkere oefeningen bij, tot het weer goed gaat.', h.wrong, h.seen, name)}</p></article>)}
    {d.on && !d.chosen && <p className="muted small">{t('Je hebt geen grammatica gekozen. De app kiest elke dag 2 onderwerpen van niveau {0}.', levelName(now))}</p>}
    {!d.on && d.topics && <article><b>{t('Vaste zinnen staan uit')}</b><p>{t('Zet ze aan voor meer oefeningen die precies bij {0} passen. Ze zijn nagekeken en kosten niets.', levelName(now))}</p>
      <div className="row"><button type="button" className="button small" disabled={busy} onClick={() => void fixedOn()}><Check size={15} aria-hidden/> {t('Vaste zinnen aanzetten')}</button></div></article>}
    {msg && <p className="small" role="status">{msg}</p>}
  </div>;
}
