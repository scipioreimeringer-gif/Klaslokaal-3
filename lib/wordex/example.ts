// v259 (owner, 31 December 2026): "Como se chama ___?" with the answer "feedback". The stored example of a word is often just what was said
// in the lesson, or the line below it on the canvas. A question about a word tells nothing about its meaning, so nobody can fill it in.
// From now on a word is only asked in a sentence that was made for it:
//   1. the checked sentence of the daily exercises, when the word is in there (all six languages);
//   2. the example that the teacher or learner typed with a word of their own, when it helps to find the word.
// Otherwise the word has no sentence: it is practised on cards, by typing and by matching. Nothing is changed in the list. No AI, no database.
import {normAnswer} from '../answers.ts';
import {oddSentence} from '../oddSentence.ts';
import {vouched} from '../vocab/unit.ts';
import {NL_WORDS} from './bankNlWords.ts';
import {APPROVED_PT, PT_WORDS, ptWordExercise} from './bankPt.ts';
import {coreOf, fixedWord} from './fixed.ts';
import {FIXED_LANGS} from './langs.ts';

/** A sentence with the word taken out, and what is right there. */
export type WordGap = {prompt: string; answers: string[]};
type Like = {id: string; term: string; translation: string; example?: string | null; source?: string | null};

const lists = new Map<string, Map<string, (w: Like) => WordGap>>();
function checked(lang: string): Map<string, (w: Like) => WordGap> {
  const had = lists.get(lang); if (had) return had;
  const m = new Map<string, (w: Like) => WordGap>(), L = FIXED_LANGS[lang], key = (s: string) => coreOf(lang, s).toLowerCase();
  const gap = (e: {sentence: string; answers: string[][]}): WordGap => ({prompt: e.sentence, answers: e.answers.map(a => a[0])});
  const put = (word: string, f: (w: Like) => WordGap) => { if (!m.has(key(word))) m.set(key(word), f); };
  if (lang === 'nl') for (const b of NL_WORDS) put(b.word, () => ({prompt: b.text.replace(/\{[^}]+\}/, '___'), answers: [b.word]}));
  if (lang === 'pt') for (const b of PT_WORDS) if (APPROVED_PT.includes(b.nr)) put(b.word, w => gap(ptWordExercise(b, w)));
  if (L) for (const b of L.words) if (L.approved.includes(b.nr)) for (const x of [b.word, ...L.same(b.word, '')]) put(x, w => gap(fixedWord(b, w, L)));
  lists.set(lang, m); return m;
}

/** Questions and remarks about a word: what is it called, how do you say it, what does it mean. */
const ABOUT: Record<string, RegExp> = {
  nl: /\b(hoe (heet|heten|noem|noemen|noemt|zeg|zeggen|zegt|schrijf|schrijven|schrijft|spel|spellen|spelt)|(wat|dat|dit|het|woord) (betekent|betekenen|heet)|het woord|in het (nederlands|engels|portugees|spaans|frans|duits))\b/,
  pt: /(^| )((como|que) (é que )?(se )?(chama|chamam|diz|dizem|fala|falam|escreve|escrevem|soletra|pronuncia)( isso)?|(o )?que (significa|quer dizer)|(isso|isto|ele|ela) (significa|quer dizer|se chama)|(a|essa|esta) palavra|em (português|inglês|holandês|espanhol|francês|alemão))(?= |$)/,
  en: /\b(what (is|are|s) .*\bcalled|(is|are) called|how (do|does|would|can|to) (you |we |i |one )?(say|spell|write|call|pronounce)|what (does|do|did) .*\bmean|(this|that|it|word) means|the word|in (english|dutch|portuguese|spanish|french|german))\b/,
  es: /(^| )(cómo (se )?(llama|llaman|dice|dicen|escribe|escriben|deletrea|pronuncia)|qué (significa|quiere decir)|(eso|esto) (significa|quiere decir|se llama)|la palabra|en (español|inglés|holandés|portugués|francés|alemán))(?= |$)/,
  fr: /(^| )(comment (ça )?(s'appelle|s'appellent|on dit|dit on|dit-on|s'écrit|se dit|ça se dit|ça s'écrit|on appelle)|(que|ça|cela|qu'est ce que ça) (veut dire|signifie)|veut dire quoi|(le|ce) mot|en (français|anglais|néerlandais|portugais|espagnol|allemand))(?= |$)/,
  de: /(^| )(wie (heißt|heißen|sagt man|sage ich|sagen wir|nennt man|schreibt man|buchstabiert man|spricht man)|was (bedeutet|bedeuten|heißt)|(das|es) (bedeutet|heißt)|(das|dieses) wort|auf (deutsch|englisch|niederländisch|portugiesisch|spanisch|französisch))(?= |$)/,
};
/** Can somebody who does not see the word find it with this sentence? Only the clear cases are refused. */
export function helpful(sentence: string, gap: WordGap, lang: string): boolean {
  const rest = normAnswer(gap.prompt.replace(/_{3,}/g, ' ')).split(' ').filter(Boolean), s = normAnswer(sentence).replace(/[’`´]/g, "'");
  if (rest.length < (/\?\s*$/.test(sentence) ? 4 : 3)) return false;                                        // "Wat is ___?", "Mooie ___!"
  if (ABOUT[lang]?.test(s) || oddSentence({original: '', corrected: sentence}, lang)) return false;
  return !` ${rest.join(' ')} `.includes(` ${normAnswer(gap.answers[0])} `);                                    // the answer still stands in the sentence
}
const LETTER = '[^\\p{L}]';
function cut(w: Like, lang: string): WordGap | null {
  const t = coreOf(lang, w.term), s = (w.example || '').trim(); if (!t || !s) return null;
  const re = new RegExp(`(^|${LETTER})${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|${LETTER})`, 'iu');
  return re.test(s) ? {prompt: s.replace(re, '$1___'), answers: [t]} : null;
}

/** The sentence to practise this word in, or null. */
export function sentenceOf(w: Like, lang: string): WordGap | null {
  const l = String(lang || '').slice(0, 2), fixed = checked(l).get(coreOf(l, w.term).toLowerCase()); if (fixed) return fixed(w);
  const own = vouched(w) ? cut(w, l) : null; return own && helpful(w.example!, own, l) ? own : null;
}
/** The words with their sentence for the exercises (gap), and as the example on a card. A sentence that is no good is not shown either. */
export const withSentence = <T extends Like>(words: T[], lang: string): (T & {example: string; gap?: WordGap})[] => words.map(w => {
  const gap = sentenceOf(w, lang); return {...w, example: gap ? gap.prompt.replace(/_{3,}/, () => gap.answers[0]) : '', gap: gap || undefined}; });
