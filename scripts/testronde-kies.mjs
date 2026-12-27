// v167: which exercises of the pool go into a test round (pure, unit-tested; no AI, no database). At random, never by quality.
import {answerClass, balanced} from '../lib/wordex/variety.ts';

export const SIZE = {A1: 16, A2: 17, B1: 17}, VOCAB = 7, MAX_VERB = 2, KINDS = ['noun', 'verb', 'adjective', 'expression'];
/** The verbs of an exercise: the word itself, the modal verb, or gaan, komen … with "is". */
export const checkWords = e => [...(e.kind === 'verb' ? [e.term] : []), ...(e.topic === 'nl-modal' ? [e.variant.split('-')[0]] : []), ...(/^aux-zijn-/.test(e.variant) ? [e.notes?.[0]?.a?.[0] || 'zijn'] : [])];
export const shuffle = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
/** The kinds or topics in turn; within one the next at random. The scarcest first, so that a rule does not leave it out. */
export function choose(pool, size = SIZE, vocab = VOCAB) {
  const out = [], verbs = new Map(), mix = balanced(), rest = shuffle(pool), sizes = Object.entries(size);
  const isAux = e => e.topic === 'nl-aux', zijn = pool.some(e => isAux(e) && answerClass(e) === 'zijn');   // the first one is zijn, so that at least 40% is, also with one or two
  const ok = e => mix.fits(e) && !(isAux(e) && zijn && !out.some(isAux) && answerClass(e) !== 'zijn') && !(e.kind === 'expression' && out.some(x => x.kind === 'expression' && x.term === e.term)) /* v192 */ && checkWords(e).every(k => (verbs.get(k) || 0) < MAX_VERB), take = f => { const i = rest.findIndex(e => f(e) && ok(e)); if (i < 0) return false; const [e] = rest.splice(i, 1); out.push(e); mix.add(e); for (const k of checkWords(e)) verbs.set(k, (verbs.get(k) || 0) + 1); return true; };
  const turns = (groups, n, f) => { let got = 0; for (let more = true; more && got < n;) { more = false; for (const g of groups) if (got < n && take(e => f(e, g))) { got++; more = true; } } };
  for (const [level, n] of sizes) { const mine = pool.filter(e => e.level === level), count = t => mine.filter(e => e.topic === t).length, topics = shuffle([...new Set(mine.map(e => e.topic).filter(Boolean))]).sort((a, b) => count(a) - count(b)); turns(topics, n - vocab, (e, t) => e.level === level && e.topic === t); }
  for (const [level] of sizes) turns(level === 'B1' ? ['expression', ...KINDS.slice(0, 3)] : KINDS, vocab, (e, k) => e.level === level && !e.topic && e.kind === k);
  const order = sizes.map(([l]) => l); return out.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}
