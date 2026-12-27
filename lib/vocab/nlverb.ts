// v192: Dutch verb forms as the AI gives them, put right by the code. Pure and unit-tested, no AI, no database.
import type {Grammar} from './detect.ts';

/** "ik lees" → "lees": the table is stored without the person (test round 4: such verbs got no present tense at all). */
export const noPerson = (f: string): string => f.trim().replace(/^(ik|jij|je|u|hij|zij|ze|het|wij|we|jullie)\s+(?=\S)/i, '');

/** The regular past tense: -te after t, k, f, s, ch and p ('t kofschip), else -de. '' = the infinitive does not show it (skiën, racen). */
export function pastLetter(inf: string): 't' | 'd' | '' {
  const m = /(ch|\p{L})en$/iu.exec(inf.trim()), c = m?.[1].toLowerCase() || ''; if (!c || /^[aeiouycxhqë]$/.test(c) || /shen$/i.test(inf)) return '';
  return /^(ch|t|k|f|s|p)$/.test(c) ? 't' : 'd';
}
/** spaarte → spaarde. Only a form that ends in -te or -de like a regular verb is touched; bracht, kocht and won stay. */
export function regularPast(inf: string, sg: string): string {
  const k = pastLetter(inf); return k ? sg.replace(/^(\S+)[td]e(?=\s|$)/, `$1${k}e`) : sg;
}
/** All forms of one verb, bare and with the right regular ending. What the teacher has checked keeps its endings. */
export function putRight(g: Grammar, inf: string): Grammar {
  const o: Grammar = {...g}, base = inf.replace(/^zich\s+/i, '').split(/\s+/)[0];
  for (const k of ['present', 'past_sg', 'past_pl'] as const) if (o[k]) o[k] = noPerson(o[k]!);
  if (o.conj_present) o.conj_present = o.conj_present.map(noPerson); if (o.conj_past) o.conj_past = o.conj_past.map(noPerson);
  if ((g as {checked?: boolean}).checked || !/^\S+[td]e(\s|$)/.test(o.past_sg || '') || !pastLetter(base)) return o;
  o.past_sg = regularPast(base, o.past_sg!); const pl = o.past_sg.replace(/^(\S+)/, '$1n');
  if (/^\S+[td]en(\s|$)/.test(o.past_pl || '')) o.past_pl = o.past_pl!.replace(/^\S+/, pl.split(' ')[0]);
  if (o.conj_past) o.conj_past = o.conj_past.map((f, i) => f.replace(/^\S+[td]en?(?=\s|$)/, (i < 3 ? o.past_sg! : pl).split(' ')[0]));
  return o;
}
