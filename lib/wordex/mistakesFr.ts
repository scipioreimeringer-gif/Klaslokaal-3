// v217: the topic of the French exercises that practises a mistake from the lesson. The name of the mistake can be Dutch, English
// or French, and wide ("Verleden tijd") or exact ("Passé composé met être"), so the words that changed decide first, then the name.
// null = no rule we are sure of: better no exercise than the wrong one. Pure, no AI.
import {normAnswer} from '../answers.ts';
import {NOT_GRAMMAR} from '../grammarFocus.ts';
import {bareVerb, ppFr, simple} from './frverb.ts';
import type {TopicCode} from './topics.ts';

/** j'habite → j' + habite; quelqu'un and aujourd'hui stay one word. A hyphen in a question is a space: parlez-vous → parlez vous. */
export const cutFr = (s: string) => normAnswer(s).replace(/(?<![\p{L}])((?:qu|[cdjlmnst]|jusqu|lorsqu|puisqu)')(?=\p{L})/gu, '$1 ').replace(/-(t-)?(?=(je|tu|il|elle|on|nous|vous|ils|elles|moi|toi|le|la|les|lui|leur|y|en)( |$|-))/g, ' ').split(' ').filter(Boolean);
const forms = (inf: string) => simple(inf, 'pres'), any = (l: string[]) => new RegExp(`^(${l.join('|')})$`);
const ETRE = any(forms('être')), AVOIR = any(forms('avoir')), MODAL = any(['vouloir', 'pouvoir', 'devoir', 'savoir'].flatMap(forms)), GO = any(forms('aller'));
const ODD = any(['aller', 'faire', 'venir', 'prendre', 'boire', 'lire', 'dormir', 'dire', 'ouvrir', 'finir', 'mettre', 'voir', 'croire', 'écrire', 'vivre', 'partir', 'sortir', 'tenir', 'connaître', 'recevoir', 'comprendre', 'revenir', 'choisir', 'réussir', 'remplir', 'attendre', 'entendre', 'vendre', 'répondre', 'perdre', 'conduire'].flatMap(forms));
const WITH_ETRE = any(['aller', 'venir', 'revenir', 'devenir', 'partir', 'arriver', 'entrer', 'rentrer', 'sortir', 'naître', 'mourir', 'rester', 'tomber', 'monter', 'descendre', 'retourner'].flatMap(v => { const p = ppFr(bareVerb(v)[0]); return [p, p + 'e', p + 's', p + 'es']; }));
const PP = /(é|i|u|û|is|it|ert|mort|aint)(e|s|es)?$/, SMALL = /^(pas|jamais|rien|plus|déjà|encore|bien|mal|tout|trop|beaucoup|toujours|vraiment|souvent|aussi)$/, SE = /^(me|te|se|m'|t'|s'|nous|vous)$/;
const COND = /[^aeiouy]?r(ais|ait|ions|iez|aient)$/, IMPF = /(ais|ait|ions|iez|aient)$/, FUT = /r(ai|as|a|ons|ez|ont)$/, SUBJ = /^(sois|soit|soyons|soyez|soient|aie|aies|ait|ayons|ayez|aient|aille|ailles|aillent|fasse|fasses|fassent|fassions|fassiez|puisse|puisses|puissent|puissions|puissiez|sache|saches|sachent|vienne|viennes|viennent|prenne|prennes|dise|dises|finisse|finisses|parte|partes|mette|mettes)$/;
/** The helping verb with its participle: "j'ai déjà mangé" → [ai, mangé]; null when there is none. */
function compound(l: string[]): {aux: string; pp: string; self: boolean} | null {
  for (let i = 0; i < l.length; i++) if (ETRE.test(l[i]) || AVOIR.test(l[i])) { let j = i + 1; while (SMALL.test(l[j] || '') || /^(je|tu|il|elle|on|nous|vous|ils|elles)$/.test(l[j] || '')) j++;
    const self = SE.test(l[i - 1] || '') && !(/^(nous|vous)$/.test(l[i - 1]) && !/^(nous|vous)$/.test(l[i - 2] || '')); if (l[j] && PP.test(l[j]) && (AVOIR.test(l[i]) || WITH_ETRE.test(l[j]) || self)) return {aux: l[i], pp: l[j], self}; }
  return null;
}
const TIME = /^(ans?|années?|mois|semaines?|jours?|heures?|minutes?|longtemps|matin|hier|\d{4}|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|toujours|enfance)$/;
const SUBJ_CONJ = / (bien que?|pour que?|avant que?|jusqu' à ce que?|sans que?|à condition que?|quoi que?|pourvu que?|à moins que?|de peur que?|bien qu'|pour qu'|avant qu'|jusqu' à ce qu'|sans qu'|à condition qu'|pourvu qu'|à moins qu') /;
type Mistake = {original: string; corrected: string; category: string; category_key: string};
export function topicOfFr(e: Mistake): TopicCode | null {
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  const c = String(e.category || '').toLowerCase().replace(/’/g, "'"), a = cutFr(e.original), b = cutFr(e.corrected); let i = 0, j = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const was = a.slice(i, a.length - j), to = b.slice(i, b.length - j), all = [...was, ...to], A = ` ${a.join(' ')} `, B = ` ${b.join(' ')} `, next = b[b.length - j] || '', ask = /\?\s*$/.test(e.corrected);
  if (!all.length) return null;
  const only = (re: RegExp) => all.every(x => re.test(x)), has = (re: RegExp) => to.some(x => re.test(x)), had = (re: RegExp) => was.some(x => re.test(x)), same = [...a].sort().join(' ') === [...b].sort().join(' ');
  const pc = compound(b), pcWas = compound(a), prep = /prépos|prepos|voorzetsel/.test(c), pronoun = /pronom|pronoun|voornaamwoord|voorwerp|object|complément/.test(c), si = / (si|s') /.test(B) && !ask && !/indirect/.test(c);

  // ---- names that mean one rule, whatever the words are
  if (/futur antérieur|future perfect/.test(c)) return 'fr-futureperf'; if (/passé simple/.test(c)) return 'fr-literary'; if (/causati|faire faire|laten doen/.test(c)) return 'fr-causative'; if (/passé récent|venir de/.test(c)) return 'fr-nearfuture';
  if (/discours indirect|indirecte rede|reported|indirecte vra|interrogation indirecte/.test(c)) return 'fr-reported'; if (/voix passive|\bpassi(f|ve)\b|lijdende/.test(c)) return 'fr-passive'; if (/gérondif|gerund/.test(c)) return 'fr-gerund'; if (/participe présent|tegenwoordig deelwoord|present participle/.test(c)) return 'fr-participle';
  if (/impérati|imperati|gebiedende/.test(c)) return 'fr-imperative'; if (/subjonctif passé/.test(c)) return 'fr-subjpast'; if (/woordvorming|word formation|formation des mots/.test(c)) return 'fr-wordform'; if (/beleefd|politesse|polite/.test(c)) return 'fr-polite';

  // ---- the words that changed
  if (/ (à|de) les? /.test(A) && has(/^(au|aux|du|des)$/) || / (à la|au|aux) /.test(B) && only(/^(à|au|aux|la|le|les|l'|dans)$/) && all.some(x => /^(au|aux)$/.test(x))) return / (en|au|aux) (canada|japon|brésil|portugal|maroc|mexique|danemark|luxembourg|pays-bas|états-unis|sénégal) /.test(B) && !/ (à|de) les? /.test(A) ? 'fr-preposition' : 'fr-contraction';
  if (/ chez /.test(B) && has(/^chez$/)) return 'fr-contraction';
  if (/ pas (un|une|des|du|de la|de l') /.test(A) && / pas (de|d') /.test(B)) return 'fr-negation';
  if (/ (beaucoup|assez|trop|peu|kilo|litre|bouteille|verre) (des|du|de la|de l'|les|un) /.test(A) && / (beaucoup|assez|trop|peu|kilo|litre|bouteille|verre) (de|d') /.test(B)) return 'fr-partitive';
  if (/ (beaucoup|assez|trop|peu) (de|d') /.test(B) && !/ (beaucoup|assez|trop|peu) (de|d') /.test(A)) return 'fr-partitive';
  if (all.length < 5 && all.some(x => /^(mien|tien|sien|mienne|tienne|sienne|nôtre|vôtre|nôtres|vôtres|miens|tiens|siens|celui|celle|ceux|celles)$/.test(x))) return 'fr-celui';
  if (only(/^(mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos)$/)) return 'fr-possessive';
  if (only(/^(mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?|à|elle|lui)$/) && has(/^(mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?)$/) && !pronoun || /possessi|bezittelijk/.test(c) && !to.some(x => /^(lui|le|la|les)$/.test(x))) return 'fr-possessive';
  if (only(/^(ce|cet|cette|ces)$/)) return 'fr-demonstrative'; if (only(/^(tout|toute|tous|toutes|chaque|chacun|chacune|quelques?|quelqu'un|certains?|plusieurs)$/)) return 'fr-indefinite';
  if (only(/^(bon|bien|bonne|mauvais|mauvaise|mal|vite|rapide)$/) && has(/^(bien|mal|vite|bon)$/)) return 'fr-adverb'; if (was.length < 4 && has(/^\p{L}+ment$/u) && !has(/^(comment|moment|appartement|gouvernement)$/)) return 'fr-adverb';
  if (only(/^(le|la|les)$/) && /^(plus|moins)$/.test(next)) return 'fr-comparison';
  if (/ plus (bon|bien|mauvais)\w* /.test(A) || has(/^(meilleure?s?|mieux)$/) || / (plus|moins|aussi) \S+ (que|qu') /.test(B) && all.some(x => /^(plus|moins|aussi|que|qu'|comme|de|si|autant)$/.test(x)) || / (le|la|les) (plus|moins) /.test(B) && !/ (le|la|les) (plus|moins) /.test(A)) return 'fr-comparison';
  if (all.some(x => /^(depuis|pendant|il|y|a|dans|en|pour|sur|il y a|avant|passé|passés|sinds|durant)$/.test(x)) && only(/^(depuis|pendant|il|y|a|dans|en|pour|par|avant|après|passés?|durant|de)$/) && b.slice(i).some(x => TIME.test(x)) && has(/^(depuis|pendant|y|dans)$/)) return 'fr-forsince';
  if (/ (depuis) /.test(B) && pcWas && !pc && /temps|tense|tijd|présent|depuis|vervoeg|conjug/.test(c)) return 'fr-forsince';
  if (has(/^dont$/)) return 'fr-dont'; if (all.some(x => /^(lequel|laquelle|lesquels|lesquelles)$/.test(x))) return 'fr-dont'; if (all.some(x => /^(auquel|auxquels|auxquelles|duquel|desquels|desquelles)$/.test(x))) return 'fr-lequel';
  if (/ ce (qui|que|qu'|dont) /.test(B) && !/ ce (qui|que|qu'|dont) /.test(A)) return /(demand|sais|savoir|dire|dis|dit)/.test(B) ? 'fr-reported' : 'fr-cequi'; if (only(/^(qui|que|qu')$/) && b[i - 1] === 'ce') return 'fr-cequi'; if (only(/^(qui|que|qu'|où|quoi)$/) && !ask) return 'fr-relative';
  if (all.some(x => /^(jamais|rien|personne|aucune?|guère)$/.test(x)) || same && /^.* (jamais|rien|personne|plus) /.test(B) && / (ne|n') /.test(B)) return 'fr-morenegation';
  if (/ (ne|n') .*plus /.test(B) && all.some(x => /^plus$/.test(x))) return 'fr-morenegation'; if (all.some(x => /^(pas|non)$/.test(x)) && !si) return / (jamais|rien|personne|plus) /.test(B) && had(/^pas$/) ? 'fr-morenegation' : 'fr-negation'; if (/négat|negat|ontkenn/.test(c)) return / (jamais|rien|personne|plus|aucune?) /.test(B) ? 'fr-morenegation' : 'fr-negation';
  if (/ (c'|ce) (est|sont|était|étaient) /.test(B) && all.some(x => /^(c'|ce|il|elle|ils)$/.test(x)) && !same || / il y (a|avait|aura) /.test(B) && !/ il y (a|avait|aura) /.test(A)) return 'fr-cest';
  if (/ (bien que|bien qu'|malgré|pourtant|même si|pour que|pour qu'|au lieu) /.test(B) && all.some(x => /^(bien|malgré|pourtant|même|que|mais|au)$/.test(x)) && !has(SUBJ)) return 'fr-concession'; if (all.some(x => /^(toutefois|néanmoins|conséquent|revanche|effet|cependant)$/.test(x))) return 'fr-linking';
  if (/ (parce que|parce qu'|à cause d[eu']|grâce à|donc|pendant que|avant d[e']|après avoir) /.test(B) && all.some(x => /^(parce|car|cause|grâce|donc|pendant|avant|après|de|que|pour)$/.test(x)) && !prep) return 'fr-connector'; if (/ (à cause|grâce) /.test(B) && has(/^(cause|grâce)$/)) return 'fr-connector';

  // ---- pronouns
  if (/réfléchi|pronomina|wederkerend|reflexi|réflexi/.test(c)) return 'fr-reflexive';
  if (!was.length && to.length === 1 && / (je (me|m')|tu (te|t')|(il|elle|on|ils|elles) (se|s')) /.test(` ${b.slice(Math.max(0, i - 1), i + 1).join(' ')} `)) return 'fr-reflexive';
  const PRO = /^(me|te|se|le|la|les|l'|lui|leur|y|en|nous|vous|m'|t'|moi|toi|eux)$/;
  if (pronoun || only(/^(le|la|les|l'|lui|leur|eux|moi|toi)$/) && all.some(x => /^(lui|leur|eux|moi|toi)$/.test(x)) || same && all.length > 1 && was.some(x => PRO.test(x)) && was[0] !== to[0] && !ask) {
    if (/relati|betrekkelijk/.test(c)) return 'fr-relative'; if (/démonstra|aanwijzend|demonstra/.test(c)) return 'fr-demonstrative'; if (/indéfini|onbepaald|indefinite/.test(c)) return 'fr-indefinite';
    if (/ (me|te|nous|vous|m'|t'|le|la|les|l'|lui|leur) (le|la|les|l'|lui|leur|en|y) /.test(B) && all.filter(x => PRO.test(x)).length > 1 && /(le|la|les|l') (lui|leur)|(me|te|nous|vous) (le|la|les|l')|(lui|leur|m'|t'|les) (en|y)/.test(B) && !has(/^(ai|as|a|avons|avez|ont)$/)) return 'fr-twopronouns';
    if (has(/^(y|en)$/)) return 'fr-yen'; if (to.concat(was).some(x => PRO.test(x))) return 'fr-object';
  }
  if (has(/^y$/) || has(/^en$/) && !prep && /^(ai|as|a|avons|avez|ont|veux|voudrais|prends|achète|mange|bois|parle|parles|besoin)$/.test(next || to[to.indexOf('en') + 1] || '')) return 'fr-yen';
  if (/relati|betrekkelijk/.test(c)) return 'fr-relative';

  // ---- verbs
  if (si && [...all].some(x => IMPF.test(x) || FUT.test(x) || COND.test(x) || AVOIR.test(x) || ETRE.test(x))) return / (avais|avait|avions|aviez|avaient|étais|était|étions|étiez|étaient) (pas |su |\S+(é|u|i|is|it)(e|s|es)? )/.test(B) && / (aurais|aurait|aurions|auriez|auraient|serais|serait|serions|seriez|seraient) /.test(B) ? 'fr-thirdcond' : 'fr-ifclause';
  if (/subjon|subjunct|conjuncti|aanvoegend/.test(c) || to.length < 4 && has(SUBJ) && !has(/^(aient|ait)$/) && / (que|qu') /.test(B)) { if (/indicati|aantonend/.test(c) || !/subjonctif après|na /.test(c) && had(SUBJ) && !has(SUBJ)) return 'fr-subjchoice'; if (pcWas && has(/^(aies?|ait|ayons|ayez|aient|sois|soit|soyons|soyez|soient)$/)) return 'fr-subjpast'; return SUBJ_CONJ.test(B) ? 'fr-subjconj' : 'fr-subjunctive'; }
  if (/plus-que-parfait|plusquam|past perfect|voltooid verleden/.test(c) && !/onvoltooid verleden/.test(c)) return 'fr-pluperfect';
  const accord = /accord|overeenkom|congruentie|agreement/.test(c), noun = /^(jeux|animaux|journaux)$/;
  if (pc && was.length === 1 && to.length === 1 && to[0] === pc.pp && was[0] !== to[0] && [was[0], to[0]].some((x, k, l) => /^(e|s|es)$/.test(x.startsWith(l[1 - k]) ? x.slice(l[1 - k].length) : ''))) return AVOIR.test(pc.aux) || accord && !WITH_ETRE.test(pc.pp) && !pc.self ? 'fr-partagreement' : 'fr-perfectetre';
  if (pc && pcWas && ETRE.test(pc.aux) && AVOIR.test(pcWas.aux)) return pc.self ? 'fr-reflexive' : 'fr-perfectetre'; if (pc && pc.self && !pcWas) return 'fr-reflexive';
  if (!pc && pcWas && has(IMPF) || pc && !pcWas && had(IMPF) && !had(/^(mais|jamais|fait|lait)$/)) return 'fr-pastchoice'; if (/passé composé.*imparfait|imparfait.*passé composé/.test(c)) return 'fr-pastchoice';
  if (pc && all.some(x => x === pc.pp || x === pc.aux)) return ETRE.test(pc.aux) ? pc.self ? 'fr-reflexive' : 'fr-perfectetre' : 'fr-perfect';
  if (/passé composé|voltooid|participe passé|past participle/.test(c)) return pc && ETRE.test(pc.aux) ? 'fr-perfectetre' : 'fr-perfect';
  if (/conditionnel|conditional|voorwaardelijk/.test(c)) return has(/^(voudrais|voudrions|voudrait|aimerais|pourriez|pourrais|auriez)$/) ? 'fr-polite' : 'fr-conditional';
  const inf = (x: string) => /(er|ir|re|oir)$/.test(x), near = b.some((x, k) => GO.test(x) && inf(b[k + 1] || ''));
  if (/futur|toekom/.test(c)) return near ? 'fr-nearfuture' : 'fr-future'; if (/imparfait|imperfect|onvoltooid verleden/.test(c)) return 'fr-imperfect';
  if (e.category_key === 'past_tense' || /verleden|passé|\bpast\b/.test(c)) return has(IMPF) ? 'fr-imperfect' : pc ? ETRE.test(pc.aux) ? 'fr-perfectetre' : 'fr-perfect' : null;
  const only1 = to.length > 0 && to.length < 5, verbName = /présent|tegenwoordig|present|vervoeg|conjug|persoonsvorm|verb|werkwoord|tijd|temps|tense|accord|congruentie|agreement/.test(c), adj = /adjecti|bijvoeglijk/.test(c);
  if (/modal|modaux|modale/.test(c)) return 'fr-modal';
  if ((has(AVOIR) && had(ETRE) || has(ETRE) && had(AVOIR)) && !pc || /être (en|et|of|ou|and|versus|vs\.?|\/) avoir|avoir (en|et|of|ou|and|versus|vs\.?|\/) être/.test(c)) return 'fr-etreavoir';
  // a question: the word, or how it is made
  if (/question|vraag|vragen|interrog/.test(c) || ask && (has(/^(est|qu'est-ce|est-ce)$/) || has(/^(quel|quelle|quels|quelles|où|quand|comment|combien|pourquoi)$/) || same)) return only(/^(quel|quelle|quels|quelles|où|quand|comment|combien|pourquoi|qui|que|quoi|de|d'|quoi)$/) || /vraagwoord|mot interrogatif|question word/.test(c) ? 'fr-question' : 'fr-ask';
  if (/inversi/.test(c)) return ask ? 'fr-ask' : 'fr-inversion';
  if (!adj && (verbName || !/lidwoord|article|genre|geslacht|gender|plur|meervoud/.test(c)) && only1 && !noun.test(to[0]) && !prep) {
    if (was.length && has(COND) && !si) return has(/^(voudrais|voudrions|aimerais|pourriez|pourrais)$/) ? 'fr-polite' : 'fr-conditional'; if (near && all.length < 5 && (all.some(x => GO.test(x)) || to.some(inf)) && !had(/^(vas|va|allons|allez|vont)$/)) return 'fr-nearfuture';
    if (to.some(inf) && b.some(x => MODAL.test(x))) return 'fr-modal'; if (to.some(x => MODAL.test(x))) return 'fr-modal'; if (to.some(x => ETRE.test(x) || AVOIR.test(x) && x !== 'as')) return 'fr-etreavoir'; if (verbName && to.some(x => ODD.test(x))) return 'fr-irregular';
    if (verbName && to.some(x => SE.test(x)) && !was.some(x => SE.test(x))) return 'fr-reflexive'; if (verbName && to.some(x => /(e|es|ons|ez|ent)$/.test(x) && !/^(de|le|les|des)$/.test(x))) return 'fr-present';
  }
  // ---- prepositions, articles, nouns, adjectives
  if (/contract|samentrek|samengetrok/.test(c)) return 'fr-contraction'; if (/partiti|delend|deelbaar/.test(c)) return 'fr-partitive'; if (/adverbe|adverb|bijwoord/.test(c)) return 'fr-adverb'; if (/compara|vergelijk|superlat|trappen/.test(c)) return 'fr-comparison';
  if (prep || all.some(x => /^(à|de|d'|en|dans|sur|avec|pour|chez)$/.test(x)) && only(/^(à|de|d'|en|dans|sur|avec|pour|au|aux|du|des|par|sous|chez|la|le|les|l')$/) && !/lidwoord|article/.test(c)) {
    const before = b.slice(0, i + 1).reverse().find(x => /(er|ir|ez|é|e|es|ent|ons|u|t|d|s|ds)$/.test(x) && x.length > 2) || '';
    if (inf(next) && !/^(mer|hier|hiver|noir|soir)$/.test(next) && !has(/^(dans|sur)$/)) return 'fr-verbprep'; if (/vast|verbe|regime|régime/.test(c)) return 'fr-verbprep'; if (only(/^(de|d'|du|des|à|au|aux|avec|pour|sur|la|l'|les)$/) && /^(besoin|envie|peur|intéresse|intéressé|pense|penses|parle|parlons|parlé|joue|téléphone|téléphoné|souviens|occupe|dépend|participe|participé|ressemble|répond|répondu|demande|demandé|aide|attends|attend|cherche|écoute|regarde)$/.test(before)) return 'fr-verbprep';
    if (only(/^(de|d'|du|des|la|l'|le|les)$/)) return 'fr-partitive'; return 'fr-preposition';
  }
  if (adj || / (petite?s?|grande?s?|belle?s?|beaux?|vieux|vieille?s?|bonne?s?|blanche?s?|nouvelle?s?|nouveau) /.test(` ${to.join(' ')} `) && !verbName) return 'fr-adjective';
  if (/plur|meervoud|getal/.test(c)) return 'fr-plural';
  if (only(/^(du|de|d'|des|la|le|les|l'|un|une)$/)) return all.some(x => /^(du|de|d')$/.test(x)) || /(mange|mangeons|bois|boit|achète|veux|voudrais|prends|prend|faut)$/.test(b[i - 1] || '') && was.some(x => /^(le|la|les|l')$/.test(x)) && was.length + to.length > 0 && has(/^(des|du|de)$/) ? 'fr-partitive' : 'fr-article';
  if (/lidwoord|article|genre|geslacht|gender/.test(c)) return has(/^(du|de|d')$/) ? 'fr-partitive' : /^(\p{L}+)$/u.test(to[0] || '') && !all.some(x => /^(le|la|les|un|une|des|l')$/.test(x)) ? 'fr-adjective' : 'fr-article';
  if (accord && to.length === 1 && was.length === 1) return 'fr-adjective';
  if (was.length === 1 && to.length === 1 && /^(les|des|deux|trois|quatre|cinq|mes|tes|ses|nos|vos|leurs|ces|plusieurs|quelques)$/.test(b[i - 1] || '') && to[0] !== was[0] && /(s|x)$/.test(to[0])) return 'fr-plural';
  if (was.length === 1 && to.length === 1 && (was[0] + 'e' === to[0] || to[0] + 'e' === was[0])) return 'fr-adjective'; if (/voegwoord|conjonction|connect/.test(c)) return 'fr-connector';
  return null;
}
