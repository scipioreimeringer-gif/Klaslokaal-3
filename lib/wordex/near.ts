// v165: "Goede zin, maar gebruik hier …": answers that are good Dutch but not what is asked — another tense, or an extra verb
// (gaan … opbellen). Built by the code from the stored forms, so it does not depend on the AI. Pure, unit-tested.
import type {Plan, Verb} from './plan.ts';

export type NearKind = 'tense' | 'verb' | 'number' | 'word' | /** v237: another good order */ 'end';
export type Near = {k: NearKind; a: string[]};
const PAST = /(?<!\p{L})((eer)?gister\p{L}*|(vorige?|afgelopen|vroeger|toen|geleden|destijds))(?!\p{L})/iu, NOW = /(?<!\p{L})(nu|straks|morgen|overmorgen|volgende?|binnenkort|op dit moment)(?!\p{L})/iu;
/** Does the sentence itself allow a past (a present) tense? "Vanavond" and "vandaag" allow both. */
export const allows = (sentence: string) => ({past: !NOW.test(sentence), present: !PAST.test(sentence)});
// per person: ik, jij, hij, wij · past: one, several
const EXTRA: [string[], string[]][] = [[['ga', 'gaat', 'gaat', 'gaan'], ['ging', 'gingen']], [['wil', 'wilt', 'wil', 'willen'], ['wilde', 'wilden']], [['wil', 'wil', 'wil', 'willen'], ['wou', 'wilden']], [['kan', 'kunt', 'kan', 'kunnen'], ['kon', 'konden']], [['kan', 'kan', 'kan', 'kunnen'], ['kon', 'konden']],
  [['moet', 'moet', 'moet', 'moeten'], ['moest', 'moesten']], [['mag', 'mag', 'mag', 'mogen'], ['mocht', 'mochten']], [['zal', 'zult', 'zal', 'zullen'], ['zou', 'zouden']], [['zal', 'zal', 'zal', 'zullen'], ['zou', 'zouden']]];
const HELP: Record<'H' | 'Z', [string[], string[]]> = {H: [['heb', 'hebt', 'heeft', 'hebben'], ['had', 'hadden']], Z: [['ben', 'bent', 'is', 'zijn'], ['was', 'waren']]};
/** The person of the verb: the number is known from the form that is asked. */
export const personOf = (subject: string, plural: boolean): 0 | 1 | 2 | 3 => { const s = subject.toLowerCase().trim(); return plural ? 3 : s === 'ik' ? 0 : /^(jij|je)$/.test(s) ? 1 : 2; };
/** Every other way of saying the clause with the same verb. inverted = the verb stands before "jij" (bel jij). */
function ways(v: Verb, p: 0 | 1 | 2 | 3, inverted: boolean) {
  const i = inverted && p === 1 ? 0 : p, n = p === 3 ? 1 : 0, aux: ('H' | 'Z')[] = v.aux === 'H' ? ['H'] : v.aux === 'Z' ? ['Z'] : v.aux ? ['H', 'Z'] : [];
  return {present: v.present[i], past: n ? v.pastPl : v.pastSg, perfect: v.participle ? aux.flatMap(a => [HELP[a][0][i], HELP[a][1][n]]).map((x, j) => ({f: x, past: j % 2 === 1})) : [], extra: EXTRA.flatMap(([now, then]) => [{f: now[i], past: false}, {f: then[n], past: true}])};
}
/** The good sentences that are not the asked answer. orders = for word order: the right orders of the parts. */
export function nearFor(p: Plan, sentence: string, subject: string, orders: string[][] = []): Near[] {
  const v = p.verb, person = p.person ?? personOf(subject, p.fact?.n === 'pl');
  if (p.topic === 'nl-aux' && p.aux) return [{k: 'tense', a: [HELP[p.aux][1][person === 3 ? 1 : 0]]}];   // had gewerkt
  if (!v || p.variant === 'participle') return [];
  const free = allows(sentence), past = p.tense === 'verleden tijd', out: Near[] = [], add = (k: NearKind, a: string[] | null | undefined) => { if (a?.every(Boolean) && !out.some(x => x.a.join(' ') === a.join(' ')) && a.join(' ') !== p.target.join(' ')) out.push({k, a}); };
  if (p.order) {
    const inv = p.order.kind === 'inv', w = ways(v, person, inv), subj = subject;
    for (const parts of orders) {
      const put = (f: string, end: string) => [[inv ? [f, subj, ...parts, end] : [subj, ...parts, f, end], !inv ? [subj, ...parts, end, f] : null].filter(Boolean) as string[][]].flat().map(x => [x.filter(Boolean).join(' ')]);
      if (free.past && w.past) add('tense', [inv ? [w.past[0], subj, ...parts, w.past[1] || ''].filter(Boolean).join(' ') : [subj, ...parts, (w.past[1] || '') + w.past[0]].join(' ')]);
      if (free.past) for (const x of w.perfect) put(x.f, v.participle).forEach(a => add('tense', a));
      for (const x of w.extra) if (x.past ? free.past : free.present) put(x.f, v.inf).forEach(a => add('verb', a));
    }
    return out;
  }
  if (p.form !== 'conjugate') return [];
  const at = sentence.indexOf('___'), next = sentence.slice(at + 3).trim().split(/\s+/)[0]?.toLowerCase().replace(/[^\p{L}]/gu, '') || '', w = ways(v, person, /^(jij|je)$/.test(next) && person === 1);
  if (p.tense === 'verleden tijd' ? free.present : free.past) add('tense', past ? w.present : w.past);
  if (p.target.length === 2) {   // two gaps, the second one closes the clause: a helping verb fits as well
    if (free.past) for (const x of w.perfect) add('tense', [x.f, v.participle]);
    for (const x of w.extra) if (x.past ? free.past : free.present) add('verb', [x.f, v.inf]);
  }
  return out;
}
