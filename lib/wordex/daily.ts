// v160: today's word exercises (pure, unit-tested, no AI). Repetition first, then new combinations; every exercise is a
// sentence the learner has not seen. Which day a combination comes back is decided by the database (answer_word_exercise).
import {comboKey, hash, turnsOf, type Combo, type Wrong} from './plan.ts';
import {keyOf, saidVariant, wordOf} from './bank.ts';
import {varied} from './variety.ts';

export const PER_DAY = 10, PER_DAY_CHOICES = [5, 8, 10, 12, 15, 20];
type Item = {id: string; vocab_id: string | null; topic: string | null; form: string; used_on?: string | null; status?: string; variant?: string; sentence?: string; answers?: string[][]};
/** How often the word itself was right in a row: decides how much help the learner gets (steps.ts). */
export const rightOf = (combos: Combo[]) => new Map(combos.filter(c => !c.topic).map(c => [c.vocab_id, c.step]));
/** At most `count`: due repetitions (oldest first), then new ones — the chosen topics in turn, every fourth one vocabulary.
 *  A word at most twice a day, a combination once; two of the same form or word not next to each other when it can be
 *  avoided. Not enough material → a shorter set. A topic that is no longer chosen waits. A mastered
 *  word stays away; only when a chosen topic has nothing else, it helps with grammar it was never practised with. */
export function pickDaily<T extends Item>(o: {items: T[]; combos: Combo[]; topics: string[]; count: number; day: string; seed?: string; mastered?: Set<string>; /** v192: mistakes from the lesson (mistakes.ts) */ wrong?: Wrong[]}): T[] {
  const turns = turnsOf(o.topics, o.wrong), slips = new Set((o.wrong || []).flatMap(f => f.words.map(w => comboKey(w, f.topic)))), slip = (k: string) => (slips.has(k) || (stock.get(k) || []).some(e => !e.vocab_id && saidVariant(e, o.wrong)) ? 0 : 1);   // also the fixed sentence with the words of the mistake
  const on = (t: string | null) => !t || o.topics.includes(t), stock = new Map<string, T[]>(), seed = (o.seed || '') + o.day;
  for (const e of o.items) if (!e.used_on && (e.status || 'active') === 'active' && on(e.topic)) { const k = keyOf(e); stock.set(k, [...(stock.get(k) || []), e]); }
  const known = new Map(o.combos.map(c => [comboKey(c.vocab_id, c.topic), c])), out: T[] = [], words = new Map<string, number>();
  const mix = varied(o.count), formCount = (f: string) => out.filter(x => x.form === f).length;
  const can = (k: string) => (stock.get(k) || []).filter(e => mix.fits(e));   // v165: the same person or time word at most twice a day
  const take = (k: string) => { const e = can(k).sort((a, b) => formCount(a.form) - formCount(b.form) || hash(a.id + seed) - hash(b.id + seed))[0]; stock.delete(k); out.push(e); mix.add(e); words.set(wordOf(e), (words.get(wordOf(e)) || 0) + 1); };
  const old = (k: string) => !!o.mastered?.has(k.split('|')[0]), free = (k: string) => (words.get(k.split('|')[0]) || 0) < 2 && can(k).length > 0;
  for (const c of o.combos.filter(c => !c.done_at && c.due_on <= o.day).sort((a, b) => a.due_on.localeCompare(b.due_on) || a.step - b.step)) { const k = comboKey(c.vocab_id, c.topic); if (out.length < o.count && stock.has(k) && !old(k) && free(k)) take(k); }
  const fresh = [...stock.keys()].filter(k => !known.has(k)), next = (t: string, last = false) => fresh.filter(k => stock.has(k) && (last ? !!t : !old(k)) && k.split('|')[1] === t && free(k)).sort((a, b) => (words.get(a.split('|')[0]) || 0) - (words.get(b.split('|')[0]) || 0) || slip(a) - slip(b) || hash(a + seed) - hash(b + seed))[0];
  for (let i = 0, turn = 0; out.length < o.count; i++) {
    const vocab = !o.topics.length || i % 4 === 3, list = vocab ? [''] : turns.map((_, n) => turns[(turn + n) % turns.length]); if (!vocab) turn++;
    const k = [...list, '', ...o.topics].map(t => next(t)).find(Boolean) || o.topics.map(t => next(t, true)).find(Boolean); if (!k) break; take(k);
  }
  // the order of the day: other form and other word than the one before
  const rest = out.slice(), line: T[] = [];
  while (rest.length) { const p = line[line.length - 1], cost = (e: T) => !p ? 0 : (wordOf(e) === wordOf(p) ? 2 : 0) + (e.form === p.form ? 1 : 0), i = rest.reduce((b, e, n) => (cost(e) < cost(rest[b]) ? n : b), 0); line.push(...rest.splice(i, 1)); }
  return line;
}
/** For how many days there is enough in stock (rough, for the teacher). */
export const stockDays = (items: Item[], count: number) => Math.floor(items.filter(e => !e.used_on && (e.status || 'active') === 'active').length / Math.max(1, count));
