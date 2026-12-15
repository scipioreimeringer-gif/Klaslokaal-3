// v113: what belongs in the word list — ONE deterministic rule for every way in (lesson analysis, canvas, imports) and
// for every way out (games, flashcards, daily practice, homework). Pure, unit-tested, no AI, no database.
//   word        one word in dictionary form, with article or "zich" when it has one: de spijt · lopen · zich vergissen · a saudade
//   expression  a fixed expression or collocation as a dictionary lists it: het maakt niet uit · rekening houden met · tudo bem
//   phrase      a sentence or a free combination from the lesson: ik heb geen spijt · geen spijt hebben · eu não gosto disso
// A phrase is never removed: it waits for the teacher, who shortens, keeps or deletes it. Words that the teacher or the
// student typed in the list themselves always count as chosen (vouched).
export type Unit = 'word' | 'expression' | 'phrase';
export type UnitInfo = {lang?: string | null; /** stored word class label or the AI's kind, in any language */ pos?: string | null};

const set = (s: string) => new Set(s.split(/\s+/).filter(Boolean));
const list = (s: string) => new Set(s.split('|').map(x => x.trim()).filter(Boolean));
/** Complete sentences that are fixed expressions all the same. */
const FIXED: Record<string, Set<string>> = {
  nl: list(`het maakt niet uit|het maakt me niet uit|maakt niet uit|dat maakt niet uit|het valt mee|dat valt mee|het valt tegen|dat valt tegen|het spijt me|dat klopt|dat kan|dat kan niet|het kan niet|dat hangt ervan af|het hangt ervan af
    |dat is jammer|dat is waar|het is zonde|dat is zonde|het geeft niet|dat geeft niet|het lukt niet|het gaat wel|het gaat goed|het komt goed|komt goed|het staat vast|het gaat om|het gaat over|het ligt eraan|dat ligt eraan|dat spreekt vanzelf|dat scheelt
    |hoe gaat het|hoe gaat het met je|hoe gaat het met u|alles goed|wat is er|wat is er aan de hand|er is niets aan de hand|niets aan de hand|wat jammer|wat leuk|geen idee|geen flauw idee|geen flauw idee hebben|geen probleem|geen dank|geen punt|geen sprake van
    |dank je|dank u|dank je wel|dank u wel|bedankt voor alles|graag gedaan|tot je dienst|tot uw dienst|alsjeblieft|alstublieft|ga je gang|gaat uw gang|je weet maar nooit|je weet het nooit|laat maar|doe maar|kijk maar|wacht even|even wachten|niet waar|als het goed is|als het ware|wat mij betreft|wat dat betreft|stel je voor
    |het is een eitje|het regent pijpenstelen|tijd is geld|alle begin is moeilijk|niets te danken|zo gezegd zo gedaan|wie weet|weet je wat|mijn god|voor mijn part`),
  pt: list(`tudo bem|tudo bom|tanto faz|não faz mal|não tem problema|sem problema|não importa|não dá|não dá para|não sei|sei lá|de nada|não há de quê|com licença|que pena|que saudade|que legal|pode ser|pois é|é isso aí|isso aí|é mesmo|não é|tá bom|está bom|está bem
    |depende|tem que|quem sabe|quem me dera|era uma vez|seja como for|o que houve|o que foi|como vai|como vai você|como você está|vai dar certo|deu certo|deixa pra lá|deixa para lá|nem pensar|não ter jeito|não tem jeito|não ter nada a ver|não tem nada a ver|não ter graça|não ter como|não tem como
    |não vale a pena|vale a pena|é moleza|tempo é dinheiro|fica à vontade|fique à vontade|faz tempo|muito prazer|meu deus|minha nossa|graças a deus|se deus quiser|a gente se vê|que horas são|qual é o seu nome`),
};
/** A person as subject makes it a sentence (je/jouw/mijn are handled apart: "je best doen" is a dictionary form). */
const SUBJECT: Record<string, Set<string>> = {
  nl: set('ik jij hij zij ze wij we jullie u'), pt: set('eu tu você vocês ele ela eles elas nós'),
  en: set('i you he she we they'), es: set('yo tú usted ustedes él ella ellos ellas nosotros'), fr: set('je tu il elle nous vous ils elles'), de: set('ich du er wir ihr'),
};
/** Finite verb forms that cannot be read as another word: with one of these it is a clause. */
const FINITE: Record<string, Set<string>> = {
  nl: set(`ben bent is was waren heb hebt heeft had hadden kan kunt kon konden moet moest moesten wil wilt wou wilde wilden mag mocht zal zult zou zouden ga gaat ging gingen doe doet deed kom komt kwam kwamen
    weet wist vind vindt vond zie ziet zag zeg zegt zei word wordt werd maak maakt maakte blijf blijft bleef hou houdt hield geef geeft gaf neem neemt nam krijg krijgt kreeg sta staat stond zit zat ligt lag woon woont woonde werkt werkte heet loopt liep lijkt leek denkt dacht begrijp begrijpt`),
  pt: set(`é és está estou estão estava era eram foi foram fui sou somos tenho tem têm tinha teve tive vou vai vamos vão quero quer querem queria posso pode podem podia gosto gosta gostam gostei gostaria faço faz fazem fiz fez sei sabe sabia
    digo diz disse venho vem vêm veio moro mora moram trabalho trabalha trabalham acho acha achei preciso precisa fico fica ficou falo fala dá deu há`),
  en: set('am is are was were has had does did'), es: set('soy eres es son está estoy están era fue tengo tiene tienen voy va van quiero quiere puedo puede'), fr: set('suis est sont était ai avons avez ont vais vont veux veut peux peut'), de: set('bin bist ist sind war waren habe hast hat hatte kann muss will wird'),
};
/** After an article or preposition the same form is a noun: de was · o trabalho · a carga de trabalho. */
const ARTICLE: Record<string, Set<string>> = {
  nl: set('de een het'), pt: set('o a os as um uma'), en: set('the a an'), es: set('el la los las un una'), fr: set('le la les un une'), de: set('der die das ein eine'),
};
const IMPERSONAL = set("het 't dat dit er daar hier isso isto aquilo tudo it that there ça cela es das eso esto");
const NOUNISH = set('was kan zit mag');
const PREP = set('de do da dos das com em no na ao à por sem para van met in op aan voor naar');
const LINKING = set('omdat doordat hoewel terwijl zodat toen want indien que porque quando embora because that when weil dass parce porque cuando');
const POSSESSIVE = set('mijn jouw onze uw meu minha meus minhas nosso nossa seu sua my our mein meine mi mon ma');
const ALL = Object.keys(SUBJECT);

/** Is this stored label (or AI kind) an expression / an example sentence? */
const isExprLabel = (p?: string | null) => /^(expr|uitdr|ausdr|saying|proverb|idiom|gezegde|spreekwoord)/i.test(String(p || '').split('·')[0].trim());
const isSentLabel = (p?: string | null) => /^(phrase$|sentence|voorbeeldzin|example sentence|frase|phrase exemple|beispielsatz)/i.test(String(p || '').split('·')[0].trim());
const tidy = (s: string) => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/\([^)]*\)/g, ' ').replace(/[.,!?;:…"“”„«»¿¡]+/g, ' ').replace(/\s+/g, ' ').trim();
const NOT_INF = set('morgen gisteren samen buiten binnen boven beneden tussen even tegen open eigen alleen mijnen');
const infNl = (w: string) => /(en|gaan|staan|slaan|doen|zien|zijn)$/.test(w) && w.length > 3 && !NOT_INF.has(w);
const infPt = (w: string) => /(ar|er|ir|or|ôr)(-se)?$/.test(w);

function one(raw: string, o: UnitInfo): Unit {
  const s = tidy(raw); if (!s) return 'word';
  const code = String(o.lang || '').slice(0, 2).toLowerCase(), langs = ALL.includes(code) ? [code] : ['nl', 'pt'];
  const has = (m: Record<string, Set<string>>, w: string) => langs.some(l => m[l]?.has(w));
  const w = s.split(' '), n = w.length, first = w[0], last = w[n - 1];
  const nl = langs.includes('nl'), pt = langs.includes('pt'), expr = isExprLabel(o.pos);
  if (n === 1) return 'word';
  if (langs.some(l => FIXED[l]?.has(s))) return 'expression';
  if (isSentLabel(o.pos)) return 'phrase';
  if (n > 7 || /[?!]\s*$/.test(raw.trim()) && n > 2 || /\.\s*$/.test(raw.trim()) && n > 3) return 'phrase';
  if (has(ARTICLE, first) && n === 2 && !(IMPERSONAL.has(first) && has(FINITE, last) && !NOUNISH.has(last))) return 'word';
  if (first === 'zich' && n === 2) return 'word';
  // a person as subject, or a sentence glued to another one
  if (has(SUBJECT, first) || n > 2 && w.some((x, i) => i > 0 && has(SUBJECT, x)) || pt && first === 'a' && w[1] === 'gente' && n > 2) return 'phrase';
  if (LINKING.has(first) && n > 2 && !expr) return 'phrase';
  if (n > 2 && w.some(x => POSSESSIVE.has(x)) && !expr) return 'phrase';
  // an ordinary negation is not part of the word: "geen spijt hebben" → spijt hebben, "niet roken" → roken, "não ter medo" → ter medo.
  // "niet meer kunnen" / "não aguentar mais" have their own meaning and stay whole (v106)
  if (nl && first === 'geen' && infNl(last)) return 'phrase';
  if (nl && first === 'niet' && n === 2 && infNl(last)) return 'phrase';
  if (pt && first === 'não' && (n === 2 && infPt(last) || n > 2 && /^(ter|estar|ser|querer|poder|fazer)$/.test(w[1]))) return 'phrase';
  // a clause: only when it is known or marked as a fixed expression, and short
  const clause = w.some((x, i) => has(FINITE, x) && !(i > 0 && (has(ARTICLE, w[i - 1]) && !IMPERSONAL.has(w[i - 1]) || PREP.has(w[i - 1]))))
    || n > 2 && IMPERSONAL.has(first) && !has(ARTICLE, first);
  if (clause) return expr && n <= 5 ? 'expression' : 'phrase';
  if (expr) return 'expression';
  // without a label: a long group of words is only accepted in a dictionary form (infinitive; Portuguese "noun de noun")
  const dict = nl && infNl(last) || pt && infPt(first) || pt && has(ARTICLE, first) && n <= 5 && w.some((x, i) => i > 1 && /^(de|do|da|dos|das|com|em|para|ao|à|aos|às)$/.test(x));
  if (n > 4 && !dict || n === 4 && has(ARTICLE, first) && !dict) return 'phrase';
  return 'expression';
}

/** One of the listed fixed sentences ("het maakt niet uit", "tudo bem"). */
export const isFixed = (term: string, lang?: string | null) => { const s = tidy(term), c = String(lang || '').slice(0, 2); return (FIXED[c] ? [c] : ['nl', 'pt']).some(l => FIXED[l]?.has(s)); };

/** Word, fixed expression or loose phrase. Several forms in one entry ("de fiets / het rijwiel", "lopen – liep") are judged one by one. */
export function vocabUnit(term: string, o: UnitInfo = {}): Unit {
  const t = String(term || '').trim(); const whole = one(t, o); if (whole !== 'phrase') return whole;
  const parts = t.split(/\s*[\/;|]\s*|,\s+|\s+[–—-]\s+|\s*->\s*|\s*→\s*/).map(x => x.trim()).filter(Boolean);
  if (parts.length < 2) return 'phrase';
  const u = parts.map(p => one(p, o));
  return u.includes('phrase') ? 'phrase' : u.includes('expression') ? 'expression' : 'word';
}

export type VocabLike = {term?: string | null; pos?: string | null; lang?: string | null; source?: string | null};
/** Typed in the list by the teacher or student, or kept by the teacher in the review: always part of the vocabulary. */
export const vouched = (v: VocabLike) => v.source === 'teacher' || v.source === 'student';
/** A stored row that still has to be looked at by the teacher (a sentence or loose combination from a lesson or canvas). */
export const needsReview = (v: VocabLike, lang?: string | null) => !vouched(v) && vocabUnit(v.term || '', {lang: v.lang || lang, pos: v.pos}) === 'phrase';
/** The rows that games, flashcards, daily practice and homework may use. Nothing is deleted; the rest waits for the teacher. */
export const practisable = <T extends VocabLike>(rows: T[], lang?: string | null): T[] => rows.filter(v => !needsReview(v, lang));

/** 30 Seconds / Taboe: a word or short expression that fits on a card and can be described; never a sentence. */
export const GAME_MAX_WORDS = 4, GAME_MAX_CHARS = 28;
export function fitsGame(v: VocabLike, lang?: string | null) {
  const t = String(v.term || '').trim(); if (!t || t.length > GAME_MAX_CHARS || t.split(/\s+/).length > GAME_MAX_WORDS) return false;
  return vocabUnit(t, {lang: v.lang || lang, pos: v.pos}) !== 'phrase';
}

/** A first proposal for the teacher: the sentence without subject/negation, only when that is certain ("geen spijt hebben" → "spijt hebben"). */
export function coreOf(term: string, lang?: string | null): string {
  const t = String(term || '').trim().replace(/[.!?]+$/, ''), w = t.split(/\s+/), code = String(lang || '').slice(0, 2);
  const cut = (code !== 'pt' && /^(geen|niet)$/i.test(w[0]) || code !== 'nl' && /^não$/i.test(w[0])) && w.length > 1 ? w.slice(1).join(' ') : '';
  return cut && vocabUnit(cut, {lang}) !== 'phrase' ? cut : '';
}

/* ---------------- v113: sources of the word list ---------------- */
/** The canvas is the main source (words the teacher wrote down on purpose; always on). Lesson recordings are a second,
 *  stricter source the teacher can switch off (user metadata `vocab_from_recordings`, default on). */
export const recordingsOn = (meta: Record<string, unknown> | null | undefined) => meta?.vocab_from_recordings !== false;
export const RECORDING_MAX = 15;
/** From a recording only what was really taught or hard for the student: new words the teacher introduced or the student
 *  struggled with (a word that was only "used again" is new material only when it is already in the list → then just linked);
 *  a group of words only when the analysis marked it as a fixed expression; never a sentence; at most 15 new items. */
export function fromRecording<T extends {term: string; kind?: string | null; status?: string | null}>(items: T[], o: {lang?: string | null; known: Set<string>; key: (s: string) => string}): T[] {
  let fresh = 0;
  return items.filter(v => {
    const t = String(v.term || '').trim(); if (!t) return false;
    if (vocabUnit(t, {lang: o.lang, pos: v.kind === 'expression' ? 'expression' : null}) === 'phrase') return false;
    // a group of three or more words: only a known fixed expression or one the analysis marked as such
    if (t.split(/\s+/).length > 2 && v.kind !== 'expression' && !isFixed(t, o.lang)) return false;
    if (o.known.has(o.key(t))) return true;                      // already in the list: only linked to this lesson
    if (v.status === 'practised' || fresh >= RECORDING_MAX) return false;
    fresh++; return true;
  });
}
