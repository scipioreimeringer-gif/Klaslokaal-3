'use client';
// v85: sends unexpected errors of logged-in users to public.client_errors (only the admin can read them, Beheer page).
// Cheap and private: no lesson content, max 5 reports per page load, the same message only once, nothing when the
// table does not exist yet (supabase/v85.sql not run). The classroom iframe reports through window.__teachyReportError.
import {useEffect,useState} from 'react';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {useAuth} from './Auth';

import {groupErrors, ignorable, type ErrorRow as Row} from '../lib/clientErrors';

/** Beheer page: error reports of the last 30 days (admin only, RLS). */
export function AdminErrors() {
  const [rows, setRows] = useState<Row[] | null>(null); const [err, setErr] = useState('');
  const load = async () => { const r = await supabase()!.from('client_errors').select('message,source,path,created_at').order('created_at', {ascending: false}).limit(500);
    if (r.error) { setErr(/client_errors/.test(r.error.message) ? t('Voer eerst supabase/v85.sql uit.') : r.error.message); setRows([]); } else setRows((r.data || []) as Row[]); };
  useEffect(() => { void load(); }, []);
  const clear = async () => { await supabase()!.from('client_errors').delete().gte('created_at', '1970-01-01'); await load(); };
  const groups = groupErrors(rows || []);
  return <section className="panel" style={{padding: 24, marginTop: 16}}>
    <div className="row between"><div><h2 style={{margin: 0}}>{t('Foutmeldingen')}</h2><p className="muted small" style={{margin: '4px 0 0'}}>{t('Fouten van de laatste 30 dagen in de app en het klaslokaal (alleen voor jou).')}</p></div>
      {groups.length > 0 && <button className="button secondary small" onClick={() => void clear()}>{t('Lijst leegmaken')}</button>}</div>
    {err && <div className="notice">{err}</div>}
    {rows === null ? <div className="loader small"/> : !groups.length ? <p className="muted">{t('Geen foutmeldingen.')}</p> :
      <ul style={{listStyle: 'none', padding: 0, margin: '12px 0 0', display: 'grid', gap: 8}}>{groups.slice(0, 40).map(g => <li key={g.message} style={{padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 10}}>
        <div className="row between" style={{gap: 10}}><code style={{fontSize: 12.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word'}}>{g.message}</code><b style={{whiteSpace: 'nowrap'}}>{g.count}×</b></div>
        <small className="muted">{new Date(g.last).toLocaleString(locale())} · {[...g.sources].join(', ')} · {[...g.paths].slice(0, 3).join(', ')}</small></li>)}</ul>}
  </section>;
}

const cut = (s: unknown, n: number) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function ErrorReporter() {
  const {user} = useAuth();
  useEffect(() => {
    if (!user) return;
    const db = supabase(); if (!db) return;
    const seen = new Set<string>(); let sent = 0, off = false;
    const report = (message: unknown, stack?: unknown, source: 'app' | 'classroom' = 'app') => {
      const m = cut(message, 500); if (off || sent >= 5 || ignorable(m) || seen.has(m)) return;
      seen.add(m); sent++;
      void db.from('client_errors').insert({message: m, stack: cut(stack, 2000) || null, source, path: cut(location.pathname, 300), ua: cut(navigator.userAgent, 300)})
        .then(r => { if (r.error) off = true; }, () => { off = true; });
    };
    const onErr = (e: ErrorEvent) => report(e.message || e.error?.message, e.error?.stack);
    const onRej = (e: PromiseRejectionEvent) => { const r = e.reason as {message?: string; stack?: string} | string; report(typeof r === 'string' ? r : r?.message, typeof r === 'string' ? '' : r?.stack); };
    window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onRej);
    (window as unknown as {__teachyReportError?: (m: string, s?: string) => void}).__teachyReportError = (m, s) => report(m, s, 'classroom');
    return () => { window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej); delete (window as unknown as {__teachyReportError?: unknown}).__teachyReportError; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
