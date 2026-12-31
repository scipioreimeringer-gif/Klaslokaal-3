'use client';
// v252: the words a student practised in a game, for the teacher: a few at first, the whole list with one tap.
import {useEffect, useMemo, useState} from 'react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {FEW, gameWords, periodOf, type Logged, type Play} from '../lib/gameWords';
import {Gapped} from './ExerciseBits';

type Vocab = Map<string, {term: string; translation: string}>;
export function GameWords({studentId, plays}: {studentId: string; plays: Play[]}) {
  const [old, setOld] = useState<{log: Logged[]; vocab: Vocab} | null>(null), [failed, setFailed] = useState(false), [all, setAll] = useState(false);
  const ids = plays.map(p => p.id).join(','), period = useMemo(() => periodOf(plays), [ids]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!period) return; let off = false; setFailed(false);
    void (async () => {
      const db = supabase()!, r = await db.from('practice_attempts').select('source,result,vocab_id,direction,prompt,correct,created_at').eq('student_id', studentId).in('source', period.kinds).gte('created_at', period.from).lte('created_at', period.to).order('created_at').limit(1000);
      const log = (r.data || []) as Logged[], need = [...new Set(log.flatMap(a => (a.vocab_id ? [a.vocab_id] : [])))].slice(0, 300);
      const v = need.length ? await db.from('vocab_items').select('id,term,translation').in('id', need) : null; if (off) return;
      if (r.error) setFailed(true);
      setOld({log, vocab: new Map(((v?.data || []) as {id: string; term: string; translation: string}[]).map(x => [x.id, x]))});
    })();
    return () => { off = true; };
  }, [studentId, period]);
  const {words, lost} = useMemo(() => gameWords(plays, old?.log, old?.vocab), [ids, old]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!plays.length) return null;
  if (period && !old) return <div className="loader small"/>;
  if (failed) return <p className="muted small">{t('Er ging iets mis. Probeer het opnieuw.')}</p>;
  return <div className="gw">
    {words.length > 0 && <ul className="gw-list">{(all ? words : words.slice(0, FEW)).map(w => <li key={w.key} className={w.missed ? 'miss' : ''}><span className="gw-w"><b><Gapped text={w.term}/></b>{w.meaning && <small>{w.meaning}</small>}</span><span className="gw-r">{w.missed ? t('Nog oefenen') : t('Goed')}</span></li>)}</ul>}
    {words.length > FEW && <button type="button" className="button secondary small" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('Minder tonen') : t('Alles tonen ({0})', words.length)}</button>}
    {lost > 0 && <p className="muted small">{words.length ? t('Bij {0} oudere kaarten is het woord niet bewaard.', lost) : t('Van deze oudere ronde zijn de woorden niet bewaard. Bij nieuwe rondes zie je ze wel.')}</p>}
  </div>;
}
