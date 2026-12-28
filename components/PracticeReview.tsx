'use client';
// v211: on the teacher's page of a learner: what was practised in the last 14 days and what often goes wrong, in one look.
import {useEffect, useState} from 'react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {DAYS} from '../lib/work';
import {practiceReview, type Review} from '../lib/practiceReview';
import type {AttemptRow} from '../lib/practiceResults';

export function PracticeReview({studentId, onAll}: {studentId: string; /** opens the page with every answer */ onAll: () => void}) {
  const [d, setD] = useState<{r: Review; terms: Map<string, string>} | null | 'error'>(null);
  useEffect(() => { let off = false; setD(null); void (async () => {
    const db = supabase()!, a = await db.from('practice_attempts').select('created_at,day,source,item_kind,ref,vocab_id,topic,direction,prompt,answer,correct,result').eq('student_id', studentId).in('source', ['daily', 'errors']).gte('created_at', new Date(Date.now() - DAYS * 864e5).toISOString()).order('created_at', {ascending: false}).limit(1000);
    if (off) return; if (a.error) { setD('error'); return; }
    const r = practiceReview((a.data || []) as unknown as AttemptRow[]), v = r.words.length ? await db.from('vocab_items').select('id,term').in('id', r.words.map(w => w.id)) : null;
    if (!off) setD({r, terms: new Map(((v?.data || []) as {id: string; term: string}[]).map(x => [x.id, x.term]))}); })(); return () => { off = true; }; }, [studentId]);
  if (d === null) return <div className="loader small"/>;
  if (d === 'error') return <p className="muted small" role="alert">{t('Er ging iets mis. Probeer het opnieuw.')}</p>;
  const {r, terms} = d, words = r.words.filter(w => terms.has(w.id)); if (!r.answered) return null;   // the lines around it already say that nothing was done
  return <div className="prv">
    <h4>{t('Gaat vaak fout')} <small className="muted">{t('laatste {0} dagen', DAYS)}</small></h4>
    {r.wrong.length > 0 && <ul className="prv-wrong">{r.wrong.map(p => <li key={p.topic}><b>{t(p.topic)}</b><span className="prv-n">{t('{0} van de {1} keer fout', p.wrong, p.answered)}</span>
      {p.example && <small>{p.example.given && <><span className="muted">{t('Schreef:')}</span> {p.example.given} <span aria-hidden>·</span> </>}<span className="muted">{t('Goed is:')}</span> <b>{p.example.correct}</b></small>}</li>)}</ul>}
    {words.length > 0 && <><p className="small muted">{t('Moeilijke woorden')}</p><ul className="chips">{words.map(w => <li key={w.id}><b>{terms.get(w.id)}</b> <small className="muted">{t('{0} van de {1} keer fout', w.wrong, w.answered)}</small></li>)}</ul></>}
    {!r.wrong.length && !words.length && <p className="muted small">{t('Er is niets dat vaker dan één keer fout ging.')}</p>}
    <h4>{t('Geoefend')}</h4>
    <p className="small">{r.days === 1 ? t('{0} vragen op één dag, {1}% goed', r.answered, r.pct) : t('{0} vragen op {1} dagen, {2}% goed', r.answered, r.days, r.pct)}</p>
    <ul className="chips">{r.wordCount > 0 && <li>{t('Woorden')} <small className="muted">{r.wordCount}</small></li>}{r.practised.slice(0, 8).map(p => <li key={p.topic}>{t(p.topic)} <small className="muted">{p.answered}×</small></li>)}</ul>
    <button type="button" className="linklike small" onClick={onAll}>{t('Alle antwoorden bekijken')}</button>
  </div>;
}
