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
  // v108: "___ mora aqui?" → Quem? Ele? Você? A subject pronoun or question word at the start of a sentence, or a
  // question word in a question, is never clear without a cue (the reply to the question, a word bank, options)
  if (kind === 'fill' && !cue && !(q.options || []).length && !/\([^)]+\)/.test(p) && isOpenSlot(p, a, lang)) return 'ambiguous gap: subject or question word';
  return null;
}

/* ------------------------------------------------------------------ v108: open slots, own sentences, real errors */
// subject pronouns and question words (comma separated: entries may be several words). "het", "die", "das" … are left
// out on purpose: as articles at the start of a sentence they are clear (de/het, der/die/das gaps).
const SLOT: Record<string, string> = {
  nl: 'ik,jij,je,u,hij,zij,ze,wij,we,jullie,wie,wat,welk,welke,waar,waarheen,wanneer,hoe,waarom,hoeveel',
  pt: 'eu,tu,você,ele,ela,nós,a gente,vocês,eles,elas,quem,de quem,que,o que,qual,quais,onde,aonde,quando,como,por que,quanto,quanta,quantos,quantas',
  en: 'i,you,he,she,it,we,they,who,whom,whose,what,which,where,when,how,why,how many,how much',
  es: 'yo,tú,tu,usted,él,ella,nosotros,nosotras,vosotros,vosotras,ustedes,ellos,ellas,quién,quien,quiénes,qué,que,cuál,cuáles,dónde,donde,adónde,cuándo,cómo,por qué,cuánto,cuánta,cuántos,cuántas',
  fr: "je,j,tu,il,elle,on,nous,vous,ils,elles,qui,que,qu,quoi,quel,quelle,quels,quelles,lequel,laquelle,où,d'où,quand,comment,pourquoi,combien",
  de: 'ich,du,er,sie,es,wir,ihr,wer,wen,wem,wessen,was,welche,welcher,welches,wo,wohin,woher,wann,wie,wieviel,warum,wieso',
};
const slotSets: Record<string, Set<string>> = {};
// the verb right after the gap leaves only one subject (eu moro, yo vivo, I am, nós moramos)
// relative pronouns stay clear inside a question ("O livro ___ você comprou é caro?"); question words do not
const REL = new Set(['que', 'qui', 'qu', 'that', 'die', 'dat']);
const SURE: Record<string, [string, RegExp][]> = {
  pt: [['eu', /^\S+(o|ou)$/], ['nós', /^\S+mos$/]], es: [['yo', /^\S+(o|oy)$/]], en: [['i', /^am$/]],
};
/** The answer is a subject pronoun / question word in a place where several of them fit. */
export function isOpenSlot(prompt: string, answer: string, lang: string): boolean {
  const l = String(lang || '').slice(0, 2), set = slotSets[l] || (slotSets[l] = new Set((SLOT[l] || '').split(',')));
  const a = normAnswer(answer);
  if (!set.has(a)) return false;
  const p = String(prompt || ''), parts = gapParts(p), before = parts[0] || '', next = normAnswer(parts[1] || '').split(' ')[0] || '';
  if ((SURE[l] || []).some(([w, re]) => w === a && re.test(next))) return false;
  const atStart = !/\p{L}/u.test(before.split(/[.?!:;—–"“«]\s*/).pop() || '');
  // a relative pronoun inside a question ("O livro ___ você comprou é caro?") is still clear
  return atStart || (/[?¿]/.test(p) && !REL.has(a));
}

const toks = (s: string) => normAnswer(String(s || '').replace(new RegExp(GAP_SRC, 'g'), ' ')).split(' ').filter(Boolean);
/** v108: the exercise sentence is (almost) the learner's own sentence — same words with one or two changed — instead
 *  of the same rule in a NEW context ("Nós faz o almoço" for the learner's "Nós faz o jantar"). Own sentences of fewer
 *  than four words are too generic to compare. */
export function tooClose(prompt: string, own: string[]): boolean {
  const P = new Set(toks(prompt));
  if (P.size < 3) return false;
  return own.some(o => {
    const O = new Set(toks(o)); if (O.size < 4) return false;
    let inter = 0; for (const w of O) if (P.has(w)) inter++;
    return inter / (P.size + O.size - inter) >= 0.6;
  });
}

/** v108: the changed part between two sentences (word level, case and punctuation ignored). */
export function diffSpan(a: string, b: string): {from: string; to: string; at: number} {
  const x = normAnswer(a).split(' ').filter(Boolean), y = normAnswer(b).split(' ').filter(Boolean);
  let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
  let j = 0; while (j < x.length - i && j < y.length - i && x[x.length - 1 - j] === y[y.length - 1 - j]) j++;
  return {from: x.slice(i, x.length - j).join(' '), to: y.slice(i, y.length - j).join(' '), at: i};
}
// valid informal / regional variants a teacher does not want drilled as "mistakes" ([learner's form, standard form]).
// v110 (didactics review): pronoun-only pairs are left out — "a gente vamos", "on sommes", "vos tienes" are real
// agreement errors; a pronoun pair only counts together with its own (different) verb form.
const VARIANT: Record<string, [RegExp, RegExp][]> = {
  pt: [[/^a gente \S+$/, /^nós \S+$/], [/^pra$/, /^para$/], [/^pro$/, /^para o$/], [/^pras$/, /^para as$/], [/^pros$/, /^para os$/], [/^tá$/, /^está$/], [/^tô$/, /^estou$/], [/^tava$/, /^estava$/],
    [/^tamo$/, /^estamos$/], [/^né$/, /^não é$/], [/^cê$/, /^você$/], [/^tu$/, /^você$/], [/^(me|te|se|nos|lhe) \S+$/, /^\S+-(me|te|se|nos|lhe)$/], [/^\S+ ele$/, /^o \S+$/], [/^\S+ ela$/, /^a \S+$/],
    [/^ter$/, /^haver$/], [/^tem$/, /^há$/], [/^a \S+r$/, /^\S+ndo$/], [/^\S+ndo$/, /^a \S+r$/]],
  nl: [[/^ze$/, /^zij$/], [/^we$/, /^wij$/], [/^je$/, /^jij$/], [/^'?m$/, /^hem$/], [/^d'r$/, /^haar$/], [/^z'n$/, /^zijn$/], [/^m'n$/, /^mijn$/], [/^'?t$/, /^het$/], [/^'?n$/, /^een$/],
    [/^'?k$/, /^ik$/], [/^ie$/, /^hij$/], [/^me$/, /^mij$/], [/^je$/, /^jou$/], [/^ze$/, /^(hen|hun)$/]],
  en: [[/^gonna$/, /^going to$/], [/^wanna$/, /^want to$/], [/^gotta$/, /^(have )?got to$/], [/^who$/, /^whom$/]],
  es: [[/^vos \S+$/, /^tú \S+$/], [/^le$/, /^lo$/], [/^pa'?$/, /^para$/]],
  fr: [[/^ça$/, /^cela$/]],
  de: [[/^nen$/, /^einen$/], [/^ne$/, /^eine$/]],
};
// accent-only differences that ARE grammar (different word / mood) — never hidden as a transcription detail
const ACCENT_REAL: Record<string, string> = {
  pt: 'e|é esta|está tem|têm nos|nós da|dá ha|há por|pôr pode|pôde',
  es: 'el|él tu|tú mas|más si|sí que|qué como|cómo de|dé se|sé te|té mi|mí donde|dónde cuando|cuándo',
  fr: 'a|à ou|où la|là sur|sûr du|dû',
  de: 'schon|schön konnte|könnte wurde|würde hatte|hätte war|wär mochte|möchte musste|müsste',
};
// v216: in German an umlaut is another sound: er fahrt / er fährt, Bucher / Bücher, alter / älter are mistakes, no detail of the transcript
const accentReal = (l: string, a: string, b: string) => l === 'de' && /[äöü]/.test(a) !== /[äöü]/.test(b) || (ACCENT_REAL[l] || '').split(' ').some(p => { const [x, y] = p.split('|'); return (a === x && b === y) || (a === y && b === x); });
const EN_FULL: [RegExp, string][] = [[/n't\b/g, ' not'], [/\bcan not\b/g, 'cannot'], [/\bwo not\b/g, 'will not'], [/'m\b/g, ' am'], [/'re\b/g, ' are'], [/'ll\b/g, ' will'], [/'ve\b/g, ' have'],
  [/\b(it|that|there|here|what|who|where|he|she)'s\b/g, '$1 is'], [/\blet's\b/g, 'let us']];
// UK ↔ US spelling and forms are both correct
const enUs = (s: string) => s.replace(/\b(col|fav|hon|lab|neighb|behavi|flav|hum|harb|rum|vap|arm|rig|od|savi)our/g, '$1or').replace(/(\S{3})tre\b/g, '$1ter').replace(/(\S{2})is(e|ed|es|ing)\b/g, '$1iz$2').replace(/isation\b/g, 'ization').replace(/\blearnt\b/g, 'learned').replace(/\bgotten\b/g, 'got');
const enFull = (s: string) => enUs(EN_FULL.reduce((t, [re, to]) => t.replace(re, to), normAnswer(s)).replace(/\bca not\b/g, 'cannot')).replace(/\s+/g, ' ').trim();
// spoken French without "ne" (only n' and ne are dropped; elision itself stays checked: "je ai" is a real error)
const frNoNe = (s: string, std = false) => (std ? normAnswer(s).replace(/(^| )([jmtsldc])e n'(?=\S)/g, "$1$2'") : normAnswer(s)).replace(/(^| )t'as\b/g, '$1tu as').replace(/(^| )n'/g, '$1').replace(/(^| )ne(?= |$)/g, '$1').replace(/(^| )il y a\b/g, '$1y a').replace(/\s+/g, ' ').trim();
// German: Swiss ß/ss and umlauts typed as ae/oe/ue; "geht's" = "geht es"
const deFold = (s: string) => normAnswer(s).replace(/(\S+)'s\b/g, '$1 es').replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
const deWords = (s: string) => String(s || '').normalize('NFC').replace(/[.,!?;:"“”«»„()]/g, ' ').split(/\s+/).filter(Boolean);
/** v108: why a lesson "mistake" must not become an exercise target: only punctuation/capitals/accents differ (a
 *  transcription detail), or the learner used a valid informal/regional variant. null = a real error.
 *  v110: accent pairs that are grammar (é/e, tú/tu, à/a, schön/schon …) and German noun capitals stay real errors. */
export function notAnError(original: string, corrected: string, lang: string): 'same' | 'accents' | 'variant' | null {
  const l = String(lang || '').slice(0, 2);
  if (normAnswer(original) === normAnswer(corrected)) {
    if (l === 'de') { const x = deWords(original), y = deWords(corrected); if (x.length === y.length && x.some((w, i) => i > 0 && w !== y[i])) return null; } // "einen hund" → Hund
    return 'same';
  }
  const d = diffSpan(original, corrected);
  if (l === 'de' && deFold(original) === deFold(corrected)) return 'variant';
  if (plainAnswer(original) === plainAnswer(corrected)) {
    const xs = normAnswer(original).split(' '), ys = normAnswer(corrected).split(' ');
    if (xs.some((w, i) => w !== ys[i] && accentReal(l, w, ys[i]))) return null;
    return 'accents';
  }
  if (l === 'en' && enFull(original) === enFull(corrected)) return 'variant';
  if (l === 'fr' && frNoNe(corrected, true) === frNoNe(original)) return 'variant'; // "je n'ai" → "j'ai" only on the standard side
  if ((VARIANT[l] || []).some(([a, b]) => a.test(d.from) && b.test(d.to))) return 'variant';
  return null;
}

/** v218: the learner wrote a right sentence in another accepted way ("we" for "wij", "does not" for "doesn't", "pra" for "para"). */
export const sameAnswer = (given: string, answers: string[], lang: string) => answers.some(a => !!notAnError(given, a, lang) || !!notAnError(a, given, lang));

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
  if (!k) return String(raw || '').split(', ').map(x => tr(ex, x)).join(', ');   // v218: "present simple, lijdende vorm"
  if (ex === 'pt' && /^(presente|pretérito)/.test(k[1])) return k[1]; // Portuguese explanations use the Portuguese term
  const name = tr(ex, k[0]);
  return normAnswer(name) === normAnswer(k[1]) ? name : `${name} (${k[1]})`;
}

/* ------------------------------------------------------------------ v221: tap what is wrong, correct only that */
/** One word on the screen: its own text (was), what it is now (now; '' = taken out), and the punctuation glued to it. */
export type FixWord = {id: number; was: string; now: string; lead: string; end: string};
/** The sentence as separate words; the end mark is kept apart, because it stays at the end when words move. */
export function fixWords(sentence: string): {words: FixWord[]; end: string} {
  const s = String(sentence || '').trim(), end = (/\s*[.?!…]+["”»)]*$/.exec(s) || [''])[0];
  return {end, words: s.slice(0, s.length - end.length).split(/\s+/).filter(Boolean).map((w, id) => {
    const m = /^([¿¡"“«„(]*)(.*?)([.?!…,;:"”»)]*)$/.exec(w)!, was = m[2];
    return was ? {id, was, now: was, lead: m[1], end: m[3]} : {id, was: w, now: w, lead: '', end: ''};
  })};
}
/** The whole sentence again (this is what gets judged, like a typed sentence). */
export const fixSentence = (words: FixWord[], end = '') => words.map(w => ({...w, now: w.now.trim().replace(/\s+/g, ' ')})).filter(w => w.now).map(w => w.lead + w.now + w.end).join(' ') + end;
/** Can the sentence be corrected word by word? Not with a gap, one loose word, or an answer that is another sentence altogether. */
export function fixEligible(prompt: string, answer: string): boolean {
  const p = normAnswer(prompt).split(' ').filter(Boolean), a = normAnswer(answer).split(' ').filter(Boolean);
  if (p.length < 2 || !a.length || hasGap(prompt) || /\n/.test(String(prompt).trim())) return false;
  const left = a.slice(); let same = 0; for (const w of p) { const k = left.indexOf(w); if (k >= 0) { left.splice(k, 1); same++; } }
  return Math.max(p.length, a.length) - same <= 3 || same / Math.max(p.length, a.length) >= 0.4;
}

/* ------------------------------------------------------------------ v109: translation help for difficult words */
export type Gloss = {term: string; tr: string};
/** Keeps only safe glosses: the word is visible in the sentence, is not (part of) what is tested (answer, accepted
 *  answers, options, cue), is not a name (capital letter in the middle of the sentence), max 2. */
export function cleanGloss(list: {term: string; translation: string}[] | undefined, q: {prompt: string; answer: string; accept?: string[]; options?: string[]; cue?: string; other?: string[]}, lang = ''): Gloss[] {
  const out: Gloss[] = [], p = String(q.prompt || ''), tested = [q.answer, ...(q.accept || []), ...(q.options || []), ...(q.other || []), q.cue || ''].map(normAnswer).filter(Boolean);
  for (const g of list || []) {
    const term = String(g?.term || '').trim(), tr = String(g?.translation || '').trim();
    if (!term || !tr || term.length > 40 || tr.length > 60 || normAnswer(term) === normAnswer(tr)) continue;
    const m = new RegExp('(^|[^\\p{L}])(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=$|[^\\p{L}])', 'iu').exec(p);
    if (!m) continue;
    const at = m.index + m[1].length, word = m[2];
    if (/^\p{Lu}/u.test(word) && at > 0 && !/[.?!:]\s*$/.test(p.slice(0, at)) && !String(lang).startsWith('de')) continue; // a name
    const t = normAnswer(term);
    if (tested.some(x => x === t || x.split(' ').includes(t) || t.split(' ').includes(x))) continue; // would give the answer away
    const trw = normAnswer(tr).split(' ');
    if (tested.some(x => x.split(' ').some(w => w.length > 2 && trw.includes(w)))) continue; // v110: nor through its translation
    if (out.some(x => normAnswer(x.term) === t)) continue;
    out.push({term, tr}); if (out.length >= 2) break;
  }
  return out;
}

/* v113 (owner: "alle oefeningen zijn precies hetzelfde"): an item that is the same sentence as an earlier one
 * (most of its words shared, ignoring the instruction line, punctuation and the gap) is a repeat and is dropped. */
const coreWords = (prompt: string) => { const lines = String(prompt || '').split('\n').map(x => x.trim()).filter(Boolean);
  const body = lines.length > 1 ? lines.slice(1).join(' ') : lines[0] || '';
  return new Set(body.toLowerCase().replace(/_{2,}|\.{3,}|…/g, ' ').replace(/\([^)]*\)/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2)); };
export function isRepeat(a: string, b: string): boolean {
  const x = coreWords(a), y = coreWords(b); if (x.size < 2 || y.size < 2) return false;
  let same = 0; x.forEach(w => { if (y.has(w)) same++; }); return same / Math.min(x.size, y.size) >= 0.6;
}
export function dropRepeats<T extends {prompt: string}>(items: T[]): T[] {
  const kept: T[] = []; for (const it of items) if (!kept.some(k => isRepeat(k.prompt, it.prompt))) kept.push(it); return kept;
}
