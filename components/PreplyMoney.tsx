'use client';
// v126 (owner): Preply lessons show what you really receive: the price on Preply minus the commission; trial lessons 0.
import {useState} from 'react';
import {Check} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale} from '../lib/i18n';
import {fmtPrice, normCur} from '../lib/billing';
import {minutesOf} from '../lib/lessons';
import type {PersonalEvent} from '../lib/agenda';
import {PREPLY_FEE, preplyMoney, preplyStudent, studentPrice, unpriced, type PreplyPrice} from '../lib/preply';
import {Sel} from './Dropdown';

const cents = (s: string) => { const n = Math.round(parseFloat(s.replace(',', '.')) * 100); return Number.isFinite(n) && n >= 0 && n <= 10000000 ? n : null; };
const pct = (s: string) => { const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null; };
const cur3 = (s: string) => { const c = normCur(s); return /^[A-Z]{3}$/.test(c) ? c : null; };
const last = (prices: PreplyPrice[]) => prices.find(p => p.price_cents != null);   // newest first
const FIX = () => t('Vul een geldig bedrag, een valuta (zoals USD) en een percentage in.');

/** In the details of one Preply lesson. */
export function PreplyLessonPrice({ev, prices, onSaved}: {ev: PersonalEvent; prices: PreplyPrice[]; onSaved: () => void}) {
  const m = preplyMoney(ev, prices), base = studentPrice(ev, prices), who = preplyStudent(ev.title), min = minutesOf(ev);
  const [edit, setEdit] = useState(false), [price, setPrice] = useState(m && !m.trial ? String(m.gross / 100) : '');
  const [cur, setCur] = useState(m?.currency || last(prices)?.currency || 'USD'), [fee, setFee] = useState(String(m && !m.trial ? m.fee : last(prices)?.fee_pct ?? PREPLY_FEE));
  const [scope, setScope] = useState(base ? 'from' : 'all'), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const run = async (fn: () => PromiseLike<{error: {message: string} | null}>) => { setBusy(true); setMsg(''); const {error} = await fn(); setBusy(false); if (error) setMsg(error.message); else onSaved(); };
  const trial = (on: boolean) => void run(() => supabase()!.rpc('set_preply_trial', {p_external: ev.external_id, p_trial: on}));
  const c = cents(price), f = pct(fee), k = cur3(cur);
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (c == null || !k || f == null) { setMsg(FIX()); return; }
    void run(() => supabase()!.rpc('set_preply_price', {p_scope: scope, p_student: who, p_external: ev.external_id, p_start: ev.starts_at, p_price: c, p_minutes: min, p_currency: k, p_fee: f}));
  }
  return <div className="ld-price preply-price">
    {m?.trial ? <p className="row"><span className="muted">{t('Proefles: je krijgt hier niets voor.')}</span><button className="linklike" disabled={busy} onClick={() => trial(false)}>{t('Toch geen proefles')}</button></p>
      : !edit ? <>
        <p className="row"><span className="muted">{t('Jij ontvangt')}</span><b>{m ? m.net ? fmtPrice(m.net, m.currency, locale()) : '0' : t('Nog niet ingesteld')}</b><button className="linklike" onClick={() => setEdit(true)}>{m ? t('Wijzigen') : t('Prijs instellen')}</button><button className="linklike" disabled={busy} onClick={() => trial(true)}>{t('Dit is een proefles')}</button></p>
        {m && m.gross > 0 && <p className="muted small">{t('{0} op Preply, min {1}% commissie', fmtPrice(m.gross, m.currency, locale()), m.fee)}</p>}</>
      : <form className="ld-price-form" onSubmit={save}>
        <span className="small">{t('Prijs op Preply voor deze les ({0} min)', min)}</span>
        <div className="row"><input className="field inline" inputMode="decimal" autoFocus value={price} onChange={e => setPrice(e.target.value)} placeholder="20" aria-label={t('Prijs op Preply voor deze les ({0} min)', min)}/>
          <input className="field inline cur" maxLength={3} value={cur} onChange={e => setCur(e.target.value.toUpperCase())} aria-label={t('Valuta')}/>
          <label className="row small">{t('Commissie %')} <input className="field inline cur" inputMode="decimal" value={fee} onChange={e => setFee(e.target.value)}/></label></div>
        <label className="row small">{t('Geldt voor')} <Sel className="field inline" value={scope} onChange={e => setScope(e.target.value)}>{base && <option value="from">{t('Vanaf deze les')}</option>}<option value="all">{t('Alle lessen van {0}', who)}</option><option value="one">{t('Alleen deze les')}</option></Sel></label>
        {c != null && f != null && k && c > 0 && <p className="small">{t('Jij ontvangt')}: <b>{fmtPrice(Math.round(c * (100 - f) / 100), k, locale())}</b></p>}
        <div className="row"><button className="button small" disabled={busy || !price.trim()}><Check size={14}/> {t('Opslaan')}</button><button type="button" className="linklike" onClick={() => setEdit(false)}>{t('Annuleren')}</button></div></form>}
    {msg && <p className="notice small" role="alert">{msg}</p>}
  </div>;
}

/** Above the agenda: every Preply student without a price in ONE list, so the teacher types each price once. */
export function PreplyPrices({events, prices, onSaved}: {events: PersonalEvent[]; prices: PreplyPrice[]; onSaved: () => void}) {
  const miss = unpriced(events, prices);
  const [open, setOpen] = useState(false), [val, setVal] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const [cur, setCur] = useState(last(prices)?.currency || 'USD'), [fee, setFee] = useState(String(last(prices)?.fee_pct ?? PREPLY_FEE));
  if (!miss.length) return null;
  const filled = miss.filter(x => val[x.name]?.trim());
  async function save(e: React.FormEvent) {
    e.preventDefault(); const k = cur3(cur), f = pct(fee);
    if (!k || f == null || filled.some(x => cents(val[x.name]) == null)) { setMsg(FIX()); return; }
    setBusy(true); setMsg('');
    const r = await Promise.all(filled.map(x => supabase()!.rpc('set_preply_price', {p_scope: 'all', p_student: x.name, p_external: '', p_start: null, p_price: cents(val[x.name]), p_minutes: x.minutes, p_currency: k, p_fee: f})));
    setBusy(false); const bad = r.find(x => x.error); if (bad?.error) setMsg(bad.error.message); else setOpen(false);
    onSaved();
  }
  return <section className="preply-prices">
    <div className="row between"><span>{t('Preply-leerlingen zonder prijs: {0}', miss.length)}</span><button type="button" className="button small secondary" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? t('Sluiten') : t('Prijzen invullen')}</button></div>
    {open && <form onSubmit={save}>
      <p className="muted small">{t('Vul de prijs in die op Preply staat; de commissie gaat er vanzelf af. Een proefles zet je op 0 door op die les te klikken.')}</p>
      <div className="row"><label className="row small">{t('Valuta')} <input className="field inline cur" maxLength={3} value={cur} onChange={e => setCur(e.target.value.toUpperCase())}/></label>
        <label className="row small">{t('Commissie %')} <input className="field inline cur" inputMode="decimal" value={fee} onChange={e => setFee(e.target.value)}/></label></div>
      <div className="pp-list">{miss.map(x => <label key={x.name}><b>{x.name}</b><input className="field inline" inputMode="decimal" value={val[x.name] || ''} onChange={e => setVal(v => ({...v, [x.name]: e.target.value}))} aria-label={t('Prijs op Preply voor {0}', x.name)}/><small className="muted">{t('per les van {0} min', x.minutes)}</small></label>)}</div>
      <button className="button small" disabled={busy || !filled.length}><Check size={14}/> {t('Opslaan')}</button>
    </form>}
    {msg && <p className="notice small" role="alert">{msg}</p>}
  </section>;
}
