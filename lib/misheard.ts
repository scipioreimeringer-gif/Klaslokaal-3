// v237 (owner, 30 December 2026): "kijk naar de grammaticale fouten die er worden gemaakt". What the recording heard wrong is no
// mistake of the learner. The analysis already marks most of it (kind "transcript"); these are the clear cases it missed: words
// that sound the same (a recording can't tell "vind" from "vindt"), a word split or joined, or another word that only looks
// like it ("peuk" for "boek"). Pure, no AI. In doubt it stays a mistake; what the teacher approved or corrected always counts.
import {diffSpan, isFunctionWord} from './exercise.ts';

/** Words that sound the same in normal speech. */
const SAME: Record<string, string[][]> = Object.fromEntries(Object.entries({
  nl: 'zei zij|hard hart|wij wei',
  pt: 'mas mais|mal mau|há à|traz trás|sessão seção cessão|cem sem|houve ouve|vêm vem|têm tem',
  en: "their there they're|its it's|to too two|your you're|whose who's|here hear|by buy bye|no know|right write|week weak|passed past|then than|of have 've|weather whether|where wear|new knew|our hour|for four|son sun|meet meat|see sea|one won",
  es: 'hay ahí ay|echo hecho|haber aver|valla vaya|votar botar',
  fr: "et est|ces ses c'est s'est|son sont|on ont|sa ça|peu peut peux|ou où|dans d'en|ma m'a|leur leurs|quel quelle quels quelles|se ce",
  de: 'das dass|seit seid|wieder wider|mehr meer|man mann|war wahr|ist isst|wen wenn|den denn',
}).map(([l, s]) => [l, s.split('|').map(g => g.split(' '))]));

/** How a word sounds, roughly, only where the spelling makes a difference that nobody hears. */
function sound(w: string, lang: string): string {
  const n = w.length;
  if (lang === 'nl') return w.replace(/ij/g, 'ei').replace(/ouw/g, 'ou').replace(/auw?/g, 'ou').replace(/dt$/, 't').replace(/d$/, 't').replace(/b$/, 'p').replace(/ch/g, 'g').replace(/c(?=[aou])/g, 'k');
  if (lang === 'de') return w.replace(/ß/g, 'ss').replace(/dt$/, 't').replace(/d$/, 't').replace(/b$/, 'p').replace(/ai/g, 'ei').replace(/äu/g, 'eu').replace(/ä/g, n > 3 ? 'ä' : 'e');
  if (lang === 'pt') return w.replace(/ss|ç|c(?=[eiéêí])/g, 's').replace(/^h/, '').replace(/z$/, 's').replace(/g(?=[eiéêí])/g, 'j');
  if (lang === 'es') return w.replace(/ch/g, '#').replace(/h/g, '').replace(/#/g, 'ch').replace(/v/g, 'b').replace(/ll/g, 'y').replace(/z|c(?=[eiéí])/g, 's').replace(/g(?=[eiéí])/g, 'j');
  // parle, parles, parlent; allé, aller, allée; amis, ami. Not petit – petite: that you hear. Short words (des, de) are left alone.
  if (lang === 'fr') return n < 4 ? w : /(?:er|ez|é|ée|és|ées)$/.test(w) ? w.replace(/(?:er|ez|é|ée|és|ées)$/, 'é') : /(?:ais|ait|aient)$/.test(w) ? w.replace(/(?:ais|ait|aient)$/, 'è') : /[^aeiouy](?:e|es|ent)$/.test(w) ? w.replace(/(?:e|es|ent)$/, 'e') : /[iu](?:e|es|s)$/.test(w) ? w.replace(/(?:e|es|s)$/, '') : w;
  return w;
}
const alike = (a: string, b: string, l: string) => a === b || sound(a, l) === sound(b, l) || (SAME[l] || []).some(g => g.includes(a) && g.includes(b));
const steps = (a: string, b: string) => { let row = Array.from({length: b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
const VOWELS = /[aeiouyáàâãäåéèêëíìîïóòôõöúùûüœæ]+/g, bones = (w: string) => w.replace(VOWELS, '*');
const HEARD = /verkeerd (?:verstaan|gehoord)|misheard|heard wrong|transcri(?:ption|ptie|ção|pción|pteur)|transkri|mal entendid[oa] (?:na|en la) grava|hörfehler|mal transcrit/i;

type M = {original: string; corrected: string; why?: string; status?: string; edited?: boolean};
/** Was this most likely heard wrong? grammar = the rule is known (topicOf), so another word is no reason. */
export function misheard(m: M, language: string, grammar = false): boolean {
  if (m.edited || m.status === 'approved') return false;
  if (/\[[^\]]+\]/.test(m.original) || HEARD.test(m.why || '')) return true;
  const l = String(language || '').slice(0, 2), d = diffSpan(m.original, m.corrected), a = d.from.split(' ').filter(Boolean), b = d.to.split(' ').filter(Boolean);
  if (!a.length || !b.length) return false;
  if (a.length !== b.length) return sound(a.join(''), l) === sound(b.join(''), l);                                    // vanaf / van af
  if (a.every((w, i) => alike(w, b[i], l))) return true;
  if (grammar || a.length !== 1) return false;
  // another word altogether, one consonant away at the start: not when only the end or the vowel differs (huis – huizen, zing – zong)
  const [x, y] = [a[0], b[0]]; if (Math.min(x.length, y.length) < 3 || Math.max(x.length, y.length) < 4 || isFunctionWord(x, l) || isFunctionWord(y, l) || /\d/.test(x + y)) return false;
  let same = 0; while (same < x.length && x[same] === y[same]) same++;
  return !same && bones(x).length === bones(y).length && steps(bones(x), bones(y)) === 1;
}
