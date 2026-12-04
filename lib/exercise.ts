// v102: shared exercise quality helpers (pure, unit-tested, no AI). Used by the daily route, the practice games and
// homework: one blank shape, one way of checking answers (several correct answers, "correct but another
// construction"), word tiles for word order, deterministic ambiguity checks before a learner sees a question, and
// verb information (infinitive · meaning · tense · person) for conjugation items.
import {normAnswer, plainAnswer} from './answers.ts';

/* ------------------------------------------------------------------ blanks */
/** A gap in a prompt: two or more underscores (also spaced "_ _ _") or an ellipsis character. */
const GAP_SRC = '(?:_\\s?){1,}_|…';
export const hasGap = (s: string) => new RegExp(GAP_SRC).test(String(s || ''));
export const gapCount = (s: string) => (String(s || '').match(new RegExp(GAP_SRC, 'g')) || []).length;
/** Every gap becomes the same "___": the stored text never shows how long the answer is. */
export function normalizeGaps(s: string): string { return String(s || '').replace(new RegExp(GAP_SRC, 'g'), '___'); }
/** Text around the gaps (for rendering a fixed-width blank between the parts). */
export function gapParts(s: string): string[] { return String(s || '').split(new RegExp(GAP_SRC, 'g')); }

/* ------------------------------------------------------------------ answers */
export type Verdict = 'correct' | 'accent' | 'other' | 'wrong';
/** correct = one of the answers; accent = only accents differ; other = a correct sentence that does not use the
 *  construction being practised (the learner is told so and tries again); wrong otherwise. */
export function judge(given: string, answers: string[], other: string[] = []): Verdict {
  const g = normAnswer(given); if (!g) return 'wrong';
  const list = answers.filter(a => normAnswer(a));
  if (list.some(a => normAnswer(a) === g)) return 'correct';
  if (list.some(a => plainAnswer(a) === plainAnswer(g))) return 'accent';
  if (other.some(a => normAnswer(a) && plainAnswer(a) === plainAnswer(g))) return 'other';
  return 'wrong';
}

/* ------------------------------------------------------------------ word tiles */
/** The words of a sentence as tiles (punctuation off, the end mark kept apart). The first word loses its capital
 *  (it would give away the start), except in German (nouns) and for "I". */
export function sentenceTiles(sentence: string, lang = ''): {words: string[]; end: string} {
  const s = String(sentence || '').trim(), end = (/[.?!…]+$/.exec(s) || [''])[0];
  const words = s.slice(0, s.length - end.length).replace(/[,;:¿¡"“”«»()]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length && !lang.startsWith('de') && words[0] !== 'I' && !/^\p{Lu}{2,}$/u.test(words[0])) words[0] = words[0].charAt(0).toLowerCase() + words[0].slice(1);
  return {words, end};
}
/** Tiles from a prompt in the format "word / word / word". */
export const promptTiles = (prompt: string) => String(prompt || '').split('/').map(x => x.trim().replace(/[.?!]+$/, '')).filter(Boolean);
const bag = (words: string[]) => words.map(w => normAnswer(w)).filter(Boolean).join(' ').split(' ').sort().join(' ');
/** Same words (as a multiset), case and punctuation ignored. */
export const sameWords = (a: string, b: string) => bag(a.split(/\s+/)) === bag(b.split(/\s+/));
/** A real shuffle: deterministic per seed, never identical to a correct order (when the words allow it). */
export function shuffleTiles(words: string[], seed: number, correct: string[] = []): string[] {
  const bad = new Set(correct.map(normAnswer));
  let s = (seed >>> 0) || 1, best = words.slice();
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 24; k++) {
    const x = words.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
    best = x; if (!bad.has(normAnswer(x.join(' '))) && normAnswer(x.join(' ')) !== normAnswer(words.join(' '))) return x;
  }
  if (words.length > 1 && normAnswer(best.join(' ')) === normAnswer(words.join(' '))) best = [...words.slice(1), words[0]];
  return best;
}

const hashOf = (x: string) => { let h = 2166136261; for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Tiles of an order item ("word / word / …" prompt): the answer's first word without its capital, truly shuffled
 *  (never already in a correct order), and the end mark of the answer. */
export function orderTiles(prompt: string, answer: string, correct: string[] = [], lang = '', seed: string | number = prompt): {tiles: string[]; end: string} {
  const first = sentenceTiles(answer, lang).words[0], end = (/[.?!]+$/.exec(String(answer || '').trim()) || [''])[0];
  let words = promptTiles(prompt); if (words.length < 2) words = sentenceTiles(answer, lang).words;
  words = words.map(w => first && w !== first && w.toLowerCase() === first.toLowerCase() ? first : w);
  return {tiles: shuffleTiles(words, typeof seed === 'number' ? seed : hashOf(seed), [answer, ...correct]), end};
}

/* ------------------------------------------------------------------ ambiguity (before a learner sees a question) */
// v102 (didactics review): only the SAFE core may be asked without a cue — articles, preposition + article
// contractions, relative and reflexive pronouns. Prepositions, conjunctions and personal pronouns are often
// interchangeable (door/naar, omdat/want, por/para) → they need an instruction that names the word class.
const FW: Record<string, string> = {
  nl: "de het een 't 'n die dat wie waar welke wiens zich me mezelf je jezelf ons onszelf",
  pt: "o a os as um uma uns umas da do das dos na no nas nos à ao às aos pelo pela pelos pelas num numa dum duma que quem onde cujo cuja se",
  en: "the a an which who whom whose where myself yourself himself herself itself ourselves themselves",
  es: "el la los las un una unos unas del al que quien quienes donde cuyo cuya se",
  fr: "le la les l un une des du au aux qui que dont où lequel laquelle se",
  de: "der die das den dem des ein eine einen einem einer eines im am zum zur ins vom beim sich",
};
const CLASS: Record<string, string> = {
  nl: "in op aan bij met naar van voor uit om over onder door tot sinds zonder tussen achter na tegen langs er mij jou hem haar hun hen ze ik jij u hij zij wij we jullie als omdat toen want maar en of dan terwijl dus te",
  pt: "de em para pra por com sem sob sobre entre até desde me te nos lhe lhes e ou mas porque quando qual quais",
  en: "in on at to for of from with by about into over under between since until than that me him her us them and or but because if when",
  es: "de a en con por para sin sobre entre desde hasta me te nos os le les lo y o pero porque cuando si cual cuales",
  fr: "de d à en dans sur sous avec pour par sans chez entre depuis me te nous vous lui leur y et ou mais parce quand si",
  de: "in an auf aus bei mit nach von zu vor über unter zwischen für gegen ohne um durch seit bis mich dich uns euch mir dir ihm ihr ihnen ihn dass weil wenn ob als und oder aber denn",
};
const sets: Record<string, Set<string>> = {};
const inList = (table: Record<string, string>, tag: string, answer: string, lang: string) => {
  const l = String(lang || '').slice(0, 2), a = normAnswer(answer);
  if (!a || a.split(' ').length > 2) return false;
  const set = sets[tag + l] || (sets[tag + l] = new Set((table[l] || '').split(' ')));
  return a.split(' ').every(w => set.has(w));
};
/** A gap for one of these is answerable from the sentence alone (article, contraction, relative/reflexive pronoun). */
export const isFunctionWord = (answer: string, lang: string) => inList(FW, 'f', answer, lang);
/** Prepositions, conjunctions, personal pronouns: only without a cue when the instruction names the word class. */
export const isClassWord = (answer: string, lang: string) => inList(CLASS, 'c', answer, lang) || isFunctionWord(answer, lang);
export type QLike = {kind: string; prompt: string; answer: string; accept?: string[]; options?: string[]; cue?: string; instruction?: string};
/** Deterministic ambiguity/giveaway checks. Returns the reason, or null when the question is clear. */
export function ambiguityIssue(q: QLike, lang: string): string | null {
  const p = String(q.prompt || ''), a = String(q.answer || '').trim(), cue = String(q.cue || '').trim();
  const kind = q.kind === 'fill_in' || q.kind === 'conjugate' ? 'fill' : q.kind === 'multiple_choice' ? 'mc' : q.kind;
  // the blank must never reveal the answer: no letters glued to the gap, no "(5 letters)", no one underscore per letter
  if (/\p{L}_{2,}|_{2,}\p{L}/u.test(p) || /\(\s*\d+\s*(letters?|letras?|lettres?|buchstaben|caracteres)?\s*\)/i.test(p) || /(?:_ ){3,}_/.test(p)) return 'gap reveals the answer length';
  if (kind === 'fill') {
    if (gapCount(p) !== 1) return 'fill needs one gap';
    if (a.split(/\s+/).length > 4) return 'gap too long';
    const brackets = [...p.matchAll(/\(([^)]{1,80})\)/g)].map(m => m[1].trim());
    if ([...brackets, cue].some(b => b && normAnswer(b) === normAnswer(a) && normAnswer(a).length > 1)) return 'cue gives the answer';
    const hasCue = brackets.length > 0 || !!cue || (q.options || []).length > 0;
    // "Hoje não colocaram ___ no quarto." → which word? Without a base form, translation or word bank only a
    // grammatical word (article, preposition, pronoun …) can be asked
    if (!hasCue && !isFunctionWord(a, lang) && !(isClassWord(a, lang) && String(q.instruction || '').trim())) return 'ambiguous gap: no cue (base form, translation or word bank)';
  }
  if (kind === 'order') {
    const words = promptTiles(p).join(' ');
    if (promptTiles(p).length < 3) return 'order needs at least 3 words';
    if (!sameWords(words, a) || (q.accept || []).some(x => !sameWords(words, x))) return 'order words do not match the answer';
  }
  const ins = normAnswer(q.instruction || '');
  if (kind !== 'order' && kind !== 'correct' && a.length > 2 && ins && new RegExp('(^| )' + normAnswer(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '( |$)').test(ins)) return 'instruction gives the answer';
  return null;
}

/* ------------------------------------------------------------------ verbs */
export type Conj = {verb: string; tense: string; person: string; meaning?: string};
// meanings of the built-in verbs, per explanation language [en, nl, pt, es, fr, de]
const G = (en: string, nl: string, pt: string, es: string, fr: string, de: string) => ({en, nl, pt, es, fr, de});
const VERB_GLOSS: Record<string, Record<string, string>> = {
  'pt:ir': G('to go', 'gaan', 'ir', 'ir', 'aller', 'gehen'), 'pt:estar': G('to be (state, place)', 'zijn (tijdelijk)', 'estar', 'estar', 'être (état, lieu)', 'sein (Zustand, Ort)'),
  'pt:ser': G('to be (identity)', 'zijn (blijvend)', 'ser', 'ser', 'être (identité)', 'sein (Wesen)'), 'pt:ter': G('to have', 'hebben', 'ter', 'tener', 'avoir', 'haben'),
  'pt:fazer': G('to do, to make', 'doen, maken', 'fazer', 'hacer', 'faire', 'machen'), 'pt:poder': G('can, to be able to', 'kunnen, mogen', 'poder', 'poder', 'pouvoir', 'können, dürfen'),
  'pt:querer': G('to want', 'willen', 'querer', 'querer', 'vouloir', 'wollen'), 'pt:falar': G('to speak, to talk', 'spreken, praten', 'falar', 'hablar', 'parler', 'sprechen'),
  'pt:comer': G('to eat', 'eten', 'comer', 'comer', 'manger', 'essen'), 'pt:trabalhar': G('to work', 'werken', 'trabalhar', 'trabajar', 'travailler', 'arbeiten'),
  'pt:ver': G('to see', 'zien', 'ver', 'ver', 'voir', 'sehen'), 'pt:vir': G('to come', 'komen', 'vir', 'venir', 'venir', 'kommen'),
  'pt:dormir': G('to sleep', 'slapen', 'dormir', 'dormir', 'dormir', 'schlafen'), 'pt:morar': G('to live (somewhere)', 'wonen', 'morar', 'vivir (en un lugar)', 'habiter', 'wohnen'),
  'pt:dizer': G('to say, to tell', 'zeggen', 'dizer', 'decir', 'dire', 'sagen'), 'pt:pretender': G('to intend, to plan', 'van plan zijn', 'pretender', 'tener la intención de', 'avoir l’intention de', 'vorhaben'),
  'nl:werken': G('to work', 'werken', 'trabalhar', 'trabajar', 'travailler', 'arbeiten'), 'nl:maken': G('to make, to do', 'maken', 'fazer', 'hacer', 'faire', 'machen'),
  'nl:eten': G('to eat', 'eten', 'comer', 'comer', 'manger', 'essen'), 'nl:kopen': G('to buy', 'kopen', 'comprar', 'comprar', 'acheter', 'kaufen'),
  'nl:zien': G('to see', 'zien', 'ver', 'ver', 'voir', 'sehen'), 'nl:doen': G('to do', 'doen', 'fazer', 'hacer', 'faire', 'tun, machen'),
  'nl:drinken': G('to drink', 'drinken', 'beber', 'beber', 'boire', 'trinken'), 'nl:slapen': G('to sleep', 'slapen', 'dormir', 'dormir', 'dormir', 'schlafen'),
  'nl:lezen': G('to read', 'lezen', 'ler', 'leer', 'lire', 'lesen'), 'nl:wonen': G('to live (somewhere)', 'wonen', 'morar', 'vivir (en un lugar)', 'habiter', 'wohnen'),
  'nl:gaan': G('to go', 'gaan', 'ir', 'ir', 'aller', 'gehen'), 'nl:komen': G('to come', 'komen', 'vir', 'venir', 'venir', 'kommen'),
  'nl:blijven': G('to stay', 'blijven', 'ficar', 'quedarse', 'rester', 'bleiben'), 'nl:beginnen': G('to begin, to start', 'beginnen', 'começar', 'empezar', 'commencer', 'beginnen'),
  'nl:zijn': G('to be', 'zijn', 'ser, estar', 'ser, estar', 'être', 'sein'), 'nl:hebben': G('to have', 'hebben', 'ter', 'tener', 'avoir', 'haben'),
  'nl:kunnen': G('can, to be able to', 'kunnen', 'poder', 'poder', 'pouvoir', 'können'), 'nl:willen': G('to want', 'willen', 'querer', 'querer', 'vouloir', 'wollen'),
  'nl:moeten': G('must, to have to', 'moeten', 'precisar, ter que', 'tener que', 'devoir', 'müssen'),
};
/** Meaning of a built-in verb in the explanation language ('' when unknown, or when it would only repeat the verb). */
export function verbMeaning(lang: string, verb: string, ex: string): string {
  const row = VERB_GLOSS[String(lang || '').slice(0, 2) + ':' + String(verb || '').trim().toLowerCase()];
  const m = row?.[ex === 'pt-BR' ? 'pt' : ex] || '';
  return normAnswer(m) === normAnswer(verb) ? '' : m;
}
/** Tense names in the explanation language: the interface key (translated with tIn) + the target-language term. */
const TENSE_KEY: Record<string, [string, string]> = {
  'presente': ['tegenwoordige tijd', 'presente'],
  'pretérito perfeito': ['verleden tijd (afgerond)', 'pretérito perfeito'],
  'pretérito imperfeito': ['verleden tijd (gewoonte, beschrijving)', 'pretérito imperfeito'],
  'tegenwoordige tijd': ['tegenwoordige tijd', 'tegenwoordige tijd'],
  'verleden tijd': ['verleden tijd', 'verleden tijd'],
  'voltooide tijd': ['voltooide tijd', 'voltooide tijd'],
};
/** "tegenwoordige tijd" in Dutch, "present tense (presente)" in English …; unknown names are shown as they are. */
export function tenseLabel(raw: string, ex: string, tr: (lang: string, key: string) => string): string {
  const k = TENSE_KEY[String(raw || '').trim().toLowerCase()];
  if (!k) return raw;
  if (ex === 'pt' && /^(presente|pretérito)/.test(k[1])) return k[1]; // Portuguese explanations use the Portuguese term
  const name = tr(ex, k[0]);
  return normAnswer(name) === normAnswer(k[1]) ? name : `${name} (${k[1]})`;
}
