// v95: what a learner sees as the "meaning" of an own word in games and daily practice.
// A0/A1: the translation in the learner's explanation language (a definition in the new language is harder than the word).
// From A2: a short, simple meaning in the language being learned, with the translation as optional help.
// Translations/meanings are made once per word by AI (/api/vocab/gloss) and stored in vocab_items.gloss.
export type Gloss = {def?: string} & Record<string, string | undefined>;

export const isBeginner = (level?: string | null) => /^A[01]/i.test(String(level || 'A1'));
/** Translation language: the explanation language, unless that is the language being learned (then English). */
export const trLang = (ex: string, subject: string) => (ex && ex !== subject ? ex : 'en');

export function shownMeaning(w: {translation: string; gloss?: Gloss | null}, level: string | null | undefined, tl: string): {meaning: string; help: string} {
  const g = w.gloss || {}, tr = (g['tr_' + tl] || '').trim(), old = (w.translation || '').trim(), def = (g.def || '').trim();
  if (isBeginner(level)) return {meaning: tr || old, help: ''};
  if (def) return {meaning: def, help: tr && tr !== def ? tr : ''};
  return {meaning: tr || old, help: ''};
}

/** Does this word still miss what its level needs? (the server fills at most a batch per request) */
export function needsGloss(g: Gloss | null | undefined, level: string | null | undefined, tl: string) {
  const x = g || {};
  return !x['tr_' + tl] || (!isBeginner(level) && !x.def);
}

/** v95: a "translation" that is just the word itself (without article) is only used when there is no other one. */
const bare = (x: string) => x.toLowerCase().replace(/^(de|het|een|o|a|os|as|um|uma|the|to)\s+/, '').replace(/[^\p{L}\p{N} ]/gu, '').trim();
export const echo = (tr: string | null | undefined, term: string) => !!tr && bare(tr) === bare(term);
/** v245: what is stored for one word after the AI answered. A word that is the same in both languages ("hotel") is a good translation, and
 *  without a usable meaning the translation takes its place (that is what the learner saw anyway). So no word is asked twice. */
export function glossItem(w: {id: string; term: string; translation: string | null; gloss?: Gloss | null}, a: {tr?: string | null; def?: string | null}, o: {tl: string; beginner: boolean; english: boolean; keep: boolean}) {
  const all = [a.tr, w.gloss?.['tr_' + o.tl], w.translation].map(x => String(x || '').trim()).filter(Boolean), tr = (all.find(x => !echo(x, w.term)) || all[0] || '').slice(0, 120);
  return {id: w.id, lang: o.tl, tr, def: o.beginner || o.keep ? '' : ((o.english ? '' : String(a.def || '').trim()) || tr).slice(0, 160)};
}
