// v44: filters for the central word list ("Woorden"): lesson language, word class, level, lesson, learning status.
// Pure and unit-tested; the same rows are shown per lesson (no second copy of a word).
import {posKindOf, POS_GROUP_ORDER, type PosKind} from './grammar.ts';
import {needsReview, vocabUnit, type Unit} from './unit.ts';

export type VocabRow = {term: string; translation?: string | null; example?: string | null; status: string; lang?: string | null; pos?: string | null; /** v113: group in the list when there is no stored label (word list only) */ group?: PosKind; level?: string | null; lesson_date?: string | null;
  /** v46: every lesson the word appeared in (central word list); falls back to lesson_date */ lesson_dates?: string[]};
const datesOf = (i: VocabRow) => i.lesson_dates && i.lesson_dates.length ? i.lesson_dates : i.lesson_date ? [i.lesson_date] : [];
export type VocabFilter = {lang: string; pos: 'all' | PosKind; level: string; lesson: string};
const LEVEL_ORDER = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function filterVocab<T extends VocabRow>(items: T[], f: Partial<VocabFilter> & {status?: string; q?: string}): T[] {
  const q = (f.q || '').trim().toLowerCase();
  return items.filter(i =>
    (!f.status || f.status === 'all' || i.status === f.status) &&
    (!f.lang || f.lang === 'all' || (i.lang || '').slice(0, 2) === f.lang) &&
    (!f.pos || f.pos === 'all' || (i.group || posKindOf(i.pos)) === f.pos) &&
    (!f.level || f.level === 'all' || i.level === f.level) &&
    (!f.lesson || f.lesson === 'all' || datesOf(i).includes(f.lesson)) &&
    (!q || (i.term + ' ' + (i.translation || '') + ' ' + (i.example || '')).toLowerCase().includes(q)));
}

/** Only the filter values that really occur in this list (no empty choices). */
export function vocabFacets(items: VocabRow[]) {
  const uniq = <X,>(a: X[]) => Array.from(new Set(a));
  return {
    langs: uniq(items.map(i => (i.lang || '').slice(0, 2)).filter(Boolean)).sort(),
    pos: POS_GROUP_ORDER.filter(k => items.some(i => (i.group || posKindOf(i.pos)) === k)),
    levels: LEVEL_ORDER.filter(l => items.some(i => i.level === l)),
    lessons: uniq(items.flatMap(datesOf)).sort().reverse(),
  };
}

/** v113: where a word stands in the list. Unlabelled words (from the lesson analysis) are recognised by their form: an article =
 *  noun, several words = expression; sentences that wait for the teacher get their own group at the end. */
export function vocabGroup(i: {term: string; pos?: string | null; lang?: string | null; source?: string | null; foreign?: boolean}): {unit: Unit; review: boolean; group: PosKind} {
  const unit = vocabUnit(i.term, {lang: i.lang, pos: i.pos}), k = posKindOf(i.pos), review = needsReview(i);
  if (review) return {unit, review, group: 'sentence'};
  if (k !== 'other') return {unit, review, group: k};
  return {unit, review, group: unit !== 'word' ? 'expression' : /^(de|het|een|o|a|os|as|um|uma)\s+\S+$/i.test(i.term.trim()) ? 'noun' : 'other'};
}
