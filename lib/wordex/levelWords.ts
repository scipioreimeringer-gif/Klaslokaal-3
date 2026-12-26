// v160: new words when others are mastered. Only words of the built-in list of the learner's own level, never invented;
// the teacher adds them (pure, unit-tested, no AI here).
import {termKey, type BankItem, type BankLevel} from '../wordbank/index.ts';
import {hash} from './plan.ts';

export const NEW_WORDS = 5;
export const bankLevel = (level: string | null | undefined): BankLevel => { const l = String(level || 'A1').toUpperCase(); return l.startsWith('A2') ? 'A2' : l.startsWith('B1') ? 'B1' : /^(B2|C)/.test(l) ? 'B2' : 'A1'; };
/** A word with its article, a verb, an adjective or an expression: something an exercise can be made of. */
const usable = (w: BankItem) => /^(de|het) \S+$/i.test(w.term) || (w.cat === 'verb' || w.cat === 'adjective') && !/\s/.test(w.term) || w.cat === 'expression';
/** The next n words the learner does not have yet; the same ones until the list changes; at most one expression. */
export function levelWords(bank: BankItem[], level: string | null | undefined, have: string[], n = NEW_WORDS, seed = ''): BankItem[] {
  const known = new Set(have.map(termKey)), l = bankLevel(level), out: BankItem[] = [];
  for (const w of bank.filter(w => w.level === l && usable(w) && !known.has(termKey(w.term))).sort((a, b) => hash(a.id + seed) - hash(b.id + seed))) { if (out.length >= n) break; if (w.cat !== 'expression' || !out.some(x => x.cat === 'expression')) out.push(w); }
  return out;
}
