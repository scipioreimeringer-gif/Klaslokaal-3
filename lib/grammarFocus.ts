// v147 (owner): the daily practice is built on the learner's own GRAMMAR mistakes (de/het, word order, verb forms …), each
// tied to its topic of the learning line, plus the grammar the teacher typed on the canvas. Pure, no AI, no database.
import {canvasBlocks} from './vocab/core.ts';
import {linkTopic, type LinkGoal} from './curriculum/link.ts';
import {topicInfo} from './curriculum/topics.ts';

/** Wrong words, spelling and pronunciation are practised with the words, not as grammar. */
export const NOT_GRAMMAR = new Set(['word_choice', 'pronunciation', 'spelling']);
/** Terms of the learning line → its topic keys. Only grammar terms, so an ordinary word ("de toekomst") never counts. */
const TERMS: [RegExp, string][] = [
  [/plusquamperfectum|voltooid verleden tijd|\bvvt\b|past perfect|mais-que-perfeito/i, 'pluperfect'],
  [/dubbele infinitief/i, 'aspect'],
  [/bijna-synoniem/i, 'x'],
  [/(willen|kunnen|moeten).*imperfectum|modale? .*(werkwoord|verb)|modaliteit|verbos? modais/i, 'modal_verbs'],
  [/imperfectum|onvoltooid verleden|\bovt\b|verleden tijd(?!.*voltooid)|past tense|simple past|pretérito (perfeito|imperfeito)/i, 'past_tense'],
  [/perfectum|voltooid (tegenwoordige|deelwoord)|\bvtt\b|hebben (of|versus|vs\.?|\/) zijn|hebben\/zijn|present perfect/i, 'perfect'],
  [/deelwoord|onregelmatige werkwoorden.*doorlopend|particípio|gerúndio/i, 'participle'],
  [/passief|lijdende vorm|voz passiva|passive voice/i, 'passive'],
  [/indirecte rede|discurso indireto|reported speech/i, 'reported_speech'],
  [/scheidbare? werkwoord|separable verb/i, 'separable_verbs'],
  [/refle(x|ks)ieve?|wederkerende? werkwoord|verbos? reflexivos?|reflexive verb/i, 'reflexive'],
  [/werkwoorden met (een )?vast voorzetsel|voorzetsel|preposi(ç|t)/i, 'prepositions'],
  [/hoeven|ontkenning|niet (en|of|\/) geen|niet\/geen|negação|negation/i, 'negation'],
  [/laten( \+|$)|om\s*(…|\.\.\.)?\s*te( |$|\+)|infinitie(f|ven)|infinitivo/i, 'infinitive'],
  [/betrekkelijk|relatieve? (bijzin|voornaamwoord)|pronomes? relativos?|relative clause/i, 'relative_clause'],
  [/bijzin|subordinat|subordinada/i, 'subordinate_clause'],
  [/vraagzin|vraagwoord|question words/i, 'questions'],
  [/eindveld/i, 'word_order'], [/inversie|inversion/i, 'inversion'], [/woordvolgorde|tijd\s*[–-]\s*manier\s*[–-]\s*plaats|word order|ordem das palavras/i, 'word_order'],
  [/zinsbouw|samentrekking|sentence structure/i, 'sentence_structure'],
  [/voegwoord|verbindingswoord|signaalwoord|conjunç|conjunction/i, 'connectors'],
  [/vergelijk.*trap|vergrotende trap|overtreffende trap|comparatief|superlatief|comparativ/i, 'comparison'],
  [/imperatief|gebiedende wijs|imperativ/i, 'imperative'], [/verkleinwoord|diminuti/i, 'diminutive'],
  [/bezittelijk|possessiv/i, 'possessives'], [/aanwijzend|demonstrativ/i, 'demonstratives'],
  [/objectvoornaamwoord|voorwerpsvorm|object pronoun|pronomes? oblíquo/i, 'object_pronouns'], [/onbepaalde voornaamwoord|hoeveelheidswoord|indefinid/i, 'indefinites'],
  [/verwijswoord/i, 'reference'], [/voornaamwoord|pronoun|pronomes?\b/i, 'pronouns'],
  [/\bde\s*(\/|of)\s*het\b|lidwoord|\bartigos?\b|definite article|gênero/i, 'articles'], [/meervoud|\bplurals?\b/i, 'plural'],
  [/adjectief|adjectieven|bijvoeglijk|adjetivos?|adjectives?/i, 'adjectives'],
  [/subjuntivo|subjunctive/i, 'subjunctive'], [/ser\s*(e|x|\/|ou)\s*estar/i, 'ser_estar'],
  [/conditionalis|\bzou(den)?\b.*\b(beleefd|\+|infinitief)|voorwaardelijk|futuro do pretérito/i, 'conditional'],
  [/toekomende tijd|gaan \+ infinitief|zullen (vs|of|\/)|toekomst: |future tense|futuro do presente/i, 'future'],
  [/tegenwoordige tijd|\bpresens\b|\bott\b|onregelmatig presens|present tense|presente do indicativo/i, 'present_tense'],
  [/vervoeg|conjugaç|conjugation/i, 'conjugation'], [/collocaties|vaste verbindingen/i, 'collocations'], [/partikel/i, 'particles'],
  [/\ber\b\s*(\+|—|-|:|als|met)|functies van er/i, 'er'], [/nominalisatie/i, 'nominalisation'], [/woordvorming/i, 'word_formation'], [/congruentie/i, 'agreement'],
];
/** The grammar terms in a label or line, most specific first. */
export const termKeys = (s: string) => [...new Set(TERMS.filter(([re]) => re.test(s)).map(([, k]) => k))].filter(k => k !== 'x');
const LV = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'], lv = (l?: string | null) => Math.max(1, LV.indexOf(String(l || 'A1').toUpperCase()));

/** The learning-line topic of a mistake: its category, otherwise the grammar term in the name of the category. */
export function topicOfMistake<G extends LinkGoal>(e: {category_key: string; category?: string}, goals: G[], level: string): G | null {
  for (const k of [e.category_key, ...termKeys(e.category || '')]) { const g = linkTopic(k, goals, {level}); if (g) return g; }
  return null;
}

export type Mistake = {original: string; corrected: string; category: string; category_key: string; why?: string; repeats?: number; lesson_date: string; id: string};
export type MistakeFocus<M> = {key: string; label: string; count: number; last: string; score: number; items: M[]};
const days = (a: string, b: string) => Math.max(0, (Date.parse(a) - Date.parse(b)) / 86400e3);
/** Grammar mistakes per rule, the most important first: made often and lately. `status` = the AI memory (mastered → rarely). */
export function mistakeFocus<M extends Mistake>(errs: M[], day: string, status: Map<string, string> = new Map()): MistakeFocus<M>[] {
  const by = new Map<string, MistakeFocus<M>>();
  for (const e of errs) {
    if (NOT_GRAMMAR.has(e.category_key)) continue;
    const f = by.get(e.category_key) || {key: e.category_key, label: e.category, count: 0, last: '', score: 0, items: []}, r = Math.max(1, e.repeats || 1);
    f.count += r; f.score += Math.min(4, r) * 0.5 ** (days(day, e.lesson_date) / 30); if (e.lesson_date > f.last) f.last = e.lesson_date; f.items.push(e); by.set(e.category_key, f);
  }
  const w = (k: string) => { const s = status.get(k); return s === 'mastered' ? 0.2 : s === 'review' ? 1.5 : 1; };
  return [...by.values()].map(f => ({...f, score: f.score * w(f.key)})).sort((a, b) => b.score - a.score || b.last.localeCompare(a.last) || a.key.localeCompare(b.key));
}
/** Another example of the same rule every day, so the practice does not stay with one sentence. */
export const exampleOf = <M,>(f: MistakeFocus<M>, day: string): M => f.items[Math.floor(Date.parse(day) / 86400e3) % f.items.length];
/** Places of the seven personal questions: mistakes first, the rest for canvas, lessons and learning line. */
export function placesFor(rules: number, base: {topic: number; error: number; review: number}) {
  const error = rules >= 2 ? 4 : rules * 2;
  return {error, topic: base.topic + base.error - error, review: base.review};
}
/** How this kind of mistake is practised best (goes to the AI with the mistake). */
export function howTo(key: string, subject: string): string {
  if (key === 'articles' || key === 'gender') return 'One question with the SAME noun as in the mistake in a new sentence, the other with another common noun.' + (subject === 'nl' ? ' From A2 also what follows from de/het: deze/dit, die/dat, onze/ons, mooie/mooi.' : ' Also what follows from the gender (agreement).');
  if (['inversion', 'word_order', 'subordinate_clause', 'sentence_structure'].includes(key)) return 'Practise the ORDER of the words: use kinds order and correct, with the same sentence pattern as in the mistake and completely other content.';
  if (['conjugation', 'present_tense', 'past_tense', 'auxiliary', 'participle', 'separable_verbs'].includes(key)) return 'Practise the VERB FORM: kind fill with the infinitive as cue; one question with the SAME verb in another person, one with another verb that follows the same rule in the same tense.';
  if (key === 'prepositions') return 'One question with the SAME verb or noun + preposition in a new sentence, the other with another fixed combination.';
  return '';
}

export type CanvasPage = {title?: string; html?: string; created?: string};
export type CanvasTopic<G> = {goal: G; text: string};
const PERSON = /^(ik|jij|je|u|hij|zij|ze|wij|we|jullie|eu|você|ele|ela|nós|vocês|eles)\b/i;
/** v194: Dutch grammar in example sentences without a heading above them. Only clear signals, and only when a page has at
 *  least two such lines: the sentences themselves never become words to learn, the grammar in them is practised. */
const PART = '\\b(ge\\p{L}{2,}|(be|ver|ont|her|er)\\p{L}{2,}|\\p{L}{2,}ge\\p{L}{2,})(d|t|en)\\b';
const EXAMPLES: [RegExp, string][] = [
  [/\bzou(den)?\b/i, 'conditional'],
  [new RegExp('\\b(word|wordt|worden|werd|werden)\\b.*' + PART, 'iu'), 'passive'],
  [new RegExp('\\b(heb|hebt|heeft|hebben|ben|bent)\\b.*' + PART.replace('(ge\\p{L}{2,}|(be|ver|ont|her|er)\\p{L}{2,}|', '(ge\\p{L}{2,}|'), 'iu'), 'perfect'],
  [/\b(omdat|hoewel|terwijl|zodat|doordat|voordat|nadat)\b/i, 'subordinate_clause'],
  [/\bom\b.+\bte\s+\p{L}+(en|n)\b/iu, 'infinitive'],
  [/\b\p{L}{2,}er\s+dan\b/iu, 'comparison'],
];
export const exampleKeys = (lines: string[]) => EXAMPLES.map(([re, key]) => ({key, lines: lines.filter(l => re.test(l))})).filter(x => x.lines.length >= 2);

/** The grammar the teacher typed on the latest canvas pages, newest first, with the lines below it (what was explained). */
export function canvasTopics<G extends LinkGoal>(pages: CanvasPage[], goals: G[], level: string, max = 4): CanvasTopic<G>[] {
  const L = lv(level), out: CanvasTopic<G>[] = [], open = goals.filter(g => !g.hidden && g.code);
  const find = (keys: string[]) => {
    for (const k of keys) { const g = linkTopic(k, open, {level}); if (g && topicInfo(g.code)?.keys.includes(k)) return g; }
    // typed by the teacher on purpose → also when it is above the level (the nearest one)
    for (const k of keys) { const g = open.filter(x => topicInfo(x.code)?.keys.includes(k) && x.level !== '-').sort((a, b) => Math.abs(lv(a.level) - L) - Math.abs(lv(b.level) - L) || (a.sort ?? 0) - (b.sort ?? 0))[0]; if (g) return g; }
    return null;
  };
  const latest = pages.map((p, i) => ({p, i})).sort((a, b) => String(b.p.created || '').localeCompare(String(a.p.created || '')) || b.i - a.i).slice(0, 3);
  for (const {p} of latest) {
    const blocks = [{type: 'h' as const, text: p.title || ''}, ...canvasBlocks(p.html || '')], hit: CanvasTopic<G>[] = [];
    blocks.forEach((b, i) => {
      // a heading or short line with a grammar term; or a verb table (three persons under each other)
      const table = PERSON.test(b.text) && PERSON.test(blocks[i + 1]?.text || '') && PERSON.test(blocks[i + 2]?.text || '') && !PERSON.test(blocks[i - 1]?.text || '') && [0, 1, 2].every(k => blocks[i + k].text.split(' ').length <= 5);
      const keys = b.text && b.text.split(' ').length <= 12 ? termKeys(b.text) : [];
      const g = find(keys.length ? keys.slice(0, 1) : table ? ['conjugation'] : []);
      if (!g || g.status === 'mastered' || hit.some(x => x.goal.id === g.id) || out.some(x => x.goal.id === g.id)) return;
      hit.push({goal: g, text: blocks.slice(i, i + 7).map(x => x.text).filter(Boolean).join(' · ').slice(0, 300)});
    });
    if (open.some(g => g.code!.startsWith('nt2-'))) for (const x of exampleKeys(blocks.map(b => b.text))) {
      const g = find([x.key]);
      if (g && g.status !== 'mastered' && !hit.some(y => y.goal.id === g.id) && !out.some(y => y.goal.id === g.id)) hit.unshift({goal: g, text: x.lines.slice(0, 6).join(' · ').slice(0, 300)});
    }
    out.push(...hit.reverse());
  }
  return out.slice(0, max);
}
