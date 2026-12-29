// v197: verb forms of Brazilian Portuguese for the fixed sentences (bankPt.ts). The code makes the forms, so that every answer
// is checked by a rule and another form of the same verb is never taken for a typing mistake. Pure, no AI.
export type Tense = 'pres' | 'perf' | 'impf' | 'subj' | 'fsub' | 'isub' | 'cond' | 'pinf' | 'fut';
export const TENSES: Tense[] = ['pres', 'perf', 'impf', 'subj', 'fsub', 'isub', 'cond', 'pinf', 'fut'];
type Four = [string, string, string, string]; // eu · você, ele, a gente · nós · vocês, eles
const four = (s: string) => s.split(' ') as Four;
type Odd = {pres?: Four; perf?: Four; impf?: Four; /** eu/ele of the present subjunctive without its last a or e */ subj?: Four; ger?: string; part?: string; /** stem of the conditional and the futuro do presente */ fut?: string};
const ODD: Record<string, Odd> = {
  ser: {pres: four('sou é somos são'), perf: four('fui foi fomos foram'), impf: four('era era éramos eram'), subj: four('seja seja sejamos sejam')},
  estar: {pres: four('estou está estamos estão'), perf: four('estive esteve estivemos estiveram'), subj: four('esteja esteja estejamos estejam')},
  ter: {pres: four('tenho tem temos têm'), perf: four('tive teve tivemos tiveram'), impf: four('tinha tinha tínhamos tinham')},
  haver: {pres: four('hei há havemos hão'), perf: four('houve houve houvemos houveram'), subj: four('haja haja hajamos hajam')},
  ir: {pres: four('vou vai vamos vão'), perf: four('fui foi fomos foram'), impf: four('ia ia íamos iam'), subj: four('vá vá vamos vão')},
  vir: {pres: four('venho vem vimos vêm'), perf: four('vim veio viemos vieram'), impf: four('vinha vinha vínhamos vinham'), ger: 'vindo', part: 'vindo'},
  ver: {pres: four('vejo vê vemos veem'), perf: four('vi viu vimos viram'), part: 'visto'},
  fazer: {pres: four('faço faz fazemos fazem'), perf: four('fiz fez fizemos fizeram'), part: 'feito', fut: 'far'},
  dizer: {pres: four('digo diz dizemos dizem'), perf: four('disse disse dissemos disseram'), part: 'dito', fut: 'dir'},
  trazer: {pres: four('trago traz trazemos trazem'), perf: four('trouxe trouxe trouxemos trouxeram'), fut: 'trar'},
  poder: {pres: four('posso pode podemos podem'), perf: four('pude pôde pudemos puderam')},
  querer: {pres: four('quero quer queremos querem'), perf: four('quis quis quisemos quiseram'), subj: four('queira queira queiramos queiram')},
  saber: {pres: four('sei sabe sabemos sabem'), perf: four('soube soube soubemos souberam'), subj: four('saiba saiba saibamos saibam')},
  dormir: {pres: four('durmo dorme dormimos dormem')},
  sair: {pres: four('saio sai saímos saem'), perf: four('saí saiu saímos saíram'), impf: four('saía saía saíamos saíam'), part: 'saído'},
  ler: {pres: four('leio lê lemos leem')},
  construir: {pres: four('construo constrói construímos constroem'), perf: four('construí construiu construímos construíram'), impf: four('construía construía construíamos construíam'), part: 'construído'},
  traduzir: {pres: four('traduzo traduz traduzimos traduzem')},
  abrir: {part: 'aberto'}, escrever: {part: 'escrito'}, pagar: {part: 'pago'},
};
const hard = (stem: string) => stem.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/ç$/, 'c'); // before e: chegar → cheguei
const soft = (stem: string) => stem.replace(/c$/, 'ç').replace(/g$/, 'j'); // before o and a: esquecer → esqueça
const STRESS: Record<string, string> = {a: 'á', e: 'ê', i: 'í'};

function presPerf(inf: string): {pres: Four; perf: Four; impf: Four} {
  const o = ODD[inf] || {}, end = inf.slice(-2), s = inf.slice(0, -2);
  const pres: Four = end === 'ar' ? [s + 'o', s + 'a', s + 'amos', s + 'am'] : [soft(s) + 'o', s + 'e', s + (end === 'er' ? 'emos' : 'imos'), s + 'em'];
  const perf: Four = end === 'ar' ? [hard(s) + 'ei', s + 'ou', s + 'amos', s + 'aram'] : end === 'er' ? [s + 'i', s + 'eu', s + 'emos', s + 'eram'] : [s + 'i', s + 'iu', s + 'imos', s + 'iram'];
  const impf: Four = end === 'ar' ? [s + 'ava', s + 'ava', s + 'ávamos', s + 'avam'] : [s + 'ia', s + 'ia', s + 'íamos', s + 'iam'];
  return {pres: o.pres || pres, perf: o.perf || perf, impf: o.impf || impf};
}
export function formsOf(inf: string, t: Tense): Four {
  const o = ODD[inf] || {}, x = presPerf(inf);
  if (t === 'pres' || t === 'perf' || t === 'impf') return x[t];
  if (t === 'subj') { if (o.subj) return o.subj; const s = x.pres[0].slice(0, -1), v = inf.endsWith('ar') ? 'e' : 'a', y = inf.endsWith('ar') ? hard(s) : s; return [y + v, y + v, y + v + 'mos', y + v + 'm']; }
  if (t === 'cond') { const s = o.fut || inf; return [s + 'ia', s + 'ia', s + 'íamos', s + 'iam']; }
  if (t === 'fut') { const s = o.fut || inf; return [s + 'ei', s + 'á', s + 'emos', s + 'ão']; }
  if (t === 'pinf') return [inf, inf, inf + 'mos', inf.replace(/air$/, 'aír').replace(/uir$/, 'uír') + 'em'];
  const s = x.perf[3].replace(/ram$/, ''), last = s.slice(-1); // both come from the perfeito of eles: fizeram → fizer, fizesse
  if (t === 'fsub') return [s + 'r', s + 'r', s + 'rmos', s + 'rem'].map(f => f.replace(/ír(mos)?$/, 'ir$1')) as Four;
  const open = /^(ser|ir)$/.test(inf) ? 'ô' : ODD[inf]?.perf && last === 'e' ? 'é' : STRESS[last] || last; // tivéssemos, but comêssemos
  return [s + 'sse', s + 'sse', s.slice(0, -1) + open + 'ssemos', s + 'ssem'];
}
export const gerund = (inf: string) => ODD[inf]?.ger || inf.slice(0, -1) + 'ndo';
export const participle = (inf: string) => ODD[inf]?.part || inf.slice(0, -2) + (inf.endsWith('ar') ? 'ado' : 'ido');
/** pago, paga, pagos, pagas */
export const agree = (m: string) => (/o$/.test(m) ? [m, m.slice(0, -1) + 'a', m + 's', m.slice(0, -1) + 'as'] : [m]);
/** Every form of the verb, once. */
export const allForms = (inf: string) => [...new Set([inf, ...TENSES.flatMap(t => formsOf(inf, t)), gerund(inf), ...agree(participle(inf))])];

/** v218: present forms that do not follow the rule (sou, faço, vai). */
export const ODD_PRESENT = new Set(Object.values(ODD).flatMap(o => o.pres || []));
