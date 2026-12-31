// v233 (owner, 30 December 2026): "Trouxe ___ prova para a aula. (prova)" and "Quero ___ ver hoje. (ver)": the word in brackets
// stands in the sentence already and has nothing to do with the asked word (an article, a pronoun). No AI, no database.
// Used when a question is shown, so questions that were stored or planned before are right as well.
import {normAnswer} from './answers.ts';
import {gapParts, isClassWord, normalizeGaps, type Conj} from './exercise.ts';

// not in the lists of lib/exercise.ts: possessives, demonstratives, negation
const MORE: Record<string, string> = {
  nl: 'geen niet mijn jouw zijn haar onze hun uw deze dit',
  pt: 'mim ti si comigo contigo meu minha meus minhas seu sua seus suas nosso nossa nossos nossas esse essa esses essas este esta estes estas aquele aquela aqueles aquelas nesse nessa neste nesta desse dessa deste desta não lo la los las',
  en: 'my your his her its our their this that these those not no some any',
  es: 'mí ti conmigo contigo mi mis tu tus su sus nuestro nuestra nuestros nuestras este esta estos estas ese esa esos esas aquel aquella aquellos aquellas no',
  fr: 'moi toi mon ma mes ton ta tes son sa ses notre nos votre vos leurs ce cet cette ces ne pas',
  de: 'mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem seiner unser unsere unseren kein keine keinen keinem keiner dieser diese dieses diesen diesem nicht',
};
const more: Record<string, Set<string>> = {};
const tag = (lang: string) => String(lang || '').slice(0, 2);
/** Article, preposition, pronoun, possessive …: a word that a noun or verb in brackets says nothing about. */
export const isSmallWord = (a: string, lang: string) => isClassWord(a, lang) || (more[tag(lang)] ||= new Set((MORE[tag(lang)] || '').split(' '))).has(normAnswer(a));

const words = (s: string) => normAnswer(String(s || '').replace(/[()/+·]/g, ' ')).split(' ').filter(Boolean);
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 3 && Math.abs(a.length - b.length) <= 2 && (a.startsWith(b) || b.startsWith(a)));
/** The words in brackets are only a repetition of the sentence. "(o)", "(de + o)", "(eu)" and "(zich haasten)" are real help and stay. */
const PERSON = new Set('ik jij je hij zij ze wij we jullie u eu tu você ele ela nós vocês eles elas i you he she it they yo tú él usted nosotros ellos ellas je il elle on nous vous ils ich du er sie es wir ihr'.split(' '));
const REFLEXIVE = /^(?:zich|sich|se|s') ?\p{L}|\p{L}-se$|[aeií]rse$/iu;
function repeats(cue: string, sentence: string, lang: string): boolean {
  if (/[+]/.test(cue) || REFLEXIVE.test(cue.trim()) || words(cue).some(w => PERSON.has(w))) return false;
  const c = words(cue).filter(w => !isSmallWord(w, lang)), s = words(sentence);
  return c.length > 0 && c.every(w => s.some(x => same(w, x)));
}

const DEF: Record<string, string> = {nl: 'de het', pt: 'o a os as', es: 'el la los las', fr: 'le la les l', de: 'der die das den dem des'};
const INDEF: Record<string, string> = {pt: 'um uma uns umas', en: 'a an', es: 'un una unos unas', fr: 'un une', de: 'ein eine einen einem einer eines'};
const inn = (t: Record<string, string>, a: string, lang: string) => (t[tag(lang)] || '').split(' ').includes(normAnswer(a).replace(/'$/, ''));
/** "Trouxe a prova" and "Trouxe uma prova" are both right: say which article is meant, unless the question says so already, both are
 *  accepted, or the word would be the answer (Dutch "een" and English "the" have only one form). */
function articleKind(q: Fill, lang: string): '' | 'bepaald lidwoord' | 'onbepaald lidwoord' {
  const about = [q.label, q.hint, q.explain].join(' '), told = [q.prompt, q.hint].join(' ');
  if (!/lidwoord|\barticles?\b|\bartigos?\b|art[íi]culos?|\bartikel/i.test([q.label, q.hint].join(' ')) || q.options?.length) return '';
  if (/bepaald|definite|definid|indefinid|défini|bestimmt/i.test(told) || !about) return '';
  const d = q.answers.some(a => inn(DEF, a, lang)), i = q.answers.some(a => inn(INDEF, a, lang));
  return d === i ? '' : d ? 'bepaald lidwoord' : 'onbepaald lidwoord';
}
type Fill = {kind: string; prompt: string; answers: string[]; options?: string[]; label?: string; hint?: string; explain?: string; conj?: Conj};

/** A gap question without help that is no help. tr = translation of the interface text into the explanation language. */
export function tidyFill<T extends Fill>(q: T, lang: string, tr: (k: string) => string = k => k): T {
  if (q.kind !== 'fill' || !q.answers[0] || !isSmallWord(q.answers[0], lang)) return q;
  const bare = normalizeGaps(q.prompt).replace(/\([^)]*\)/g, ' ');
  if (gapParts(bare).length !== 2) return q;
  let prompt = q.prompt.replace(/\s*\(([^)]{1,80})\)/g, (all, c: string) => (repeats(c, bare, lang) ? '' : all));
  const out = {...q};
  // the boxes verb / tense / person explain a verb that is asked, not one that stands in the sentence
  if (q.conj?.verb && repeats(q.conj.verb, bare, lang)) delete out.conj;
  const kind = articleKind({...q, prompt}, lang); if (kind) prompt += ` (${tr(kind)})`;
  return prompt === q.prompt && out.conj === q.conj ? q : {...out, prompt};
}

/* ------------------------------------------------------------------ gate for new and stored questions */
// "Quero me ver hoje": the learner wants to see themselves. Only with verbs that you do to somebody else.
// v234: also halfway a sentence ("Hoje eu quero me ver") and with the pronoun at the end (verme, ver-me). "Ela queria me ver" is good:
// a form that is also he or she only counts at the start or after "eu" / "yo".
const V = {pt: 'ver|ouvir|ajudar|visitar|convidar|conhecer|buscar|esperar|ligar|chamar|acompanhar|escutar', es: 'ver|oír|ayudar|visitar|invitar|conocer|buscar|esperar|llamar|acompañar|escuchar'};
const SELF: Record<string, RegExp> = {
  pt: new RegExp(`(?:(?:^|.* )(?:quero|vou|posso|preciso|devo)|(?:^|.* eu |^eu )(?:gostaria de|queria)) (?:me (?:${V.pt})|(?:${V.pt})-me)(?= |$)`),
  es: new RegExp(`(?:(?:^|.* )(?:quiero|voy a|puedo|necesito|debo)|(?:^|.* yo |^yo )quería) (?:me (?:${V.es})|(?:${V.es})me)(?= |$)`),
  fr: /(?:^|.* )je (?:veux|vais|peux|dois|voudrais) me (?:voir|entendre|aider|visiter|inviter|connaître|chercher|attendre|appeler|accompagner|écouter)(?= |$)/,
  nl: /(?:^|.* )(?:ik (?:wil|ga|kan|moet|mag|zal)|(?:wil|ga|kan|moet|mag|zal) ik) (?:me|mij) (?:(?:morgen|negen|zeven|gisteren|heden|(?!en |te |dat |die |und |dass |zu |\S+en )\S+) ){0,3}(?:zien|horen|helpen|bezoeken|uitnodigen|kennen|ophalen|bellen|begeleiden)(?= |$)/,
  en: /(?:^|.* )i (?:want to|will|can|must|need to|am going to) (?:see|hear|help|visit|invite|know|call|wait for) me(?= |$)/,
  de: /(?:^|.* )(?:ich (?:will|werde|kann|muss|möchte)|(?:will|werde|kann|muss|möchte) ich) (?:mich|mir) (?:(?:morgen|negen|zeven|gisteren|heden|(?!en |te |dat |die |und |dass |zu |\S+en )\S+) ){0,3}(?:sehen|hören|helfen|besuchen|einladen|kennenlernen|abholen|anrufen|begleiten)(?= |$)/,
};
/** In the mirror, in a photo, free of something, know myself better: that can be said. */
const FINE = /spiegel|mirror|espelho|espejo|miroir|foto|photo|vídeo|video|livre|libre|obrigad|obligad|melhor|mejor|mieux|besser|better|(?:^| )(?:como|comme|als|as|bem|bien|bonit[oa]|guap[oa])(?: |$)/;
export const aboutSelf = (sentence: string, lang: string) => { const s = normAnswer(sentence); return !!SELF[tag(lang)]?.test(s) && !FINE.test(s); };

// small words that belong to one language only
const OWN: Record<string, string> = {
  nl: 'het een van zijn niet je wordt voor met naar omdat deze dit dus hier gebruik gebruiken bij ook als daarom staat hoort na en die dat op zich komt naam ervoor erachter vóór werkwoord voornaamwoord lidwoord zin woord vorm enkelvoud meervoud mannelijk vrouwelijk hele juiste goede eerst vaak altijd nooit moet kan heeft hebben krijgt ze hun',
  en: 'the is are use used we with not and because this that after before here so of you it means cannot when be has have form forms verb pronoun article noun sentence word correct right feminine masculine subject comes goes must always never when who needs in on',
  pt: 'não uma você usa usamos usar com porque então depois são isso aqui quando é do da ao os as um em no na vem vêm vai fica ficam antes pronome objeto verbo infinitivo sujeito artigo frase palavra feminino masculino singular plural precisa sempre nunca pela pelo para mais esta este',
  es: 'el los las usa usamos usar con porque entonces después son esto aquí cuando y del una los un en no viene va antes pronombre objeto verbo infinitivo sujeto artículo frase palabra femenino masculino singular plural necesita siempre nunca para más esta este se lo al',
  fr: 'le les est on utilise avec parce donc après sont ici quand et du une pas dans il faut les un des en vient va avant pronom objet verbe infinitif sujet article phrase mot féminin masculin singulier pluriel toujours jamais pour ce cette se au aux devant être avoir',
  de: 'der das ist nicht mit wird und weil nach hier wenn man auch steht verwendet deshalb für ein eine den dem im kommt vor pronomen verb infinitiv subjekt artikel satz wort form weiblich männlich singular plural immer nie zum zur sind sein haben hat bei an',
};
const wordsOf = (text: string) => normAnswer(String(text || '').replace(/(^|[^\p{L}])(['‘’"“”„«])[^'‘’"“”»]*['‘’"“”»]/gu, '$1 ')).split(' ');
const own: Record<string, Set<string>> = {}, hits = (w: string[], l: string) => { const s = own[l] ||= new Set(OWN[l].split(' ')); return w.filter(x => s.has(x)).length; };
/** The language this explanation is surely in instead of the chosen one, or ''. Quoted words are examples and do not count. */
export function wrongLanguage(text: string, want: string): string {
  if (!OWN[tag(want)]) return '';
  // v258: words that both languages have ("objeto", "que") tell nothing about the choice between those two
  const w = wordsOf(text), me = tag(want), set = (l: string) => own[l] ||= new Set(OWN[l].split(' ')), only = (a: string, b: string) => w.filter(x => set(a).has(x) && !set(b).has(x)).length;
  const [l, c, mine] = Object.keys(OWN).filter(x => x !== me).map(x => [x, only(x, me), only(me, x)] as const).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]))[0];
  return c >= 2 && c > mine * 2 ? l : '';
}
/** v258: the language of a short reason, or '' when two languages are as likely. */
export function languageOf(text: string): string {
  const w = wordsOf(text), [a, b] = Object.keys(OWN).map(x => [x, hits(w, x)] as const).sort((x, y) => y[1] - x[1]);
  return a[1] > b[1] ? a[0] : '';
}
