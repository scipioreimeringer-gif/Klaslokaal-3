// v155: grammar the teacher can choose for the word exercises (table practice_topics, per lesson language).
// Another language later = new rows there and here, plus its rules in plan.ts.
export type TopicCode = 'nl-present' | 'nl-past' | 'nl-participle' | 'nl-aux' | 'nl-separable' | 'nl-modal' | 'nl-article' | 'nl-adjective' | 'nl-negation' | 'nl-inversion' | 'nl-subclause'
  | 'nl-plural' | 'nl-preposition' | 'nl-comparison' | 'nl-demonstrative' | 'nl-pronoun' | 'nl-reflexive' | 'nl-conjunction' | 'nl-relative' | 'nl-infinitive' | 'nl-question' | 'nl-imperative' | 'nl-conditional' | 'nl-pluperfect' | 'nl-passive' | 'nl-er';
export type Topic = {code: TopicCode; lang: string; title: string; /** false = not shown yet */ ready: boolean};
export const TOPICS: Topic[] = [
  {code: 'nl-present', lang: 'nl', title: 'Tegenwoordige tijd', ready: true}, {code: 'nl-past', lang: 'nl', title: 'Verleden tijd', ready: true},
  {code: 'nl-participle', lang: 'nl', title: 'Voltooid deelwoord', ready: true}, {code: 'nl-aux', lang: 'nl', title: 'Hebben of zijn', ready: true},
  {code: 'nl-separable', lang: 'nl', title: 'Scheidbare werkwoorden', ready: true}, {code: 'nl-modal', lang: 'nl', title: 'Modale werkwoorden', ready: true},
  {code: 'nl-article', lang: 'nl', title: 'De of het', ready: true}, {code: 'nl-adjective', lang: 'nl', title: 'Bijvoeglijk naamwoord met of zonder -e', ready: true},
  {code: 'nl-negation', lang: 'nl', title: 'Niet of geen', ready: true}, {code: 'nl-inversion', lang: 'nl', title: 'Inversie', ready: true}, {code: 'nl-subclause', lang: 'nl', title: 'Bijzinnen', ready: true},
  // v195: written, ready as soon as the owner has approved the sentences (bankMore.ts); needs v195.sql
  {code: 'nl-plural', lang: 'nl', title: 'Meervoud', ready: false},
  {code: 'nl-preposition', lang: 'nl', title: 'Voorzetsels', ready: false},
  {code: 'nl-comparison', lang: 'nl', title: 'Vergelijken (groter, grootst)', ready: false},
  {code: 'nl-demonstrative', lang: 'nl', title: 'Deze, dit, die of dat', ready: false},
  {code: 'nl-pronoun', lang: 'nl', title: 'Voornaamwoorden', ready: false},
  {code: 'nl-reflexive', lang: 'nl', title: 'Wederkerende werkwoorden', ready: false},
  {code: 'nl-conjunction', lang: 'nl', title: 'Voegwoorden', ready: false},
  {code: 'nl-relative', lang: 'nl', title: 'Betrekkelijke bijzinnen', ready: false},
  {code: 'nl-infinitive', lang: 'nl', title: 'Te en om te', ready: false},
  {code: 'nl-question', lang: 'nl', title: 'Vraagwoorden', ready: false},
  {code: 'nl-imperative', lang: 'nl', title: 'Gebiedende wijs', ready: false},
  {code: 'nl-conditional', lang: 'nl', title: 'Zullen en zouden', ready: false},
  {code: 'nl-pluperfect', lang: 'nl', title: 'Voltooid verleden tijd', ready: false},
  {code: 'nl-passive', lang: 'nl', title: 'Lijdende vorm', ready: false},
  {code: 'nl-er', lang: 'nl', title: 'Er', ready: false},
];
export const MAX_TOPICS = 3;
export const topicTitle = (code: string | null | undefined) => TOPICS.find(t => t.code === code)?.title || 'Woordenschat';
export const readyTopics = (codes: string[], lang: string) => TOPICS.filter(t => t.ready && t.lang === lang && codes.includes(t.code)).map(t => t.code);
/** The hints a learner can tap, with their short explanation. */
export const HINTS: Record<string, string> = {'meervoud': 'Meer dan één persoon of ding.', 'enkelvoud': 'Eén persoon of ding.', 'verleden tijd': 'Het is al gebeurd.', 'tegenwoordige tijd': 'Het gebeurt nu, straks of altijd.', 'voltooide tijd': 'Met hebben of zijn, zoals: ik heb gewerkt.', 'heel werkwoord': 'De vorm uit het woordenboek, zoals: werken.'};
