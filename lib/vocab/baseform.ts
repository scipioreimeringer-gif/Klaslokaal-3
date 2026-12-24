// v148: a word goes into the list in its dictionary form ("het blauwe water" → "blauw" + "het water", "huizen" → "het huis").
// The AI proposes that form; this file decides whether it is accepted. Every proposed word must come from a word that is
// really written in the lesson, so an invented word (or an instruction hidden in the text) never reaches the list. Pure.
import {normTerm, words} from './core.ts';
import {posKindOf} from './grammar.ts';

const ART: Record<string, RegExp> = {nl: /^(de|het)$/i, pt: /^(o|a|os|as)$/i, es: /^(el|la|los|las)$/i, fr: /^(le|la|les|l')$/i, de: /^(der|die|das)$/i, en: /^the$/i};
const ANY_ART = /^(de|het|een|o|a|os|as|um|uma|el|la|los|las|un|una|le|les|l'|une|der|die|das|ein|eine|the|an)\s+/i;
/** The word without its article: "het water" → "water". */
export const bare = (s: string) => normTerm(s).replace(ANY_ART, '');
const hasArticle = (s: string) => ANY_ART.test(normTerm(s));

/** Consonants only, with spelling changes levelled out: grijze/grijs, lieve/lief, zwommen/zwemmen, geel/gele → the same. */
const skeleton = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').replace(/v/g, 'f').replace(/z/g, 's').replace(/d/g, 't').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
function related(a: string, b: string, verb: boolean) {
  const x = skeleton(a), y = skeleton(b);
  if (!x || !y) return a.slice(0, 1).toLowerCase() === b.slice(0, 1).toLowerCase();
  return x[0] === y[0] && (verb || !x[1] || !y[1] || x[1] === y[1]);
}
/** Is every word of the dictionary form a form of a word in the text? ("zich" and the article may be added.) */
export function fromText(base: string, text: string, verb = false) {
  const w = words(text), pool = [...w, ...w.map(x => x.replace(/^(geg(?=[aeiou])|ge)/i, '')).filter(Boolean)];
  if (verb && w.length > 1) pool.push(w[w.length - 1] + w[0], w[w.length - 1] + w[w.length - 2], w[0] + w[w.length - 1]);   // belde … op → opbellen
  return words(base).every(b => /^zich$/i.test(b) || pool.some(p => related(b, p, verb)));
}

type Form = {pos: string; base?: string; article?: string};
/** The term to store. `raw` = as written. A part of a combination without an acceptable form → null (left out). */
export function dictionaryTerm(raw: string, x: Form, lang: string, part = false): string | null {
  const own = raw.trim(), keep = part ? null : own;
  if (!part && (x.pos === 'expression' || x.pos === 'sentence')) return own;
  const base = String(x.base || '').replace(/\s+/g, ' ').trim().replace(ANY_ART, '');
  if (!base || base.length > 60 || words(base).length > 4 || /[^\p{L}\p{M}'’\s-]/u.test(base) || !fromText(base, own, x.pos === 'verb')) return keep;
  const a = String(x.article || '').trim().toLowerCase(), article = x.pos === 'noun' && (ART[lang] || /^$/).test(a) ? a : '';
  if (!part && !article && bare(own) === normTerm(base)) return own;
  const t = article ? article + ' ' + base : base;
  return normTerm(t) === normTerm(own) ? own : t;   // the teacher's spelling when it is the same word
}

export type Known = {term: string; pos?: string | null};
/** The same noun with and without its article is ONE word ("water" = "het water"); "eten" and "het eten" are two. */
export function sameEntry(term: string, noun: boolean, list: Known[]): string | null {
  const k = normTerm(term), exact = list.find(e => normTerm(e.term) === k); if (exact) return exact.term;
  if (!noun) return null;
  const b = bare(term);
  return list.find(e => bare(e.term) === b && hasArticle(e.term) !== hasArticle(term) && (hasArticle(e.term) || ['noun', 'other'].includes(posKindOf(e.pos))))?.term || null;
}

/** Only a name ("Lisa", "Lisa Jansen"): never a word to learn. */
export function onlyNames(term: string, names: (string | null | undefined)[]) {
  const n = new Set(names.flatMap(x => words(String(x || '')).map(y => y.toLowerCase()))), w = words(term);
  return n.size > 0 && w.length > 0 && w.every(x => /^\p{Lu}/u.test(x) && n.has(x.toLowerCase()));
}
