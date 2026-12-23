'use client';
// v142 (owner): the lesson price, on the student's page (standard price) and in the agenda (one lesson, several, or from here on).
import {useCallback, useEffect, useState} from 'react';
import {Check, Euro} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale} from '../lib/i18n';
import {fmtPrice, normCur, PAY_LABEL, type Tariff} from '../lib/billing';
import {applyPrice, priceCents, type PriceScope} from '../lib/pricing';
import type {Lesson} from '../lib/lessons';
import {Sel} from './Dropdown';

const day = (s: string) => new Date(s).toLocaleString(locale(), {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
const done = (n: number) => n === 1 ? t('Opgeslagen. 1 les aangepast.') : t('Opgeslagen. {0} lessen aangepast.', n);

function Fields({price, cur, setPrice, setCur}: {price: string; cur: string; setPrice: (s: string) => void; setCur: (s: string) => void}) {
  return <div className="row"><input className="field inline" inputMode="decimal" autoFocus value={price} onChange={e => setPrice(e.target.value)} placeholder="45" aria-label={t('Prijs per les')}/>
    <input className="field inline cur" maxLength={3} value={cur} onChange={e => setCur(e.target.value.toUpperCase())} aria-label={t('Valuta')}/></div>;
}
/** The amount and currency as typed, or null when it is not a valid price. */
const read = (price: string, cur: string) => { const cents = priceCents(price), currency = normCur(cur || 'EUR'); return cents != null && /^[A-Z]{3}$/.test(currency) ? {cents, currency} : null; };

/** On the student's page: the standard price. Paid and past lessons keep what they had. */
export function StudentPrice({studentId}: {studentId: string}) {
  const [tariff, setTariff] = useState<Tariff | null | undefined>(undefined), [edit, setEdit] = useState(false), [price, setPrice] = useState(''), [cur, setCur] = useState('EUR');
  const [scope, setScope] = useState<PriceScope>('coming'), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const load = useCallback(async () => { const r = await supabase()!.from('student_billing').select('price_cents,currency').eq('student_id', studentId).maybeSingle(); if (r.error) setMsg(r.error.message); else setTariff((r.data as Tariff | null) || null); }, [studentId]);
  useEffect(() => { void load(); }, [load]);
  const has = tariff?.price_cents != null;
  function open() { setPrice(has ? String(tariff!.price_cents! / 100) : ''); setCur(tariff?.currency || 'EUR'); setScope('coming'); setMsg(''); setEdit(true); }
  async function save(e: React.FormEvent) {
    e.preventDefault(); const v = read(price, cur); if (!v) { setMsg(t('Vul een geldig bedrag in.')); return; }
    setBusy(true); setMsg(''); const r = await applyPrice(supabase()!, {student: studentId, scope, ...v}); setBusy(false);
    if (r.error) { setMsg(r.error); return; }
    setEdit(false); setMsg(done(r.count)); void load();
  }
  return <div className="ld-price student-price">
    {!edit ? <p className="row"><Euro size={15} aria-hidden/><span className="muted">{t('Lesprijs')}</span><b>{tariff === undefined ? '…' : has ? fmtPrice(tariff!.price_cents, tariff!.currency, locale()) : t('Nog niet ingesteld')}</b><button type="button" className="linklike" disabled={tariff === undefined} onClick={open}>{has ? t('Wijzigen') : t('Prijs instellen')}</button></p>
      : <form className="ld-price-form" onSubmit={e => void save(e)}><span className="small">{t('Prijs per les')}</span><Fields {...{price, cur, setPrice, setCur}}/>
        {has && <label className="row small">{t('Geldt voor')} <Sel className="field inline" value={scope} onChange={e => setScope(e.target.value as PriceScope)}><option value="coming">{t('Alle komende lessen')}</option><option value="new">{t('Alleen nieuwe lessen')}</option></Sel></label>}
        <p className="muted small">{t('Betaalde lessen en lessen die al geweest zijn houden hun prijs.')}</p>
        <div className="row"><button className="button small" disabled={busy || !price.trim()}><Check size={14}/> {t('Opslaan')}</button><button type="button" className="linklike" onClick={() => setEdit(false)}>{t('Annuleren')}</button></div></form>}
    {msg && <p className="notice small" role="status">{msg}</p>}
  </div>;
}

type Row = Pick<Lesson, 'id' | 'starts_at' | 'payment_status' | 'price_cents' | 'currency'>;
/** v88 teacher only, in the lesson details: this lesson, this one and later, or the lessons you tick. */
export function LessonPrice({lesson: l, onChanged}: {lesson: Lesson; onChanged: () => void}) {
  const shown = fmtPrice(l.price_cents, l.currency, locale());
  const [edit, setEdit] = useState(false), [price, setPrice] = useState(l.price_cents != null ? String(l.price_cents / 100) : ''), [cur, setCur] = useState(l.currency || 'EUR');
  const [scope, setScope] = useState<PriceScope>(shown ? 'one' : 'from'), [rows, setRows] = useState<Row[] | null>(null), [sel, setSel] = useState<string[]>([l.id]), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  async function choose(v: PriceScope) {
    setScope(v); if (v !== 'pick' || rows) return;
    const since = new Date(Math.min(Date.now(), Date.parse(l.starts_at)) - 60 * 86400e3).toISOString();
    const r = await supabase()!.from('lessons').select('id,starts_at,payment_status,price_cents,currency').eq('student_id', l.student_id).neq('status', 'cancelled').gte('starts_at', since).order('starts_at').limit(200);
    if (r.error) setMsg(r.error.message); else setRows((r.data || []) as Row[]);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); const v = read(price, cur); if (!v) { setMsg(t('Vul een geldig bedrag in.')); return; }
    setBusy(true); setMsg(''); const r = await applyPrice(supabase()!, {student: l.student_id, scope, ...v, lesson: l, ids: sel}); setBusy(false);
    if (r.error) { setMsg(r.error); return; }
    setEdit(false); setRows(null); setMsg(done(r.count)); onChanged();
  }
  return <div className="ld-price">
    {!edit ? <p className="row"><span className="muted">{t('Lesprijs')}</span><b>{shown || t('Nog niet ingesteld')}</b><button type="button" className="linklike" onClick={() => { setMsg(''); setEdit(true); }}>{shown ? t('Wijzigen') : t('Prijs instellen')}</button></p>
      : <form className="ld-price-form" onSubmit={e => void save(e)}><Fields {...{price, cur, setPrice, setCur}}/>
        <label className="row small">{t('Geldt voor')} <Sel className="field inline" value={scope} onChange={e => void choose(e.target.value as PriceScope)}><option value="one">{t('Alleen deze les')}</option><option value="from">{t('Deze les en alle lessen erna')}</option><option value="pick">{t('Lessen die ik kies')}</option></Sel></label>
        {scope === 'from' && <p className="muted small">{t('Dit wordt ook de vaste prijs van deze leerling. Lessen die al betaald zijn houden hun prijs.')}</p>}
        {scope === 'pick' && (rows ? <div className="price-pick" role="group" aria-label={t('Lessen die ik kies')}>{rows.map(x => <label key={x.id} className="row small"><input type="checkbox" checked={sel.includes(x.id)} onChange={e => setSel(s => e.target.checked ? [...s, x.id] : s.filter(i => i !== x.id))}/><span>{day(x.starts_at)}</span><span className="muted">{[fmtPrice(x.price_cents, x.currency, locale()), x.payment_status === 'paid' ? t(PAY_LABEL.paid) : ''].filter(Boolean).join(' · ')}</span></label>)}</div> : <div className="loader small"/>)}
        <div className="row"><button className="button small" disabled={busy || !price.trim() || (scope === 'pick' && (!rows || !sel.length))}><Check size={14}/> {t('Opslaan')}</button><button type="button" className="linklike" onClick={() => setEdit(false)}>{t('Annuleren')}</button></div></form>}
    {msg && <p className="notice small" role="status">{msg}</p>}
  </div>;
}
