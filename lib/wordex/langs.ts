// v199: the languages whose daily exercises only use fixed sentences: nothing goes to the AI, so they cost nothing. Another
// language = its own file like bankEn.ts and one line here (plus its topics in topics.ts, texts in messages.ts and rows in SQL).
import {DE} from './bankDe.ts';
import {EN} from './bankEn.ts';
import {ES} from './bankEs.ts';
import {FR} from './bankFr.ts';
import {pickWordsPt} from './bankPt.ts';
import type {Exercise} from './check.ts';
import {pickFixedWords, type FixedLang, type OldRow, type Own} from './fixed.ts';

export const FIXED_LANGS: Record<string, FixedLang> = {en: EN, es: ES, de: DE, fr: FR};
export type PickWords = (words: Own[], count: number, old: OldRow[], due?: string[]) => Exercise[];
/** Sentences for the learner's own words without AI; null = this language still writes them with the AI (Dutch). */
export function ownWords(lang: string): PickWords | null {
  if (lang === 'pt') return (words, count, old, due) => pickWordsPt(words, count, old, due);
  const L = FIXED_LANGS[lang]; return L ? (words, count, old, due) => pickFixedWords(L, words, count, old, due) : null;
}
