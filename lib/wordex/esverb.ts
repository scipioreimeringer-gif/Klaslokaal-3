// v215: verb forms of Spanish for the fixed sentences (bankEs.ts). The code makes the forms, so that every answer is checked by
// a rule. General Spanish: tú and usted, no vosotros in the questions. Pure, no AI.
export type EsTense = 'inf' | 'ger' | 'pp' | 'pres' | 'pret' | 'imp' | 'fut' | 'cond' | 'subj' | 'impsubj' | 'perf' | 'plup' | 'perfsubj' | 'plupsubj' | 'cmd' | 'goingto' | 'prog';
type Odd = {/** vowel change in the present tense */ ch?: 'ie' | 'ue' | 'i'; /** the form with yo */ yo?: string; /** the whole present tense */ pres?: string; /** strong stem of the pretérito indefinido, or all its forms */ pret?: string; imp?: string; fut?: string; pp?: string; ger?: string; subj?: string; /** the command with tú */ cmd?: string};
const ODD: Record<string, Odd> = {
  ser: {pres: 'soy eres es somos sois son', pret: 'fui fuiste fue fuimos fuisteis fueron', imp: 'era eras era éramos erais eran', subj: 'sea', cmd: 'sé'},
  ir: {pres: 'voy vas va vamos vais van', pret: 'fui fuiste fue fuimos fuisteis fueron', imp: 'iba ibas iba íbamos ibais iban', subj: 'vaya', cmd: 've', ger: 'yendo'},
  estar: {pres: 'estoy estás está estamos estáis están', pret: 'estuv', subj: 'esté estés esté estemos estéis estén'},
  haber: {pres: 'he has ha hemos habéis han', pret: 'hub', fut: 'habr', subj: 'haya'},
  dar: {pres: 'doy das da damos dais dan', pret: 'di diste dio dimos disteis dieron', subj: 'dé des dé demos deis den'},
  ver: {pres: 'veo ves ve vemos veis ven', pret: 'vi viste vio vimos visteis vieron', imp: 'veía veías veía veíamos veíais veían', pp: 'visto'},
  tener: {yo: 'tengo', ch: 'ie', pret: 'tuv', fut: 'tendr', cmd: 'ten'}, venir: {yo: 'vengo', ch: 'ie', pret: 'vin', fut: 'vendr', cmd: 'ven', ger: 'viniendo'},
  hacer: {yo: 'hago', pret: 'hic', fut: 'har', pp: 'hecho', cmd: 'haz'}, decir: {yo: 'digo', ch: 'i', pret: 'dij', fut: 'dir', pp: 'dicho', cmd: 'di', ger: 'diciendo'},
  poner: {yo: 'pongo', pret: 'pus', fut: 'pondr', pp: 'puesto', cmd: 'pon'}, salir: {yo: 'salgo', fut: 'saldr', cmd: 'sal'}, traer: {yo: 'traigo', pret: 'traj', pp: 'traído', ger: 'trayendo'},
  saber: {yo: 'sé', pret: 'sup', fut: 'sabr', subj: 'sepa'}, poder: {ch: 'ue', pret: 'pud', fut: 'podr', ger: 'pudiendo'}, querer: {ch: 'ie', pret: 'quis', fut: 'querr'}, conocer: {yo: 'conozco'}, nacer: {yo: 'nazco'}, crecer: {yo: 'crezco'},
  empezar: {ch: 'ie'}, cerrar: {ch: 'ie'}, despertar: {ch: 'ie'}, sentar: {ch: 'ie'}, perder: {ch: 'ie'}, preferir: {ch: 'ie'}, divertir: {ch: 'ie'}, sentir: {ch: 'ie'}, volver: {ch: 'ue', pp: 'vuelto'}, resolver: {ch: 'ue', pp: 'resuelto'}, dormir: {ch: 'ue'}, contar: {ch: 'ue'}, acostar: {ch: 'ue'}, encontrar: {ch: 'ue'}, jugar: {ch: 'ue'}, pedir: {ch: 'i'}, vestir: {ch: 'i'},
  escribir: {pp: 'escrito'}, abrir: {pp: 'abierto'}, leer: {pret: 'leí leíste leyó leímos leísteis leyeron', pp: 'leído', ger: 'leyendo'}, construir: {pres: 'construyo construyes construye construimos construís construyen', pret: 'construí construiste construyó construimos construisteis construyeron', ger: 'construyendo'},
};
export const ES_IRREGULAR = Object.keys(ODD);
const END: Record<string, Record<string, string[]>> = {
  a: {pres: ['o', 'as', 'a', 'amos', 'áis', 'an'], pret: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'], imp: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'], subj: ['e', 'es', 'e', 'emos', 'éis', 'en']},
  e: {pres: ['o', 'es', 'e', 'emos', 'éis', 'en'], pret: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'], imp: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'], subj: ['a', 'as', 'a', 'amos', 'áis', 'an']},
  i: {pres: ['o', 'es', 'e', 'imos', 'ís', 'en'], pret: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'], imp: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'], subj: ['a', 'as', 'a', 'amos', 'áis', 'an']},
};
const SE = ['me', 'te', 'se', 'nos', 'os', 'se'], STRONG = ['e', 'iste', 'o', 'imos', 'isteis', 'ieron'], FUT = ['é', 'ás', 'á', 'emos', 'éis', 'án'];
/** The spelling that keeps the sound before an e: buscar → busqué, llegar → llegué, empezar → empecé. */
const beforeE = (s: string) => s.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/z$/, 'c');
const change = (stem: string, to: string) => stem.replace(/([eou])([^aeiou]*)$/, (_, v, rest) => to + rest);
const six = (first: string) => { const s = first.slice(0, -1), v = first.slice(-1); return [first, first + 's', first, s + v + 'mos', s + (v === 'a' ? 'áis' : 'éis'), first + 'n']; };
/** The six forms of one simple tense (yo, tú, él, nosotros, vosotros, ellos). `plain` = as if the verb were regular. */
export function sixOf(verb: string, tense: 'pres' | 'pret' | 'imp' | 'fut' | 'cond' | 'subj' | 'impsubj', plain = false): string[] {
  const o: Odd = plain ? {} : ODD[verb] || {}, stem = verb.slice(0, -2), k = verb.slice(-2, -1).replace('í', 'i'), end = END[k];
  if (tense === 'pres') {
    if (o.pres) return o.pres.split(' ');
    return end.pres.map((x, i) => (i === 0 && o.yo ? o.yo : (o.ch && i !== 3 && i !== 4 ? change(stem, o.ch) : stem) + x));
  }
  if (tense === 'pret') {
    if (o.pret?.includes(' ')) return o.pret.split(' ');
    if (o.pret) return STRONG.map((x, i) => (o.pret === 'hic' && i === 2 ? 'hizo' : o.pret + (/j$/.test(o.pret!) && i === 5 ? 'eron' : x)));
    return end.pret.map((x, i) => (k === 'a' && i === 0 ? beforeE(stem) : k === 'i' && o.ch && (i === 2 || i === 5) ? change(stem, o.ch === 'ue' ? 'u' : 'i') : stem) + x);
  }
  if (tense === 'imp') return o.imp ? o.imp.split(' ') : end.imp.map(x => stem + x);
  if (tense === 'fut') return FUT.map(x => (o.fut || verb) + x);
  if (tense === 'cond') return END.e.imp.map(x => (o.fut || verb) + x);
  if (tense === 'subj') {
    if (o.subj) return o.subj.includes(' ') ? o.subj.split(' ') : six(o.subj);
    const pres = sixOf(verb, 'pres', plain), yo = pres[0].slice(0, -1), we = o.yo || /y$/.test(yo) ? yo : k === 'i' && o.ch ? change(stem, o.ch === 'ue' ? 'u' : 'i') : stem, fit = k === 'a' ? beforeE : (s: string) => s;
    return end.subj.map((x, i) => fit(i === 3 || i === 4 ? we : yo) + x);
  }
  const base = sixOf(verb, 'pret', plain)[5].slice(0, -3), stress = base.replace(/([ae])$/, v => (v === 'a' ? 'á' : 'é'));   // hablaron → habla-, comieron → comie-
  return ['ra', 'ras', 'ra', 'ramos', 'rais', 'ran'].map((x, i) => (i === 3 ? stress : base) + x);
}
export function ppEs(verb: string): string { return ODD[verb]?.pp || verb.slice(0, -2) + (verb.endsWith('ar') ? 'ado' : 'ido'); }
export function gerEs(verb: string): string { const o = ODD[verb], s = verb.slice(0, -2); return o?.ger || (verb.endsWith('ar') ? s + 'ando' : (o?.ch && verb.endsWith('ir') ? change(s, o.ch === 'ue' ? 'u' : 'i') : s) + 'iendo'); }
/** yo 0 · tú 1 · one person or thing, and usted 2 · nosotros 3 · vosotros 4 · more, and ustedes 5 */
export const whoEs = (subject: string) => { const s = subject.toLowerCase(); return s === 'yo' ? 0 : s === 'tú' ? 1 : /^nosotr[oa]s$/.test(s) ? 3 : /^vosotr[oa]s$/.test(s) ? 4 : /^(ellos|ellas|ustedes)$/.test(s) ? 5 : 2; };
/** The whole verb: buildEs('levantarse', 'pres', 'yo') → "me levanto". */
export function buildEs(inf: string, tense: EsTense, subject = 'él'): string {
  const own = /se$/.test(inf), verb = own ? inf.slice(0, -2) : inf, p = whoEs(subject), pro = own ? SE[p] + ' ' : '', aux = (t: Parameters<typeof sixOf>[1]) => `${pro}${sixOf('haber', t)[p]} ${ppEs(verb)}`;
  if (tense === 'inf') return inf; if (tense === 'ger') return gerEs(verb); if (tense === 'pp') return ppEs(verb);
  if (tense === 'perf') return aux('pres'); if (tense === 'plup') return aux('imp'); if (tense === 'perfsubj') return aux('subj'); if (tense === 'plupsubj') return aux('impsubj');
  if (tense === 'goingto') return `${pro}${sixOf('ir', 'pres')[p]} a ${verb}`; if (tense === 'prog') return `${pro}${sixOf('estar', 'pres')[p]} ${gerEs(verb)}`;
  if (tense === 'cmd') return p === 1 ? ODD[verb]?.cmd || sixOf(verb, 'pres')[2] : sixOf(verb, 'subj')[p];
  return pro + sixOf(verb, tense)[p];
}
/** Another ending that is just as good: hablara and hablase, hubiera and hubiese. */
const RA = /\b(\p{L}*[aeáé])ra(s|n|mos|is)?(?=$|\s)/u;
/** Other words for the same answer with the same first letter, so that the learner's own word finds its sentence. */
const TWINS: Record<string, string[]> = {coche: ['carro'], sueldo: ['salario'], 'bolígrafo': ['boli']};
export function sameEs(answer: string): string[] {
  const out = new Set<string>(), t = answer.toLowerCase();
  if (/^(hubi[eé]ra(s|n|mos|is)?)( |$)/.test(t) || IMPSUBJ.has(t)) out.add(answer.replace(RA, (_, a, b = '') => `${a}se${b}`));
  for (const x of TWINS[t] || []) out.add(x);
  out.delete(answer); return [...out];
}
const VERBS = [...Object.keys(ODD), 'hablar', 'vivir', 'terminar', 'esperar', 'entregar', 'ganar', 'llegar', 'dejar', 'gustar', 'llover', 'estudiar', 'pasar', 'observar'];
const IMPSUBJ = new Set(VERBS.flatMap(v => sixOf(v, 'impsubj')));
/** Every form of the verb, and the forms learners make by mistake (sabo, poní, escribido), so that these never count as a typing mistake. */
export function allFormsEs(inf: string): string[] {
  if (!/^\p{L}+[aeií]r(se)?$/u.test(inf)) return [inf, inf + (/[aeiouáéó]$/.test(inf) ? 's' : 'es'), inf.replace(/z$/, 'ces')];   // a noun: its plural
  const verb = inf.replace(/se$/, ''), T = ['pres', 'pret', 'imp', 'fut', 'cond', 'subj', 'impsubj'] as const, s = verb.slice(0, -2), change2 = ODD[verb]?.ch;
  return [...new Set([verb, inf, ppEs(verb), gerEs(verb), s + (verb.endsWith('ar') ? 'ado' : 'ido'), s + (verb.endsWith('ar') ? 'ando' : 'iendo'), ...T.flatMap(t => [...sixOf(verb, t), ...(ODD[verb] ? sixOf(verb, t, true) : [])]), ...(ODD[verb]?.cmd ? [ODD[verb].cmd!] : []),
    ...(change2 ? END[verb.slice(-2, -1)].pres.map(x => change(s, change2) + x) : [])])];
}
