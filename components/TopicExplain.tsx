'use client';
// v100: "Uitleg" of one curriculum topic in the explanation language; example sentences stay in the target language.
// Nothing is fetched or generated until the user clicks; a stored explanation (topic_explanations) is shown first,
// otherwise the AI makes it once (cached per student, topic and language).
import {useState} from 'react';
import {BookOpen} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {NATIVE, t, type Lang} from '../lib/i18n';
import {topicInfo} from '../lib/curriculum/topics';

type Body = {summary: string; rules: string[]; examples: {sentence: string; translation: string}[]; pitfalls: string[]};

export function TopicExplain({studentId, code, lang}: {studentId: string; code: string; lang: string}) {
  const [state, setState] = useState<{lang: string; body: Body} | 'busy' | null>(null);
  const [err, setErr] = useState('');
  const body = state && state !== 'busy' && state.lang === lang ? state.body : null;
  // an explanation stored without examples falls back to the curriculum's own target-language examples
  const withEx = (b: Body): Body => b.examples?.length ? b : {...b, examples: (topicInfo(code)?.ex || []).map(sentence => ({sentence, translation: ''}))};
  async function load() {
    setErr(''); setState('busy');
    try {
      const db = supabase()!;
      const c = await db.from('topic_explanations').select('body').eq('student_id', studentId).eq('code', code).eq('lang', lang).maybeSingle();
      if (c.data?.body) { setState({lang, body: withEx(c.data.body as Body)}); return; }
      const r = await authFetch(db, '/api/ai/topic-explain', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({studentId, code, lang})});
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j as {error?: string}).error || t('Fout {0}', r.status));
      setState({lang, body: withEx(j as Body)});
    } catch (e) { setErr((e as Error).message); setState(null); }
  }
  if (!body) return <div className="row wrap nt2-acts">
    <button type="button" className="button small secondary" disabled={state === 'busy'} onClick={() => void load()}>
      <BookOpen size={13}/> {state === 'busy' ? t('Uitleg wordt gemaakt…') : t('Uitleg in {0}', NATIVE[lang as Lang] || lang)}</button>
    {err && <small className="muted" role="alert">{err}</small>}</div>;
  return <div className="topic-explain" lang={lang === 'pt' ? 'pt-BR' : lang}>
    <p>{body.summary}</p>
    {body.rules.length > 0 && <ul>{body.rules.map(r => <li key={r}>{r}</li>)}</ul>}
    {body.examples.length > 0 && <ul className="te-ex">{body.examples.map(e => <li key={e.sentence}><b>{e.sentence}</b> {e.translation && <span className="muted">— {e.translation}</span>}</li>)}</ul>}
    {body.pitfalls.length > 0 && <p className="nt2-errs"><b>{t('Veelgemaakte fouten')}:</b> {body.pitfalls.join(' · ')}</p>}
    <small className="muted">{t('Uitleg gemaakt met AI. Alleen de docent bepaalt de beheersing.')}</small>
  </div>;
}
