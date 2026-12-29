// v216: verb forms of German for the fixed sentences (bankDe.ts). The code makes the forms, so that every answer is checked by a
// rule and another form of the same verb is never taken for a typing mistake. Pure, no AI.
//   pres · past · konj1 · konj2 = the verb in a main clause (rufe … an: without "an") · sub = at the end of a clause (anrufe)
//   pp = participle · imp = imperative · pquam = gegessen hatte · kperf = gegessen hätte · wuerde = helfen würde
export type DeTense = 'base' | 'pres' | 'sub' | 'past' | 'konj1' | 'konj2' | 'pp' | 'imp' | 'pquam' | 'kperf' | 'wuerde';
// infinitive · du · er · past (er) · participle · sein (Z) or haben
const ODD: Record<string, {du: string; er: string; past: string; pp: string; sein: boolean}> = Object.fromEntries(`sein bist ist war gewesen Z|haben hast hat hatte gehabt|werden wirst wird wurde geworden Z|können kannst kann konnte gekonnt|müssen musst muss musste gemusst|dürfen darfst darf durfte gedurft|wollen willst will wollte gewollt|sollen sollst soll sollte gesollt|mögen magst mag mochte gemocht|wissen weißt weiß wusste gewusst
fahren fährst fährt fuhr gefahren Z|sprechen sprichst spricht sprach gesprochen|essen isst isst aß gegessen|schlafen schläfst schläft schlief geschlafen|lesen liest liest las gelesen|treffen triffst trifft traf getroffen|sehen siehst sieht sah gesehen|nehmen nimmst nimmt nahm genommen|helfen hilfst hilft half geholfen|tragen trägst trägt trug getragen|laufen läufst läuft lief gelaufen Z|geben gibst gibt gab gegeben|fallen fällst fällt fiel gefallen Z|fangen fängst fängt fing gefangen|laden lädst lädt lud geladen|wachsen wächst wächst wuchs gewachsen Z|vergessen vergisst vergisst vergaß vergessen|lassen lässt lässt ließ gelassen|halten hältst hält hielt gehalten|gefallen gefällst gefällt gefiel gefallen|waschen wäschst wäscht wusch gewaschen|schlagen schlägst schlägt schlug geschlagen|sterben stirbst stirbt starb gestorben Z|werfen wirfst wirft warf geworfen|empfehlen empfiehlst empfiehlt empfahl empfohlen|stehlen stiehlst stiehlt stahl gestohlen|brechen brichst bricht brach gebrochen
beginnen beginnst beginnt begann begonnen|heißen heißt heißt hieß geheißen|kommen kommst kommt kam gekommen Z|bekommen bekommst bekommt bekam bekommen|gehen gehst geht ging gegangen Z|stehen stehst steht stand gestanden|bestehen bestehst besteht bestand bestanden|verstehen verstehst versteht verstand verstanden|trinken trinkst trinkt trank getrunken|rufen rufst ruft rief gerufen|schreiben schreibst schreibt schrieb geschrieben|verlieren verlierst verliert verlor verloren|finden findest findet fand gefunden|bleiben bleibst bleibt blieb geblieben Z|ziehen ziehst zieht zog gezogen|bringen bringst bringt brachte gebracht|denken denkst denkt dachte gedacht|kennen kennst kennt kannte gekannt|liegen liegst liegt lag gelegen|sitzen sitzt sitzt saß gesessen|schwimmen schwimmst schwimmt schwamm geschwommen Z|fliegen fliegst fliegt flog geflogen Z|singen singst singt sang gesungen|schließen schließt schließt schloss geschlossen|steigen steigst steigt stieg gestiegen Z|tun tust tut tat getan|entscheiden entscheidest entscheidet entschied entschieden|bitten bittest bittet bat gebeten|gewinnen gewinnst gewinnt gewann gewonnen|springen springst springt sprang gesprungen Z|reiten reitest reitet ritt geritten Z|leihen leihst leiht lieh geliehen|scheinen scheinst scheint schien geschienen|bieten bietest bietet bot geboten|frieren frierst friert fror gefroren|schneiden schneidest schneidet schnitt geschnitten|verbieten verbietest verbietet verbot verboten|nennen nennst nennt nannte genannt`
  .split(/[|\n]/).map(r => { const [inf, du, er, past, pp, z] = r.split(' '); return [inf, {du, er, past, pp, sein: z === 'Z'}]; }));
const MODAL = new Set(['können', 'müssen', 'dürfen', 'wollen', 'sollen', 'mögen', 'wissen']);
const KONJ2: Record<string, string> = {sein: 'wäre', haben: 'hätte', werden: 'würde', können: 'könnte', müssen: 'müsste', dürfen: 'dürfte', mögen: 'möchte', wissen: 'wüsste', kommen: 'käme', gehen: 'ginge', geben: 'gäbe', lassen: 'ließe'};
/** Verbs with a loose first part and sein: aufstehen, umziehen (to another house). */
const SEIN = new Set(['aufstehen', 'umziehen', 'ausziehen', 'einziehen', 'aufwachen', 'passieren', 'reisen', 'wandern']);
const LOOSE = /^(zurück|voran|vorbei|vor|weg|auf|aus|ab|an|ein|mit|um|zu|nach|statt|teil|fern|kennen|los)(?=\p{L}{4,}$)/u, WHOLE = /^(antworten|arbeiten|anteil|umarmen|zucken|mieten|nachen|einigen|umgeben|enden|abonnieren)$|ieren$/;
/** sich freuen → freuen · anrufen → an + rufen */
export function partsOf(inf: string): {part: string; base: string} {
  const v = inf.replace(/^sich /, ''), hit = !ODD[v] && !WHOLE.test(v) ? LOOSE.exec(v) : null;
  return hit ? {part: hit[1], base: v.slice(hit[1].length)} : {part: '', base: v};
}
const stemOf = (b: string) => (/(e[lr]|[^e])n$/.test(b) && !/en$/.test(b) ? b.slice(0, -1) : b.replace(/en$/, ''));
/** arbeit-et, öffn-et, but lern-t */
const needsE = (stem: string) => /[td]$/.test(stem) || /[^aeiouäöülrh][nm]$/.test(stem) && !/[nm][nm]$/.test(stem);
/** ich 0 · du 1 · er 2 · wir 3 · ihr 4 · sie, Sie 5 */
const whoOf = (subject: string) => { const s = subject.toLowerCase(); return s === 'ich' ? 0 : s === 'du' ? 1 : s === 'wir' ? 3 : s === 'ihr' ? 4 : s === 'sie' || /^(die|deine|meine|eure|unsere) (kinder|eltern|leute|freunde)$/.test(s) ? 5 : 2; };
function present(b: string, p: number): string {
  const o = ODD[b], stem = stemOf(b), e = needsE(stem) ? 'e' : '';
  if (b === 'sein') return ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'][p];
  if (p === 3 || p === 5) return b; if (p === 4) return stem + e + 't';
  if (p === 0) return MODAL.has(b) && b !== 'wissen' || b === 'wissen' ? o.er : b === 'haben' ? 'habe' : (/el$/.test(stem) ? stem.slice(0, -2) + 'l' : stem) + 'e';
  if (o) return p === 1 ? o.du : o.er;
  return p === 1 ? stem + (/[sßzx]$/.test(stem) ? 't' : e + 'st') : stem + e + 't';
}
/** The endings of the past; also for hätte, könnte. */
function withEnding(f: string, p: number): string {
  if (p === 0 || p === 2) return f; if (/e$/.test(f)) return f + ['', 'st', '', 'n', 't', 'n'][p];
  return f + ['', /[tdsßz]$/.test(f) ? 'est' : 'st', '', 'en', /[td]$/.test(f) ? 'et' : 't', 'en'][p];
}
const pastOf = (b: string) => { if (ODD[b]) return ODD[b].past; const s = stemOf(b); return s + (needsE(s) ? 'ete' : 'te'); };
const konj1 = (b: string, p: number) => (b === 'sein' ? ['sei', 'seist', 'sei', 'seien', 'seiet', 'seien'][p] : withEnding(stemOf(b) + 'e', p));
const konj2 = (b: string, p: number) => withEnding(KONJ2[b] || pastOf(b), p);
export function ppForm(inf: string): string {
  const {part, base} = partsOf(inf), o = ODD[base], s = stemOf(base);
  return part + (o ? o.pp : (/^(be|ver|er|ent|zer|ge|miss|emp|unter|über|wieder)(?=\p{L}{3,}en$)/u.test(base) || /ieren$/.test(base) ? '' : 'ge') + s + (needsE(s) ? 'et' : 't'));
}
export const isSein = (inf: string) => { const {part, base} = partsOf(inf); return SEIN.has(part + base) || !!ODD[base]?.sein; };
function imperative(b: string, p: number): string {
  if (p === 5) return b === 'sein' ? 'seien' : b; if (p === 4) return present(b, 4);
  if (b === 'sein') return 'sei'; if (b === 'haben') return 'hab'; const o = ODD[b], s = stemOf(b);
  if (o && /e/.test(s) && /i/.test(o.du) && !/[aeiou]i/.test(o.du.slice(0, 3)) && b !== 'werden') return /s$/.test(s) ? o.du.replace(/t$/, '') : o.du.replace(/st$/, '');   // gib, lies, iss
  return s + (needsE(s) ? 'e' : '');
}
/** The verb in the asked form: build('anrufen', 'pres', 'ich') → "rufe" (an stands in the sentence). */
export function build(inf: string, tense: DeTense, subject = 'er', o: {ask?: boolean} = {}): string {
  const p = whoOf(subject), {part, base} = partsOf(inf), whole = part + base, aux = isSein(inf) ? 'sein' : 'haben';
  const f = tense === 'base' ? whole : tense === 'pp' ? ppForm(inf) : tense === 'imp' ? imperative(base, p) : tense === 'pres' ? present(base, p) : tense === 'sub' ? part + present(base, p) : tense === 'past' ? withEnding(pastOf(base), p)
    : tense === 'konj1' ? konj1(base, p) : tense === 'konj2' ? konj2(base, p) : tense === 'wuerde' ? `${whole} ${withEnding('würde', p)}` : `${ppForm(inf)} ${tense === 'pquam' ? withEnding(pastOf(aux), p) : konj2(aux, p)}`;
  return o.ask ? `${f} ${subject}` : f;
}
/** Other spellings that are just as good: heisst, fuer, zuhause, gerne. */
export function sameDe(answer: string): string[] {
  const out = new Set<string>(), add = (x: string) => { if (x !== answer) out.add(x); };
  const ss = answer.replace(/ß/g, 'ss'), wide = (s: string) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue');
  add(ss); add(wide(answer)); add(wide(ss)); add(answer.replace(/\bzu Hause\b/, 'zuhause')); add(answer.replace(/^gern$/, 'gerne')); add(answer.replace(/^sodass$/, 'so dass'));
  return [...out];
}
const bare = (s: string) => s.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
/** Every form of the verb, and the forms learners make by mistake (er fahrt, gegeht): these never count as a typing mistake. */
export function allFormsDe(inf: string): string[] {
  const {part, base} = partsOf(inf), who = ['ich', 'du', 'er', 'wir', 'ihr', 'sie'], s = stemOf(base), out = new Set([part + base, base, ppForm(inf), 'ge' + s + 't', 'ge' + s + 'en', part + 'ge' + s + 't', part + 'zu' + base, s, s + 'e', s + 't', s + 'st', s + 'et', s + 'te', s + 'est']);
  for (const w of who) for (const t of ['pres', 'past', 'konj1', 'konj2', 'imp'] as DeTense[]) { const f = build(part + base, t, w); out.add(f); out.add(bare(f)); if (part) out.add(part + f); }
  for (const x of 'hat habe hatte hatten hätte hätten hast hattest hättest ist war waren wäre wären warst wärst ware waren wurde würde wurden würden wurdest würdest'.split(' ')) out.add(x);   // gegessen hat, helfen wurde
  return [...out].filter(Boolean);
}
/** What a form is: a modal, war/hatte/konnte (pastbe), another past, a participle, a present or an infinitive. Only the verbs of the list. */
const KINDS = new Map<string, Set<string>>(), CHANGED = new Set<string>();
for (const [b, o] of Object.entries(ODD)) {
  const add = (f: string, k: string) => KINDS.set(f, (KINDS.get(f) || new Set()).add(k)), modal = MODAL.has(b) && b !== 'wissen', small = modal || b === 'sein' || b === 'haben';
  add(b, 'inf'); add(o.pp, 'pp');
  for (let p = 0; p < 6; p++) { add(present(b, p), modal ? 'modal' : 'pres'); add(withEnding(o.past, p), 'past'); if (small) add(withEnding(o.past, p), 'pastbe'); }
  if (!small && b !== 'werden' && o.er !== present(b, 4) && !needsE(stemOf(b)) || ['laden', 'halten', 'gelten', 'raten', 'treten', 'werden'].includes(b)) CHANGED.add(o.du).add(o.er);
}
export const kindsOf = (w: string): string[] => [...(KINDS.get(w) || [])];
/** fährt, isst, liest: the vowel changes with du and er. */
export const vowelChange = (w: string) => CHANGED.has(w);
