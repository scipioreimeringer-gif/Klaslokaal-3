'use client';
// v144 (owner): prepaid lesson packages next to the lesson price. Counted in minutes, so 25 and 50 minute lessons both fit.
import {useCallback, useEffect, useState} from 'react';
import {Check, Package} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale} from '../lib/i18n';
import {fmtPrice, normCur} from '../lib/billing';
import {priceCents, share} from '../lib/pricing';
import {Sel} from './Dropdown';

type Row = {id: string; record_id: string | null; lessons_total: number; unit_minutes: number; minutes_left: number; price_cents: number; currency: string; last_lesson: string | null};
const LENGTHS = [25, 30, 45, 50, 60, 90];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function StudentPackages({studentId}: {studentId: string}) {
  const [rows, setRows] = useState<Row[] | null>(null), [missing, setMissing] = useState(false), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const [n, setN] = useState('10'), [min, setMin] = useState(50), [total, setTotal] = useState(''), [cur, setCur] = useState('EUR'), [from, setFrom] = useState(today), [paid, setPaid] = useState(today);
  const load = useCallback(async () => {
    const r = await supabase()!.rpc('package_overview', {sid: studentId});
    if (r.error) { setMissing(/package_overview/.test(r.error.message)); if (!/package_overview/.test(r.error.message)) setMsg(r.error.message); setRows([]); } else setRows((r.data || []) as Row[]);
  }, [studentId]);
  useEffect(() => { void load(); }, [load]);
  const lessons = /^\d+$/.test(n.trim()) ? +n : 0, cents = priceCents(total), currency = normCur(cur || 'EUR'), valid = lessons >= 1 && lessons <= 200 && cents != null && /^[A-Z]{3}$/.test(currency) && !!from && !!paid;
  const money = (c: number) => fmtPrice(c, currency, locale());
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!valid) { setMsg(t('Vul het aantal lessen en een geldig bedrag in.')); return; }
    setBusy(true); setMsg('');
    const args = {p_student: studentId, p_lessons: lessons, p_minutes: min, p_total_cents: cents, p_currency: currency, p_from: from === today() ? new Date().toISOString() : new Date(from + 'T00:00:00').toISOString()};
    let r = await supabase()!.rpc('buy_package_on', {...args, p_paid_on: paid});                  // v168: with the day it was paid
    if (r.error && /buy_package_on/.test(r.error.message)) { if (paid !== today()) { setBusy(false); setMsg(t('Voer eerst supabase/v168.sql uit.')); return; } r = await supabase()!.rpc('buy_package', args); }
    const {data, error} = r;
    setBusy(false); if (error) { setMsg(error.message); return; }
    setOpen(false); setTotal(''); setMsg(t('Pakket opgeslagen. {0} geplande lessen staan nu op betaald. Nieuwe lessen gaan er vanzelf af.', Number(data) || 0)); void load();
  }
  async function undo(r: Row) {
    if (!r.record_id || !confirm(t('Dit pakket verwijderen? De lessen uit dit pakket staan dan weer open, met hun oude prijs.'))) return;
    setBusy(true); const {error} = await supabase()!.rpc('void_payment', {p_record: r.record_id}); setBusy(false); setMsg(error ? error.message : t('Pakket verwijderd.')); void load();
  }
  if (!rows) return null;
  const num = (m: number, unit: number) => (m / unit).toLocaleString(locale(), {maximumFractionDigits: 1});
  return <div className="ld-price student-packs">
    {rows.filter((r, i) => r.minutes_left > 0 || i === 0).map(r => <p key={r.id} className="row"><Package size={15} aria-hidden/><span className="muted">{t('Pakket {0} × {1} min', r.lessons_total, r.unit_minutes)}</span>
      <b>{r.minutes_left > 0 ? t('nog {0} van {1} lessen vrij', num(r.minutes_left, r.unit_minutes), r.lessons_total) : t('helemaal ingepland')}</b><span className="muted">{fmtPrice(r.price_cents, r.currency, locale())}{r.last_lesson ? ' · ' + t('ingepland t/m {0}', new Date(r.last_lesson).toLocaleDateString(locale(), {day: 'numeric', month: 'short'})) : ''}</span>
      <button type="button" className="linklike" disabled={busy} onClick={() => void undo(r)}>{t('Verwijderen')}</button></p>)}
    {missing ? <p className="muted small">{t('Pakketten: voer eerst supabase/v144.sql uit.')}</p> : !open ? <p className="row">{!rows.length && <><Package size={15} aria-hidden/><span className="muted">{t('Pakket')}</span></>}<button type="button" className="linklike" onClick={() => { setMsg(''); setOpen(true); }}>{t('Betaald pakket toevoegen')}</button></p>
      : <form className="ld-price-form" onSubmit={e => void save(e)}>
        <div className="row pack-fields"><label className="stack small">{t('Aantal lessen')}<input className="field inline" inputMode="numeric" autoFocus value={n} onChange={e => setN(e.target.value)}/></label>
          <label className="stack small">{t('Lesduur')}<Sel className="field inline" value={min} onChange={e => setMin(+e.target.value)} aria-label={t('Lesduur')}>{LENGTHS.map(m => <option key={m} value={m}>{t('{0} min', m)}</option>)}</Sel></label>
          <label className="stack small">{t('Totaalprijs')}<input className="field inline" inputMode="decimal" value={total} onChange={e => setTotal(e.target.value)} placeholder="400"/></label>
          <label className="stack small">{t('Valuta')}<input className="field inline cur" maxLength={3} value={cur} onChange={e => setCur(e.target.value.toUpperCase())}/></label>
          <label className="stack small">{t('Betaald op')}<input className="field inline" type="date" value={paid} max={today()} onChange={e => setPaid(e.target.value)}/></label>
          <label className="stack small">{t('Voor lessen vanaf')}<input className="field inline" type="date" value={from} onChange={e => setFrom(e.target.value)}/></label></div>
        {valid && <p className="small">{[...new Set([min, 25, 50])].sort((a, b) => b - a).map(m => t('{0} min = {1}', m, money(share(cents!, lessons, min, m)))).join(' · ')}</p>}
        <p className="muted small">{t('De eerstvolgende onbetaalde lessen komen op betaald. Een kortere les telt voor minder. Bij annuleren komt de les terug in het pakket.')}</p>
        <div className="row"><button className="button small" disabled={busy || !valid}><Check size={14}/> {t('Opslaan')}</button><button type="button" className="linklike" onClick={() => setOpen(false)}>{t('Annuleren')}</button></div></form>}
    {msg && <p className="notice small" role="status">{msg}</p>}
  </div>;
}
