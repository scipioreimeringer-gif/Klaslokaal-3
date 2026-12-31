// v199: fixed sentences for any lesson language, first used for English (bankEn.ts). One row per sentence; the same set-up as
// Portuguese (bankPt.ts), but the language only brings its rows, its rules and its verb forms. Another language = a new file like
// bankEn.ts plus one line in langs.ts. No AI, no database. Never change a number: it is stored as "vast-<nr>".
//   nr | level | sentence with {answer} | help | Dutch | also right (;) or ~a good sentence that is not asked
//   help: "right;wrong;wrong" = choose · "v:verb;subject;not or ?;=tense" = verb form · "w:word" = another form of the word · "o:a/b/c" = put in order
import type {Exercise} from './check.ts';
import {hash} from './plan.ts';
import type {TopicCode} from './topics.ts';

export type Rule = {/** explained after the answer; {0} = the whole sentence */ why: string; /** the tense of the verbs in this topic */ tense?: string; /** false = the tense is what the learner has to find out */ hint?: boolean; /** good sentences in another tense */ near?: string[]};
export type FixedRow = {fx: string; nr: number; topic: TopicCode; level: string; text: string; help: string; nl: string; also: string[]; good: string[]; /** the word it is about, compared with the learner's own list */ key: string};
export type WordRow = {nr: number; level: string; text: string; word: string; nl: string; mean: string; /** another word starts with the same letter: the meaning always stays */ meant: boolean; /** v217: the word with its article, as it stands in a list: le pain */ term?: string};
export type VerbSpec = {inf: string; subject: string; not: boolean; ask: boolean; tense: string};
export type FixedLang = {lang: string; rules: Partial<Record<TopicCode, Rule>>; rows: FixedRow[]; words: WordRow[]; /** numbers a learner may get */ approved: number[];
  /** the verb form the rule makes */ verb: (v: VerbSpec) => string; /** names of the tenses, shown as hints */ names: Record<string, string[]>; /** does the sentence allow this other tense? */ allows: (text: string, tense: string) => boolean;
  /** other spellings of the same answer */ same: (answer: string, before: string) => string[]; forms: (inf: string) => string[]; /** the word as it stands in a list: das Haus */ listed?: (word: string) => string; /** wrong forms of a word that are no typing mistakes */ slips: (word: string) => string[]; /** in front of a word in a list: the, to */ small: RegExp; /** words that do not tell which sentence it is */ common: Set<string>; /** v217: not in front of a verb; without it "not " */ no?: string};
export const EXPLAIN_ASK = 'Maak de vraag af met deze woorden in de goede vorm.';
export const targetOf = (text: string) => /\{([^}]+)\}/.exec(text)![1], gapOf = (text: string) => text.replace(/\{[^}]+\}/, '___');
export function parseRows(lang: string, raw: string): FixedRow[] {
  let topic = '' as TopicCode; const out: FixedRow[] = [];
  for (const line of raw.split('\n')) { if (line.startsWith('# ')) { topic = `${lang}-${line.slice(2)}` as TopicCode; continue; }
    const [nr, level, text, help, nl, more = ''] = line.split('|'), extra = more.split(';').filter(Boolean);
    out.push({fx: lang, nr: Number(nr), topic, level, text, help, nl, also: extra.filter(x => !x.startsWith('~')), good: extra.filter(x => x.startsWith('~')).map(x => x.slice(1)), key: /^[vw]:/.test(help) ? help.slice(2).split(';')[0] : ''}); }
  return out;
}
/** The small word in front of a word in a list, per language. */
const SMALL: Record<string, RegExp> = {nl: /^(de|het|een|zich) (?=\S)/i, pt: /^(os?|as?|uma?) (?=\S)/i, en: /^(the|an?|to) (?=\S)/i, es: /^(el|los?|las?|una?) (?=\S)/i, de: /^(der|die|das|eine?|sich) (?=\S)/i, fr: /^(les?|la|une?) (?=\S)|^(l['’])(?=\S)/i};
/** v253: here the small word is part of the expression: "a gente" is not "gente", "um pouco" is not "pouco". */
const WHOLE: Record<string, Set<string>> = {
  pt: new Set(['a gente', 'a pé', 'a sós', 'a cavalo', 'a partir', 'a partir de', 'a fim de', 'a prazo', 'a propósito', 'a tempo', 'a cada', 'a menos que', 'a não ser que', 'a princípio', 'a rigor', 'a sério', 'a respeito de', 'o que', 'o quê', 'o qual', 'a qual', 'o mais', 'o mesmo', 'um pouco', 'um pouco de', 'um ao outro', 'uma vez', 'uma vez que', 'uns aos outros']),
  en: new Set(['a lot', 'a lot of', 'a few', 'a little', 'a bit', 'a couple of', 'the same']),
  es: new Set(['un poco', 'un poco de', 'una vez', 'lo que', 'lo siento', 'el cual', 'la cual', 'el mismo', 'la verdad']),
  de: new Set(['ein bisschen', 'ein paar', 'das heißt', 'das stimmt']), fr: new Set(['un peu', 'un peu de', 'la plupart', 'le même']),
};
/** v253: the word as it is asked: without the small word of its own language only ("de nada" keeps its de), and an expression as it is. */
export function coreOf(lang: string, term: string): string {
  const whole = term.trim().replace(/\s+/g, ' ');
  return WHOLE[lang]?.has(whole.toLowerCase()) ? whole : whole.replace(SMALL[lang] || /^$/, '');
}
/** v248, v253: the word or expression without a sentence, as it stands in the list: "een afspraak maken", "a casa", "uma questão de tempo". With and
 *  without the small word in front is right. A noun is asked without its article (a calçada → calçada), an expression as it stands in the list. */
export function looseAnswers(term: string, lang = 'nl', pos?: string | null): string[][] {
  const whole = term.trim().replace(/\s+/g, ' '), word = coreOf(lang, whole), first = /^(zich|sich) /i.test(whole) || word.includes(' ') && (lang === 'nl' || /^(uma?|una?|an?|eine?|une) /i.test(whole)), list = first ? [whole, word] : [word, whole];
  // v253: a woman says obrigada, cansada
  if (/^(pt|es)$/.test(lang) && /^\p{L}+o$/u.test(word) && (pos === 'adjective' || word.toLowerCase() === 'obrigado')) list.push(word.slice(0, -1) + 'a');
  return [...new Set(list)].map(a => [a]);
}
/** The sentence in which a word without a sentence of its own is asked. */
export const LEAD: Record<string, string> = {nl: 'In het Nederlands: ___', pt: 'Em português: ___', en: 'In English: ___', es: 'En español: ___', de: 'Auf Deutsch: ___', fr: 'En français\u00a0: ___'};
export const parseWords = (raw: string): WordRow[] => raw.split('\n').map(r => { const [nr, level, text, nl, mean, meant, term] = r.split('|'); return {...(term ? {term} : {}), nr: Number(nr), level, text, nl, mean, meant: meant === '*', word: targetOf(text)}; });
/** The same sentence always gives the same order. */
const shuffled = (l: string[], nr: number) => l.map(x => ({x, h: hash(nr + x)})).sort((a, b) => a.h - b.h).map(y => y.x);
/** The words of the answer, mixed: never in an order that is right. */
function mixedWords(parts: string[], nr: number, right: string[]): string[] { for (let i = 0; ; i++) { const l = shuffled(parts, nr + i * 1000); if (!right.includes(l.join(' ')) || i > 50) return l; } }
export function specOf(b: FixedRow, rule: Rule): VerbSpec | null {
  if (!b.help.startsWith('v:')) return null; const [inf, ...rest] = b.help.slice(2).split(';'), flag = rest.join(';'), tense = /=(\w+)/.exec(flag)?.[1] || rule.tense || 'base', flags = rest.map(x => x.replace(/=.*/, ''));
  return {inf, tense, not: flags.includes('not'), ask: flags.includes('?'), subject: flags.find(x => x && x !== 'not' && x !== '?') || 'it'};
}
export function fixedExercise(b: FixedRow, L: FixedLang): Exercise {
  const target = targetOf(b.text), whole = b.text.replace(/[{}]/g, ''), rule = L.rules[b.topic]!, right = [...new Set([target, ...b.also].flatMap(a => [a, ...L.same(a, b.text.split('{')[0])]))];
  const out = (x: Partial<Exercise> & Pick<Exercise, 'form' | 'instruction'>): Exercise => ({vocab_id: null, term: b.key || target, topic: b.topic, variant: 'vast-' + b.nr, sentence: gapOf(b.text), cue: '', hints: [], options: [], forms: [], extra: {}, notes: [{k: rule.why, a: [whole]}], answers: right.map(a => [a]), ...x});
  const good = b.good.map(a => ({k: 'word' as const, a: [a]})), v = specOf(b, rule);
  if (v) {
    const hints = rule.hint === false ? [] : L.names[v.tense] || [], near = hints.length ? (rule.near || []).filter(t => t !== v.tense && L.allows(whole, t)).map(t => L.verb({...v, tense: t})).flatMap(f => [f, ...L.same(f, b.text.split('{')[0])]).filter((f, i, l) => !right.includes(f) && l.indexOf(f) === i).map(f => ({k: 'tense' as const, a: [f]})) : [];
    return out({form: 'conjugate', instruction: v.ask ? EXPLAIN_ASK : 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', cue: v.ask ? `${v.subject} / ${v.inf}` : (v.not ? L.no || 'not ' : '') + v.inf, hints, forms: L.forms(v.inf), extra: near.length || good.length ? {near: [...near, ...good]} : {}});
  }
  if (b.help.startsWith('w:')) return out({form: 'inflect', instruction: 'Vul de goede vorm van het woord in.', cue: b.key, forms: L.slips(b.key), extra: good.length ? {near: good} : {}});
  if (b.help.startsWith('o:')) { const parts = b.help.slice(2).split('/'); return out({form: 'order', instruction: 'Maak de zin af. Gebruik alleen deze woorden.', cue: mixedWords(parts, b.nr, right).join(' / '), forms: parts.flatMap(p => p.split(' '))}); }
  return out({form: 'choice', instruction: 'Kies het goede woord.', options: shuffled(b.help.split(';'), b.nr), answers: [[target]]});
}

/* ---- vocabulary: one sentence for a word of the built-in list, used for the learner's own words. No AI. */
export type Own = {id: string; term: string; translation: string; status?: string | null};
export type OldRow = {vocab_id: string | null; topic: string | null; used_on?: string | null};
const bare = (s: string, L: FixedLang) => s.toLowerCase().trim().replace(L.small, '').replace(/\s+/g, ' ');
export function fixedWord(b: WordRow, w: Own, L: FixedLang): Exercise {
  const meaning = w.translation.slice(0, 200);
  return {vocab_id: w.id, term: w.term, topic: null, form: 'word', variant: 'vast-' + b.nr, sentence: gapOf(b.text), instruction: 'Vul het ontbrekende woord in.', cue: meaning, hints: [], options: [], answers: [b.word, ...L.same(b.word, '')].map(a => [a]), forms: [], extra: {meaning, alone: false, ...(b.meant ? {meant: true} : {})}, notes: [{k: '{0} = {1}', a: [w.term, w.translation]}]};
}
/** Sentences for the learner's own words: words that are due first, then words without a sentence. A word has one sentence, so it
 *  comes back when the word is repeated; never two of the same word in stock, and a mastered word stays away. */
export function pickFixedWords(L: FixedLang, words: Own[], count: number, old: OldRow[], due: string[] = [], ok: number[] = L.approved): Exercise[] {
  const mine = old.filter(x => x.vocab_id && !x.topic), stock = new Set(mine.filter(x => !x.used_on).map(x => x.vocab_id)), had = new Set(mine.map(x => x.vocab_id));
  const by = new Map(L.words.filter(b => ok.includes(b.nr)).flatMap(b => [b.word, ...L.same(b.word, '')].map(x => [bare(x, L), b] as const)));
  const can = words.filter(w => w.status !== 'mastered' && w.translation.trim() && by.has(bare(w.term, L)) && !stock.has(w.id) && (!had.has(w.id) || due.includes(w.id)));
  return can.map((w, i) => ({w, i})).sort((a, b) => Number(had.has(b.w.id)) - Number(had.has(a.w.id)) || a.i - b.i).slice(0, Math.max(0, count)).map(({w}) => fixedWord(by.get(bare(w.term, L))!, w, L));
}
