'use client';
// v170: one editor for new homework and for a concept. Two choices only: keep it as a concept, or send it to the student.
import {useState} from 'react';
import {CalendarPlus, Save, Send, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {fourOptions, setIssues} from '../lib/homeworkCheck';
import {workTitle, type Assignment} from '../lib/work';
import {HomeworkDraft} from './HomeworkDraft';
import {ExerciseForm, type ExerciseSet} from './Learning';
import {DailyDraft, DailyPick} from './DailyHomework';
import {dailySet, hasDaily} from '../lib/homework/daily';

const asText = (s: ExerciseSet) => s.items.map((it, i) => `${i + 1}. ${it.passage ? it.passage + '\n' : ''}${it.prompt}${it.options.length ? '\n   ' + it.options.join(' / ') : ''}`).join('\n\n');
/** No empty date field: a date is only there after a click. */
export function DueDate({value, onChange}: {value: string; onChange: (v: string) => void}) {
  const [open, setOpen] = useState(!!value);
  if (!open && !value) return <button type="button" className="linklike small" onClick={() => setOpen(true)}><CalendarPlus size={15} aria-hidden/> {t('Inleverdatum toevoegen')}</button>;
  return <span className="wk-due"><label>{t('Inleveren voor')} <input type="date" className="field compact" autoFocus={!value} value={value} onChange={e => onChange(e.target.value)}/></label><button type="button" className="iconbtn" aria-label={t('Inleverdatum verwijderen')} title={t('Inleverdatum verwijderen')} onClick={() => { onChange(''); setOpen(false); }}><X size={15}/></button></span>;
}
export const dueValue = (at?: string | null) => (at ? new Date(at).toLocaleDateString('en-CA') : '');
export const dueStamp = (v: string) => (v ? new Date(v + 'T23:59:00').toISOString() : null);

export function HomeworkEditor({studentId, name, lang = '', concept, set: fresh, onDone, onAgain}: {studentId: string; name: string; lang?: string; /** a stored concept */ concept?: Assignment; /** just generated */ set?: ExerciseSet; onDone: (msg: string) => void; onAgain?: () => void}) {
  const stored = concept?.exercises?.items?.length ? concept.exercises as unknown as ExerciseSet : null;
  const [set, setSet] = useState<ExerciseSet | null>(fresh || stored), [title, setTitle] = useState(concept ? workTitle(concept.title, concept.exercises?.sections, '') : fresh ? workTitle(fresh.title, fresh.sections, '') : ''), [text, setText] = useState(concept?.instructions || ''), [due, setDue] = useState(dueValue(concept?.due_at));
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const fixed = !!set && (!set.items.length ? !!set.lang && hasDaily(set.lang) && !set.plan : !!dailySet(set.items));   // v243: sentences of the daily exercises
  async function save(send: boolean) {
    setErr(''); const name0 = title.trim().slice(0, 200) || t('Huiswerk');
    if (set) { const bad = send && !fixed ? setIssues(set.items) : []; if (bad.length) { setErr(t('Controleer eerst {0} vraag/vragen hieronder.', bad.length)); return; } if (!set.items.length) return; }
    else if (!text.trim() || !title.trim()) { setErr(t('Vul een titel en een opdracht in.')); return; }
    setBusy(true);
    const clean = set && {...set, title: name0, items: set.items.map(it => (it.type === 'multiple_choice' && !fixed ? {...it, options: fourOptions(it.options).map(x => x.trim()), answer: it.answer.trim()} : it))};
    const row = {title: name0, instructions: clean ? asText(clean) : text.trim(), exercises: clean, due_at: dueStamp(due), ...(send ? {published_at: new Date().toISOString()} : {})}, db = supabase()!;
    const {error} = concept ? await db.from('assignments').update(row).eq('id', concept.id) : await db.from('assignments').insert({...row, student_id: studentId, origin: set && !fixed ? 'ai' : 'teacher'});
    setBusy(false);
    // a failed save keeps everything on the screen
    if (error) { setErr(t('Opslaan mislukt: {0}. Je wijzigingen staan nog hier; probeer het opnieuw.', error.message)); return; }
    onDone(send ? t('Verstuurd naar {0}.', name) : t('Bewaard als concept. {0} ziet dit nog niet.', name));
  }
  return <div className="wk-editor">
    <label className="stack small"><span className="label">{t('Titel')}</span><input className="field" value={title} maxLength={200} placeholder={t('Onderwerp, bijvoorbeeld Vraagzinnen')} onChange={e => setTitle(e.target.value)}/></label>
    {set && fixed ? <DailyDraft set={set} lang={lang || set.lang || ''} studentId={studentId} onChange={setSet}/> : set ? <HomeworkDraft set={set} studentId={studentId} onChange={setSet}/> : <label className="stack small"><span className="label">{t('Opdracht en vragen')}</span><textarea className="field" rows={6} value={text} onChange={e => setText(e.target.value)}/></label>}
    <DueDate value={due} onChange={setDue}/>
    {err && <p className="notice small" role="alert">{err}</p>}
    <div className="wk-send"><button type="button" className="button secondary" disabled={busy || !!set && !set.items.length} onClick={() => void save(false)}><Save size={16} aria-hidden/> {t('Bewaren als concept')}</button><button type="button" className="button" disabled={busy || !!set && !set.items.length} onClick={() => void save(true)}><Send size={16} aria-hidden/> {t('Versturen naar {0}', name)}</button></div>
    <p className="muted small">{t('De leerling ziet dit pas na het versturen.')}{onAgain && <> <button type="button" className="linklike small" onClick={onAgain}>{t('Opnieuw beginnen')}</button></>}</p>
  </div>;
}

/** "+ Nieuw huiswerk geven": v243: sentences of the daily exercises (a language without them: made by AI), or type it. */
export function NewHomework({studentId, lang, name, level, topic, auto, onClose, onDone}: {studentId: string; lang: string; name: string; level?: string | null; topic?: string; auto?: boolean; onClose: () => void; onDone: (msg: string) => void}) {
  const [own, setOwn] = useState(false), [set, setSet] = useState<ExerciseSet | null>(null), daily = hasDaily(lang);
  return <section className="card wk-new" aria-label={t('Nieuw huiswerk')}><header className="row between"><h3>{t('Nieuw huiswerk voor {0}', name)}</h3><button type="button" className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={17}/></button></header>
    {!set && <div className="chipbar" role="group" aria-label={t('Nieuw huiswerk')}><button type="button" aria-pressed={!own} onClick={() => setOwn(false)}>{daily ? t('Dagelijkse oefeningen') : t('Oefeningen laten maken')}</button><button type="button" aria-pressed={own} onClick={() => setOwn(true)}>{t('Zelf typen')}</button></div>}
    {set ? <HomeworkEditor studentId={studentId} name={name} lang={lang} set={set} onDone={onDone} onAgain={() => setSet(null)}/> : own ? <HomeworkEditor studentId={studentId} name={name} onDone={onDone}/> : daily ? <DailyPick studentId={studentId} name={name} lang={lang} level={level} topic={topic} auto={auto} onReady={setSet}/> : <ExerciseForm studentId={studentId} teacher defaultLevel={level} onReady={setSet} initialTopic={topic || undefined} auto={auto}/>}
  </section>;
}
