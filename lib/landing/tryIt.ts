// v214: the short exercise a visitor can try on the homepage. Fixed sentences, no account, nothing stored, no AI.
// One gap per sentence and exactly one right answer; `why` is an interface text (translated through t()).
export type TryItem = {before: string; after: string; options: string[]; answer: string; why: string};
export const TRY_CODES = ['nl', 'pt', 'en'] as const;
export type TryCode = (typeof TRY_CODES)[number];
export const TRY_IT: Record<TryCode, TryItem[]> = {
  nl: [
    {before: 'Gisteren', after: 'ik naar de markt gegaan.', options: ['heb', 'ben', 'word'], answer: 'ben', why: 'Bij gaan gebruik je zijn: ik ben gegaan.'},
    {before: 'Morgen', after: 'met de trein.', options: ['ga ik', 'ik ga', 'gaan ik'], answer: 'ga ik', why: 'Begint de zin met een tijd, dan komt het werkwoord vóór de persoon.'},
    {before: 'Zij wonen in een', after: 'huis.', options: ['mooie', 'mooien', 'mooi'], answer: 'mooi', why: 'Het is het huis. Na een krijgt het woord dan geen -e.'},
  ],
  pt: [
    {before: 'Eu', after: 'professor.', options: ['estou', 'sou', 'é'], answer: 'sou', why: 'Bij een beroep gebruik je ser: eu sou.'},
    {before: 'Nós', after: 'de café.', options: ['gostamos', 'gosta', 'gostam'], answer: 'gostamos', why: 'Bij nós eindigt het werkwoord op -mos.'},
    {before: 'Eu moro', after: 'Brasil.', options: ['na', 'em', 'no'], answer: 'no', why: 'Het is o Brasil. Em en o worden samen no.'},
  ],
  en: [
    {before: 'Yesterday I', after: 'to the market.', options: ['go', 'went', 'gone'], answer: 'went', why: 'Yesterday is voorbij. De verleden tijd van go is went.'},
    {before: 'She', after: 'like fish.', options: ["don't", "isn't", "doesn't"], answer: "doesn't", why: "Bij he, she en it gebruik je doesn't."},
    {before: 'I have two', after: '.', options: ['children', 'childs', 'childrens'], answer: 'children', why: 'Child heeft een eigen meervoud: children.'},
  ],
};
/** The language to start with: never the visitor's own language. */
export const firstTry = (ui: string): TryCode => (ui === 'nl' ? 'pt' : 'nl');
