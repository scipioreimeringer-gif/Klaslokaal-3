// v217: verb forms of French for the fixed sentences (bankFr.ts). The code makes the forms, so that every answer is checked by
// a rule, with ne … pas, the reflexive pronoun, the inversion of a question and the agreement after être. Pure, no AI.
export type FrTense = 'base' | 'pp' | 'ger' | 'imp' | 'pres' | 'impf' | 'fut' | 'cond' | 'subj' | 'ps' | 'near' | 'pc' | 'pqp' | 'futant' | 'condp' | 'subjp' | 'prespass' | 'pcpass' | 'futpass';
type Six = [string, string, string, string, string, string]; // je · tu · il · nous · vous · ils
const six = (s: string) => s.split(' ') as Six;
/** present | participle | stem of the future | stem of the passé simple with its type (a i u) | subjunctive when it does not follow from the present */
const ODD: Record<string, [string, string, string?, string?, string?]> = {
  être: ['suis es est sommes êtes sont', 'été', 'ser', 'f u', 'sois sois soit soyons soyez soient'], avoir: ['ai as a avons avez ont', 'eu', 'aur', 'e u', 'aie aies ait ayons ayez aient'],
  aller: ['vais vas va allons allez vont', 'allé', 'ir', 'all a', 'aille ailles aille allions alliez aillent'], faire: ['fais fais fait faisons faites font', 'fait', 'fer', 'f i', 'fasse fasses fasse fassions fassiez fassent'],
  venir: ['viens viens vient venons venez viennent', 'venu', 'viendr', 'v in'], tenir: ['tiens tiens tient tenons tenez tiennent', 'tenu', 'tiendr', 't in'],
  prendre: ['prends prends prend prenons prenez prennent', 'pris', undefined, 'pr i'], mettre: ['mets mets met mettons mettez mettent', 'mis', undefined, 'm i'],
  pouvoir: ['peux peux peut pouvons pouvez peuvent', 'pu', 'pourr', 'p u', 'puisse puisses puisse puissions puissiez puissent'], vouloir: ['veux veux veut voulons voulez veulent', 'voulu', 'voudr', 'voul u', 'veuille veuilles veuille voulions vouliez veuillent'],
  devoir: ['dois dois doit devons devez doivent', 'dû', 'devr', 'd u'], savoir: ['sais sais sait savons savez savent', 'su', 'saur', 's u', 'sache saches sache sachions sachiez sachent'],
  falloir: ['faux faux faut fallons fallez faillent', 'fallu', 'faudr', 'fall u', 'faille failles faille fallions falliez faillent'], pleuvoir: ['pleus pleus pleut pleuvons pleuvez pleuvent', 'plu', 'pleuvr', 'pl u'],
  voir: ['vois vois voit voyons voyez voient', 'vu', 'verr', 'v i'], boire: ['bois bois boit buvons buvez boivent', 'bu', undefined, 'b u'], croire: ['crois crois croit croyons croyez croient', 'cru', undefined, 'cr u'],
  lire: ['lis lis lit lisons lisez lisent', 'lu', undefined, 'l u'], dire: ['dis dis dit disons dites disent', 'dit', undefined, 'd i'], écrire: ['écris écris écrit écrivons écrivez écrivent', 'écrit', undefined, 'écriv i'],
  vivre: ['vis vis vit vivons vivez vivent', 'vécu', undefined, 'véc u'], conduire: ['conduis conduis conduit conduisons conduisez conduisent', 'conduit', undefined, 'conduis i'], construire: ['construis construis construit construisons construisez construisent', 'construit', undefined, 'construis i'],
  dormir: ['dors dors dort dormons dormez dorment', 'dormi'], partir: ['pars pars part partons partez partent', 'parti'], sortir: ['sors sors sort sortons sortez sortent', 'sorti'], mentir: ['mens mens ment mentons mentez mentent', 'menti'],
  ouvrir: ['ouvre ouvres ouvre ouvrons ouvrez ouvrent', 'ouvert'], mourir: ['meurs meurs meurt mourons mourez meurent', 'mort', 'mourr', 'mour u'], naître: ['nais nais naît naissons naissez naissent', 'né', undefined, 'naqu i'],
  craindre: ['crains crains craint craignons craignez craignent', 'craint', undefined, 'craign i'],
  connaître: ['connais connais connaît connaissons connaissez connaissent', 'connu', undefined, 'conn u'], recevoir: ['reçois reçois reçoit recevons recevez reçoivent', 'reçu', 'recevr', 'reç u'],
};
const PRE: [RegExp, string][] = [[/^(re|de|sou)(?=venir$)/, 'venir'], [/^ob(?=tenir$)/, 'tenir'], [/^com(?=prendre$)/, 'prendre']];
/** se lever → lever, true */
export const bareVerb = (inf: string): [string, boolean] => (/^se |^s'/.test(inf) ? [inf.replace(/^se |^s'/, ''), true] : [inf, false]);
const ETRE = new Set('aller venir revenir devenir partir arriver entrer rentrer sortir naître mourir rester tomber'.split(' '));
const DOUBLE = /(appeler|jeter)$/, GRAVE = /[eé][^aeiouyéèx]er$/, vowel = (s: string) => /^[aeiouyâàéèêîïôûœh]/i.test(s);
/** The stem in front of a silent e: achet- → achèt-, appel- → appell-, préfér- → préfèr-, envoy- → envoi-. */
const silent = (inf: string, future = false) => { const s = inf.slice(0, -2); if (DOUBLE.test(inf)) return s + s.slice(-1); if (/[ou]yer$/.test(inf)) return s.slice(0, -1) + 'i';
  if (GRAVE.test(inf) && !(future && /é[^aeiouyéèx]er$/.test(inf))) return s.replace(/[eé](.)$/, 'è$1'); return s; };
const soft = (s: string) => s.replace(/c$/, 'ç').replace(/g$/, 'ge');   // before a and o: commençons, mangeons
function present(inf: string): Six {
  if (ODD[inf]) return six(ODD[inf][0]); for (const [re, base] of PRE) if (re.test(inf)) { const p = inf.slice(0, inf.length - base.length); return present(base).map(f => p + f) as Six; }
  const s = inf.slice(0, -2); if (/er$/.test(inf)) { const e = silent(inf); return [e + 'e', e + 'es', e + 'e', soft(s) + 'ons', s + 'ez', e + 'ent']; }
  if (/ir$/.test(inf)) return [s + 'is', s + 'is', s + 'it', s + 'issons', s + 'issez', s + 'issent']; return [s + 's', s + 's', s, s + 'ons', s + 'ez', s + 'ent'];
}
const odd = (inf: string, i: number): string | undefined => { if (ODD[inf]) return ODD[inf][i]; for (const [re, base] of PRE) if (re.test(inf)) { const x = ODD[base][i]; return x && x.split(' ').length < 3 ? inf.slice(0, inf.length - base.length) + x : undefined; } return undefined; };
export const ppFr = (inf: string) => odd(inf, 1) || (/er$/.test(inf) ? inf.slice(0, -2) + 'é' : /ir$/.test(inf) ? inf.slice(0, -1) : inf.slice(0, -2) + 'u');
const stem = (inf: string) => odd(inf, 2) || (/envoyer$/.test(inf) ? inf.replace(/oyer$/, 'err') : '') || (/er$/.test(inf) ? silent(inf, true) + 'er' : inf.replace(/e$/, ''));
const END = {impf: six('ais ais ait ions iez aient'), fut: six('ai as a ons ez ont'), subj: six('e es e ions iez ent')};
function past(inf: string): Six { const s = inf.slice(0, -2), [root, type] = (odd(inf, 3) || (/er$/.test(inf) ? s + ' a' : s + ' i')).split(' '), k = (x: string) => six(x).map(e => root + e) as Six;
  return type === 'a' ? [soft(root) + 'ai', soft(root) + 'as', soft(root) + 'a', soft(root) + 'âmes', soft(root) + 'âtes', root + 'èrent'] : k(type === 'i' ? 'is is it îmes îtes irent' : type === 'u' ? 'us us ut ûmes ûtes urent' : 'ins ins int înmes întes inrent'); }
/** One word: the six forms of a simple tense. */
export function simple(inf: string, tense: 'pres' | 'impf' | 'fut' | 'cond' | 'subj' | 'ps'): Six {
  const p = present(inf), nous = inf === 'être' ? 'ét' : inf === 'falloir' ? 'fall' : p[3].slice(0, -3);
  if (tense === 'pres') return p; if (tense === 'ps') return past(inf); if (tense === 'fut' || tense === 'cond') return END[tense === 'fut' ? 'fut' : 'impf'].map(e => stem(inf) + e) as Six;
  if (tense === 'impf') return END.impf.map((e, i) => (i === 3 || i === 4 ? nous.replace(/ç$/, 'c').replace(/ge$/, 'g') : nous) + e) as Six;
  const o = ODD[inf]?.[4]; if (o) return six(o); const ils = p[5].slice(0, -3); return END.subj.map((e, i) => (i === 3 || i === 4 ? nous.replace(/ç$/, 'c').replace(/ge$/, 'g') : ils) + e) as Six;
}
export const partFr = (inf: string) => (inf === 'être' ? 'étant' : inf === 'avoir' ? 'ayant' : inf === 'savoir' ? 'sachant' : present(inf)[3].slice(0, -3) + 'ant');
const PEOPLE = ['je', 'tu', 'il', 'nous', 'vous', 'ils'], SE = ['me', 'te', 'se', 'nous', 'vous', 'se'];
const who = (subject: string) => { const s = subject === 'elle' || subject === 'on' ? 'il' : subject === 'elles' ? 'ils' : subject; return Math.max(0, PEOPLE.indexOf(s) < 0 ? 2 : PEOPLE.indexOf(s)); };
const elide = (small: string, next: string) => (/e$/.test(small) && small.length === 2 && vowel(next) ? small[0] + "'" : small + ' ') + next;
const agree = (pp: string, subject: string) => pp + (/^elles?$/.test(subject) ? 'e' : '') + (/^(nous|ils|elles)$/.test(subject) && !/s$/.test(pp + (subject === 'elles' ? 'e' : '')) ? 's' : '');
const COMPOUND: Partial<Record<FrTense, 'pres' | 'impf' | 'fut' | 'cond' | 'subj'>> = {pc: 'pres', pqp: 'impf', futant: 'fut', condp: 'cond', subjp: 'subj'};
/** The whole verb: buildFr('se lever', 'pc', 'elle') → "s'est levée"; {not: true} → "ne s'est pas levée"; {ask: true} → "s'est-elle levée". */
export function buildFr(inf0: string, tense: FrTense, subject = 'il', o: {not?: boolean; ask?: boolean} = {}): string {
  const [inf, self] = bareVerb(inf0), p = who(subject), pp = ppFr(inf);
  if (tense === 'base') return inf0; if (tense === 'pp') return pp; if (tense === 'ger') return 'en ' + (self ? elide('se', partFr(inf)) : partFr(inf));
  let verb = '', rest = '';
  if (tense === 'imp') verb = inf === 'être' ? ['', 'sois', '', 'soyons', 'soyez'][p] : inf === 'avoir' ? ['', 'aie', '', 'ayons', 'ayez'][p] : inf === 'savoir' ? ['', 'sache', '', 'sachons', 'sachez'][p] : present(inf)[p].replace(/([ea])s$/, p === 1 ? '$1' : '$&');
  else if (COMPOUND[tense]) { const etre = self || ETRE.has(inf); verb = simple(etre ? 'être' : 'avoir', COMPOUND[tense]!)[p]; rest = etre ? agree(pp, subject) : pp; }
  else if (tense === 'near') { verb = present('aller')[p]; rest = self ? elide(SE[p], inf) : inf; }
  else if (tense === 'prespass' || tense === 'futpass') { verb = simple('être', tense === 'prespass' ? 'pres' : 'fut')[p]; rest = agree(pp, subject); }
  else if (tense === 'pcpass') { verb = present('avoir')[p]; rest = 'été ' + agree(pp, subject); }
  else verb = simple(inf, tense as 'pres')[p];
  if (o.ask) verb += (/[aeé]$/.test(verb) && p === 2 ? '-t-' : '-') + subject;
  if (self && tense !== 'near' && tense !== 'imp') verb = elide(SE[p], verb);
  if (o.not) verb = elide('ne', verb) + ' pas';
  return rest ? verb + ' ' + rest : verb;
}
const BE = "suis|es|est|sommes|êtes|sont|étais|était|étions|étiez|serai|seras|sera|serons|serez|serais|serait|serions|seriez|sois|soit|soyons|soyez";
/** Just as good: after je, tu, nous, vous and on the learner may be a man or a woman: je suis allé · allée. before = the text in front of the gap. */
export function sameFr(answer: string, before = ''): string[] {
  const out = new Set<string>(), add = (x: string) => { if (x !== answer) out.add(x); }, m = /(^|[\s'])(je|tu|nous|vous|on)\s$/i.exec(before);
  if (m) { const w = m[2].toLowerCase(), a = new RegExp(`^((?:ne |n')?(?:me |te |nous |vous |m'|t'|se |s')?(?:${BE})(?: pas)?(?: (?:déjà|encore|toujours))? )(\\S*?[éiutsn])(e?)(s?)$`).exec(answer);
    if (a) { const pp = a[2], plural = /s$/.test(pp); for (const e of ['', 'e']) for (const s of w === 'je' || w === 'tu' ? [''] : w === 'nous' ? ['s'] : ['', 's']) add(a[1] + pp + e + (s && plural && !e ? '' : s)); } }
  if (/^clés?$/.test(answer)) add(answer.replace('é', 'ef'));
  if (/œ/.test(answer)) add(answer.replace(/œ/g, 'oe'));
  if (/aî[t]/.test(answer)) add(answer.replace(/aît/g, 'ait'));   // the spelling of 1990: connait, naitra
  return [...out];
}
const slim = (l: string[]) => [...new Set(l)];
/** Every form of the verb, and the forms learners make by mistake (j'ai allé, vous faisez), so that these never count as a typing mistake. */
export function allFormsFr(inf0: string): string[] {
  const [inf, self] = bareVerb(inf0), pp = ppFr(inf), s = inf.slice(0, -2), plain = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const real = [inf, pp, pp + 'e', pp + 's', pp + 'es', partFr(inf), ...(['pres', 'impf', 'fut', 'cond', 'subj', 'ps'] as const).flatMap(t => simple(inf, t))], had = new Set(real.map(plain));
  // achete for achète is a forgotten accent, no other form
  const one = [...real, ...['e', 'es', 'ons', 'ez', 'ent', 'é', 'er', 'u', 'is', 'it', 'erai'].map(e => s + e).filter(x => !had.has(plain(x)))];
  return slim([...one, ...(self ? [inf0, ...one.flatMap(f => ['me', 'te', 'se'].map(x => elide(x, f)))] : [])]);
}
