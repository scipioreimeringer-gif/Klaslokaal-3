// Built-in word bank (no AI, no database): parsing, filters, random rounds. Extensible per language.
import {cleanTaboo} from '../vocab/core.ts';
import {NL} from './nl.ts';
import type {BankCat, BankData, BankItem, BankLevel} from './types.ts';
export type {BankCat, BankItem, BankLevel} from './types.ts';

export const BANK_LEVELS: BankLevel[] = ['A1', 'A2', 'B1', 'B2'];
export const BANK_CATS: BankCat[] = ['daily', 'noun', 'verb', 'adjective', 'expression', 'saying', 'proverb'];
/** Dutch labels (translated in the interface). "sayings" = gezegdes + spreekwoorden together. */
export const CAT_LABEL: Record<BankCat | 'sayings' | 'all', string> = {all: 'Alles door elkaar', daily: 'Dagelijkse woorden', noun: 'Zelfstandige naamwoorden', verb: 'Werkwoorden', adjective: 'Bijvoeglijke naamwoorden', expression: 'Uitdrukkingen', sayings: 'Gezegdes en spreekwoorden', saying: 'Gezegdes', proverb: 'Spreekwoorden'};

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function parseBank(lang: string, data: BankData): BankItem[] {
  const out: BankItem[] = [];
  for (const level of BANK_LEVELS) for (const cat of BANK_CATS) {
    for (const line of (data[level]?.[cat] || '').split('\n')) {
      const [term, taboo = '', meaning = ''] = line.split('|').map(x => x.trim());
      if (!term) continue;
      out.push({id: `${lang}-${level.toLowerCase()}-${cat}-${slug(term)}`, lang, term, level, cat, meaning, taboo: cleanTaboo(term, taboo.split(',').map(x => x.trim()).filter(Boolean), 3)});
    }
  }
  return out;
}
export const BANKS: Record<string, BankItem[]> = {nl: parseBank('nl', NL)};
export const hasBank = (lang: string | null | undefined) => !!BANKS[String(lang || '')]?.length;

export type BankFilter = {level: BankLevel | 'mix'; cat: BankCat | 'sayings' | 'all'; minTaboo?: number};
export function bankPool(lang: string, f: BankFilter): BankItem[] {
  return (BANKS[lang] || []).filter(w => (f.level === 'mix' || w.level === f.level)
    && (f.cat === 'all' || w.cat === f.cat || (f.cat === 'sayings' && (w.cat === 'saying' || w.cat === 'proverb')))
    && w.taboo.length >= (f.minTaboo || 0));
}
/** A wider selection when there are too few words: first all categories, then all levels. Never silently. */
export function widen(f: BankFilter): BankFilter | null {
  if (f.cat !== 'all') return {...f, cat: 'all'};
  if (f.level !== 'mix') return {...f, level: 'mix'};
  return null;
}
/** n different items; words not used earlier in this session first (random order), used ones only when needed. */
export function pickBank(pool: BankItem[], n: number, used: Set<string>, rnd: () => number = Math.random): BankItem[] {
  const shuffle = (a: BankItem[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const fresh = shuffle(pool.filter(w => !used.has(w.id))), old = shuffle(pool.filter(w => used.has(w.id)));
  return [...fresh, ...old].slice(0, n);
}
