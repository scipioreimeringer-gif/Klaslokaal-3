// v192: fixed sentences for grammar (the owner, 27 December 2026: "Ja, vaste zinnen", "Ja, alle grammatica"). Here the two
// word-order topics; the other nine are in bankGap.ts. The site's own AI costs money per learner and is no longer used for them. The AI wrote hardly any
// ordinary sentence there (3 of 20 subordinate clauses). A learner only gets a sentence whose number is in APPROVED: the owner
// reads them one by one. No AI, no database here. More sentences = more lines; never change a number, it is stored as "vast-<nr>".
import {comboKey, turnsOf, type Wrong} from './plan.ts';
import {normAnswer} from '../answers.ts';
import {mixed, type Exercise} from './check.ts';
import {GAPS, gapExercise, type Gap} from './bankGap.ts';
import {NL_2, ORDER_2} from './bankNl2.ts';
import {MORE, moreExercise, type More} from './bankMore.ts';
import {REST, restExercise, type Rest} from './bankRest.ts';
import {APPROVED_PT, PT_BANK, PT_WORDS, ptExercise, ptWordExercise, type Pt} from './bankPt.ts';
import {fixedExercise, LEAD, looseAnswers, type FixedRow} from './fixed.ts';
import {FIXED_LANGS} from './langs.ts';
import type {TopicCode} from './topics.ts';

/** The numbers that are on the site: 1-220 approved by the owner ("ik vind alles goed", 27 December 2026); 221-892 put on the site
 *  by the owner to test them there ("zet als alles op main, ik test het daarop", 28 December 2026). A new sentence waits for the owner. */
export const APPROVED: number[] = [...Array.from({length: 892}, (_, i) => i + 1), ...Array.from({length: NL_2.to - NL_2.from + 1}, (_, i) => NL_2.from + i) /* v255 */, ...APPROVED_PT, ...Object.values(FIXED_LANGS).flatMap(l => l.approved)];
// nr | kind | level | begin | subject | parts, in order | infinitive | right answer | also right (; between)
const ROWS = `1|inv|A1|Morgen|ik|een nieuwe jas|kopen|koop ik een nieuwe jas|
2|inv|A1|Na het eten|we|altijd;koffie|drinken|drinken we altijd koffie|
3|inv|A1|Vanavond|mijn vriend|voor zijn ouders|koken|kookt mijn vriend voor zijn ouders|
4|inv|A1|Op zaterdag|mijn zoon|voetbal|spelen|speelt mijn zoon voetbal|
5|inv|A1|In het weekend|de kinderen|bij oma|slapen|slapen de kinderen bij oma|
6|inv|A1|Op maandag|ik|thuis|werken|werk ik thuis|
7|inv|A1|Volgende week|we|naar de dierentuin|gaan|gaan we naar de dierentuin|
8|inv|A1|Elke ochtend|ik|naar mijn werk|fietsen|fiets ik naar mijn werk|
9|inv|A1|Straks|ik|de kinderen;van school|halen|haal ik de kinderen van school|
10|inv|A1|Om zes uur|we|bij mijn ouders|eten|eten we bij mijn ouders|
11|inv|A2|Na de les|ik|met een vriendin;naar de markt|gaan|ga ik met een vriendin naar de markt|ga ik naar de markt met een vriendin
12|inv|A2|Vanaf mei|mijn ouders|in een kleiner huis|wonen|wonen mijn ouders in een kleiner huis|
13|inv|A2|Vanmiddag|mijn broer|de auto;naar de garage|brengen|brengt mijn broer de auto naar de garage|
14|inv|A2|In de zomer|we|vaak;in de tuin|eten|eten we vaak in de tuin|
15|inv|A2|Overmorgen|de monteur|voor de wasmachine|komen|komt de monteur voor de wasmachine|
16|inv|A2|Dit weekend|ik|een taart;voor mijn dochter|maken|maak ik een taart voor mijn dochter|maak ik voor mijn dochter een taart
17|inv|A2|Soms|mijn collega|tot acht uur|werken|werkt mijn collega tot acht uur|
18|inv|A2|Voor het slapen|ik|altijd;een paar bladzijden|lezen|lees ik altijd een paar bladzijden|
19|inv|A2|Vandaag|ik|de koffie|betalen|betaal ik de koffie|
20|inv|A2|Morgen|we|de sleutel;van ons nieuwe huis|krijgen|krijgen we de sleutel van ons nieuwe huis|
21|sub|A2|Ik blijf thuis, omdat|ik|op een pakketje|wachten|ik op een pakketje wacht|~ik wacht op een pakketje
22|sub|A2|Ik bel je, als|ik|op het station|zijn|ik op het station ben|
23|sub|A2|We gaan met de trein, omdat|mijn man|vandaag;de auto|hebben|mijn man vandaag de auto heeft|mijn man de auto vandaag heeft;~mijn man de auto heeft vandaag
24|sub|A2|Mijn zus zegt dat|ze|een nieuwe baan|hebben|ze een nieuwe baan heeft|
25|sub|A2|Ik kom wat later, omdat|ik|eerst;de kinderen;naar school|brengen|ik eerst de kinderen naar school breng|ik de kinderen eerst naar school breng
26|sub|A2|Ik denk dat|de buren|op vakantie|zijn|de buren op vakantie zijn|
27|sub|A2|We eten vandaag vroeg, omdat|mijn dochter|om zeven uur;zwemles|hebben|mijn dochter om zeven uur zwemles heeft|~mijn dochter zwemles heeft om zeven uur
28|sub|A2|Ik neem brood mee, als|ik|naar de winkel|gaan|ik naar de winkel ga|
29|sub|A2|Ik slaap slecht, als|ik|'s avonds;koffie|drinken|ik 's avonds koffie drink|~ik koffie drink 's avonds
30|sub|A2|Ik hoor dat|je|een andere baan|zoeken|je een andere baan zoekt|
31|sub|B1|Ik ga met de fiets naar de stad, omdat|ik|daar;nooit;een parkeerplaats|vinden|ik daar nooit een parkeerplaats vind|
32|sub|B1|Mijn man kookt vaak, omdat|hij|eerder;thuis|zijn|hij eerder thuis is|
33|sub|B1|We zoeken een groter huis, omdat|de kinderen|nu;samen;op één kamer|slapen|de kinderen nu samen op één kamer slapen|~de kinderen nu samen slapen op één kamer;de kinderen nu op één kamer samen slapen
34|sub|B1|Ik lees de krant, terwijl|mijn dochter|haar huiswerk|maken|mijn dochter haar huiswerk maakt|
35|sub|B1|Ik ga naar mijn werk, hoewel|ik|een beetje;hoofdpijn|hebben|ik een beetje hoofdpijn heb|
36|sub|B1|Ik schrijf het op, zodat|ik|het;niet|vergeten|ik het niet vergeet|
37|sub|B1|Ik ruim de keuken op, voordat|mijn schoonouders|vanavond;op bezoek|komen|mijn schoonouders vanavond op bezoek komen|~vanavond mijn schoonouders op bezoek komen
38|sub|B1|Mijn collega vertelt dat|ze|in september;een baby|krijgen|ze in september een baby krijgt|~ze een baby krijgt in september
39|sub|B1|Ik wacht hier, totdat|mijn vriendin|klaar|zijn|mijn vriendin klaar is|
40|sub|B1|We nemen een taxi, als|de laatste trein|al;weg|zijn|de laatste trein al weg is|`;
export type Fixed = {nr: number; topic: 'nl-inversion' | 'nl-subclause'; level: string; start: string; subject: string; parts: string[]; inf: string; answers: string[]; /** v237: ~ good Dutch, but the verb is not at the end or the person not in front */ near: string[]};
export const BANK: Fixed[] = [ROWS, ORDER_2].join('\n').split('\n').map(r => { const [nr, kind, level, start, subject, parts, inf, right, also] = r.split('|');
  return {nr: Number(nr), topic: kind === 'inv' ? 'nl-inversion' : 'nl-subclause', level, start, subject, parts: parts.split(';'), inf, answers: [right, ...(also ? also.split(';').filter(x => !x.startsWith('~')) : [])], near: also ? also.split(';').filter(x => x.startsWith('~')).map(x => x.slice(1)) : []}; });
type Any = Fixed | Gap | More | Rest | Pt | FixedRow;
const ALL: Any[] = [...BANK, ...GAPS, ...MORE, ...REST, ...PT_BANK, ...Object.values(FIXED_LANGS).flatMap(l => l.rows)];
/** These topics only use approved sentences, never sentences of the AI. */
export const isFixed = (t: string | null | undefined) => ALL.some(b => b.topic === t);
const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'], at = (l: string) => LEVELS.indexOf(l);
/** What this learner may get: approved, not above the level, the own level first. v203: when the teacher chose a topic that starts
 *  above the level of the learner, the learner gets its easiest level: the choice of the teacher counts. */
export function bankFor(topic: string, level: string, ok: number[] = APPROVED): Any[] {
  const all = ALL.filter(b => b.topic === topic && ok.includes(b.nr)), top = Math.max(1, at(level), Math.min(...all.map(b => at(b.level))));
  return all.filter(b => at(b.level) <= top).sort((a, b) => at(b.level) - at(a.level) || a.nr - b.nr);
}
const LEVEL_OF = new Map(ALL.map(b => ['vast-' + b.nr, b.level]));
/** v254: the level of a fixed sentence itself ("vast-239"); a stored exercise only knows the level the learner had then. */
export const levelOfVariant = (variant: string | null | undefined): string | null => LEVEL_OF.get(variant || '') || null;
/** v254: the numbers of the approved sentences of one level, to pick only from those. */
export const numbersAt = (topic: string, level: string, ok: number[] = APPROVED): number[] => ALL.filter(b => b.topic === topic && b.level === level && ok.includes(b.nr)).map(b => b.nr);
/** v203: the level where a topic starts, when that is above the level of the learner; otherwise null. */
export const startsAbove = (topic: string, level: string): string | null => { const low = bankFor(topic, level).at(-1)?.level; return low && at(low) > Math.max(1, at(level)) ? low : null; };
const verbIn = (b: Fixed) => b.topic === 'nl-inversion' ? b.answers[0].split(' ')[0] : b.answers[0].split(' ').pop()!;
export function toExercise(b: Any): Exercise {
  if ('fx' in b) return fixedExercise(b, FIXED_LANGS[b.fx]); if ('pt' in b) return ptExercise(b); if ('mode' in b) return restExercise(b); if ('help' in b) return moreExercise(b); if ('text' in b) return gapExercise(b);
  const verb = verbIn(b), inv = b.topic === 'nl-inversion';
  return {vocab_id: null, term: b.inf, topic: b.topic, form: 'order', variant: 'vast-' + b.nr, sentence: b.start + ' ___.', instruction: 'Maak de zin af. Gebruik alleen deze woorden.', cue: mixed(b.subject, b.parts, b.inf).join(' / '), hints: ['tegenwoordige tijd'], options: [], answers: b.answers.map(a => [a]), forms: [verb],
    notes: [inv ? {k: 'Na “{0}” komt eerst het werkwoord en dan pas “{1}”: {2}.', a: [b.start, b.subject, `${b.start} ${verb} ${b.subject}`]} : {k: 'Na “{0}” staat het werkwoord achteraan: {1}.', a: [b.start.split(' ').pop()!, verb]}], extra: {inf: b.inf, ...(b.near.length ? {near: b.near.map(a => ({k: 'end' as const, a: [a]}))} : {})}};
}
/** v208: a sentence in stock follows the bank. Was it rewritten, then the learner gets the new text, and not the old one from the stock. */
const NOW = new Map<string, Exercise>();
export function latest<T extends {vocab_id: string | null; topic: string | null; variant: string}>(row: T): T {
  const old = row as unknown as Exercise, lang = old.extra?.first ? Object.keys(LEAD).find(l => LEAD[l] === old.sentence) : '';
  if (lang) { const now = looseAnswers(old.term, lang); return {...row, answers: [...now, ...(lang === 'nl' ? [] : old.answers.filter(a => a[0].endsWith('a') && a[0].slice(0, -1) + 'o' === now[0][0]))]}; }   // v248, v253: also what was in stock already (a feminine form stays)
  const word = row.vocab_id && !row.topic && /^vast-6\d{3}$/.test(row.variant) ? PT_WORDS.find(b => 'vast-' + b.nr === row.variant) : null;   // v253: the sentence, the synonyms and whether the meaning stays
  if (word) { const e = ptWordExercise(word, {id: row.vocab_id!, term: old.term, translation: old.cue}), {meant, ...extra} = old.extra || {}; void meant; return {...row, sentence: e.sentence, answers: e.answers, extra: {...extra, ...(e.extra?.meant && extra.meaning ? {meant: true} : {})}}; }
  if (row.vocab_id || !row.variant.startsWith('vast-')) return row;
  if (!NOW.has(row.variant)) { const b = ALL.find(x => 'vast-' + x.nr === row.variant); if (!b) return row; NOW.set(row.variant, toExercise(b)); }
  const e = NOW.get(row.variant)!; return e.topic === row.topic ? {...row, ...e} : row;
}
/** v243: the exercise of a fixed sentence by its number ("vast-239"), as it is in the bank today. */
export const exerciseOf = (variant: string): Exercise | null => { const b = ALL.find(x => 'vast-' + x.nr === variant); return b ? toExercise(b) : null; };
const plain = (s: string) => s.toLowerCase().trim().replace(/^(de|het|een|zich|o|a|os|as|les?|la|une?) |^l'/, '');
/** Is this the word, or the preposition with its verb, that went wrong in the lesson? "twee huizen" → huizen, "wacht op de bus" → wacht op. */
const SMALL = new Set('de het een ik je jij hij ze zij we wij is zijn heb heeft hebben niet geen mijn naar voor met van aan op in om que não com por para uma meu minha seu sua ele ela eles você nós está muito'.split(' '));
export function saidIn(b: Any, said: string[]): boolean {
  const loose = (s: string) => ('fx' in b && b.fx === 'fr' ? normAnswer(s).replace(/(?<=\p{L})'(?=\p{L})/gu, "' ") : normAnswer(s));   // v217: j'habite = j' + habite
  if ('fx' in b) { const e = toExercise(b), small = FIXED_LANGS[b.fx].common, target = loose(e.answers[0][0]), rest = loose(e.sentence.replace('___', ' ')).split(' ').filter(w => w.length > 2 && !small.has(w));
    return said.some(s => { const w = loose(s), l = w.split(' '); return ` ${w} `.includes(` ${target} `) && (!!b.key || rest.some(x => l.includes(x))); }); }   // v199: the answer can be more than one word
  if (!('help' in b || 'mode' in b || 'pt' in b)) return false; const e = toExercise(b), target = normAnswer(e.answers[0][0]), rest = normAnswer(e.sentence.replace('___', ' ')).split(' ').filter(w => w.length > 2 && !SMALL.has(w));
  return said.some(s => { const w = normAnswer(s).split(' '); return w.includes(target) && (!!b.key && b.topic !== 'nl-reflexive' || rest.some(x => w.includes(x))); });
}
/** The same for an exercise in stock ("vast-239"). */
export const saidVariant = (e: {variant?: string; topic: string | null}, wrong: Wrong[] = []) => { const b = ALL.find(x => 'vast-' + x.nr === e.variant); return !!b && saidIn(b, wrong.filter(f => f.topic === e.topic).flatMap(f => f.said || [])); };
/** The fixed sentences of a new batch: the turns that these topics would have had, without what the learner already has. First
 *  the ones with a word of a lesson mistake, then with a word of the learner's own list, then the own level. */
export function pickFixed(topics: TopicCode[], level: string, count: number, have: string[], wrong: Wrong[] = [], ok: number[] = APPROVED, list: {id: string; term: string}[] = []): Exercise[] {
  const own = new Set(list.map(w => plain(w.term))), slips = new Map(wrong.map(f => [f.topic, new Set(list.filter(w => f.words.includes(w.id)).map(w => plain(w.term)))]));
  const said = new Map(wrong.map(f => [f.topic, f.said || []]));
  const rank = (b: Any) => { const k = 'text' in b ? b.key : b.inf; return slips.get(b.topic)?.has(k) || saidIn(b, said.get(b.topic) || []) ? 0 : k && own.has(k) ? 1 : 2; };
  const turns = turnsOf(topics, wrong), left = new Map(turns.map(t => [t, isFixed(t) ? bankFor(t, level, ok).filter(b => !have.includes('vast-' + b.nr)).map((b, i) => ({b, i})).sort((x, y) => rank(x.b) - rank(y.b) || x.i - y.i).map(x => x.b) : []])), out: Exercise[] = [];
  for (let i = 0, turn = 0; i < count && turns.length; i++) { if (i % 4 === 3) continue; const b = left.get(turns[turn++ % turns.length])!.shift(); if (b) out.push(toExercise(b)); }
  return out;
}
/** A fixed sentence has no word of the list: it counts as a word of its own. */
export const wordOf = (e: {vocab_id: string | null; variant?: string}) => e.vocab_id || 'zin:' + (e.variant || '');
export const keyOf = (e: {vocab_id: string | null; topic: string | null; variant?: string}) => comboKey(wordOf(e), e.topic);
