'use client';
// v102: shared exercise pieces for the daily route, the practice games and homework.
// Gapped: every gap is the same fixed-width line (never the answer length). WordTiles: word order with clickable
// tiles — click a word to place it, click a placed word to send it back, drag (or Alt+arrow keys) to reorder, reset.
import {Fragment, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Plus, RotateCcw, Trash2} from 'lucide-react';
import {t} from '../lib/i18n';
import {fixSentence, fixWords, gapParts, tenseLabel, verbMeaning, type Conj, type FixWord, type Gloss} from '../lib/exercise';

export function Gapped({text}: {text: string}) {
  const parts = gapParts(text);
  return <>{parts.map((p, i) => <Fragment key={i}>{p}{i < parts.length - 1 && <span className="gap"><span className="sr-only">{t('(invulplek)')}</span></span>}</Fragment>)}</>;
}

/** v258: after the answer the word stands in the sentence; the help in brackets is not needed any more. */
export function Filled({text, word, ok}: {text: string; word: string; ok: boolean}) {
  const [a, b] = gapParts(text.replace(/\s*\([^()]*\)\s*$/, ''));
  return <>{a}<b className={'dp-filled ' + (ok ? 'ok' : 'bad')}>{word}</b>{b}</>;
}

/** Infinitive – meaning · tense · person, in the explanation language (tr = tIn bound to nothing). */
export function ConjInfo({conj, lang, ex, tr}: {conj: Conj; lang: string; ex: string; tr: (lang: string, key: string) => string}) {
  const meaning = conj.meaning || verbMeaning(lang, conj.verb, ex);
  return <div className="pr-conj">
    <span><small>{tr(ex, 'Werkwoord')}</small><b>{conj.verb}{meaning ? <i className="pr-mean"> – {meaning}</i> : null}</b></span>
    {conj.tense && <span><small>{tr(ex, 'Tijd')}</small><b>{tenseLabel(conj.tense, ex, tr)}</b></span>}
    {conj.person && <span><small>{tr(ex, 'Persoon')}</small><b>{conj.person}</b></span>}
  </div>;
}

/** v170: the tiles of a saved answer, in that order (homework continued later). */
function tilesOf(words: string[], sentence = ''): number[] { const left = words.map((_, i) => i), out: number[] = []; for (const w of sentence.split(' ')) { const k = left.findIndex(i => words[i] === w); if (k >= 0) out.push(...left.splice(k, 1)); } return out; }
export function WordTiles({words, end = '', disabled, initial, onChange}: {words: string[]; end?: string; disabled?: boolean; initial?: string; onChange: (sentence: string, complete: boolean) => void}) {
  const [placed, setPlaced] = useState<number[]>(() => tilesOf(words, initial));
  const drag = useRef<number | null>(null);
  const placedRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const free = useMemo(() => words.map((_, i) => i).filter(i => !placed.includes(i)), [words, placed]);
  const set = (next: number[]) => { setPlaced(next); onChange(next.map(i => words[i]).join(' '), next.length === words.length); };
  const move = (from: number, to: number) => { if (from === to || to < 0 || to >= placed.length) return; const n = placed.slice(); const [x] = n.splice(from, 1); n.splice(to, 0, x); set(n); setTimeout(() => placedRefs.current[to]?.focus(), 0); };
  return <div className={'tiles' + (disabled ? ' off' : '')}>
    <div className="tiles-answer" role="group" aria-label={t('Jouw zin')} onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); const k = drag.current; drag.current = null; if (k === null) return; if (k < 0) set([...placed, -k - 1]); }}>
      {!placed.length && <span className="tiles-empty muted">{t('Klik op de woorden in de goede volgorde')}</span>}
      {placed.map((w, pos) => <button key={w} type="button" ref={el => { placedRefs.current[pos] = el; }} className="tile placed" disabled={disabled} draggable={!disabled}
        aria-label={t('{0} (plaats {1}) — klik om terug te zetten, Alt + pijltje om te verplaatsen', words[w], pos + 1)}
        onDragStart={() => { drag.current = pos; }}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); e.stopPropagation(); const k = drag.current; drag.current = null; if (k === null) return;
          if (k < 0) { const n = placed.slice(); n.splice(pos, 0, -k - 1); set(n); } else move(k, pos); }}
        onKeyDown={e => { if (!e.altKey) return; if (e.key === 'ArrowLeft') { e.preventDefault(); move(pos, pos - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); move(pos, pos + 1); } }}
        onClick={() => set(placed.filter(x => x !== w))}>{words[w]}</button>)}
      {end && placed.length === words.length && <span className="tiles-end" aria-hidden>{end}</span>}
    </div>
    <div className="tiles-bank" role="group" aria-label={t('Beschikbare woorden')}>
      {free.map(i => <button key={i} type="button" className="tile" disabled={disabled} draggable={!disabled} onDragStart={() => { drag.current = -i - 1; }}
        onClick={() => set([...placed, i])}>{words[i]}</button>)}
      {!free.length && <span className="muted small">{t('Alle woorden staan in je zin.')}</span>}
    </div>
    <button type="button" className="linklike tiles-reset" disabled={disabled || !placed.length} onClick={() => set([])}><RotateCcw size={14}/> {t('Opnieuw beginnen')}</button>
  </div>;
}

/** v221 (owner: "de hele zin opnieuw typen is best veel werk"): the sentence as words you can tap. A tapped word becomes a
 *  small text field; as many words as needed can be corrected, added, taken out or moved. onChange gets the whole
 *  corrected sentence (judged like a typed sentence), '' while nothing was changed. initial = an answer to go on with. */
export function SpotFix({sentence, disabled, initial, onChange}: {sentence: string; disabled?: boolean; initial?: string; onChange: (sentence: string, complete: boolean) => void}) {
  const own = useMemo(() => fixWords(sentence), [sentence]), known = useMemo(() => new Set(own.words.map(w => w.was)), [own]);
  const [words, setWords] = useState<FixWord[]>(() => (initial?.trim() ? fixWords(initial).words : own.words)), [open, setOpen] = useState<number | null>(null);
  const field = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null), order = words.map(w => w.id).join();
  useLayoutEffect(() => { const f = field.current; if (open === null || !f) return; f.focus(); f.setSelectionRange(0, f.value.length); }, [open, order]);
  const set = (next: FixWord[]) => { setWords(next); const s = fixSentence(next, own.end), changed = s !== fixSentence(own.words, own.end) && next.some(w => w.now.trim()); onChange(changed ? s : '', changed); };
  /** an added word that stayed empty disappears again */
  const tidy = () => words.filter(w => w.was || w.now.trim());
  const tap = (w: FixWord) => { set(tidy().map(x => (x.id === w.id && !x.now.trim() ? {...x, now: x.was} : x))); setOpen(w.id); };
  const at = words.findIndex(w => w.id === open), cur = at < 0 ? null : words[at];
  const move = (by: number) => { const n = words.slice(); const [x] = n.splice(at, 1); n.splice(at + by, 0, x); set(n); };
  const add = () => { const id = Math.max(...words.map(w => w.id)) + 1, n = words.slice(); n.splice(at + 1, 0, {id, was: '', now: '', lead: '', end: ''}); set(n); setOpen(id); };
  const take = () => { set(cur!.was ? words.map(w => (w.id === open ? {...w, now: ''} : w)) : words.filter(w => w.id !== open)); setOpen(null); };
  const ready = () => { set(tidy()); setOpen(null); const f = box.current?.closest('form'); setTimeout(() => f?.querySelector<HTMLButtonElement>('button[type=submit]')?.focus(), 0); };
  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault();   // the keyboard of the phone stays open
  return <div className={'spot' + (disabled ? ' off' : '')} ref={box}>
    <div className="spot-words" role="group" aria-label={t('Tik op wat fout is')}>
      {words.map(w => w.id === open && !disabled
        ? <input key={w.id} ref={field} className="tile spot-in" value={w.now} style={{width: `calc(${Math.max(4, w.now.length + 1)}ch + 26px)`}} aria-label={w.was ? t('Verbetering van „{0}”', w.was) : t('Nieuw woord')}
          autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" onChange={e => set(words.map(x => (x.id === w.id ? {...x, now: e.target.value} : x)))}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); ready(); } if (e.key === 'Escape') ready(); }}/>
        : !/[\p{L}\p{N}]/u.test(w.was + w.now) ? <span key={w.id} className="tiles-end">{w.now}</span>
        : <button key={w.id} type="button" className={'tile' + (!w.now.trim() ? ' gone' : w.now === w.was && known.has(w.was) ? '' : ' fixed')} disabled={disabled}
          aria-label={w.now.trim() ? undefined : t('„{0}” is weggehaald. Tik om het terug te zetten.', w.was)} onClick={() => tap(w)}>{w.now.trim() ? w.lead + w.now + w.end : w.was}</button>)}
      {own.end.trim() && <span className="tiles-end" aria-hidden>{own.end.trim()}</span>}
    </div>
    {cur && !disabled && <div className="spot-tools" role="group" aria-label={t('Verbetering')} onMouseDown={keep}>
      <button type="button" onClick={add}><Plus size={16} aria-hidden/> {t('Woord erbij')}</button>
      <button type="button" onClick={take}><Trash2 size={15} aria-hidden/> {t('Woord weg')}</button>
      <button type="button" className="ic" aria-label={t('Naar links')} title={t('Naar links')} disabled={at < 1} onClick={() => move(-1)}><ArrowLeft size={18} aria-hidden/></button>
      <button type="button" className="ic" aria-label={t('Naar rechts')} title={t('Naar rechts')} disabled={at >= words.length - 1} onClick={() => move(1)}><ArrowRight size={18} aria-hidden/></button>
    </div>}
    {!disabled && fixSentence(words) !== fixSentence(own.words) && <button type="button" className="linklike tiles-reset" onClick={() => { set(own.words); setOpen(null); }}><RotateCcw size={14} aria-hidden/> {t('Opnieuw beginnen')}</button>}
  </div>;
}

/** v109: difficult words of an exercise sentence with their translation (translation language). */
export function GlossLine({gloss}: {gloss?: Gloss[]}) {
  if (!gloss?.length) return null;
  return <p className="dp-gloss" aria-label={t('Moeilijke woorden')}>{gloss.map((g, i) => <span key={i}><b lang="">{g.term}</b> – {g.tr}</span>)}</p>;
}
