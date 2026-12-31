// v258 (owner, 31 December 2026): "Vocês podem ___ ajudar agora? (us)" with a Portuguese explanation, for a learner who chose Dutch.
// Everything that helps (the word in brackets, what is asked, the explanation, translations) is shown in the language of "Uitleg in",
// also when the question was made in another language or the learner chooses another one halfway. Only what is shown changes, never
// what is right. No AI, no database: the rules, names and meanings were written by hand for the fixed sentences.
import {normAnswer} from './answers.ts';
import {tenseLabel, verbMeaning, type Conj, type Gloss} from './exercise.ts';
import {languageOf, wrongLanguage} from './tidyFill.ts';
import {bankFor, toExercise} from './wordex/bank.ts';
import {FIXED_LANGS} from './wordex/langs.ts';
import {meaningIn} from './wordex/meanings.ts';
import {topicOf} from './wordex/mistakes.ts';
import {topicTitle, type TopicCode} from './wordex/topics.ts';
import {BY_CODE, CURRICULUM} from './curriculum/registry.ts';
import {topicsNamed, topicsOfPoint} from './curriculum/practise.ts';

type Tr = (lang: string, key: string, ...a: string[]) => string;
const LANGS = ['nl', 'en', 'pt', 'es', 'fr', 'de'];
const tag = (l: string) => String(l || '').slice(0, 2);

/* small words, one meaning per row: nl | en | pt | es | fr | de; "/" = more forms, the first one is shown */
const SMALL = `ik|I|eu|yo|je/j'|ich
jij/je|you|você/tu|tú|tu|du
u|you|o senhor/a senhora/você|usted|vous|Sie
hij|he|ele|él|il|er
zij/ze (één persoon)|she|ela|ella|elle|sie
het|it|isso/ele/ela|ello|il/elle/ce|es
wij/we|we|nós/a gente|nosotros/nosotras|nous/on|wir
jullie|you|vocês|vosotros/vosotras/ustedes|vous|ihr
zij/ze (meer personen)|they|eles/elas|ellos/ellas|ils/elles|sie
mij/me|me|me/mim/comigo|me/mí/conmigo|me/m'/moi|mich/mir
jou/je|you|te/ti/contigo/você|te/ti/contigo|te/t'/toi|dich/dir
u|you|o/a/lhe/senhor/senhora|le/lo/la/usted|vous|Sie/Ihnen
hem|him|o/lhe/lo/no/ele|lo/le/él|le/l'/lui|ihn/ihm
haar|her|a/lhe/la/na/ela|la/le/ella|la/l'/lui/elle|sie/ihr
het|it|o/a/lo/la/isso|lo/la|le/la/l'|es
ons|us|nos/conosco/nós|nos/nosotros/nosotras|nous|uns
jullie|you|vocês/vos/os/as/lhes|os/vosotros/vosotras/les/los/las/ustedes|vous|euch
hen/hun/ze|them|os/as/lhes/los/las/eles/elas|los/las/les/ellos/ellas|les/leur/eux/elles|sie/ihnen
zich|himself/herself/themselves/oneself|se|se|se/s'|sich
mijn|my/mine|meu/minha/meus/minhas|mi/mis/mío/mía/míos/mías|mon/ma/mes|mein/meine/meinen/meinem/meiner/meines
jouw/je|your/yours|seu/sua/seus/suas/teu/tua/teus/tuas|tu/tus/tuyo/tuya|ton/ta/tes|dein/deine/deinen/deinem/deiner/deines
uw|your/yours|seu/sua/seus/suas|su/sus|votre/vos|Ihr/Ihre/Ihren/Ihrem/Ihrer/Ihres
zijn|his|seu/sua/seus/suas/dele|su/sus/suyo|son/sa/ses|sein/seine/seinen/seinem/seiner/seines
haar|her/hers|seu/sua/seus/suas/dela|su/sus/suya|son/sa/ses|ihr/ihre/ihren/ihrem/ihrer/ihres
ons/onze|our/ours|nosso/nossa/nossos/nossas|nuestro/nuestra/nuestros/nuestras|notre/nos|unser/unsere/unseren/unserem/unserer/unseres
jullie|your/yours|seu/sua/seus/suas/de vocês|vuestro/vuestra/vuestros/vuestras/su/sus|votre/vos|euer/eure/euren/eurem/eurer
hun|their/theirs|seu/sua/seus/suas/deles/delas|su/sus/suyo|leur/leurs|ihr/ihre/ihren/ihrem/ihrer/ihres
dit/deze|this/these|este/esta/estes/estas/isto/esse/essa/esses/essas|este/esta/estos/estas/esto|ce/cet/cette/ces/ceci|dieser/diese/dieses/diesen/diesem
dat/die|that/those|esse/essa/esses/essas/isso/aquele/aquela/aqueles/aquelas/aquilo|ese/esa/esos/esas/eso/aquel/aquella/aquellos/aquellas|ce/cet/cette/ces/cela/ça|jener/jene/jenes/das/der/die
iemand|someone/somebody/anyone|alguém|alguien|quelqu'un|jemand/jemanden/jemandem
niemand|nobody/no one|ninguém|nadie|personne|niemand/niemanden/niemandem
iets|something/anything|algo/alguma coisa|algo|quelque chose|etwas
niets|nothing|nada|nada|rien|nichts
alles|everything|tudo|todo|tout|alles
met|with|com|con|avec|mit
zonder|without|sem|sin|sans|ohne
voor|for|para/por/pra|para/por|pour|für
van|of/from|de/do/da/dos/das|de/del|de/du/des/d'|von/aus
naar|to|para/a/ao/à/pra|a/al|à/au/aux/en/chez|nach/zu/in
in|in|em/no/na/nos/nas/dentro de|en|dans/en/à/au|in/im/ins
op|on/at|em/no/na/nos/nas/sobre|en/sobre|sur/à|auf/an/am
door|by/through|por/pelo/pela/pelos/pelas|por|par|durch/von
over|about|sobre/de|sobre/de|sur/de|über
onder|under|embaixo de/sob/debaixo de|debajo de/bajo|sous|unter
tussen|between|entre|entre|entre|zwischen
tot|until|até|hasta|jusqu'à|bis
sinds|since|desde|desde|depuis|seit
na|after|depois de/após|después de|après|nach
en|and|e|y/e|et|und
of|or|ou|o/u|ou|oder
maar|but|mas/porém|pero|mais|aber/sondern
omdat|because|porque|porque|parce que|weil
als|if|se|si|si|wenn/falls
wanneer/als|when|quando|cuando|quand|wenn
toen|when|quando|cuando|quand|als
hoewel|although/though|embora|aunque|bien que|obwohl
dat|that|que|que|que|dass
wie|who|quem/que|quién/quiénes/que|qui|wer/wen/wem
wat|what|o que/que/o quê|qué|que/quoi/qu'est-ce que|was
waar|where|onde|dónde/donde|où|wo
hoe|how|como|cómo|comment|wie
waarom|why|por que/por quê|por qué|pourquoi|warum
al|already|já|ya|déjà|schon
nog|still|ainda|todavía/aún|encore|noch
veel|much/many/a lot|muito/muita/muitos/muitas|mucho/mucha/muchos/muchas|beaucoup|viel/viele
weinig|little/few|pouco/pouca/poucos/poucas|poco/poca/pocos/pocas|peu|wenig/wenige
erg/heel|very|muito|muy|très|sehr
niet|not|não|no|ne/pas|nicht
geen|no/not any|nenhum/nenhuma|ningún/ninguno/ninguna|aucun/aucune|kein/keine/keinen/keinem/keiner`.split('\n').map(r => r.split('|').map(c => c.split('/')));
const eq = (a: string) => normAnswer(a.replace(/\s*\([^)]*\)/g, ''));
const has = (col: string[], w: string) => col.some(x => eq(x) === eq(w));

/** The meaning of a word of the built-in lists; Dutch stands beside the fixed sentences themselves. */
const meaningOf = (lang: string, w: string, ex: string): string => meaningIn(tag(lang), w, tag(ex)) || verbMeaning(lang, w, ex) || (tag(ex) === 'nl' && FIXED_LANGS[tag(lang)]?.words.find(x => eq(x.word) === eq(w) || !!x.term && eq(x.term) === eq(w))?.mean) || '';
/** The meanings that may stand in one cue: "to see / to watch". */
const parts = (c: string) => c.split(/\s*[;,/]\s*/).map(x => eq(x).replace(/^(?:to|the|an?|de|het|een) (?=\S)/, '')).filter(Boolean);
/** The word in brackets, in the chosen language; '' = it is good as it is (the base form of the word that is asked, or not known here). */
export function cueIn(cue: string, answers: string[], lang: string, ex: string, verb = ''): string {
  const from = LANGS.indexOf(tag(lang)), to = LANGS.indexOf(tag(ex)); if (from < 0 || to < 0 || from === to || !cue.trim()) return '';
  const rows = SMALL.filter(r => answers.some(a => has(r[from], a)));
  if (rows.some(r => has(r[from], cue) || has(r[to], cue))) return '';
  const hit = rows.find(r => r.some((c, i) => i !== from && i !== to && parts(cue).some(p => has(c, p)))); if (hit) return hit[to].find(w => !answers.some(a => eq(a) === eq(w))) || '';   // Spanish "nos" would be the Portuguese answer
  if (rows.length) return '';
  const c = parts(cue);
  for (const w of [verb, ...answers].filter(Boolean)) {
    if (eq(w) === eq(cue)) return '';
    const mean = (l: string) => meaningOf(lang, w, l), own = mean(ex); if (!own || eq(own) === eq(w)) continue;
    if (parts(own).some(p => c.includes(p))) return '';
    if (LANGS.some(l => l !== tag(ex) && l !== tag(lang) && parts(mean(l)).some(p => c.includes(p)))) return own;
  }
  return '';
}

/** Which topic of the exercises a question is about: its point of the learning line, its name, or the mistake behind it. */
function topicFor(q: {ref?: string; label?: string; prompt?: string; answers?: string[]}, lang: string): TopicCode | null {
  const key = /^gr:tp:(.+)$/.exec(q.ref || '')?.[1] || '', title = q.label || '', point = topicsOfPoint(key); if (point.length) return point[0];
  const named = title ? topicsNamed(title, tag(lang)) : []; if (named.length) return named[0];
  const right = q.answers?.[0] || '', whole = /_{2,}/.test(q.prompt || '') ? q.prompt!.replace(/\s*\([^)]*\)/g, '').replace(/_{2,}/, right) : right;
  return key || title ? topicOf({original: (q.prompt || '').replace(/\s*\([^)]*\)/g, '').replace(/_{2,}/, ''), corrected: whole, category: title, category_key: key}, tag(lang)) : null;
}
const rules = new Map<string, {k: string; a: string[]; words: string[]}[]>();
/** The rules of a topic as they are explained with the fixed sentences, each with an example and the answers it explains. */
function rulesOf(topic: string) {
  if (!rules.has(topic)) { const m = new Map<string, {k: string; a: string[]; words: string[]}>();
    for (const e of bankFor(topic, 'C1').map(toExercise)) { const n = e.notes[0]; if (!n) continue; const r = m.get(n.k) || {k: n.k, a: n.a || [], words: []}; r.words.push(...e.answers.map(a => eq(a.join(' ')))); m.set(n.k, r); }
    rules.set(topic, [...m.values()]); }
  return rules.get(topic)!;
}
/** The rule in the chosen language, without the parts about one word or sentence ("{0} wordt hier {1}"). A rule that has only such parts is
 *  shown with its own example. A topic with more rules: only when the answer tells which one is meant. '' = no rule to show. */
export function ruleIn(topic: string | null, ex: string, tr: Tr, answers: string[] = []): string {
  const all = topic ? rulesOf(topic) : [], fit = all.length > 1 ? all.filter(r => answers.some(a => r.words.includes(eq(a)))) : all; if (fit.length !== 1) return '';
  const {k, a} = fit[0], s = tr(ex, k), enough = (x: string) => x.replace(/\{\d\}|[^\p{L}]/gu, '').length >= 14; if (ex !== 'nl' && s === k) return '';
  const left = s.split(/(?<=[.!?])\s+/).filter(x => !/\{\d\}/.test(x)).join(' ');
  return enough(left) ? left : enough(s) && a.length ? tr(ex, 'Voorbeeld:') + ' ' + tr(ex, k, ...a) : '';
}
/** An explanation from a lesson report (written in the language of the lesson): the same rule in the chosen language, or '' when there is none. */
export function whyIn(why: string, lang: string, ex: string, tr: Tr, topic: string | null = null, answers: string[] = []): string {
  if (!why.trim() || !wrongLanguage(why, ex) && (tag(ex) === tag(lang) || languageOf(why) !== tag(lang))) return why;
  return ruleIn(topic, ex, tr, answers);
}
/** The name of the topic in the chosen language. */
export function labelIn(label: string, lang: string, ex: string, tr: Tr): string {
  const t = CURRICULUM.find(x => x.subject === tag(lang) && Object.values(x.titles).some(y => y === label)) || BY_CODE.get(label), own = t?.titles[tag(ex) as 'nl'];
  return own || tr(ex, label);
}

type Q = {kind: string; source?: string; ref?: string; label: string; prompt: string; hint?: string; explain: string; answers: string[]; options?: string[]; conj?: Conj; gloss?: Gloss[]; otr?: Record<string, string>; bank?: string; /** the language the help was made in */ exl?: string};
/** A question of the day with all its help in the chosen language. */
export function inChosen<T extends Q>(q: T, lang: string, ex: string, tr: Tr): T {
  const out = {...q}, topic = () => topicFor(q, lang), moved = !!q.exl && tag(q.exl) !== tag(ex);
  out.label = q.source === 'grammar' || q.source === 'mistake' ? labelIn(q.label, lang, ex, tr) : q.label;
  if (q.source === 'mistake' && !q.bank) {   // "right sentence — why" from the lesson report
    const at = q.explain.indexOf(' — '); if (at > 0) { const why = whyIn(q.explain.slice(at + 3), lang, ex, tr, topic()); out.explain = q.explain.slice(0, at) + (why ? ' — ' + why : ''); }
    return out;
  }
  if (!q.bank) return out;
  if (q.kind === 'fill') { const c = /\s*\(([^()]+)\)\s*$/.exec(q.prompt), own = c && cueIn(c[1], q.answers, lang, ex, q.conj?.verb); if (c && own) out.prompt = q.prompt.slice(0, c.index) + ` (${own})`; }
  // the example after the arrow is a sentence in the language being learned and stays
  const cut = q.explain.lastIndexOf('→ '), text = (cut < 0 ? q.explain : q.explain.slice(0, cut)).trim(), example = cut < 0 ? '' : q.explain.slice(cut);
  if (text && (moved || wrongLanguage(text, ex))) out.explain = [ruleIn(topic(), ex, tr, q.answers), example].filter(Boolean).join(' ');
  if (q.conj) { const v = meaningOf(lang, q.conj.verb, ex); if (v || moved) out.conj = {...q.conj, meaning: v || undefined, tense: tenseIn(q.conj.tense, moved, ex, tr)}; }
  if (q.hint && (moved || wrongLanguage(q.hint, ex))) {
    const article = /arti[ckgq]|art[íi]c|lidwoord/i.test(q.hint), some = /indefini|indéfini|unbestimmt|onbepaald/i.test(q.hint), t = topic();
    const say = article && (some || /defini|défini|bestimmt|bepaald/i.test(q.hint)) ? tr(ex, some ? 'onbepaald lidwoord' : 'bepaald lidwoord') : out.conj?.tense ? '' /* stands above the sentence already */ : t ? tr(ex, topicTitle(t)) : '';
    if (say) out.hint = say; else if (out.conj?.tense || wrongLanguage(q.hint, ex)) delete out.hint;
  }
  if (moved && q.gloss) { const g = q.gloss.map(x => ({...x, tr: meaningOf(lang, x.term, ex)})).filter(x => x.tr); if (g.length) out.gloss = g; else delete out.gloss; }
  if (moved && q.otr) { const all = Object.keys(q.otr).map(o => [o, smallIn(o, lang, ex) || meaningOf(lang, o, ex)]); if (all.every(x => x[1])) out.otr = Object.fromEntries(all); else delete out.otr; }
  return out;
}
const smallIn = (w: string, lang: string, ex: string) => { const r = SMALL.filter(x => has(x[LANGS.indexOf(tag(lang))] || [], w)); return r.length === 1 ? r[0][LANGS.indexOf(tag(ex))]?.[0] || '' : ''; };
/** A name of a tense that was written in another language: only a name we know can be translated. */
const tenseIn = (t: string, moved: boolean, ex: string, tr: Tr) => (!moved || LANGS.some(l => tenseLabel(t, l, tr) !== t) ? t : '');
