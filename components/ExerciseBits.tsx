'use client';
// v102: shared exercise pieces for the daily route, the practice games and homework.
// Gapped: every gap is the same fixed-width line (never the answer length). WordTiles: word order with clickable
// tiles — click a word to place it, click a placed word to send it back, drag (or Alt+arrow keys) to reorder, reset.
import {Fragment, useMemo, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {t} from '../lib/i18n';
import {gapParts, spotSentence, tenseLabel, verbMeaning, type Conj, type Gloss} from '../lib/exercise';

export function Gapped({text}: {text: string}) {
  const parts = gapParts(text);
  return <>{parts.map((p, i) => <Fragment key={i}>{p}{i < parts.length - 1 && <span className="gap"><span className="sr-only">{t('(invulplek)')}</span></span>}</Fragment>)}</>;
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

/** v109: "find the wrong word, type only its correction" — the sentence as clickable words; onChange gets the whole
 *  corrected sentence (judged like a typed sentence). */
/** v170: which word was changed in a saved answer, and into what. */
function spotOf(sentence: string, initial = ''): [number | null, string] {
  const a = sentence.trim().split(/\s+/), b = initial.trim().split(/\s+/); if (!initial.trim() || a.join(' ') === b.join(' ')) return [null, ''];
  let i = 0; while (i < a.length - 1 && a[i] === b[i]) i++;
  return [i, b.slice(i, Math.max(i, b.length - (a.length - 1 - i))).join(' ').replace(/[.?!…,;:]+$/, '')];
}
export function SpotFix({sentence, disabled, initial, onChange}: {sentence: string; disabled?: boolean; initial?: string; onChange: (sentence: string, complete: boolean) => void}) {
  const words = useMemo(() => String(sentence || '').trim().split(/\s+/), [sentence]);
  const [start] = useState(() => spotOf(String(sentence || ''), initial)), [pick, setPick] = useState<number | null>(start[0]), [fix, setFix] = useState(start[1]);
  const bare = (w: string) => w.replace(/^[¿¡"“«(]+|[.?!…,;:"”»)]+$/g, '');
  const emit = (k: number | null, v: string) => onChange(k === null ? '' : spotSentence(sentence, k, v), k !== null && !!v.trim());
  return <div className={'spot' + (disabled ? ' off' : '')}>
    <div className="spot-words" role="group" aria-label={t('Klik op het foute woord')}>
      {words.map((w, k) => <button key={k} type="button" className={'tile' + (pick === k ? ' picked' : '')} aria-pressed={pick === k} disabled={disabled}
        onClick={() => { const next = pick === k ? null : k; setPick(next); const v = next === null ? '' : fix; emit(next, v); }}>{w}</button>)}
    </div>
    {pick !== null && <label className="spot-fix"><span>{t('Vervang „{0}” door:', bare(words[pick]))}</span>
      <input className="field" autoFocus disabled={disabled} value={fix} onChange={e => { setFix(e.target.value); emit(pick, e.target.value); }} aria-label={t('Verbetering')}/></label>}
  </div>;
}

/** v109: difficult words of an exercise sentence with their translation (translation language). */
export function GlossLine({gloss}: {gloss?: Gloss[]}) {
  if (!gloss?.length) return null;
  return <p className="dp-gloss" aria-label={t('Moeilijke woorden')}>{gloss.map((g, i) => <span key={i}><b lang="">{g.term}</b> – {g.tr}</span>)}</p>;
}
