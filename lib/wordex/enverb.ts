// v199: verb forms of English for the fixed sentences (bankEn.ts). The code makes the forms, so that every answer is checked
// by a rule, and it knows the short and the long form (don't · do not). Pure, no AI.
export type EnTense = 'base' | 'to' | 'ing' | 'pp' | 'pres' | 'past' | 'prescont' | 'pastcont' | 'perf' | 'perfcont' | 'pastperf' | 'will' | 'goingto' | 'willcont' | 'futperf' | 'would' | 'wouldperf'
  | 'prespass' | 'pastpass' | 'perfpass' | 'willpass' | 'contpass' | 'pastperfpass';
// infinitive past participle (one word = the same twice)
const ODD: Record<string, [string, string]> = Object.fromEntries(`be was been|begin began begun|break broke broken|bring brought|build built|buy bought|choose chose chosen|come came come|cost cost|cut cut|do did done|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feel felt|find found|fly flew flown|forget forgot forgotten|get got|give gave given|go went gone|grow grew grown|have had|hear heard|hold held|hurt hurt|keep kept|know knew known|leave left|let let|lie lied|lose lost|make made|meet met|pay paid|put put|read read|ring rang rung|rise rose risen|run ran run|say said|see saw seen|sell sold|send sent|shine shone|sing sang sung|sit sat|sleep slept|speak spoke spoken|spend spent|steal stole stolen|swim swam swum|take took taken|teach taught|tell told|think thought|throw threw thrown|understand understood|wake woke woken|wear wore worn|win won|write wrote written`
  .split('|').map(r => { const [inf, past, pp] = r.split(' '); return [inf, [past, pp || past]]; }));
/** The last consonant is doubled: stop → stopped, run → running. */
const DOUBLE = new Set('stop run get put cut sit swim win let begin forget plan travel'.split(' '));
const cons = (s: string) => /[^aeiou]y$/.test(s);
const first = (inf: string): [string, string] => { const i = inf.indexOf(' '); return i < 0 ? [inf, ''] : [inf.slice(0, i), inf.slice(i)]; };   // get up → get + " up"
export const sForm = (inf: string) => { const [v, rest] = first(inf); return (v === 'be' ? 'is' : v === 'have' ? 'has' : cons(v) ? v.slice(0, -1) + 'ies' : /(s|x|z|ch|sh|o)$/.test(v) ? v + 'es' : v + 's') + rest; };
export const ingForm = (inf: string) => { const [v, rest] = first(inf); return (/ie$/.test(v) ? v.slice(0, -2) + 'ying' : /[^eoy]e$/.test(v) && v !== 'be' ? v.slice(0, -1) + 'ing' : DOUBLE.has(v) ? v + v.slice(-1) + 'ing' : v + 'ing') + rest; };
const ed = (v: string) => (/e$/.test(v) ? v + 'd' : cons(v) ? v.slice(0, -1) + 'ied' : DOUBLE.has(v) ? v + v.slice(-1) + 'ed' : v + 'ed');
export const pastForm = (inf: string) => { const [v, rest] = first(inf); return (ODD[v]?.[0] || ed(v)) + rest; };
export const ppForm = (inf: string) => { const [v, rest] = first(inf); return (ODD[v]?.[1] || ed(v)) + rest; };
/** I · one · more (we, you, they) */
const whoOf = (subject: string) => { const s = subject.toLowerCase(); return s === 'i' ? 0 : /^(we|you|they)$/.test(s) ? 2 : 1; };
const NOT: Record<string, string> = {am: 'am not', will: "won't", can: "can't"};
/** The whole verb: build('see', 'past', 'you', {ask: true}) → "did you see". */
export function build(inf: string, tense: EnTense, subject = 'it', o: {not?: boolean; ask?: boolean} = {}): string {
  const p = whoOf(subject), be = ['am', 'is', 'are'][p], was = p === 2 ? 'were' : 'was', have = p === 1 ? 'has' : 'have', pp = ppForm(inf), ing = ingForm(inf);
  if (tense === 'base') return inf; if (tense === 'to') return 'to ' + inf; if (tense === 'ing') return ing; if (tense === 'pp') return pp;
  const T: Record<Exclude<EnTense, 'base' | 'to' | 'ing' | 'pp'>, string[]> = {
    pres: inf === 'be' ? [be] : o.not || o.ask ? [p === 1 ? 'does' : 'do', inf] : [p === 1 ? sForm(inf) : inf], past: inf === 'be' ? [was] : o.not || o.ask ? ['did', inf] : [pastForm(inf)],
    prescont: [be, ing], pastcont: [was, ing], perf: [have, pp], perfcont: [have, 'been', ing], pastperf: ['had', pp], will: ['will', inf], goingto: [be, 'going to', inf], willcont: ['will', 'be', ing], futperf: ['will', 'have', pp], would: ['would', inf], wouldperf: ['would', 'have', pp],
    prespass: [be, pp], pastpass: [was, pp], perfpass: [have, 'been', pp], willpass: ['will', 'be', pp], contpass: [be, 'being', pp], pastperfpass: ['had', 'been', pp]};
  const [aux, ...rest] = T[tense];
  return [o.not ? NOT[aux] || aux + "n't" : aux, ...(o.ask ? [subject] : []), ...rest].join(' ');
}
/** Other spellings of the same answer that are just as good: long and short forms, British and American. before = the text in front of the gap. */
export function sameEn(answer: string, before = ''): string[] {
  const out = new Set<string>(), add = (x: string) => { if (x !== answer) out.add(x); };
  add(answer.replace(/\bcan't\b/, 'cannot')); add(answer.replace(/\bcan't\b/, 'can not')); add(answer.replace(/\bwon't\b/, 'will not').replace(/\b(\w+)n't\b/, (m, a) => (/^(ca|wo)$/.test(a) ? m : a + ' not')));
  if (/(^|\s)(I|you|he|she|it|we|they)\s$/i.test(before)) {
    const m = /^(am|is|are|has|have|had|will|would)( .+)?$/.exec(answer), short: Record<string, string> = {am: "'m", is: "'s", are: "'re", has: "'s", have: "'ve", had: "'d", will: "'ll", would: "'d"};
    if (m && (m[2] || /^(am|is|are)$/.test(m[1]))) add(short[m[1]] + (m[2] || ''));
  }
  add(answer.replace(/\b(colo|neighbo|favo)ur/, '$1r')); add(answer.replace(/\b(apolog|real|recogn)is/, '$1iz'));
  return [...out];
}
/** Every form of the verb, and the forms learners make by mistake (goed, runing), so that these never count as a typing mistake. */
export const allFormsEn = (inf: string) => { const [v, rest] = first(inf); return [...new Set([inf, sForm(inf), pastForm(inf), ppForm(inf), ingForm(inf), ...['s', 'es', 'ed', 'd', 'ing'].map(x => v + x + rest), ...(cons(v) ? [v.slice(0, -1) + 'ys'] : [])])]; };
