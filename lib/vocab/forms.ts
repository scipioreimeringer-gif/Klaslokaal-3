// v148: the word forms a teacher can see and correct (stored in the existing `grammar` of a word). Pure and unit-tested.
import type {Grammar} from './detect.ts';
import {POS_KINDS, posKindOf, type PosKind} from './grammar.ts';
import {bare} from './baseform.ts';

export type FormField = {key: string; label: string; options?: string[]};
const NL_VERB: FormField[] = [{key: 'p1', label: 'ik'}, {key: 'p2', label: 'jij'}, {key: 'p3', label: 'hij/zij'}, {key: 'pm', label: 'wij'}, {key: 'past_sg', label: 'verleden tijd, enkelvoud'}, {key: 'past_pl', label: 'verleden tijd, meervoud'},
  {key: 'participle', label: 'voltooid deelwoord'}, {key: 'aux', label: 'hebben of zijn', options: ['H', 'Z', 'H/Z']}, {key: 'separable', label: 'scheidbaar', options: ['yes', 'no']}, {key: 'reflexive', label: 'met zich', options: ['yes', 'no']}, {key: 'prep', label: 'vast voorzetsel'}];
/** The fields per word class. Other languages than Dutch only get the forms they have. */
export function formFields(pos: PosKind, lang: string): FormField[] {
  const nl = lang === 'nl';
  if (pos === 'noun') return [nl ? {key: 'article', label: 'lidwoord', options: ['de', 'het']} : {key: 'article', label: 'lidwoord'}, {key: 'plural', label: 'meervoud'}];
  if (pos === 'verb') return nl ? NL_VERB : [{key: 'present', label: 'tegenwoordige tijd'}, {key: 'past_sg', label: 'verleden tijd'}, {key: 'participle', label: 'voltooid deelwoord'}];
  if (pos === 'adjective') return nl ? [{key: 'base', label: 'zonder -e'}, {key: 'inflected', label: 'met -e'}] : [];
  return [];
}
export const posOf = (g: Grammar | null | undefined, label?: string | null): PosKind => (POS_KINDS as string[]).includes(g?.pos || '') ? g!.pos as PosKind : posKindOf(label);
const AT: Record<string, number> = {p1: 0, p2: 1, p3: 2, pm: 3};
export const readForm = (g: Grammar, key: string): string => key in AT ? g.conj_present?.[AT[key]] || '' : String((g as Record<string, unknown>)[key] ?? '');
export function writeForm(g: Grammar, key: string, value: string): Grammar {
  if (!(key in AT)) return {...g, [key]: value};
  const c = Array.from({length: 6}, (_, i) => g.conj_present?.[i] || '');
  if (key === 'pm') c[3] = c[4] = c[5] = value; else c[AT[key]] = value;
  return {...g, conj_present: c, ...(key === 'p3' ? {present: value} : {})};
}
/** Ready to store: trimmed, no empty fields, the past tense per person in step with the two forms. null = the present tense is only half filled in. */
export function finishForms(g: Grammar, before: Grammar | null, lang: string): (Grammar & {checked: true}) | null {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(g)) { const x = typeof v === 'string' ? v.trim().slice(0, 160) : v; if (x !== '' && x != null) o[k] = x; }
  const c = (g.conj_present || []).map(x => x.trim()), filled = c.filter(Boolean).length;
  if (!filled) delete o.conj_present; else if (filled < c.length) return null; else o.conj_present = c;
  if (lang === 'nl' && g.pos === 'verb' && (o.past_sg !== before?.past_sg || o.past_pl !== before?.past_pl)) { if (o.past_sg && o.past_pl) o.conj_past = [o.past_sg, o.past_sg, o.past_sg, o.past_pl, o.past_pl, o.past_pl]; else delete o.conj_past; }
  if (o.aux !== 'H/Z' && before?.aux === 'H/Z') delete o.aux_note;
  return {...o, checked: true} as Grammar & {checked: true};
}
/** "de water" → "het water" when the teacher corrects the article; a word written without article stays so. */
export const withArticle = (term: string, article: string) => /^(de|het)\s+\S/i.test(term) && /^(de|het)$/.test(article) ? article + term.trim().replace(/^(de|het)/i, '') : term;
/** Another word than before (not only another article or capital): the old forms no longer belong to it. */
export const otherWord = (a: string, b: string) => bare(a) !== bare(b);
