// v155: grammar the teacher can choose for the word exercises (table practice_topics, per lesson language).
// Another language later = new rows there and here, plus its rules in plan.ts.
export type TopicCode = 'nl-present' | 'nl-past' | 'nl-participle' | 'nl-aux' | 'nl-separable' | 'nl-modal' | 'nl-article' | 'nl-adjective' | 'nl-negation' | 'nl-inversion' | 'nl-subclause'
  | 'nl-plural' | 'nl-preposition' | 'nl-comparison' | 'nl-demonstrative' | 'nl-pronoun' | 'nl-reflexive' | 'nl-conjunction' | 'nl-relative' | 'nl-infinitive' | 'nl-question' | 'nl-imperative' | 'nl-conditional' | 'nl-pluperfect' | 'nl-passive' | 'nl-er'
  | 'nl-personal' | 'nl-ask' | 'nl-going' | 'nl-gladly' | 'nl-clock' | 'nl-diminutive' | 'nl-placeorder' | 'nl-modalpast' | 'nl-timeconj' | 'nl-verbprep' | 'nl-preppron' | 'nl-relprep' | 'nl-progressive' | 'nl-letting' | 'nl-needing' | 'nl-indirect' | 'nl-doubleinf' | 'nl-indefinite' | 'nl-signal' | 'nl-wordform' | 'nl-passiveperf' | 'nl-reduced' | 'nl-participial' | 'nl-nominal' | 'nl-particle' | 'nl-passivemodal' | 'nl-reference' | 'nl-collocation' | 'nl-irrealis' | 'nl-midfield' | 'nl-relwhat' | 'nl-supposition' | 'nl-dtspelling' | 'nl-linking' | 'nl-focus' | 'nl-modalperf' | 'nl-pairs' | 'nl-agreement' | 'nl-register';
export type Topic = {code: TopicCode; lang: string; title: string; /** false = not shown yet */ ready: boolean; /** where it stands in the learning line: groups the list of the teacher */ level: string};
export const TOPICS: Topic[] = [
  {code: 'nl-present', lang: 'nl', title: 'Tegenwoordige tijd', ready: true, level: 'A1'}, {code: 'nl-past', lang: 'nl', title: 'Verleden tijd', ready: true, level: 'A2'},
  {code: 'nl-participle', lang: 'nl', title: 'Voltooid deelwoord', ready: true, level: 'A2'}, {code: 'nl-aux', lang: 'nl', title: 'Hebben of zijn', ready: true, level: 'A2'},
  {code: 'nl-separable', lang: 'nl', title: 'Scheidbare werkwoorden', ready: true, level: 'A2'}, {code: 'nl-modal', lang: 'nl', title: 'Modale werkwoorden', ready: true, level: 'A1'},
  {code: 'nl-article', lang: 'nl', title: 'De of het', ready: true, level: 'A1'}, {code: 'nl-adjective', lang: 'nl', title: 'Bijvoeglijk naamwoord met of zonder -e', ready: true, level: 'A1'},
  {code: 'nl-negation', lang: 'nl', title: 'Niet of geen', ready: true, level: 'A1'}, {code: 'nl-inversion', lang: 'nl', title: 'Inversie', ready: true, level: 'A1'}, {code: 'nl-subclause', lang: 'nl', title: 'Bijzinnen', ready: true, level: 'A2'},
  // v195: written, ready as soon as the owner has approved the sentences (bankMore.ts); needs v195.sql
  {code: 'nl-plural', lang: 'nl', title: 'Meervoud', ready: false, level: 'A1'},
  {code: 'nl-preposition', lang: 'nl', title: 'Voorzetsels', ready: false, level: 'A1'},
  {code: 'nl-comparison', lang: 'nl', title: 'Vergelijken (groter, grootst)', ready: false, level: 'A2'},
  {code: 'nl-demonstrative', lang: 'nl', title: 'Deze, dit, die of dat', ready: false, level: 'A2'},
  {code: 'nl-pronoun', lang: 'nl', title: 'Voornaamwoorden', ready: false, level: 'A1'},
  {code: 'nl-reflexive', lang: 'nl', title: 'Wederkerende werkwoorden', ready: false, level: 'A2'},
  {code: 'nl-conjunction', lang: 'nl', title: 'Voegwoorden', ready: false, level: 'A2'},
  {code: 'nl-relative', lang: 'nl', title: 'Betrekkelijke bijzinnen', ready: false, level: 'B1'},
  {code: 'nl-infinitive', lang: 'nl', title: 'Te en om te', ready: false, level: 'A2'},
  {code: 'nl-question', lang: 'nl', title: 'Vraagwoorden', ready: false, level: 'A1'},
  {code: 'nl-imperative', lang: 'nl', title: 'Gebiedende wijs', ready: false, level: 'A2'},
  {code: 'nl-conditional', lang: 'nl', title: 'Zullen en zouden', ready: false, level: 'B1'},
  {code: 'nl-pluperfect', lang: 'nl', title: 'Voltooid verleden tijd', ready: false, level: 'B1'},
  {code: 'nl-passive', lang: 'nl', title: 'Lijdende vorm', ready: false, level: 'B1'},
  {code: 'nl-er', lang: 'nl', title: 'Er', ready: false, level: 'A2'},
  // v196: the rest of the learning line, A1 to C1 (bankRest.ts); needs v196.sql
  {code: 'nl-personal', lang: 'nl', title: 'Ik, jij, hij of wij', ready: false, level: 'A1'},
  {code: 'nl-ask', lang: 'nl', title: 'Vragen maken', ready: false, level: 'A1'},
  {code: 'nl-going', lang: 'nl', title: 'Gaan en de toekomst', ready: false, level: 'A1'},
  {code: 'nl-gladly', lang: 'nl', title: 'Graag, liever of het liefst', ready: false, level: 'A1'},
  {code: 'nl-clock', lang: 'nl', title: 'Klok en datum', ready: false, level: 'A1'},
  {code: 'nl-diminutive', lang: 'nl', title: 'Verkleinwoorden', ready: false, level: 'A2'},
  {code: 'nl-placeorder', lang: 'nl', title: 'Woordvolgorde: wanneer, hoe, waar', ready: false, level: 'A2'},
  {code: 'nl-modalpast', lang: 'nl', title: 'Modale werkwoorden in de verleden tijd', ready: false, level: 'A2'},
  {code: 'nl-timeconj', lang: 'nl', title: 'Voegwoorden van tijd en voorwaarde', ready: false, level: 'B1'},
  {code: 'nl-verbprep', lang: 'nl', title: 'Werkwoorden met een vast voorzetsel', ready: false, level: 'B1'},
  {code: 'nl-preppron', lang: 'nl', title: 'Eraan, daarop en waarover', ready: false, level: 'B1'},
  {code: 'nl-relprep', lang: 'nl', title: 'Met wie en waarmee', ready: false, level: 'B1'},
  {code: 'nl-progressive', lang: 'nl', title: 'Aan het en zitten te', ready: false, level: 'B1'},
  {code: 'nl-letting', lang: 'nl', title: 'Laten', ready: false, level: 'B1'},
  {code: 'nl-needing', lang: 'nl', title: 'Hoeven', ready: false, level: 'B1'},
  {code: 'nl-indirect', lang: 'nl', title: 'Indirecte rede', ready: false, level: 'B1'},
  {code: 'nl-doubleinf', lang: 'nl', title: 'Dubbele infinitief', ready: false, level: 'B1'},
  {code: 'nl-indefinite', lang: 'nl', title: 'Iemand, niemand, iets en niets', ready: false, level: 'B1'},
  {code: 'nl-signal', lang: 'nl', title: 'Signaalwoorden', ready: false, level: 'B1'},
  {code: 'nl-wordform', lang: 'nl', title: 'Woordvorming', ready: false, level: 'B1'},
  {code: 'nl-passiveperf', lang: 'nl', title: 'Lijdende vorm in de voltooide tijd', ready: false, level: 'B1'},
  {code: 'nl-reduced', lang: 'nl', title: 'Beknopte bijzinnen', ready: false, level: 'B2'},
  {code: 'nl-participial', lang: 'nl', title: 'Deelwoord voor een naamwoord', ready: false, level: 'B2'},
  {code: 'nl-nominal', lang: 'nl', title: 'Van werkwoord naar naamwoord', ready: false, level: 'B2'},
  {code: 'nl-particle', lang: 'nl', title: 'Kleine woordjes: even, toch en wel', ready: false, level: 'B2'},
  {code: 'nl-passivemodal', lang: 'nl', title: 'Lijdende vorm met een modaal werkwoord', ready: false, level: 'B2'},
  {code: 'nl-reference', lang: 'nl', title: 'Verwijswoorden', ready: false, level: 'B2'},
  {code: 'nl-collocation', lang: 'nl', title: 'Vaste verbindingen', ready: false, level: 'B2'},
  {code: 'nl-irrealis', lang: 'nl', title: 'Als het anders was gegaan', ready: false, level: 'B2'},
  {code: 'nl-midfield', lang: 'nl', title: 'Volgorde in het midden van de zin', ready: false, level: 'B2'},
  {code: 'nl-relwhat', lang: 'nl', title: 'Betrekkelijke bijzinnen met wat, wie en waar', ready: false, level: 'B2'},
  {code: 'nl-supposition', lang: 'nl', title: 'Vermoeden en zekerheid', ready: false, level: 'B2'},
  {code: 'nl-dtspelling', lang: 'nl', title: 'Werkwoordspelling: d, t of dt', ready: false, level: 'B2'},
  {code: 'nl-linking', lang: 'nl', title: 'Moeilijke verbindingswoorden', ready: false, level: 'C1'},
  {code: 'nl-focus', lang: 'nl', title: 'Nadruk in de zin', ready: false, level: 'C1'},
  {code: 'nl-modalperf', lang: 'nl', title: 'Zou hebben en had kunnen', ready: false, level: 'C1'},
  {code: 'nl-pairs', lang: 'nl', title: 'Zowel … als, niet alleen … maar ook', ready: false, level: 'C1'},
  {code: 'nl-agreement', lang: 'nl', title: 'Enkelvoud of meervoud bij het werkwoord', ready: false, level: 'C1'},
  {code: 'nl-register', lang: 'nl', title: 'Formeel en informeel', ready: false, level: 'C1'},
];
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const MAX_TOPICS = 3;
export const topicTitle = (code: string | null | undefined) => TOPICS.find(t => t.code === code)?.title || 'Woordenschat';
export const readyTopics = (codes: string[], lang: string) => TOPICS.filter(t => t.ready && t.lang === lang && codes.includes(t.code)).map(t => t.code);
/** The hints a learner can tap, with their short explanation. */
export const HINTS: Record<string, string> = {'meervoud': 'Meer dan één persoon of ding.', 'enkelvoud': 'Eén persoon of ding.', 'verleden tijd': 'Het is al gebeurd.', 'tegenwoordige tijd': 'Het gebeurt nu, straks of altijd.', 'voltooide tijd': 'Met hebben of zijn, zoals: ik heb gewerkt.', 'heel werkwoord': 'De vorm uit het woordenboek, zoals: werken.'};
