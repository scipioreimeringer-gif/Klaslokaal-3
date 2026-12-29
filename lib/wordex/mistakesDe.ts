// v216: which German topic practises a mistake of the lesson. The name of a mistake is free text (Dutch, English or German) and often
// wide ("Naamvallen", "Voorzetsels", "Verleden tijd"), so first the names that mean one rule, then the words that were changed. No AI.
import {normAnswer} from '../answers.ts';
import {diffSpan} from '../exercise.ts';
import {NOT_GRAMMAR} from '../grammarFocus.ts';
import {kindsOf, vowelChange} from './deverb.ts';
import type {TopicCode} from './topics.ts';

type Mistake = {original: string; corrected: string; category: string; category_key: string};
const split = (s: string) => s.split(' ').filter(Boolean);
const DAT_PRON = /^(mir|dir|ihm|ihnen)$/, ACC_PRON = /^(mich|dich|ihn)$/, PRON = /^(ich|mich|mir|du|dich|dir|er|ihn|ihm|sie|ihr|ihnen|es|wir|uns|euch)$/, OWN = /^(mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?$/;
const DET = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines)$/, THIS = /^(dies|welch|jed|jen|all)(e|en|em|er|es)$/, KEIN = /^(nicht|nichts|kein(e|en|em|er|es)?)$/, TWO = /^(in|an|auf|unter|über|neben|vor|hinter|zwischen|im|ins|am|ans)$/, DAT_PREP = /^(mit|nach|bei|von|zu|aus|seit|zum|zur|beim|vom|gegenüber|außer)$/;
const PREP = /^(in|im|ins|an|am|ans|auf|aufs|unter|über|neben|vor|hinter|zwischen|mit|nach|bei|beim|von|vom|zu|zum|zur|aus|seit|für|um|durch|gegen|ohne|bis|ab|während|wegen|trotz)$/;
const TIME = /\b(uhr|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|frühling|sommer|herbst|winter|morgen|vormittag|mittag|nachmittag|abend|nacht|jahr|jahre|jahren|monat|monate|monaten|woche|wochen|tag|tage|tagen|stunde|stunden|minuten|mitternacht|geburtstag|weihnachten)\b/;
const PLACE = /\b(gehe|gehst|geht|gehen|gegangen|ging|gingen|fahre|fährst|fährt|fahren|gefahren|fuhr|fuhren|fliege|fliegst|fliegt|fliegen|geflogen|flog|reise|reist|reisen|gereist|laufe|laufen|komme|kommt|kommen|ziehe|zieht|ziehen|gezogen|hause)\b/;
const ASK = /^(wo|wohin|woher|wer|wen|wem|wessen|was|wann|wie|warum|wieso|weshalb|welche[rsnm]?)$/, SUB = /^(weil|dass|wenn|ob|als|obwohl|damit|bevor|nachdem|während|bis|sobald|solange|seit|seitdem|falls|da|sodass|wo|wer|wann|warum|wie|was)$/;
const SUBJECT = /^(ich|du|er|sie|es|wir|ihr|man|der|die|das|ein|eine|mein|meine|dein|deine|sein|seine|ihre|unser|unsere|euer|eure|dies\p{L}*|jed\p{L}*|alle|kein|keine|aber|und|oder|denn|sondern)$/u;
const LINK = /^(aber|denn|deshalb|deswegen|darum|trotzdem|sondern|und|oder|dann|sonst|außerdem)$/;
/** Names that mean one rule, the most exact first. */
const NAMED: [RegExp, TopicCode][] = [[/plusquamperf|pluperfect|past perfect|voltooid verleden/, 'de-pluperfect'], [/konjunktiv i(?!i)|indirecte rede|indirekte rede|reported speech/, 'de-reported'], [/zustandspassiv/, 'de-passivestate'], [/passiv|lijdende/, 'de-passive'],
  [/(voltooid|partizip|participle|deelwoord).*bijvoeglijk|partizip i\b|attribut/, 'de-participle'], [/indire[ck]te? (vra|frage|question)/, 'de-indirect'], [/relativ|betrekkelijk|relative/, 'de-relative'], [/wechselpr|two-way|(voorzetsels?|präposition(en)?) met (twee|wissel)/, 'de-twoway'], [/genitiv|genitief|tweede naamval/, 'de-genitive'],
  [/(^|[^a-z])n-deklination|n-declinatie|zwakke zelfstandige/, 'de-ndecl'], [/reflexiv|wederkerend/, 'de-reflexive'], [/trennbar|scheidba|separable/, 'de-separable'], [/komparativ|superlativ|vergelijk|vergrotende|overtreffende|trappen|steigerung|compar/, 'de-comparison'], [/imperativ|imperatief|gebiedende|bevel/, 'de-imperative'],
  [/possessiv|bezittelijk/, 'de-possessive'], [/demonstrativ|aanwijzend/, 'de-demonstrative'], [/um ?(\.\.\.|…)? ?zu|damit|finals(atz|ätze)|doelzin/, 'de-purpose'], [/(infinitiv?e?f?).*\bzu\b|\bzu\b.*infinitiv?e?f?|met (of zonder )?zu\b/, 'de-infinitive'], [/futur|toekom/, 'de-future'], [/beleefd|höflich/, 'de-polite'], [/plural|meervoud/, 'de-plural'],
  [/negation|ontkenning|verneinung|nicht (of|oder|or|en|und) kein/, 'de-negation'], [/modalpartikel|modale partikel/, 'de-particle'], [/pronominaladverb|da-|wo-woord/, 'de-dacompound'], [/als,? (wenn|of|oder|en|und|or)|wenn (of|oder|or) wann|temporal|tijdvoegwoord/, 'de-timeconj'], [/nomen-verb|vaste combinatie|funktionsverb/, 'de-nounverb']];

export function topicOfDe(e: Mistake): TopicCode | null {
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  const c = String(e.category || '').toLowerCase(), key = e.category_key, right = normAnswer(e.corrected), all = split(right), said = split(normAnswer(e.original)), d = diffSpan(e.original, e.corrected), to = split(d.to), was = split(d.from);
  const both = [...to, ...was], only = (re: RegExp) => both.length > 0 && both.every(x => re.test(x)), has = (re: RegExp) => to.some(x => re.test(x)), kinds = to.map(kindsOf), is = (k: string) => kinds.some(x => x.includes(k)), before = all[d.at - 1] || '', after = all[d.at + to.length] || '';
  // the word that was said wrong, when only its form or its place changed
  const same = [...said].sort().join(' ') === [...all].sort().join(' '), question = /\?\s*$/.test(e.corrected), part = all.some(x => kindsOf(x).includes('pp') || /^(ge|be|ver|er|ent|zer)\p{L}+(t|en)$|iert$|^(auf|an|ab|aus|ein|mit|zu|um|vor|nach|weg)ge\p{L}+(t|en)$/u.test(x) && !kindsOf(x).length);
  const aux = /^(habe|hast|hat|haben|habt|bin|bist|ist|sind|seid)$/, sub = all.findIndex((x, i) => SUB.test(x) && (i > 0 || !question)), passive = all.some(x => /^(werde|wirst|wird|werden|werdet|wurde|wurden|wurdest|worden)$/.test(x)) && part;
  const nounCase = (): TopicCode => { const p = [...all.slice(0, d.at + to.length)].reverse().find(x => PREP.test(x)), near = p && d.at + to.length - all.lastIndexOf(p) <= 4 ? p : '', w = to.find(x => DET.test(x) || OWN.test(x) || THIS.test(x)) || to[0] || '';
    if (/^(wegen|trotz|während|statt|innerhalb|außerhalb)$/.test(near) || /^(des|\p{L}+es)$/u.test(w) && was.some(x => /^(der|dem|den|von|\p{L}+(er|em|en|e))$/u.test(x)) && !/^(jedes|dieses|welches)$/.test(w)) return 'de-genitive';
    if (/^(im|ins|am|ans)$/.test(w) || TWO.test(near) && (/^(dem|den|der|die|das)$/.test(w) || /^(einem|einen|einer|eine|\p{L}+(em|en|er|e))$/u.test(w))) return 'de-twoway';
    if (/^(für|ohne|durch|gegen|um)$/.test(near) || /(^den|^einen|(ein|kein|mein|dein|sein|ihr|unser|eur)en)$/.test(w) && !was.some(x => /^(die|den)$/.test(x)) && !DAT_PREP.test(near)) return 'de-accusative';
    return /^(dem|der|den|\p{L}+(em|er|en))$/u.test(w) ? 'de-dative' : /^(die|das|eine|ein)$/.test(w) && /akkusativ|accusati/.test(c) ? 'de-accusative' : 'de-article'; };
  for (const [name, topic] of NAMED) if (name.test(c)) { if (topic === 'de-relative' && all.some((x, i) => PREP.test(x) && /^(den|dem|der|die|das|denen)$/.test(all[i + 1] || '') && to.includes(all[i + 1]) && /,\s*\p{L}+ (den|dem|der|die|das|denen)\b/iu.test(e.corrected))) return 'de-relprep'; return topic; }
  if (/konjunktiv|conjunctief|conditional|voorwaarde|irrea|subjun/.test(c)) return part && /\b(hätte|hättest|hätten|hättet|wäre|wärst|wären|wärt)\b/.test(right) ? 'de-pastcond' : /\bwenn\b|\bals ob\b|wünschte/.test(right) ? 'de-secondcond' : 'de-polite';
  // word order: the right sentence tells which rule it was
  if (/order|volgorde|wortstellung|satzbau|inversi|bijzin|nebensatz|subordinate|hoofdzin|satzstellung|zinsbouw/.test(c) || key === 'word_order' || key === 'sentence_structure' || same && both.length > 1) {
    if (question && sub <= 0 && (ASK.test(all[0]) || !SUB.test(all[0])) || /vraag|frage|question/.test(c)) return sub > 0 && !/vraagz|fragesatz/.test(c) && ASK.test(all[sub]) ? 'de-indirect' : 'de-ask';
    if (!same && to.length === 1 && was.length === 1 && only(/^(der|die|das|den|dem|dessen|deren|denen|was|wer)$/) && /,\s*$/.test(e.corrected.slice(0, e.corrected.toLowerCase().lastIndexOf(' ' + to[0] + ' ') + 1))) return 'de-relative';
    if (/bijzin|nebensatz|subordinate/.test(c)) return 'de-subclause';
    if (sub >= 0 && (sub <= d.at) && (sub > 0 || d.at + was.length < said.length || said.length < 7)) { const before = split(normAnswer(e.corrected.split(/[,;]/)[0])); if (sub > 0 || !e.corrected.includes(',') || d.at < before.length) return ASK.test(all[sub]) && all[sub] !== 'wie' && sub > 0 || all[sub] === 'ob' ? 'de-indirect' : 'de-subclause'; }
    if (/^(deshalb|deswegen|darum|trotzdem|dann|sonst|außerdem)$/.test(before)) return 'de-connector';
    if (!SUBJECT.test(all[0]) || /inversi/.test(c)) return 'de-inversion';
    if (to.length && /^(auf|an|ab|aus|ein|mit|zu|vor|nach|weg|zurück)$/.test(all.at(-1)!)) return 'de-separable';
    return e.corrected.includes(',') ? 'de-inversion' : same ? 'de-midfield' : null;
  }
  // the words that were changed
  if (has(KEIN) || was.some(x => KEIN.test(x)) && only(new RegExp(KEIN.source + '|' + DET.source))) return 'de-negation';
  if (/vraagwoord|fragew|w-frage|question word|w-woord/.test(c)) return 'de-question';
  if (/^(wo|da)r?(auf|an|für|über|mit|von|um|nach|vor|zu|in|aus|bei)$/.test(to[0] || '')) return 'de-dacompound';
  const ending = to.length === 1 && was.length === 1 && !kinds[0].length && [before].some(x => DET.test(x) || OWN.test(x) || THIS.test(x)) && to[0].replace(/(e|en|em|er|es)$/, '') === was[0].replace(/(e|en|em|er|es)$/, '') && d.at + 1 < all.length;   // ein rote Auto
  if (/adjektiv|bijvoeglijk|adjective/.test(c) || ending) return !all.slice(0, d.at + to.length).some(x => DET.test(x) || OWN.test(x) || THIS.test(x) || /^(kein|zum|zur|im|am|beim|vom|ins)/.test(x)) ? 'de-adjbare' : 'de-adjective';
  if (to.length === 1 && was.length === 1 && only(/^(als|wie|dann)$/)) return 'de-comparison'; if (both.length && only(/^(als|wenn|wann)$/)) return all[0] === to[0] || /^(immer|jedes|jedesmal)$/.test(before) || / war|hatte/.test(right) ? 'de-timeconj' : 'de-timeconj';
  if (to.includes('ob') && was.some(x => /^(wenn|als|dass)$/.test(x))) return 'de-indirect';
  if (has(/^(obwohl|trotz|sodass|allerdings)$/)) return 'de-although'; if (has(/^(bevor|nachdem|sobald|solange|während|bis)$/) && !/pr[äe]pos|voorzetsel/.test(c)) return 'de-timeconj'; if (has(/^(weil|dass)$/)) return 'de-subclause'; if (has(LINK)) return 'de-connector';
  if (has(/^um$/) && / zu /.test(` ${right} `)) return 'de-purpose'; if (to.includes('zu') !== was.includes('zu') && !PLACE.test(right) && /infiniti|zu/.test(c)) return 'de-infinitive'; if (only(/^zu$/) && to.length !== was.length && all.length > d.at + 1 && /en$/.test(after || all.at(-1)!)) return 'de-infinitive';
  if (has(/^(mich|dich|sich|uns|euch|mir|dir)$/) && !was.some(x => PRON.test(x))) return 'de-reflexive'; if (to.includes('sich')) return 'de-reflexive';
  if (/pr[äe]pos|voorzetsel/.test(c) || key === 'prepositions' || only(PREP)) {
    const p = to.find(x => PREP.test(x)) || '';
    if (p && was.some(x => PREP.test(x) && x !== p)) { const tail = all.slice(all.indexOf(p)).slice(1, 4).join(' ');
      if (TIME.test(tail) && !/^(über|auf|für)$/.test(p) || /tijd|temporal|time/.test(c)) return 'de-timeprep'; if (/^(nach|zu|zum|zur|in|ins|ans|an|auf)$/.test(p) && PLACE.test(right) || /hause/.test(tail)) return 'de-direction';
      if (/^(im|am|in|ins)$/.test(p) && was.some(x => /^(in|an|im|am|ins|ans)$/.test(x))) return 'de-twoway'; if (/^(mit|bei|beim|aus|von|vom|seit)$/.test(p) && !/\b(träum\w*|frag\w*|gefragt|abhäng\w*|hängt|verabschied\w*|beschäftig\w*|halt\w*|hältst|hält|telefonier\w*|erzähl\w*|besteh\w*|zufrieden)\b/.test(right)) return 'de-dativeprep';
      return /\b(stolz|angst|interesse|lust|zufrieden|verliebt|schädlich|grund|kritik|reich|abhängig)\b/.test(right) ? 'de-nounprep' : 'de-verbprep'; }
    if (p && !was.some(x => PREP.test(x))) return TIME.test(all.slice(all.indexOf(p)).slice(1, 4).join(' ')) ? 'de-timeprep' : PLACE.test(right) ? 'de-direction' : 'de-verbprep';
    if (has(DET) || !p && to.length === 1 && DAT_PREP.test(all.slice(Math.max(0, d.at - 3), d.at).find(x => PREP.test(x)) || '')) return has(DET) ? nounCase() : 'de-dative';
  }
  if (only(PRON) && both.length) return has(DAT_PRON) || to.includes('ihr') && was.includes('sie') || /dativ|datief/.test(c) ? 'de-dativepron' : has(ACC_PRON) || /akkus|accus|pronomen|voornaamw|pronoun/.test(c) ? 'de-pronoun' : 'de-pronoun';
  if (both.length && only(OWN)) return /akkus|accus|dativ|datief|naamval|kasus/.test(c) ? nounCase() : 'de-possessive'; if (both.length && only(THIS)) return 'de-demonstrative';
  if (passive && !(to.length === 1 && is('pres') && !was.some(x => aux.test(x)) && !/^w[iu]r/.test(to[0]))) return 'de-passive';
  // the verb: which one and in which time
  const verbName = /persoonsvorm|congruen|kongruen|verb|werkwoord|konjug|conjug|vervoeg|perfekt|partizip|deelwoord|participle|tijd|tense|präs|präter|imperfe|vergangen|haben|sein|hebben|zijn|modal|present|past/.test(c) || /^(present_tense|conjugation|agreement|past_tense|participle|perfect|auxiliary|modal_verbs)$/.test(key);
  if (verbName || to.length && kinds.some(x => x.length)) {
    if (to.some(x => aux.test(x)) && was.some(x => aux.test(x)) && part) return kindOfAux(to) !== kindOfAux(was) ? 'de-aux' : 'de-be'; if (/hilfsverb|hulpwerkwoord|auxiliary/.test(c) && part) return 'de-aux';
    if (is('modal') && !is('past')) return 'de-modal'; if (is('pastbe')) return part && to.some(x => /^(hatte|war)/.test(x)) ? 'de-pluperfect' : 'de-pastbe';
    if (to.some(x => aux.test(x)) && !part) return 'de-be'; if (/^modal|modal[ev]/.test(c)) return 'de-modal';
    if (/perfekt|partizip|deelwoord|participle|perfect/.test(c) && !/imperfe/.test(c) || is('pp') && !is('pres') && !is('inf') || part && all.some(x => aux.test(x)) && to.some(x => /^(ge|be|ver|er)|ge\p{L}+(t|en)$|iert$/u.test(x))) return 'de-perfect';
    if (!to.length && all.some(x => kindsOf(x).includes('pastbe'))) return part ? 'de-perfect' : 'de-pastbe';
    if (is('past') || /präter|imperfe|verleden|vergangen|past/.test(c)) return part && all.some(x => aux.test(x)) ? 'de-perfect' : 'de-past';
    if (to.some(vowelChange)) return 'de-strong';
    if (is('pres') || verbName) return 'de-present';
  }
  if (to.length && was.length && to.length === was.length && (has(DET) || /artikel|lidwoord|article|genus|gender|kasus|naamval|akkus|accus|dativ|datief|case/.test(c)) || has(DET) && !to.some(x => PREP.test(x))) return /artikel|lidwoord|article|genus|gender|geslacht/.test(c) && !/akkus|accus|dativ|datief|naamval|kasus/.test(c) ? (to.some(x => /^(dem|einem|den|einen|des|eines|einer)$/.test(x)) ? nounCase() : 'de-article') : nounCase();
  if (/dativ|datief|dative|derde naamval/.test(c)) return has(/^(mir|dir|ihm|ihr|uns|euch|ihnen)$/) ? 'de-dativepron' : 'de-dative'; if (/akkus|accus|vierde naamval/.test(c)) return 'de-accusative';
  if (has(TWO) && has(/^(im|ins|am|ans)$/)) return 'de-twoway'; if (/voegwoord|konjunktion|connector|conjunction/.test(c)) return 'de-connector';
  return null;
}
const kindOfAux = (l: string[]) => l.map(x => (/^hab|^hat|^hast/.test(x) ? 'h' : /^(bin|bist|ist|sind|seid)$/.test(x) ? 's' : '')).join('');
