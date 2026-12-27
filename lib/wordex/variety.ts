// v165: a set of ten is varied (pure, unit-tested): the same person and the same time word at most twice, never two
// sentences with the same word and the same build. Read from the sentence itself, so it also holds for older exercises.
import {normAnswer} from '../answers.ts';

export type Shaped = {vocab_id: string | null; form: string; variant?: string; topic?: string | null; sentence?: string; answers?: string[][]};
const PEOPLE = 'zus|zusje|broer|broertje|moeder|vader|ouders|oma|opa|buurman|buurvrouw|buren|collega|collega.s|vriend|vriendin|vrienden|kind|kinderen|dochter|zoon|tante|oom|baas|docent|dokter|man|vrouw|neef|nicht';
const WHO = new RegExp(`(?<![\\p{L}'])(?:(ik)|(jij|je)|(hij)|(zij|ze)|(wij|we)|(jullie)|(u)|(?:de|het|een|mijn|jouw|je|zijn|haar|onze|ons|hun)\\s(?:\\p{L}+e\\s)?(${PEOPLE}))(?![\\p{L}'])`, 'giu');
const NAMES = ['ik', 'jij', 'hij', 'zij', 'wij', 'jullie', 'u'];
const TIME = /(?<!\p{L})(eergisteren|gister\p{L}*|vandaag|vanavond|vanmiddag|vanmorgen|vanochtend|vannacht|overmorgen|morgen\p{L}*|straks|nu|toen|vroeger|altijd|vaak|soms|meestal|(?:maan|dins|woens|donder|vrij|zater|zon)dag\p{L}*|weekend|(?:vorige?|volgende?|afgelopen|elke|iedere?|deze|dit|na het|na de|om) \p{L}+)(?!\p{L})/giu;
/** Who a sentence is about: the pronouns and people in it ("je" before a person is a possessive, not a person). */
export function people(sentence: string): string[] {
  const out = new Set<string>(); for (const m of normAnswer(sentence).matchAll(WHO)) { const i = [m[1], m[2], m[3], m[4], m[5], m[6], m[7]].findIndex(Boolean); out.add(i >= 0 ? NAMES[i] : m[8].toLowerCase()); }
  return [...out];
}
export const times = (sentence: string): string[] => [...new Set([...normAnswer(sentence).matchAll(TIME)].map(m => m[1].toLowerCase()))];
const full = (e: Shaped) => { let i = 0; return String(e.sentence || '').replace(/___/g, () => e.answers?.[0]?.[i++] ?? ''); };
/** Same word + same build: present-2 and present-3 of one verb are the same build, inversion and past tense are not. */
export const build = (e: Shaped) => [e.vocab_id || e.variant, e.topic || '', e.form, String(e.variant || '').split('-')[0]].join('|');
export const MAX_SAME = 2;
/** v167: the right answer of a choice exercise; empty for the other forms. */
export const answerClass = (e: Shaped) => { const a = normAnswer(e.answers?.[0]?.[0] || ''); return e.form === 'choice' ? a : e.topic === 'nl-aux' && a ? (/^(ben|bent|is|zijn)$/.test(a) ? 'zijn' : 'hebben') : ''; };
/** v167: never the same right answer all the time: at most two of three, and hebben at most three of five (so zijn at least 40%). */
export function balanced() {
  const n = new Map<string, number>(), key = (e: Shaped) => `${e.topic || ''}|${answerClass(e)}`, all = (e: Shaped) => `${e.topic || ''}|`;
  return {
    fits: (e: Shaped) => { const c = answerClass(e), total = n.get(all(e)) || 0; return !c || !total || ((n.get(key(e)) || 0) + 1) / (total + 1) <= (c === 'hebben' ? 0.6 : 2 / 3) + 1e-9; },
    add: (e: Shaped) => { if (answerClass(e)) for (const k of [key(e), all(e)]) n.set(k, (n.get(k) || 0) + 1); },
  };
}
/** Keeps count of one set; ask fits() first, then add(). */
export function varied(size = 10) {
  const mix = balanced(), n = new Map<string, number>(), max = MAX_SAME * Math.max(1, Math.ceil(size / 10)), keys = (e: Shaped) => { const s = full(e); return [...people(s).map(x => 'p:' + x), ...times(s).map(x => 't:' + x)]; };
  return {
    fits: (e: Shaped) => mix.fits(e) && keys(e).every(k => (n.get(k) || 0) < max) && !(e.sentence && n.get('b:' + build(e)) && size <= 10),
    add: (e: Shaped) => { mix.add(e); for (const k of [...keys(e), 'b:' + build(e)]) n.set(k, (n.get(k) || 0) + 1); },
  };
}
