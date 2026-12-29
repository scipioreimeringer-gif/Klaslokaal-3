// v215: the games for a language with fixed sentences (lib/wordex/langs.ts: English, Spanish and the next ones). Until now the
// built-in grammar and words were only there for Dutch and Portuguese, so for another language the games stayed empty. The same checked sentences
// fill them here: choosing, the right form, and a wrong sentence to correct. No AI, no database.
import {plainAnswer} from './answers.ts';
import type {GItem} from './grammar.ts';
import type {BankItem} from './wordbank/types.ts';
import {fixedExercise, specOf} from './wordex/fixed.ts';
import {FIXED_LANGS} from './wordex/langs.ts';
import {meaningIn} from './wordex/meanings.ts';
import {hash} from './wordex/plan.ts';
import {TOPICS} from './wordex/topics.ts';

const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'], cache = new Map<string, GItem[]>();
/** A capital at the start and after a full stop. */
const upper = (s: string) => s.replace(/(^|[.?!] )([¿¡"“]*)(\p{Ll})/gu, (_, x, a, b) => x + a + b.toUpperCase());
/** Here the other words make a sentence that is not wrong by itself ("however" for "so"), so there is nothing to correct. */
const MEANT = /-(connector|linking|connadv|condconn|condadv|timeword|question|frequency|negation|indefinite|can|obligation|deduction|pastmodal|phrasal|pastchoice|perfectpast|simplecont|meaningchange|collocation|wordform|reporting)$/;
/** Single sentences where the other word is only wrong together with the rest, or where another correction is just as good. */
const ALSO_FINE = new Set([7266, 7416, 7487, 7493, 7540, 7700, 9264, 9271, 9335, 9345, 9447, 9452, 9453, 9455, 9515, 9526, 9618]);
/** Grammar of the games; [] for a language without fixed sentences, or one that is not switched on. */
export function fixedGrammar(lang: string): GItem[] {
  const L = FIXED_LANGS[lang]; if (!L) return []; const had = cache.get(lang); if (had) return had;
  const on = new Set(L.approved), title = new Map(TOPICS.map(t => [t.code, t.title])), out: GItem[] = [];
  for (const b of L.rows) {
    if (!on.has(b.nr)) continue;
    const e = fixedExercise(b, L), rule = L.rules[b.topic]!, right = e.answers.map(a => a[0]), v = specOf(b, rule);
    const base = {lang, level: LEVELS.indexOf(b.level), topic: b.topic, label: title.get(b.topic) || '', prompt: e.sentence, answers: right, notes: e.notes, exact: true}, key = `gr:${lang}:fx:${b.nr}`;
    const others = [...new Set([...e.forms, ...(e.extra?.near || []).map(n => n.a[0])])].filter(f => !right.includes(f));
    if (e.form === 'choice' && !right.includes('–')) {
      out.push({...base, key, kind: 'choose', sub: 'Kies het goede woord.', options: e.options});
      // the same sentence with a wrong word: to be corrected; never one that only misses an accent
      const wrong = e.options.filter(o => !right.includes(o) && o !== '–' && plainAnswer(o) !== plainAnswer(right[0])), fill = (w: string) => upper(b.text.replace(/\{[^}]+\}/, () => w)).replace(/ (?='(re|s|m|ve|ll|d)\b)/g, '');
      if (wrong.length && !MEANT.test(b.topic) && !ALSO_FINE.has(b.nr)) out.push({...base, key: key + ':c', kind: 'correct', sub: 'Fouten verbeteren', prompt: fill(wrong[hash(String(b.nr)) % wrong.length]), answers: [...new Set([...right, ...b.also])].map(fill)});
    } else if (v && L.names[v.tense]?.length) out.push({...base, key, kind: 'fill', sub: e.instruction, ...(rule.hint === false ? {hint: `(${e.cue})`} : {verb: e.cue, tense: L.names[v.tense][0] + (v.tense.endsWith('pass') ? ' (passive)' : ''), person: lang === 'en' && v.subject === 'it' ? 'he / she / it' : v.subject}), wrong: others});
    else if (e.form === 'conjugate' || e.form === 'inflect') out.push({...base, key, kind: 'fill', sub: e.instruction, hint: `(${e.cue})`, wrong: others});
  }
  cache.set(lang, out); return out;
}
/** Words of the games, with the meaning in the language of the explanation. */
export function fixedWords(lang: string, into: string): BankItem[] {
  const L = FIXED_LANGS[lang]; if (!L) return []; const on = new Set(L.approved);
  return L.words.filter(w => on.has(w.nr)).map(w => ({id: `fx-${w.nr}`, lang, term: w.word, level: w.level as BankItem['level'], cat: 'life', meaning: '', taboo: [], en: into === 'nl' ? w.mean : meaningIn(lang, w.word, into) || meaningIn(lang, w.word, 'en') || w.mean}));
}
