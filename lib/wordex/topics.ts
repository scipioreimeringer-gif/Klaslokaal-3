// v155: grammar the teacher can choose for the word exercises (table practice_topics, per lesson language).
// Another language later = new rows there and here, plus its rules in plan.ts.
export type TopicCode = 'nl-present' | 'nl-past' | 'nl-participle' | 'nl-aux' | 'nl-separable' | 'nl-modal' | 'nl-article' | 'nl-adjective' | 'nl-negation' | 'nl-inversion' | 'nl-subclause';
export type Topic = {code: TopicCode; lang: string; title: string; /** false = needs the sentence-order exercise (phase 3) */ ready: boolean};
export const TOPICS: Topic[] = [
  {code: 'nl-present', lang: 'nl', title: 'Tegenwoordige tijd', ready: true}, {code: 'nl-past', lang: 'nl', title: 'Verleden tijd', ready: true},
  {code: 'nl-participle', lang: 'nl', title: 'Voltooid deelwoord', ready: true}, {code: 'nl-aux', lang: 'nl', title: 'Hebben of zijn', ready: true},
  {code: 'nl-separable', lang: 'nl', title: 'Scheidbare werkwoorden', ready: true}, {code: 'nl-modal', lang: 'nl', title: 'Modale werkwoorden', ready: true},
  {code: 'nl-article', lang: 'nl', title: 'De of het', ready: true}, {code: 'nl-adjective', lang: 'nl', title: 'Bijvoeglijk naamwoord met of zonder -e', ready: true},
  {code: 'nl-negation', lang: 'nl', title: 'Niet of geen', ready: true}, {code: 'nl-inversion', lang: 'nl', title: 'Inversie', ready: false}, {code: 'nl-subclause', lang: 'nl', title: 'Bijzinnen', ready: false},
];
export const MAX_TOPICS = 3;
export const topicTitle = (code: string | null | undefined) => TOPICS.find(t => t.code === code)?.title || 'Woordenschat';
export const readyTopics = (codes: string[], lang: string) => TOPICS.filter(t => t.ready && t.lang === lang && codes.includes(t.code)).map(t => t.code);
/** The hints a learner can tap, with their short explanation. */
export const HINTS: Record<string, string> = {'meervoud': 'Meer dan één persoon of ding.', 'enkelvoud': 'Eén persoon of ding.', 'verleden tijd': 'Het is al gebeurd.', 'tegenwoordige tijd': 'Het gebeurt nu, straks of altijd.'};
