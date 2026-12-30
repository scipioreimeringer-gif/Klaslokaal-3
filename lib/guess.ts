// v221 (owner, 29 December 2026): "hoe moet je weten dat het meervoud is? Het stond niet in de vraag." A mistake of the lesson is only
// asked again when the sentence itself tells what is right. "Você pode chamá-lo" is good Portuguese; that several people were
// meant was only clear in the lesson. Left out as a question; the mistake still counts for the grammar that is practised.
// Pure, no AI. When in doubt about a pronoun, an article or a tense: leave it out, there are other mistakes to ask.
import {diffSpan} from './exercise.ts';
import {normAnswer} from './answers.ts';

const set = (s: string) => s.split('|').map(g => new Set(g.split(' ')));
/** Words that only differ in who or what is meant. The rest of the sentence stays the same, so both are good. */
const WHO: Record<string, Set<string>[]> = {
  nl: set('hij zij ze|hem haar ze|het hem ze'),
  pt: set('ele ela eles elas|dele dela deles delas|nele nela neles nelas|lhe lhes|você vocês'),
  en: set('he she it they|him her it them'),
  es: set('él ella ellos ellas|le les|lo la|lo los|lo las|usted ustedes'),
  de: set('er sie es|ihn sie es|ihm ihr ihnen'),
  fr: set('il elle|ils elles|il ils|elle elles|lui leur|celui celle ceux celles'),
};
/** Whose, how far away, or how polite: nothing in one sentence can tell. */
const ANY: Record<string, Set<string>[]> = {
  nl: set('mijn jouw je uw zijn haar hun|jij je u|deze die|dit dat|hier daar'),
  pt: set('meu seu teu nosso|minha sua tua nossa|meus seus teus nossos|minhas suas tuas nossas|este esse aquele|esta essa aquela|estes esses aqueles|estas essas aquelas|isto isso aquilo|aqui aí ali lá'),
  en: set('my your his her its our their|mine yours his hers ours theirs|this that|these those|here there'),
  es: set('mi tu su|mis tus sus|este ese aquel|esta esa aquella|estos esos aquellos|estas esas aquellas|esto eso aquello|tú usted|aquí ahí allí'),
  de: set('mein dein sein ihr unser euer|meine deine seine ihre unsere eure|meinen deinen seinen ihren unseren euren|meinem deinem seinem ihrem unserem eurem|meiner deiner seiner ihrer unserer eurer|hier da dort'),
  fr: set('mon ton son notre votre leur|ma ta sa notre votre leur|mes tes ses nos vos leurs|tu vous|ici là'),
};
const THE: Record<string, RegExp> = {nl: /^(de|het)$/, pt: /^(o|a|os|as)$/, en: /^the$/, es: /^(el|la|los|las)$/, de: /^(der|die|das|den|dem|des)$/, fr: /^(le|la|les)$/};
const A: Record<string, RegExp> = {nl: /^een$/, pt: /^(um|uma|uns|umas)$/, en: /^an?$/, es: /^(un|una|unos|unas)$/, de: /^ein(e|en|em|er|es)?$/, fr: /^(un|une|des)$/};
const DET: Record<string, RegExp> = {
  nl: /^(de|het|een|mijn|jouw|je|uw|zijn|haar|ons|onze|hun|deze|die|dit|dat)$/, pt: /^(o|a|os|as|à|às|aos?|um|uma|uns|umas|d[oa]s?|n[oa]s?|meus?|minhas?|seus?|suas?|noss[oa]s?|est[ea]s?|ess[ea]s?)$/, en: /^(the|an?|my|your|his|her|its|our|their|this|that|these|those)$/,
  es: /^(el|la|los|las|una?|un[oa]s|del|al|mis?|tus?|sus?|nuestr[oa]s?|est[ea]|est[oa]s|es[ea]|es[oa]s)$/, de: /^(d(er|ie|as|en|em|es)|(m|d|s)?ein(e|en|em|er|es)?|ihr(e|en|em|er)?|unser(e|en|em)?)$/, fr: /^(les?|la|une?|des|du|au|aux|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?|ces?|cette)$/,
};
/** The word before a small object pronoun that looks like an article. */
const SUBJ: Record<string, RegExp> = {pt: /^(eu|não|você|vocês|nós|já)$/, es: /^(yo|no|me|te|se|nos|ya|tú)$/, fr: /^(je|j|tu|il|elle|on|nous|vous|ils|elles|ne|me|te)$/};
/** She is my sister: the sentence does tell. */
const KIN = /^(zus|broer|moeder|vader|vrouw|man|dochter|zoon|oma|opa|tante|oom|vriendin|irmão?|mãe|pai|mulher|homem|filh[oa]|av[óô]|ti[oa]|sister|brother|mother|father|woman|wife|husband|daughter|son|aunt|uncle|herman[oa]|madre|padre|mujer|hombre|hij[oa]|t[ií][oa]|schwester|bruder|mutter|vater|frau|mann|tochter|sohn|sœur|soeur|frère|mère|père|femme|homme|mari|fille|fils)$/;
/** Best, first, only, there is: these decide between "a" and "the". */
const ONE = /^(beste|\p{L}{3,}ste|eerste|enige|zelfde|hetzelfde|dezelfde|melhor(es)?|pior(es)?|primeir[oa]s?|únic[oa]s?|mesm[oa]s?|há|tem|best|worst|most|first|second|last|only|same|there|\p{L}{3,}est|mejor(es)?|peor(es)?|primer[oa]?s?|últim[oa]s?|mism[oa]s?|hay|erste[nrs]?|einzige[nr]?|\p{L}{3,}ste[nrs]?|gibt|premi(er|ère)s?|seule?s?|même|derni(er|ère)|plus|als|er|as|como|como|comme)$/u;
/** More than one, seen in the words that stay the same. */
const MANY = /^(twee|drie|vier|vijf|zes|zeven|acht|negen|tien|veel|alle|beide|paar|enkele|verschillende|zijn|waren|hebben|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|muit[oa]s|pouc[oa]s|vári[oa]s|tod[oa]s|algu(ns|mas)|são|estão|eram|foram|têm|two|three|four|five|six|seven|eight|nine|ten|many|few|several|all|both|some|lots|of|are|were|have|dos|tres|cuatro|siete|ocho|nueve|diez|much[oa]s|vari[oa]s|son|están|han|eran|zwei|drei|fünf|sechs|sieben|zehn|viele|mehrere|einige|beide|sind|waren|haben|deux|trois|quatre|cinq|sept|huit|neuf|dix|plusieurs|beaucoup|quelques|tous|toutes|sont|étaient|ont)$/;
const TOGGLE = /^(s|es|e|en|n|er|"s|'s|x|eren|is|ns)$/;
/** One noun, once as one and once as more: livro – livros, Hund – Hunde. */
const numberOf = (a: string, b: string) => { const [x, y] = a.length < b.length ? [a, b] : [b, a]; return x !== y && x.length > 2 && (y.startsWith(x) && TOGGLE.test(y.slice(x.length)) || /[mãl]/.test(x.slice(-1)) && y.startsWith(x.slice(0, -1)) && /^(ns|ões|ães|is)$/.test(y.slice(x.length - 1)) || /y$/.test(x) && y === x.slice(0, -1) + 'ies'); };
/** An article or possessive for more than one, where it differs. */
const PLURAL: Record<string, RegExp> = {pt: /s$/, es: /s$/, fr: /^(les|des|mes|tes|ses|ces|nos|vos|leurs|aux)$/, de: /^(die|meine|deine|seine|ihre|unsere|eure)$/, nl: /^$/, en: /^(these|those)$/};
/** The report says itself that it is about who or what was meant. */
const REFERS = /refere-se|se refere|referindo|refer(s|red|ring)? to|verwij(st|zen)|slaat op|se refiere|refiri|fait référence|se réfère|bezieh?t sich|conte[xú]to?|contexte|kontext|bedoel|quis dizer|(you|was|were) (mean|talking)|falando de/i;

/* ---- tense ---- */
const VERBAL = /tijd|tense|tempo|verb|werkwoord|passado|pasado|pret[eé]rit|perfe|imperf|verleden|voltooid|pass[ée]|vergangen|präteri|present/i;
type T = 'pres' | 'past' | 'impf' | 'perf';
const AUX: Record<string, RegExp> = {nl: /^(heb|hebt|heeft|hebben|ben|bent|is|zijn)$/, en: /^(have|has)$|'ve$/, de: /^(habe|hast|hat|haben|habt|bin|bist|ist|sind|seid)$/, fr: /^(ai|as|a|avons|avez|ont|suis|es|est|sommes|êtes|sont)$|^j'ai$/, es: /^(he|has|ha|hemos|habéis|han)$/, pt: /^(tenho|tem|temos|têm)$/};
const PP: Record<string, RegExp> = {nl: /^(ge|be|ver|ont|her)\p{L}+(d|t|en)$|ge\p{L}+(d|t|en)$/u, en: /(ed|en|wn|ne)$|^(been|had|met|made|bought|thought|taught|caught|brought|found|lost|left|felt|kept|slept|sent|spent|read|put|cut|told|sold|heard|got|won|come|run|begun|drunk|sung|swum)$/, de: /ge\p{L}+(t|en)$|^(be|ver|er|ent|zer)\p{L}+(t|en)$|iert$/u, fr: /(é|ée|és|ées|i|u|is|it|ert|ue|us|ues|ie|ies)$/, es: /(ado|ido|ído|cho|to)$/, pt: /(ado|ido|ído|to)$/};
const PAST: Record<string, RegExp> = {
  nl: /(?<!^\p{L}{0,1})(te|ten|de|den)$|^(was|waren|had|hadden|ging|gingen|kwam|kwamen|zag|zagen|deed|deden|gaf|gaven|nam|namen|at|aten|dronk|dronken|liep|liepen|kocht|kochten|bracht|brachten|dacht|dachten|vond|vonden|sprak|spraken|schreef|schreven|bleef|bleven|sliep|sliepen|las|lazen|reed|reden|begon|begonnen|kreeg|kregen|stond|stonden|zat|zaten|lag|lagen|vertrok|vertrokken|hielp|hielpen|zei|zeiden|wist|wisten|kon|konden|mocht|mochten|moest|moesten|won|vloog|vergat|verloor|werd|werden|zwom|at|hield|hing|riep|droeg|koos|sloot|viel)$/u,
  en: /ed$|^(was|were|had|did|went|came|saw|made|bought|thought|taught|caught|brought|found|lost|left|felt|kept|slept|sent|spent|told|sold|heard|got|won|ran|began|drank|sang|swam|ate|wrote|spoke|gave|took|drove|broke|chose|knew|grew|flew|forgot|met|said|stood|sat|fell|wore|woke|rode|understood|paid|built|could|didn't|wasn't|weren't)$/,
  de: /(?<=\p{L}{2})(te|test|ten|tet)$|^(war|waren|warst|hatte|hatten|ging|gingen|kam|kamen|sah|sahen|gab|gaben|nahm|nahmen|aß|aßen|trank|tranken|lief|liefen|fand|fanden|sprach|sprachen|schrieb|schrieben|blieb|blieben|schlief|schliefen|las|lasen|fuhr|fuhren|begann|bekam|stand|standen|saß|lag|half|wusste|wurde|wurden|traf|trafen|flog|verlor|vergaß|rief|trug|fiel|hielt|ließ)$/u,
  fr: /^$/u, es: /(?<=\p{L}{2})(é|ó|aste|iste|aron|ieron)$|^(fui|fuiste|fue|fuimos|fueron|(tuv|estuv|pud|pus|sup|quis|vin|hic|hiz|dij|traj)(e|iste|o|imos|ieron|eron)|di|dio|vi|vio)$/u, pt: /(?<!^est)(?<=\p{L}{2})(ei|ou|eu|iu|aram|eram|iram|este|aste|iste)$|^(fui|foi|fomos|foram|fiz|fez|fizemos|tive|teve|tivemos|estive|esteve|pude|pôde|pus|pôs|quis|soube|trouxe|vim|veio|viemos|vi|viu|disse|dissemos|dei|deu|houve|li|comi|bebi|(?!sei|vai|sai|cai)\p{L}{2,}i)$/u,
};
const IMPF: Record<string, RegExp> = {fr: /(ais|ait|aient|ions|iez)$/, es: /(aba|abas|ábamos|aban|ía|ías|íamos|ían)$|^(era|eras|éramos|eran|iba|ibas|íbamos|iban)$/, pt: /(ava|avas|ávamos|avam|ia|íamos|iam|inha|ínhamos|inham)$|^(era|éramos|eram)$/};
const COND = /r(ais|ait|aient|ions|iez|[ií]a|[ií]as|[ií]amos|[ií]am|ían)$/;   // je dirais, compraría: no past
function tenseOf(ws: string[], lang: string, all: string[]): T {
  if (IMPF[lang] && ws.some(w => IMPF[lang].test(w))) return 'impf';
  if (ws.some(w => AUX[lang].test(w)) && all.some(w => PP[lang].test(w) && !AUX[lang].test(w))) return 'perf';
  return ws.some(w => PAST[lang].test(w)) ? 'past' : 'pres';
}
/** A word that tells when: yesterday, now, every day, already, in 2010, while … */
const WHEN = /(^| )((maan|dins|woens|donder|vrij|zater|zon)dag|(mon|tues|wednes|thurs|fri|satur|sun)days?|(segunda|terça|quarta|quinta|sexta)(-feira)?|sábados?|domingos?|lunes|martes|miércoles|jueves|viernes|(mon|diens|donners|frei|sams|sonn)tags?|mittwochs?|(lun|mar|mercre|jeu|vendre|same)di|dimanche|gister\p{L}*|eergisteren|vandaag|nu|morgen|vroeger|toen|geleden|vorige?|afgelopen|altijd|elke?|iedere?|vaak|soms|meestal|nooit|ooit|sinds|terwijl|nadat|voordat|straks|volgende?|net|ontem|anteontem|hoje|agora|amanhã|antigamente|atrás|passad[oa]s?|sempre|tod[oa]s? (o|a|os|as)|cada|nunca|já|desde|enquanto|quando|última|último|próxim[oa]|ainda|yesterday|today|now|tomorrow|ago|last|every|always|usually|often|never|ever|already|yet|since|for|while|when|just|before|after|next|ayer|anteayer|anoche|hoy|ahora|mañana|antes|siempre|todos los|todas las|pasad[oa]|hace|ya|mientras|cuando|gestern|vorgestern|heute|jetzt|früher|damals|vor|letzte[nrs]?|jede[nrs]?|immer|oft|nie|schon|seit|während|als|wenn|nachdem|nächste[nrs]?|avant-hier|aujourd'hui|maintenant|demain|avant|toujours|chaque|souvent|jamais|déjà|depuis|pendant|quand|de (niñ[oa]|pequeñ[oa]|joven)|(em )?criança|born|geboren|né|née|nascid[oa]|nacid[oa]|dernière?s?|prochaine?|il y a|(19|20)\d\d)(?= |$)/u;

/** Is the right answer only known to somebody who was in the lesson? said = the whole sentence, when the learner sees it too. */
export function needsLesson(m: {original: string; corrected: string; why?: string; category?: string; said?: string}, language: string): boolean {
  const lang = String(language || '').slice(0, 2); if (!THE[lang]) return false;
  const x = normAnswer(m.original).split(' ').filter(Boolean), y = normAnswer(m.corrected).split(' ').filter(Boolean), all = normAnswer(m.said || m.original).split(' ').filter(Boolean);
  if (!x.length || !y.length) return false;
  const d = diffSpan(m.original, m.corrected), from = d.from.split(' ').filter(Boolean), to = d.to.split(' ').filter(Boolean);
  if (x.length === y.length) {
    const ch = x.map((w, i) => ({was: w, to: y[i], i})).filter(c => c.was !== c.to), one = ch.length === 1 ? ch[0] : null, stay = all.filter(w => !ch.some(c => c.was === w));
    if (one) {
      const k = all.indexOf(one.was), before = all.slice(0, Math.max(0, k)), told = before.some((w, i) => DET[lang].test(w) && i < before.length - 1) || all.some(w => KIN.test(w)), both = (g: Set<string>) => g.has(one.was) && g.has(one.to);
      if (ANY[lang].some(both)) return true;
      if (WHO[lang].some(both) && !told) return true;
      // chamá-lo – chamá-los, verlo – verla
      const glued = lang === 'pt' ? /^(.+-[ln]?)(o|a|os|as|lhe|lhes)$/ : lang === 'es' ? /^(.*(?:[aeiáéí]r|ndo|[aeiouáéíóú]))(lo|la|los|las|le|les)$/ : null, g = glued?.exec(one.was), h = glued?.exec(one.to);
      if (g && h && g[1] === h[1] && !told) return true;
      if (SUBJ[lang]?.test(x[one.i - 1] || '') && THE[lang].test(one.was) && THE[lang].test(one.to) && !told) return true;
      if ((THE[lang].test(one.was) && A[lang].test(one.to) || A[lang].test(one.was) && THE[lang].test(one.to)) && !all.some(w => ONE.test(w))) return true;
      // the book – the books: only where the article does not show it
      if (numberOf(one.was, one.to) && !(lang === 'nl' && (one.was + 'e' === one.to || one.to + 'e' === one.was)) && !stay.some(w => MANY.test(w)) && (REFERS.test(m.why || '') || /^(en|nl)$/.test(lang) && /^(the|my|your|his|her|our|their|de|mijn|jouw|je|haar|onze|hun)$/.test(x[one.i - 1] || ''))) return true;
    }
    if (ch.length === 2 && ch[1].i === ch[0].i + 1 && DET[lang].test(ch[0].was) && DET[lang].test(ch[0].to) && PLURAL[lang].test(ch[0].was) !== PLURAL[lang].test(ch[0].to) && numberOf(ch[1].was, ch[1].to) && !stay.some(w => MANY.test(w))) return true;   // o livro – os livros
  }
  if (VERBAL.test(m.category || '') && from.length <= 2 && to.length <= 3 && ![...from, ...to].some(w => COND.test(w))) {
    const rest = all.filter((w, i) => !from.includes(w) && !DET[lang].test(all[i - 1] || '') /* à praia is no verb */), a = tenseOf(from, lang, x), b = tenseOf(to, lang, y);
    if (a !== b && !WHEN.test(all.join(' ')) && !all.includes(lang === 'nl' ? 'al' : lang === 'fr' ? 'hier' : '') && !rest.some(w => PAST[lang].test(w) || IMPF[lang]?.test(w))) return true;
  }
  return false;
}
/** v237: a question where another tense is just as good: "Ik ___ in Utrecht." woon or woonde? No word in the sentence tells when. */
export function tenseOpen(prompt: string, answer: string, other: string, language: string): boolean {
  const lang = String(language || '').slice(0, 2); if (!THE[lang]) return false;
  const w = (s: string) => normAnswer(s.replace(/\([^)]*\)/g, ' ').replace(/_{2,}|…/g, ' ')).split(' ').filter(Boolean), rest = w(prompt), x = w(answer), y = w(other);
  const loose = (v: string[]) => !v.some(z => AUX[lang].test(z)) && v.some(z => PP[lang].test(z) && !PAST[lang].test(z) && !IMPF[lang]?.test(z)) || v.length === 1 && /^(pt|es|fr)$/.test(lang) && /[aeiíoô]r$|re$/.test(v[0]);   // gegeten, comer: no finite form
  if (!x.length || !y.length || x.length > 2 || y.length > 2 || loose(x) || loose(y) || rest.some(z => AUX[lang].test(z) || PAST[lang].test(z) || IMPF[lang]?.test(z)) || /[,;:?]/.test(prompt) || WHEN.test(rest.join(' '))) return false;
  // two forms of the same verb (woon, woonde), in the place of a verb: not "Die ___ Frau", "Dudo que ___"
  const [before, after] = prompt.split(/_{2,}|…/), last = w(before || '').pop() || '', p = x[x.length - 1], r = y[y.length - 1]; let k = 0; while (k < p.length && p[k] === r[k]) k++;
  if (k < 3 || DET[lang].test(last) || lang === 'en' && [p, r].some(z => /ing$/.test(z)) || lang === 'de' && /^\s*\p{Lu}/u.test(after || '') || /(^| )(que|qu|qu'il|qu'elle|dass|wou|laat|laten)( |$)/.test(' ' + [...rest, ...x].join(' '))) return false;
  return tenseOf(x, lang, [...rest, ...x]) !== tenseOf(y, lang, [...rest, ...y]);
}
/** v237: a sentence where "a" and "the" are both good: "Ik zie ___ hond." One sentence, nothing that decides. */
export function articleOpen(prompt: string, answer: string, options: string[], language: string): boolean {
  const lang = String(language || '').slice(0, 2), a = normAnswer(answer); if (!THE[lang] || !THE[lang].test(a) && !A[lang].test(a)) return false;
  const words = normAnswer(prompt.replace(/\([^)]*\)/g, ' ').replace(/_{2,}|…/g, ' ')).split(' ').filter(Boolean);
  if (/[.!?:;,]\s*\S/.test(prompt.replace(/["”'’)\s]+$/, '')) || words.some(w => ONE.test(w))) return false;
  const fits = (PAIR[lang] || []).filter(p => p.includes(a)).flat().filter(w => w !== a);
  return options.length ? options.some(o => fits.includes(normAnswer(o))) : fits.length > 0;
}
const PAIR: Record<string, string[][]> = Object.fromEntries(Object.entries({nl: 'de een|het een', en: 'the a|the an', pt: 'o um|a uma|os uns|as umas', es: 'el un|la una|los unos|las unas', fr: 'le un|la une|l un|l une|les des', de: 'der ein|die eine|das ein|den einen|dem einem|des eines|der einer'}).map(([l, s]) => [l, s.split('|').map(g => g.split(' '))]));
