'use client';
// v170: written feedback on handed-in homework (moved here from app/huiswerk-client.tsx, same functions).
import {useState} from 'react';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {t} from '../lib/i18n';
import type {Submission} from '../lib/work';

export function HomeworkFile({sub, teacher}: {sub: Submission; teacher: boolean}) {
  const [msg, setMsg] = useState(''); if (!sub.file_path) return null;
  async function open() {
    const db = supabase()!;
    if (teacher) { const res = await authFetch(db, '/api/homework-file', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({submissionId: sub.id})}); const j = await res.json().catch(() => ({error: t('Fout {0}', res.status)})); if (j.url) window.open(j.url, '_blank', 'noopener,noreferrer'); else setMsg(j.error || t('Bestand niet beschikbaar')); }
    else { const {data, error} = await db.storage.from('homework').createSignedUrl(sub.file_path!, 60); if (error) setMsg(error.message); else window.open(data.signedUrl, '_blank', 'noopener,noreferrer'); }
  }
  return <><button type="button" className="button secondary small" onClick={() => void open()}>{t('Open bijlage:')} {sub.file_name}</button>{msg && <p className="notice small">{msg}</p>}</>;
}
export function FeedbackForm({sub, onSaved}: {sub: Submission; onSaved: () => void}) {
  const [text, setText] = useState(sub.teacher_feedback ?? ''), [draft, setDraft] = useState<string | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function generate() {
    setBusy(true); const res = await authFetch(supabase()!, '/api/homework-ai', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({submissionId: sub.id})}); const j = await res.json().catch(() => ({error: t('Fout {0}', res.status)})); setBusy(false);
    if (!res.ok) { setMsg(j.error || t('AI-fout')); return; } setDraft(j.feedback); setText(j.feedback); setMsg(t('AI-concept gemaakt. Lees de tekst na voor je hem stuurt.'));
  }
  async function save(publish: boolean) { setBusy(true); const {error} = await supabase()!.rpc('save_homework_review', {sid: sub.id, draft, feedback: text, publish}); setBusy(false); setMsg(error ? error.message : publish ? t('Feedback verstuurd') : t('Conceptfeedback opgeslagen')); if (!error) onSaved(); }
  return <details className="wk-fb" open={!!sub.teacher_feedback || undefined}><summary>{sub.feedback_published_at ? t('Jouw feedback') : t('Feedback geven')}</summary>
    <textarea className="field" rows={5} placeholder={t('Schrijf feedback voor je leerling')} aria-label={t('Schrijf feedback voor je leerling')} value={text} onChange={e => setText(e.target.value)}/>
    <div className="row"><button type="button" className="button secondary small" disabled={busy} onClick={() => void generate()}>{t('AI-conceptfeedback maken (tekst)')}</button><button type="button" className="button secondary small" disabled={busy} onClick={() => void save(false)}>{t('Bewaar concept')}</button><button type="button" className="button small" disabled={busy} onClick={() => void save(true)}>{t('Stuur naar je leerling')}</button></div>
    {msg && <p className="muted small" role="status">{msg}</p>}</details>;
}
