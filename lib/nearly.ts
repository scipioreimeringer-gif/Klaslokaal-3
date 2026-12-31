// v170: "Bijna goed" — the practised grammar is right, one word has a small spelling slip. Pure, no AI, unit-tested.
// Strict on purpose: anything that could be another word form (ending, tense, d/t, another vowel) stays wrong.
import {normAnswer, plainAnswer} from './answers.ts';

/** Topics where the spelling or the form itself is what is practised: a slip stays a mistake. */
const FORM_TOPIC = /werkwoord|tijd\b|tijden|deelwoord|perfect|vervoeg|spelling|schrijfwijze|meervoud|plura|verklein|bijvoeglijk|vergelijk|trappen|scheidba|hoofdletter|\bverb|tenses?\b|conjug|adject|adjetiv|ortogr|orthogr|rechtschreib|a[cç]c?ent|pret[eé]rit|present|futur|imperf|subj|imperativ|imperatief|gebiedend|gerund|infiniti|particip|passé|zeitform|präteri|diminu|spell/i;
/** v243: "Hoofdzin: werkwoord op plaats 2" is about the order of the words, not about a form of the verb. */
const PLACE_OF_VERB = /(?:het )?werkwoord(?:en)? (?:op (?:de )?(?:\S+ )?(?:plaats|plek)|vooraan|achteraan)|verb (?:second|position|placement|last|first|at the end)|verb(?:zweit|letzt|end)?stellung|(?:posi[çc][ãa]o|lugar) do verbo|(?:posici[óo]n|lugar) del verbo|(?:place|position) du verbe/gi;
export const isFormTopic = (topic: string | null | undefined) => FORM_TOPIC.test(String(topic || '').replace(PLACE_OF_VERB, ' '));
const VOWEL = /[aeiouyáéíóúâêôãõàäëïöü]/;
const SOUND = [['ei', 'ij'], ['au', 'ou'], ['s', 'z'], ['f', 'v'], ['c', 'k'], ['g', 'ch'], ['i', 'y']];

/** One small spelling slip in one word, and surely not another form of that word. */
export function spellingSlip(given: string, right: string): boolean {
  const g = plainAnswer(given), a = plainAnswer(right); if (g === a) return true;
  if (Math.min(g.length, a.length) < 5) return false;
  let i = 0; while (i < g.length && i < a.length && g[i] === a[i]) i++;
  let j = 0; while (j < g.length - i && j < a.length - i && g[g.length - 1 - j] === a[a.length - 1 - j]) j++;
  const x = g.slice(i, g.length - j), y = a.slice(i, a.length - j), rest = a.slice(a.length - j);
  if (x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0]) return true;                 // two letters changed places
  const one = x + y;
  if (one.length === 1 && 'aou'.includes(one) && i > 1 && j === 1 && a.slice(0, i).endsWith(one) && Math.max(g.length, a.length) >= 6) return true;   // telefon / telefoon
  if (j < 2) return false;                                                                              // the ending decides the form
  if (SOUND.some(([p, q]) => (x === p && y === q) || (x === q && y === p))) return true;                // sounds the same
  if (x.length + y.length !== 1) return false;                                                          // one letter too many or missing
  const c = x || y; if (i === 0) return false;
  if (VOWEL.test(c)) return Math.max(g.length, a.length) >= 6;
  return !(/[dt]/.test(c) && /^(e|en|n|de|den|te|ten)$/.test(rest));                                    // wachte/wachtte = another tense
}

/** v243: another letter in a word that stood in the sentence already ("twee keep" for "twee keer"): not what is practised. Letters that
 *  make endings (loop / loopt, keer / keert, falar / falas) and vowels do not count. */
function strayLetter(given: string, right: string): boolean {
  if (given.length !== right.length || right.length < 4) return false;
  const off = [...right].map((c, i) => (c === given[i] ? -1 : i)).filter(i => i >= 0); if (off.length !== 1 || off[0] === 0) return false;
  const x = given[off[0]], y = right[off[0]]; return !VOWEL.test(x) && !VOWEL.test(y) && (/[bcfghjklpqvw]/.test(x) || /[bcfghjklpqvw]/.test(y)) && !/[dt]/.test(x + y);
}

export type Judged = {type?: string; topic?: string | null; /** the sentence on the screen (correction exercises) */ prompt?: string};
const FREE = new Set(['fill_in', 'correct_error', 'translate', 'fill', 'correct', 'speak']);
/** The stored answer that was meant when `given` (already found wrong) is right apart from one spelling slip; null otherwise. */
export function nearAnswer(given: string, answers: string[], q: Judged): string | null {
  if (!FREE.has(q.type || '') || isFormTopic(q.topic)) return null;
  const g = normAnswer(given); if (!g) return null;
  const gw = g.split(' '), fix = q.type === 'correct_error' || q.type === 'correct', shown = fix ? new Set(normAnswer(q.prompt || '').split(' ')) : null;
  if (fix && plainAnswer(q.prompt || '') === plainAnswer(given)) return null;                            // nothing was corrected
  for (const ans of answers) {
    const a = normAnswer(ans); if (!a) continue; const aw = a.split(' ');
    if (!q.topic && aw.length < 2) continue;                                                             // a single word without a grammar topic: the word itself is practised
    const glue = (s: string) => plainAnswer(s).replace(/[\s'-]/g, '');
    if (gw.length !== aw.length) { if (Math.abs(gw.length - aw.length) === 1 && glue(g) === glue(a)) { const odd = gw.filter(w => !aw.includes(w)); if (!shown || odd.some(w => !shown.has(w))) return ans; } continue; }   // "uiteten" for "uit eten"
    const off = aw.map((w, i) => (w === gw[i] ? -1 : i)).filter(i => i >= 0);
    if (off.length === 1 && !shown?.has(gw[off[0]]) && (spellingSlip(gw[off[0]], aw[off[0]]) || shown?.has(aw[off[0]]) && strayLetter(gw[off[0]], aw[off[0]]))) return ans;
  }
  return null;
}
