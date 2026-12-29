// v222: is this word really a word of the lesson language? The owner, 29 December 2026: "krekel" and "trip" stood on the cards of a
// learner of Portuguese. They came out of a lesson report: the learner said them in another language. No AI, no database: a word
// counts as foreign only when it is clearly used in one of the other languages and (almost) never in this one. A word that is
// not known at all, or that is used in both (hotel, feedback), stays. Server only: the list is too big for the browser.
import {brotliDecompressSync} from 'node:zlib';
import {WORD_LANGUAGES} from './languageData.ts';

const LANGS = ['nl', 'pt', 'en', 'es', 'fr', 'de'];
let table: Map<string, number> | null = null;
function words(): Map<string, number> {
  if (table) return table;
  const m = new Map<string, number>(); let before = '';
  for (const x of brotliDecompressSync(Buffer.from(WORD_LANGUAGES, 'base64')).toString('utf8').split('\n')) { if (!x) continue; before = before.slice(0, x.charCodeAt(1) - 48) + x.slice(2); m.set(before, x.charCodeAt(0) - 48); }
  return (table = m);
}
/** Borrowed words that people do use in this language, although the lists see them (almost) only in the other one. */
const BORROWED: Record<string, Set<string>> = {
  pt: new Set(['home office', 'delivery', 'hostel', 'coach', 'pet shop', 'food truck', 'happy hour', 'check-up', 'fast-food', 'fast food', 'drink', 'milk-shake', 'baby-sitter', 'lockdown', 'influencer', 'home-office']),
  nl: new Set(['aula', 'mono']), en: new Set(['café', 'cafés', 'tempo', 'embargo', 'angst', 'salvo', 'rote', 'tort', 'toilette']), es: new Set(['ticket', 'stock', 'shopping', 'smoking']), fr: new Set(['feedback', 'tempo']),
};
const ARTICLES = new Set("de het een the an el la los las un una le les une der die das ein eine o a os as um uma to".split(' '));
const code = (lang: string) => LANGS.indexOf(String(lang || '').slice(0, 2).toLowerCase());
function one(part: string, bit: number, lang: string): boolean {
  const s = part.toLowerCase().replace(/[’`´]/g, "'").replace(/\([^)]*\)/g, ' ').trim(); let w: string[] = s.match(/\p{L}+(?:['-]\p{L}+)*/gu) || [];
  while (w.length > 1 && ARTICLES.has(w[0])) w = w.slice(1);
  if (!w.length || BORROWED[lang]?.has(w.join(' '))) return false;
  const other = (x: string) => !BORROWED[lang]?.has(x) && !!((words().get(x) || 0) & 1 << bit);
  return w.every(x => other(x) || x.includes('-') && x.split('-').every(other));
}
/** Clearly a word of another language. Two forms in one entry (vibração / vibe) are foreign only when both are. */
export function isForeign(term: string, lang: string): boolean {
  const bit = code(lang), parts = String(term || '').split(/\s*[/;|]\s*|,\s+/).filter(x => /\p{L}/u.test(x));
  return bit >= 0 && parts.length > 0 && parts.every(p => one(p, bit, LANGS[bit]));
}
/** "krekel = grilo" on the canvas of a Portuguese lesson: the word stands on the wrong side. The first meaning that is surely a
 *  word of the lesson language, or ''. */
export function turned(term: string, meaning: string, lang: string): string {
  if (!isForeign(term, lang)) return '';
  const others = LANGS.filter(l => l !== lang && !isForeign(term, l)), home = lang === 'nl' ? 'en' : 'nl';
  return String(meaning || '').split(/\s*[/;|]\s*|,\s+/).map(x => x.trim()).find(x => x && x.split(/\s+/).length <= 4 && !isForeign(x, lang) && [home, ...others].every(l => isForeign(x, l))) || '';
}
/** New words, before they are stored: put the right way round when that is certain, else foreign words are left out. */
export function inLanguage<T extends {term: string; translation: string; seen?: string[]}>(list: T[], lang: string): {ok: T[]; out: T[]} {
  const ok: T[] = [], out: T[] = [];
  for (const w of list) { const t = turned(w.term, w.translation, lang); if (t) ok.push({...w, term: t, translation: w.term, seen: [...(w.seen || []), w.term]}); else (isForeign(w.term, lang) ? out : ok).push(w); }
  return {ok, out};
}
/** A sentence or piece of one that was spoken in another language: at least half of its words are foreign. "Eu vi um trip" is a
 *  Portuguese sentence with one foreign word, "the trip was nice" is not Portuguese. A word that begins like a word of the corrected
 *  sentence is the learner's own attempt at it (zwei Kinds → zwei Kinder, yo quero → yo quiero), so it does not count as foreign. */
export function spokenElsewhere(text: string, lang: string, corrected = ''): boolean {
  const words = (t: string) => String(t || '').toLowerCase().match(/\p{L}{2,}/gu) || [];
  const w = words(text), starts = new Set(words(corrected).map(x => x.slice(0, 2)));
  return w.length > 0 && w.filter(x => !starts.has(x.slice(0, 2)) && isForeign(x, lang)).length * 2 >= w.length;
}
type Stored = {term?: string | null; lang?: string | null; source?: string | null};
/** Words that are stored already: marked, never changed or removed. What the teacher or learner typed themselves, and our own level
 *  words, are not judged. The mark is read by needsReview (lib/vocab/unit.ts), so games and exercises leave the word out. */
export const markForeign = <T extends Stored>(rows: T[], lang: string): (T & {foreign?: boolean})[] => rows.map(w => (!['teacher', 'student', 'level'].includes(w.source || '') && (!w.lang || w.lang.slice(0, 2) === lang.slice(0, 2)) && isForeign(w.term || '', lang) ? {...w, foreign: true} : w));
