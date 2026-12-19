'use client';
// v131 (teacher): a brother or sister on the same e-mail address. This profile keeps everything; the new one starts empty.
import {useState} from 'react';
import {UsersRound} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {Sel} from './Dropdown';
import {LEVELS} from '../lib/languages';
import type {StudentRecord} from '../lib/data';
import {t} from '../lib/i18n';

export function SiblingForm({s, onDone, onClose}: {s: StudentRecord; onDone: (id: string, name: string) => void; onClose: () => void}) {
  const [own, setOwn] = useState(s.name), [name, setName] = useState(''), [level, setLevel] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  async function save() {
    setBusy(true); setMsg('');
    const {data, error} = await supabase()!.rpc('teacher_add_sibling', {p_source: s.id, p_name: name, p_source_name: own, p_level: level});
    setBusy(false);
    if (error) { setMsg(/NAME_EXISTS/.test(error.message) ? t('Geef ze allebei een eigen naam.') : /INVALID_NAME/.test(error.message) ? t('Vul een naam in.') : /teacher_add_sibling|schema cache|does not exist/i.test(error.message) ? t('Voer eerst supabase/v131.sql uit.') : error.message); return; }
    onDone(data as string, name.trim());
  }
  return <section className="card sibling-form"><h3><UsersRound size={17}/> {t('Broer of zus toevoegen')}</h3>
    <p className="muted">{t('Zelfde e-mailadres en dezelfde login, maar een eigen profiel, eigen lessen en een eigen klaslokaal. De ouder hoeft niets te doen.')}</p>
    <form className="sib-grid" onSubmit={e => { e.preventDefault(); void save(); }}>
      <label className="stack"><span className="label">{t('Dit profiel is van')}</span><input className="field" value={own} maxLength={80} required onChange={e => setOwn(e.target.value)}/><small className="muted">{t('Houdt alle lessen, woorden en betalingen tot nu toe.')}</small></label>
      <label className="stack"><span className="label">{t('Nieuw profiel voor')}</span><input className="field" value={name} maxLength={80} required autoFocus onChange={e => setName(e.target.value)}/><small className="muted">{t('Begint leeg, met een eigen niveau.')}</small></label>
      <label className="stack"><span className="label">{t('Niveau')}</span><Sel className="field" value={level} onChange={e => setLevel(e.target.value)}><option value="">{t('Weet ik nog niet')}</option>{LEVELS.map(l => <option key={l} value={l}>{l}</option>)}</Sel></label>
      <div className="row"><button className="button" disabled={busy || !name.trim() || !own.trim()}>{busy ? t('Toevoegen…') : t('Toevoegen')}</button><button type="button" className="button secondary" onClick={onClose}>{t('Annuleren')}</button></div>
    </form>{msg && <p className="notice" role="alert">{msg}</p>}</section>;
}
