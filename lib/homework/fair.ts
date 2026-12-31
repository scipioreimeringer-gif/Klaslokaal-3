// v236 (owner, 30 December 2026): five questions of one homework (Dutch A1) were wrong themselves. Pure, no AI.
//  1. "Vier keer per week ___ ik mijn vriendin."  which verb? (no base form)          → lib/exercise.ts ambiguityIssue
//  7. "Ik zou dat niet doen." / "Ik zal dat niet doen."  both are right               → twoRight
//  8. "Als ik tijd had, ___ ik naar huis." = "zou gaan"  gives a wrong sentence       → brokenFill (and too hard for A1: tooHard)
// 11. "een Engels boek", explained with "an adjective gets -e"                         → wrongWhy
// 12. "___ woord is moeilijk." = "Dit", while "Het" is right as well                   → alsoRight
// Used when homework is made (nothing of this gets through) and when homework that is already waiting is shown.
// Stored homework and stored results are never changed.
import {ambiguityIssue, gapCount, gapParts, isClassWord} from '../exercise.ts';
import {checkText, normAnswer} from '../answers.ts';
import {nearAnswer} from '../nearly.ts';

export type FairItem = {type: string; prompt: string; options?: string[]; answer: string; accept?: string[]; explanation?: string; passage?: string; topic?: string | null; open?: boolean};
const tag = (l: string) => String(l || '').slice(0, 2);
const isGap = (it: {type: string}) => it.type === 'fill_in' || it.type === 'conjugate';
/** Whole words, also beside accented letters (\b does not know them). */
const whole = (s: string) => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu');
const list = (s: string) => s.split('|').map(x => x.split(' '));

/* ------------------------------------------------------------------ article or demonstrative */
// words that fit in the same gap: same gender and number. "l'" is written without its apostrophe (normAnswer).
const SAME: Record<string, string[][]> = {
  nl: list('het dit dat|de deze die'), en: list('the this that|the these those'),
  pt: list('o este esse aquele|a esta essa aquela|os estes esses aqueles|as estas essas aquelas'),
  es: list('el este ese aquel|la esta esa aquella|los estos esos aquellos|las estas esas aquellas'),
  fr: list('le ce|la cette|les ces|l cet|l cette'), de: list('der dieser|die diese|das dieses|den diesen|dem diesem|des dieses'),
};
const ARTICLE = new Set('de het the o a os as el la los las le les l der die das den dem des'.split(' '));
/** The question says that a word like this/that is asked. */
const POINTING = /aanwijzend|demonstrat|démonstrat|hinweis|\b(?:dit|deze|this|these|those|este|esta|esse|essa|ese|esa|aquele|aquel|ce|cet|cette|ces|dieser|diese|dieses)\b/i;
/** Only when the question itself is about articles or this/that: "Comecei a estudar" and "Ik weet dat …" have the same words. */
const ABOUT = {test: (s: string) => POINTING.test(s) || /lidwoord|\barticles?\b|\bartigos?\b|art[íi]culos?|\bartikel|\b(?:de|het)-woord|gênero|género|\bgenre\b|\bgender\b|\bgenus\b/i.test(s)};
/** Something in the sentence tells near from far, or which word is meant. */
const HERE = whole('hier|daar|ginds|here|there|aqui|aquí|acá|ali|alí|lá|allí|allá|ahí|aí|ici|là|là-bas|dort|drüben');
const PLACE = {test: (s: string) => /\([^)]+\)/.test(s) || HERE.test(s)};
/** v243: "Dan klik ik op een woord en krijg ik …" = "… en ik krijg …": after "en" the second main clause may start again with the person. */
const AND: Record<string, [string, string]> = {nl: ['en|of|maar', 'ik|hij|zij|ze|wij|we|jullie'], de: ['und|oder|aber', 'ich|du|er|sie|es|wir|ihr']};
export function otherClause(answer: string, lang: string): string[] {
  const w = AND[tag(lang)], s = String(answer || '').trim(); if (!w || /\?$/.test(s)) return [];
  const who = `(?:${w[1]})`, first = new RegExp(`^(?!${who}\\s)[^,]*?(?<!\\p{L})(?!${who}\\s)\\p{L}+ ${who}(?!\\p{L}).* (?:${w[0]}) `, 'iu'), second = new RegExp(`^(.* (?:${w[0]})) (?!${who} )(\\p{L}+) (${who})(?!\\p{L})(.*)$`, 'iu').exec(s);
  return first.test(s) && second ? [`${second[1]} ${second[3]} ${second[2]}${second[4]}`] : [];
}
/** Other words that make this sentence right too: "Het / Dit / Dat woord is moeilijk." Only right before a noun, without a
 *  pointer in the sentence. When this/that is what is practised, the plain article is not one of them. */
export function alsoRight(it: FairItem, lang: string, instruction = ''): string[] {
  const l = tag(lang), a = normAnswer(it.answer);
  if (/^(correct_error|translate|order|make_sentence)$/.test(it.type)) return otherClause(it.answer, lang);
  if (!isGap(it) || it.options?.length || gapCount(it.prompt) !== 1 || PLACE.test(it.prompt)) return [];
  const groups = (SAME[l] || []).filter(g => g.includes(a)); if (!groups.length || a === 'l' || a === 'the' || !ABOUT.test([instruction, it.prompt, it.topic, it.explanation].join(' '))) return [];   // l': cet or cette, the: this or these? the sentence does not say
  const [before, after] = gapParts(it.prompt), next = /^\s*([\p{L}'-]+)/u.exec(after || '')?.[1] || '';
  // a noun or adjective has to follow: "Het boek ___ ik lees" (relative) and "___ is moeilijk" are something else
  if (!next || isClassWord(next, lang) || NOT_NOUN.has(next.toLowerCase())) return [];
  // "O livro, ___ …": a comma right before the gap is a relative clause in nl/de; "in ___ huis" and the start are fine
  if ((l === 'nl' || l === 'de') && /,\s*$/.test(before)) return [];
  if (l === 'nl' && a !== 'het' && a !== 'de' && a !== 'dit' && a !== 'deze' && !/(^|[.?!:"“']\s*)$/.test(before) && !PREP.test(before)) return []; // "de man die …", "ik weet dat …"
  if (l === 'de' && ARTICLE.has(a) && !/(^|[.?!:"“']\s*)$/.test(before) && /[\p{L}]\s*$/u.test(before) && /\b\p{Lu}\p{L}+\s*$/u.test(before)) return []; // "der Mann der …"
  const only = POINTING.test(instruction + ' ' + it.prompt + ' ' + (it.topic || ''));
  return [...new Set(groups.flat())].filter(x => x !== a && !(only && ARTICLE.has(x))).map(x => (l === 'fr' && x === 'l' ? "l'" : x)).filter(x => fits(x, next, l));
}
const NOT_NOUN = new Set('i you he she it we they wordt worden kan komt komen is zijn was waren ben bent heb heeft hebben staat ligt are were has have é são era está están es son fue est sont était ist sind war hat haben que qui'.split(' '));
const PREP = /(?:^|\s)(?:in|op|aan|bij|met|naar|van|voor|uit|om|over|onder|door|tot|zonder|tussen|achter|na|tegen|langs)\s+$/i;
/** French: ce / le before a consonant, cet / l' before a vowel. */
const fits = (w: string, next: string, l: string) => l !== 'fr' || !/^(le|la|l'|ce|cet)$/.test(w) || (w === "l'" || w === 'cet') === /^[aeiouyhâàéèêëîïôœ]/i.test(next);

/* ------------------------------------------------------------------ two options that are both right */
// verbs that fit in the same place with an infinitive: without a time or a condition nobody can choose between them
const SWAP: Record<string, string[][]> = {
  nl: list('zal zou kan kon moet moest mag mocht wil wilde wou ga ging|zullen zouden kunnen konden moeten moesten mogen mochten willen wilden gaan gingen'),
  en: list('will would can could should must may might'),
  pt: list('vou posso quero devo podia queria preciso|vai pode quer deve podia queria|vamos podemos queremos devemos|vão podem querem devem'),
  es: list('voy puedo quiero debo podía quería|va puede quiere debe podía quería|vamos podemos queremos debemos|van pueden quieren deben'),
  fr: list('vais peux veux dois voudrais|va peut veut doit voudrait pouvait|allons pouvons voulons devons|vont peuvent veulent doivent'),
  de: list('werde würde kann könnte muss müsste darf soll sollte will möchte|wird würde kann könnte muss müsste darf soll sollte will möchte|werden würden können könnten müssen müssten dürfen sollen sollten wollen möchten'),
};
/** Something that decides: a time, a condition, a reason, a second sentence. */
const WHEN = whole(String.raw`gisteren|morgen|vroeger|nu|straks|vorige?|volgende?|toen|als|vandaag|omdat|graag|misschien|yesterday|tomorrow|now|last|next|if|when|today|because|please|ontem|amanhã|agora|hoje|passad[oa]|próxim[oa]|se|quando|porque|ayer|mañana|ahora|hoy|pasad[oa]|si|cuando|hier|demain|maintenant|aujourd'hui|dernière?|prochaine?|quand|parce|gestern|heute|jetzt|letzte\w*|nächste\w*|wenn|weil|früher|gern|bitte`);
const DECIDES = {test: (s: string) => /[,;:?]/.test(s) || WHEN.test(s)};
/** The instruction names the form that is asked. */
const NAMED = /\b(?:zou|zouden|would|würde)\b|voorwaard|beleefd|condi[ct]ional|condicional|conditionnel|konjunktiv|polite|educad|cort[eé]s|poli[et]|höflich|futur|toekomst|verleden|past\b|passad|pasad|passé|vergangen|aanwijzend|demonstrat/i;
const wordsOf = (s: string) => normAnswer(s).split(' ').filter(Boolean);
/** Multiple choice where another option is just as good. */
export function twoRight(it: FairItem, lang: string, instruction = ''): boolean {
  if (it.type !== 'multiple_choice' || !it.options?.length || it.passage || NAMED.test(instruction + ' ' + (it.topic || ''))) return false;
  const gap = gapCount(it.prompt) === 1, l = tag(lang);
  if (gap && DECIDES.test(it.prompt.replace(/_{2,}|…/g, ' ')) || NAMED.test(it.prompt) || PLACE.test(it.prompt)) return false;
  if (!gap && wordsOf(it.prompt).length > 8) return false;                     // the prompt tells a situation
  const full = (o: string) => wordsOf(gap ? it.prompt.replace(/\s*(?:_{2,}|…)\s*/, ` ${o} `) : o), a = full(it.answer);
  if (a.length < 3 || !gap && DECIDES.test(it.answer)) return false;
  return it.options.some(o => {
    const b = full(o); if (b.length !== a.length) return false;
    const d = a.map((w, i) => i).filter(i => a[i] !== b[i]); if (d.length !== 1) return false;
    const [x, y, next] = [a[d[0]], b[d[0]], a[d[0] + 1] || ''], both = (g: string[]) => g.includes(x) && g.includes(y);
    if ((SAME[l] || []).some(both)) return !!next && !isClassWord(next, lang) && !NOT_NOUN.has(next) && (l !== 'nl' || d[0] === 0 || !['dat', 'die'].some(w => w === x || w === y)) && fits(x, next, l) && fits(y, next, l);
    return (SWAP[l] || []).some(both) && !PERFECT.test(a.join(' ')) && hasInfinitive(a.slice(d[0] + 1), l);
  });
}
/** "Ik heb niet kunnen slapen", "Hij zal het vergeten zijn": the other verb decides. */
const PERFECT = whole('heb|hebt|heeft|hebben|had|hadden|is|zijn|was|waren|worden|have|has|had|been|habe|hast|hat|haben|hatte|hatten|sein|ist|sind|war|waren|werden|worden|avoir|être|haber|sido|ter|tido');
/** There is a main verb after the modal: "Ik zal dat niet doen", not "Ik wil een boek" / "Ik kan Nederlands". */
const hasInfinitive = (w: string[], l: string) => l === 'nl' || l === 'de' ? /(?:en|gaan|doen|zien|staan|slaan|zijn|sein|tun|ern|eln)$/.test(w[w.length - 1] || '')
  : l === 'en' ? w.length > 0 : w.some(x => (l === 'fr' ? /(?:er|ir|re|oir)$/ : /[aeií]r$/).test(x));

/* ------------------------------------------------------------------ the answer does not fit the sentence */
const SUBJ: Record<string, string> = {nl: 'ik|jij|je|hij|ze|zij|we|wij|jullie|u|men', de: 'ich|du|er|sie|es|wir|ihr|man', en: 'i|he|she|we|they'};
const AUX: Record<string, RegExp> = {
  nl: /^(?:zou|zouden|zal|zullen|zult|heb|hebt|heeft|hebben|had|hadden|ben|bent|is|was|waren|kan|kun|kunt|kunnen|kon|konden|moet|moeten|moest|mag|mogen|mocht|wil|willen|wilde|ga|gaat|gaan|ging|word|wordt|worden|werd|werden)$/,
  de: /^(?:würde|würdest|würden|werde|wirst|wird|werden|habe|hast|hat|haben|hatte|hatten|bin|bist|ist|sind|war|waren|kann|kannst|können|konnte|muss|musst|müssen|will|willst|wollen|möchte|soll|darf)$/,
  en: /^(?:am|is|are|was|were|have|has|had|do|does|did|will|would|can|could|should|must)$/,
};
/** "Als ik tijd had, [zou gaan] ik naar huis": the subject has to stand between the two verbs, so the gap can't hold both. */
export function brokenFill(it: FairItem, lang: string): boolean {
  const l = tag(lang), w = wordsOf(it.answer);
  if (!isGap(it) || !SUBJ[l] || w.length < 2 || gapCount(it.prompt) !== 1 || !AUX[l].test(w[0])) return false;
  const [before, after] = gapParts(it.prompt);
  if (!new RegExp(`^\\s*(?:\\([^)]*\\)\\s*)?(?:${SUBJ[l]})(?![\\p{L}'])`, 'iu').test(after || '')) return false;
  if (l === 'en') return /\?/.test(after) && !/^(?:not|n't)$/.test(w[w.length - 1]) && (!/\p{L}/u.test(before) || /^\W*(?:what|where|when|why|how|who|which)\b[^,]*$/i.test(before));
  return /(?:en|aan|oen|ien|zijn|sein|tun|ern|eln)$|^ge\p{L}+[dt]$/u.test(w[w.length - 1]);
}

/* ------------------------------------------------------------------ above A1 */
const COND: Record<string, RegExp> = {
  nl: /\b(?:zou|zouden)\b(?!.*\b(?:graag|willen)\b)/, en: /\bwould\b(?! like)/, de: /(?<!\p{L})(?:würde|würdest|würden|wäre|wären|hätte|hätten)(?!\p{L})(?!.*gern)/u,
  pt: /(?<!\p{L})(?!gostar)\p{L}+(?:ar|er|ir)ia(?:m|s|mos)?(?!\p{L})/u, es: /(?<!\p{L})(?!gustar|querr)\p{L}+r(?:ía|ías|íamos|ían)(?!\p{L})/u, fr: /(?<!\p{L})(?!voudr|aimer)\p{L}+r(?:ais|ait|ions|iez|aient)(?!\p{L})/u,
};
/** A conditional at A0 / A1 that nobody asked for. */
export function tooHard(it: FairItem, lang: string, level: string, topic = ''): boolean {
  const l = tag(lang); if (!/^A[01]$/i.test(level) || !COND[l] || NAMED.test(topic)) return false;
  if (l === 'nl' || l === 'en' || l === 'de') return COND[l].test(normAnswer(it.answer));
  // -ria / -ría / -rais also end nouns and other tenses (padaria, abria, frais): only for a verb that is asked by its infinitive
  const inf = /\(([^)]+)\)/.exec(it.prompt)?.[1]?.trim().toLowerCase() || '', a = normAnswer(it.answer);
  return it.type === 'conjugate' && /(?:[aeiíoô]r|re)$/.test(inf) && COND[l].test(a) && a.startsWith(l === 'fr' ? inf.replace(/e$/, '') : inf);
}

/* ------------------------------------------------------------------ an explanation that says the opposite */
/** Dutch: "an adjective often gets -e" beside an answer without -e ("een Engels boek"). */
export function wrongWhy(it: FairItem, lang: string): boolean {
  const l = tag(lang), e = String(it.explanation || '');
  if (l !== 'nl' || !/adject|bijvoeglijk|adjektiv/i.test(e) || !/(?:krijg\w*|komt|gets?|takes?|adds?|recebe|ganha|leva|recibe|lleva|prend|reçoit|bekommt|erhält|met|with)(?!\p{L})[^.]*(?<!\p{L})-e(?!\p{L})/iu.test(e)) return false;
  if (/\b(?:geen|niet|zonder|no|not|without|sem|não|sin|sans|pas|kein\w*|nicht|ohne)\b/i.test(e)) return false;
  const shown = new Set(wordsOf(it.prompt)), changed = it.type === 'correct_error' ? wordsOf(it.answer).filter(w => !shown.has(w)) : wordsOf(it.answer);
  // no word that was changed or asked ends in -e: the rule in the explanation is not the rule of this answer
  return !changed.some(w => /e$/.test(w) && w !== 'de' && w !== 'deze') && (it.type === 'correct_error' ? /\b(?:een|geen)\s+\p{L}+[^e\s]\s+\p{L}+/iu.test(it.answer) : isGap(it) && /\b(?:een|geen)\s*$/i.test(gapParts(it.prompt)[0] || ''));
}

/** "Verbeter de zin: 'Dit is een engels boek.'": only a capital is wrong, and capitals do not count when it is marked. */
const alreadyRight = (it: FairItem) => it.type === 'correct_error' && [it.answer, ...(it.accept || [])].some(a => !!normAnswer(a) && normAnswer(a) === normAnswer(it.prompt.replace(/^[^:]{0,40}:\s*/, '')));

/* ------------------------------------------------------------------ used by the homework maker and the screens */
/** Reason why a new question may not be used, or ''. */
export function unfair(it: FairItem, lang: string, o: {instruction?: string; level?: string; topic?: string} = {}): string {
  const x = {...it, topic: it.topic || o.topic};
  return alreadyRight(x) ? 'de zin is al correct' : twoRight(x, lang, o.instruction) ? 'twee antwoorden zijn goed' : brokenFill(x, lang) ? 'met dit antwoord klopt de zin niet' : tooHard(x, lang, o.level || '', o.topic) ? 'te moeilijk voor dit niveau' : wrongWhy(x, lang) ? 'de uitleg klopt niet bij het antwoord' : '';
}
/** Homework that is waiting: what else is right counts as right, and an explanation that contradicts the answer is left out. */
export function fairItem<T extends FairItem>(it: T, lang: string, instruction = ''): T {
  const more = alsoRight(it, lang, instruction), bad = wrongWhy(it, lang);
  return !more.length && !bad ? it : {...it, ...(more.length ? {accept: [...(it.accept || []), ...more]} : {}), ...(bad ? {explanation: ''} : {})};
}
/** Until 26 December (v163) homework was also made together with the lesson report (origin ai_analysis), without any check. A
 *  question of that kind that nobody can answer fairly is skipped. Homework of the teacher or the homework maker never is. */
export function skipOld(it: FairItem, lang: string, origin?: string | null): boolean {
  if (origin !== 'ai_analysis' || it.passage || it.open) return false;
  if (twoRight(it, lang) || brokenFill(it, lang)) return true;
  if (it.type === 'correct_error') return alreadyRight(it);
  if (it.type === 'multiple_choice') return (it.options || []).filter(o => normAnswer(o) === normAnswer(it.answer)).length !== 1;
  if (!isGap(it) || alsoRight(it, lang).length) return false;
  // too easy ("Wij ___ in Utrecht. (wonen)") is still fair: only a gap that several words fit is skipped
  return /^ambiguous/.test(ambiguityIssue({kind: 'fill', prompt: it.prompt, answer: it.answer, options: it.options, instruction: 'x'}, lang) || '');
}

/** v243: an answer that was marked wrong before, while the rules of today call it right or almost right. The stored mark stays: the
 *  teacher gets one button. Not for questions about a text: there the content counts. */
export function laterRight(it: FairItem, given: string, lang: string, instruction = ''): 'correct' | 'near' | null {
  if (!it.answer || !given.trim() || it.type === 'multiple_choice' || it.type === 'reading' || it.type === 'write') return null;
  const f = fairItem(it, lang, instruction), all = [f.answer, ...(f.accept || [])], r = checkText(given, all);
  if (it.type === 'correct_error' && normAnswer(given) === normAnswer(it.prompt)) return null;
  return r !== 'wrong' ? 'correct' : nearAnswer(given, all, {type: isGap(it) ? 'fill_in' : 'correct', topic: it.topic, prompt: it.prompt}) ? 'near' : null;
}
