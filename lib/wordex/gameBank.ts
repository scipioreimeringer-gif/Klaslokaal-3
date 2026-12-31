// v218: words and sentences for the games of a language that has no built-in word list or grammar of its own: the same checked
// rows as the daily exercises (langs.ts), so a language that is added there can be played at once. No AI, no database.
import {plainAnswer} from '../answers.ts';
import type {GItem} from '../grammar.ts';
import type {BankItem, BankLevel} from '../wordbank/types.ts';
import {fixedExercise, specOf} from './fixed.ts';
import {FIXED_LANGS} from './langs.ts';
import {meaningIn} from './meanings.ts';
import {hash} from './plan.ts';
import {APPROVED_PT, PT_BANK, ptExercise} from './bankPt.ts';
import {topicTitle} from './topics.ts';

/** The words with their meaning in the learner's own language; Dutch when that is the language or the language being learned. */
export function gameWords(lang: string, into: string): BankItem[] {
  const L = FIXED_LANGS[lang]; if (!L) return [];
  return L.words.filter(w => L.approved.includes(w.nr)).map(w => ({id: `${lang}-vast-${w.nr}`, lang, term: L.listed?.(w.word) || w.word, level: w.level as BankLevel, cat: '' as BankItem['cat'], meaning: '', taboo: [], en: into === 'nl' || into === lang ? w.mean : meaningIn(lang, w.word, into)})).filter(w => w.en);
}
/** v215: languages of which the wrong sentences below were read one by one: only there "Fouten verbeteren" gets fixed sentences. */
const CHECKED = new Set(['en', 'es', 'fr']);
/** Topics where the other words make a sentence that is not wrong by itself ("however" for "so"): nothing to correct. */
export const MEANT = /-(connector|linking|connadv|condconn|condadv|timeword|question|frequency|negation|indefinite|can|obligation|deduction|pastmodal|phrasal|pastchoice|perfectpast|simplecont|meaningchange|collocation|wordform|reporting|morenegation|concession|register|hypothesis)$/;
/** The same for single sentences, or where another correction is just as good. */
export const ALSO_FINE = new Set([7266, 7416, 7487, 7493, 7540, 7700, 9264, 9271, 9335, 9345, 9447, 9452, 9453, 9455, 9515, 9526, 9618,
  11110, 11113, 11286, 11302, 11304, 11306, 11309, 11318, 11320, 11348, 11364, 11366, 11368, 11371, 11372, 11398, 11424, 11426, 11453, 11457, 11496, 11504, 11510, 11511, 11513, 11514, 11515, 11516, 11521, 11593, 11600, 11656, 11708, 11712, 11716, 11720, 11724, 11728, 11729, 11730]);
/** A capital at the start, after a full stop and where the other person answers (? – C'est). */
const upper = (s: string) => s.replace(/(^|[.?!] (?:– )?)([¿¡"“]*)(\p{Ll})/gu, (_, x, a, b) => x + a + b.toUpperCase());
/** v253: Portuguese has a small grammar of its own for the games (lib/grammar.ts), with hardly anything above A2. So its checked sentences of
 *  the daily exercises come along, with the tense and the person next to the verb. */
const PT_PERSON = ['eu', 'ele / ela / você', 'nós', 'eles / elas / vocês'], PT_NAME: Partial<Record<string, string>> = {'pt-present': 'presente', 'pt-irregular': 'presente', 'pt-future': 'presente', 'pt-imperative': 'imperativo', 'pt-personalinf': 'infinitivo pessoal', 'pt-plural': 'plural', 'pt-gerund': 'gerúndio', 'pt-passive': 'particípio', 'pt-pluperfect': 'particípio'};
function ptGrammar(): GItem[] {
  return PT_BANK.filter(b => APPROVED_PT.includes(b.nr)).flatMap(b => {
    const e = ptExercise(b), answers = e.answers.map(a => a[0]), choose = e.options.length > 0, tense = PT_NAME[b.topic] || e.hints[0], person = e.form === 'conjugate' && b.pt[1] !== undefined ? b.topic === 'pt-imperative' ? 'você' : PT_PERSON[Number(b.pt[1])] : '';
    if (answers.includes('–')) return [];
    const wrong = [...new Set([...e.forms, ...(e.extra?.near || []).map(n => n.a[0])])].filter(f => !answers.includes(f));
    return [{key: `gr:pt:vast-${b.nr}`, lang: 'pt', level: ['A1', 'A2', 'B1', 'B2', 'C1'].indexOf(b.level) + 1, topic: b.topic, label: topicTitle(b.topic), kind: choose ? 'choose' as const : 'fill' as const, sub: choose ? 'Kies het goede woord.' : '', prompt: e.sentence,
      hint: choose ? e.options.join(' / ') : `(${[e.cue, tense].filter(Boolean).join(' · ')})`, ...(choose ? {options: e.options} : {}), answers, notes: e.notes, exact: true, ...(person ? {verb: e.cue, tense, person} : {}), ...(wrong.length && !choose ? {wrong} : {})}];
  });
}
/** Sentences to choose or fill in. Left out: putting words in order (other orders can be good) and "no article" (nothing to type). */
export function gameGrammar(lang: string): GItem[] {
  if (lang === 'pt') return ptGrammar();
  const L = FIXED_LANGS[lang]; if (!L) return [];
  return L.rows.filter(b => L.approved.includes(b.nr) && !b.help.startsWith('o:')).flatMap(b => {
    const rule = L.rules[b.topic]!, e = fixedExercise(b, L), v = specOf(b, rule), title = topicTitle(b.topic), answers = e.answers.map(a => a[0]);
    if (answers.includes('–') || (v && !e.hints.length)) return [];   // a verb without the name of its tense: often two tenses fit
    const told = b.help.split(';').slice(1).find(x => x && x !== 'not' && x !== '?' && !x.startsWith('=')), who = told || v?.subject || /\b(I|you|he|she|it|we|they) ___/i.exec(e.sentence!)?.[1] || '';
    // v216: 'it' is no person outside English: a German participle has none
    const asked = v && !v.ask && who && (who !== 'it' || lang === 'en') ? {verb: e.cue, tense: e.hints.join(', '), person: who === 'I' ? who : lang === 'en' && who === 'it' ? 'he / she / it' : lang === 'de' && who === 'er' ? 'er / sie / es' : who.toLowerCase()} : null;
    // v215: other forms of the word are never right because of an accent (hablo, habló)
    const wrong = [...new Set([...e.forms, ...(e.extra?.near || []).map(n => n.a[0])])].filter(f => !answers.includes(f)), item: GItem = {key: `gr:${lang}:vast-${b.nr}`, lang, level: ['A1', 'A2', 'B1', 'B2', 'C1'].indexOf(b.level) + 1, topic: b.topic, label: title, kind: e.options.length ? 'choose' as const : 'fill' as const, sub: e.options.length ? 'Kies het goede woord.' : '', prompt: e.sentence!,
      hint: e.options.length ? e.options.join(' / ') : `(${[e.cue, ...e.hints].join(' · ')})`, ...(e.options.length ? {options: e.options} : {}), answers, notes: e.notes, exact: true, ...(asked || {}), ...(wrong.length && !e.options.length ? {wrong} : {})};
    if (!e.options.length || !CHECKED.has(lang) || MEANT.test(b.topic) || ALSO_FINE.has(b.nr)) return [item];
    // v215: the same sentence with a wrong word, to be corrected; never one that only misses an accent
    const bad = e.options.filter(o => !answers.includes(o) && o !== '–' && plainAnswer(o) !== plainAnswer(answers[0])), fill = (w: string) => upper(b.text.replace(/\{[^}]+\}/, () => w)).replace(/ (?='(re|s|m|ve|ll|d)\b)/g, '');
    return bad.length ? [item, {key: item.key + ':c', lang, level: item.level, topic: b.topic, label: title, kind: 'correct' as const, sub: '', prompt: fill(bad[hash(String(b.nr)) % bad.length]), answers: [...new Set([...answers, ...b.also])].map(fill), notes: e.notes, exact: true}] : [item];
  });
}
