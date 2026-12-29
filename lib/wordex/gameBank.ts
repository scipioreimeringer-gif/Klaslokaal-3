// v218: words and sentences for the games of a language that has no built-in word list or grammar of its own: the same checked
// rows as the daily exercises (langs.ts), so a language that is added there can be played at once. No AI, no database.
import type {GItem} from '../grammar.ts';
import type {BankItem, BankLevel} from '../wordbank/types.ts';
import {fixedExercise, specOf} from './fixed.ts';
import {FIXED_LANGS} from './langs.ts';
import {meaningIn} from './meanings.ts';
import {topicTitle} from './topics.ts';

/** The words with their meaning in the learner's own language; Dutch when that is the language or the language being learned. */
export function gameWords(lang: string, into: string): BankItem[] {
  const L = FIXED_LANGS[lang]; if (!L) return [];
  return L.words.filter(w => L.approved.includes(w.nr)).map(w => ({id: `${lang}-vast-${w.nr}`, lang, term: w.word, level: w.level as BankLevel, cat: '' as BankItem['cat'], meaning: '', taboo: [], en: into === 'nl' || into === lang ? w.mean : meaningIn(lang, w.word, into)})).filter(w => w.en);
}
/** Sentences to choose or fill in. Left out: putting words in order (other orders can be good) and "no article" (nothing to type). */
export function gameGrammar(lang: string): GItem[] {
  const L = FIXED_LANGS[lang]; if (!L) return [];
  return L.rows.filter(b => L.approved.includes(b.nr) && !b.help.startsWith('o:')).flatMap(b => {
    const rule = L.rules[b.topic]!, e = fixedExercise(b, L), v = specOf(b, rule), title = topicTitle(b.topic), answers = e.answers.map(a => a[0]);
    if (answers.includes('–') || (v && !e.hints.length)) return [];   // a verb without the name of its tense: often two tenses fit
    const told = b.help.split(';').slice(1).find(x => x && x !== 'not' && x !== '?' && !x.startsWith('=')), who = told || /\b(I|you|he|she|it|we|they) ___/i.exec(e.sentence!)?.[1] || '';
    const asked = v && !v.ask && who ? {verb: e.cue, tense: e.hints.join(', '), person: who === 'I' ? who : who.toLowerCase()} : null;
    return [{key: `gr:${lang}:vast-${b.nr}`, lang, level: ['A1', 'A2', 'B1', 'B2', 'C1'].indexOf(b.level) + 1, topic: b.topic, label: title, kind: e.options.length ? 'choose' as const : 'fill' as const, sub: '', prompt: e.sentence!,
      hint: e.options.length ? e.options.join(' / ') : `(${[e.cue, ...e.hints].join(' · ')})`, ...(e.options.length ? {options: e.options} : {}), answers, notes: e.notes, ...(asked || {})}];
  });
}
