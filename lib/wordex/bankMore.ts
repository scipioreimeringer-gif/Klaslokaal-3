// v195: fixed sentences for the other Dutch grammar (the owner, 27 December 2026: all Dutch grammar, written without the AI of
// the site). A topic is shown only when its sentences are approved: ready in topics.ts and the numbers in APPROVED (bank.ts).
import {mixed, type Exercise} from './check.ts';
import {VERBS} from './bankGap.ts';
import {hash} from './plan.ts';
import type {TopicCode} from './topics.ts';

// nr | topic | level | sentence with {answer} | help: options, or the word and its forms | which explanation
const ROWS = `221|plural|A1|Ik heb twee {zussen}.|zus
222|plural|A1|We hebben vier {stoelen} nodig.|stoel
223|plural|A1|Mijn {kinderen} zitten op school.|kind
224|plural|A1|In de klas staan tien {tafels}.|tafel
225|plural|A1|Ik koop drie {broden}.|brood
226|plural|A1|Er liggen twee {boeken} op tafel.|boek
227|plural|A2|In deze straat staan oude {huizen}.|huis
228|plural|A2|Mijn oma heeft drie {katten}.|kat
229|plural|A2|Ik moet nog twee {brieven} schrijven.|brief
230|plural|A2|In de zomer zijn de {dagen} lang.|dag
231|plural|A2|We hebben veel {foto's} gemaakt.|foto
232|plural|A2|Utrecht en Rotterdam zijn grote {steden}.|stad
233|preposition|A1|Ik woon {in} Utrecht.|in;op;aan
234|preposition|A1|Je jas hangt {aan} de kapstok.|aan;in;om
235|preposition|A1|Het boek ligt {op} de tafel.|op;aan;om
236|preposition|A1|De les begint {om} negen uur.|om;op;in
237|preposition|A1|We gaan {met} de trein.|met;op;aan
238|preposition|A1|Ik ben jarig {in} mei.|in;op;om
239|preposition|A2|Ik wacht {op} de bus.|op;aan;naar
240|preposition|A2|Mijn zoon is bang {voor} honden.|voor;van;met
241|preposition|A2|Ik ben het {met} je eens.|met;van;aan
242|preposition|A2|We kijken vanavond {naar} een film.|naar;op;aan
243|preposition|A2|Ik denk vaak {aan} mijn oma.|aan;op;naar
244|preposition|A2|Mijn man houdt niet {van} vis.|van;met;op
245|comparison|A2|Mijn broer is {groter} dan ik.|groot;groter;grootst
246|comparison|A2|De trein is {sneller} dan de bus.|snel;sneller;snelst
247|comparison|A2|Vandaag is het {warmer} dan gisteren.|warm;warmer;warmst
248|comparison|A2|Deze tas is {goedkoper} dan die andere.|goedkoop;goedkoper;goedkoopst
249|comparison|A2|Mijn nieuwe baan is {leuker} dan mijn oude.|leuk;leuker;leukst
250|comparison|A2|Ik vind thee {lekkerder} dan koffie.|lekker;lekkerder;lekkerst
251|comparison|B1|Dit is het {oudste} huis van de straat.|oud;ouder;oudst
252|comparison|B1|Mijn zus is de {jongste} van ons gezin.|jong;jonger;jongst
253|comparison|B1|Dit is de {duurste} kamer van het hotel.|duur;duurder;duurst
254|comparison|B1|Wat is de {kortste} route naar het station?|kort;korter;kortst
255|comparison|B1|Mijn man kookt {beter} dan ik.|goed;beter;best
256|comparison|B1|Dit jaar heb ik {meer} vakantiedagen dan vorig jaar.|veel;meer;meest
257|demonstrative|A2|Ik vind {deze} jas mooi.|deze;dit
258|demonstrative|A2|Van wie is {dit} boek?|deze;dit
259|demonstrative|A2|Hoeveel kosten {deze} schoenen?|deze;dit
260|demonstrative|A2|Mag ik {dit} brood?|deze;dit
261|demonstrative|A2|Wie is {die} man daar?|die;dat
262|demonstrative|A2|Ken je {dat} meisje daar?|die;dat
263|demonstrative|A2|Woont je zus in {dat} huis?|die;dat
264|demonstrative|A2|Hoe heten {die} kinderen?|die;dat
265|demonstrative|A2|Wat betekent {dit} woord?|deze;dit
266|demonstrative|A2|Is {deze} stoel vrij?|deze;dit
267|demonstrative|A2|Ik heb {dat} programma al gezien.|die;dat
268|demonstrative|A2|Van wie zijn {die} sleutels?|die;dat
269|pronoun|A1|Kun je {me} helpen?|ik;me|0
270|pronoun|A1|Ik bel {hem} vanavond.|hij;hem|0
271|pronoun|A1|Kent je moeder {ons} nog?|wij;ons|0
272|pronoun|A1|Ik zie {haar} elke dag op het werk.|zij;haar|0
273|pronoun|A1|Ga je met {mij} mee?|ik;mij|0
274|pronoun|A2|Dat is {onze} auto.|ons;onze|1
275|pronoun|A2|We verkopen {ons} huis.|ons;onze|1
276|pronoun|A2|Mijn zus zoekt {haar} sleutels.|haar;ze|2
277|pronoun|A2|Mijn broer is {zijn} telefoon kwijt.|zijn;hem|2
278|pronoun|A2|De buren laten {hun} hond uit.|hun;ze|2
279|pronoun|A2|Ik geef {hem} morgen het boek.|hij;hem|0
280|pronoun|A2|We halen {onze} kinderen van school.|ons;onze|1
281|reflexive|A2|Ik voel {me} vandaag niet goed.|zich voelen
282|reflexive|A2|Mijn zoon verveelt {zich}.|zich vervelen
283|reflexive|A2|We moeten {ons} haasten.|zich haasten
284|reflexive|A2|Heb je {je} al aangemeld?|zich aanmelden
285|reflexive|A2|Ik herinner {me} die dag nog goed.|zich herinneren
286|reflexive|A2|De kinderen verheugen {zich} op de vakantie.|zich verheugen
287|reflexive|B1|Ik heb {me} in de datum vergist.|zich vergissen
288|reflexive|B1|Mijn collega ergert {zich} aan het lawaai.|zich ergeren
289|reflexive|B1|We hebben {ons} goed voorbereid.|zich voorbereiden
290|reflexive|B1|Maak {je} geen zorgen.|zich zorgen maken
291|reflexive|B1|Mijn moeder maakt {zich} snel zorgen.|zich zorgen maken
292|reflexive|B1|Ik schaam {me} een beetje.|zich schamen
293|conjunction|A2|Ik blijf thuis, {want} ik ben ziek.|want;omdat|0
294|conjunction|A2|Ik ga niet mee, {omdat} ik moe ben.|want;omdat|0
295|conjunction|A2|Het regent, {dus} ik neem een paraplu mee.|dus;want|1
296|conjunction|A2|Ik wil graag komen, {maar} ik moet werken.|maar;want|1
297|conjunction|A2|Wil je koffie {of} thee?|of;maar|1
298|conjunction|A2|Ik bel je {als} ik thuis ben.|als;dat|1
299|conjunction|B1|We gaan wandelen, {hoewel} het regent.|hoewel;zodat|1
300|conjunction|B1|Ik spaar geld, {zodat} ik een auto kan kopen.|hoewel;zodat|1
301|conjunction|B1|Was je handen {voordat} je gaat eten.|voordat;nadat|1
302|conjunction|B1|Ik woonde in een dorp {toen} ik klein was.|toen;als|2
303|conjunction|B1|Ik weet niet {of} de winkel open is.|of;als|3
304|conjunction|B1|Mijn man kookt, {terwijl} ik de was doe.|terwijl;want|1
305|relative|B1|De man {die} naast ons woont, is arts.|die;dat
306|relative|B1|Het boek {dat} ik lees, is spannend.|die;dat
307|relative|B1|De schoenen {die} ik gisteren kocht, zijn te klein.|die;dat
308|relative|B1|Het huis {dat} op de hoek staat, is te koop.|die;dat
309|relative|B1|Ik heb een collega {die} vijf talen spreekt.|die;dat
310|relative|B1|Is dit het restaurant {dat} je bedoelt?|die;dat
311|relative|B1|De trein {die} om acht uur vertrekt, is altijd vol.|die;dat
312|relative|B1|Het meisje {dat} daar zit, is mijn nichtje.|die;dat
313|relative|B1|Ik zoek een baan {die} bij mij past.|die;dat
314|relative|B1|Waar is het mes {dat} hier lag?|die;dat
315|relative|B1|De kinderen {die} buiten spelen, maken veel lawaai.|die;dat
316|relative|B1|Het bedrijf {dat} mijn vader begon, bestaat nog.|die;dat
317|infinitive|A2|Ik ga naar de winkel {om melk te kopen}.|om;melk;te;kopen
318|infinitive|A2|We gaan naar het park {om te voetballen}.|om;te;voetballen
319|infinitive|A2|Ik leer Nederlands {om een baan te vinden}.|om;een baan;te;vinden
320|infinitive|A2|Ik bel de dokter {om een afspraak te maken}.|om;een afspraak;te;maken
321|infinitive|A2|Mijn zus komt vanavond {om koffie te drinken}.|om;koffie;te;drinken
322|infinitive|A2|Ik heb geen tijd {om te sporten}.|om;te;sporten
323|infinitive|B1|Ik probeer {minder suiker te eten}.|minder suiker;te;eten
324|infinitive|B1|Mijn zoon belooft {op tijd thuis te komen}.|op tijd thuis;te;komen
325|infinitive|B1|Het is niet makkelijk {om een huis te vinden}.|om;een huis;te;vinden
326|infinitive|B1|Ik vind het leuk {om voor vrienden te koken}.|om;voor vrienden;te;koken
327|infinitive|B1|Mijn man vergeet vaak {de lamp uit te doen}.|de lamp;uit;te;doen
328|infinitive|B1|We hopen {volgend jaar te verhuizen}.|volgend jaar;te;verhuizen
329|question|A1|{waar} woon je?|waar;wie
330|question|A1|{hoe} heet je?|hoe;wat
331|question|A1|{wie} is die man?|wie;waar
332|question|A1|{wat} is je telefoonnummer?|wat;hoe
333|question|A1|{wanneer} begint de cursus?|wanneer;wie
334|question|A1|{hoeveel} kost dit brood?|hoeveel;waar
335|question|A2|{waarom} ben je te laat?|waarom;wat
336|question|A2|{welke} trein moet ik nemen?|welke;welk
337|question|A2|{welk} boek lees je nu?|welke;welk
338|question|A2|{hoe} laat is het?|hoe;wat
339|question|A2|{hoelang} woon je al in Nederland?|hoelang;wanneer
340|question|A2|{waar} kom je vandaan?|waar;welk
341|imperative|A2|{doe} de deur even dicht.|doen
342|imperative|A2|{kom} maar binnen.|komen
343|imperative|A2|{neem} nog een koekje.|nemen
344|imperative|A2|{ga} maar zitten.|gaan
345|imperative|A2|{wacht} even op mij.|wachten
346|imperative|A2|{bel} me morgen even.|bellen
347|imperative|A2|{kijk} eens naar deze foto.|kijken
348|imperative|A2|{lees} eerst de tekst.|lezen
349|imperative|A2|{schrijf} je naam op dit papier.|schrijven
350|imperative|A2|{zet} de tas maar op de stoel.|zetten
351|imperative|B1|{wees} voorzichtig op de fiets.|zijn
352|imperative|B1|{vergeet} je sleutels niet.|vergeten
353|conditional|B1|{zou} je me even kunnen helpen?|zal;zou
354|conditional|B1|Ik {zou} graag een afspraak willen maken.|zal;zou
355|conditional|B1|Ik beloof dat ik je morgen {zal} bellen.|zal;zou
356|conditional|B1|Als ik rijk was, {zou} ik een boot kopen.|zal;zou
357|conditional|B1|Als ik jou was, {zou} ik naar de dokter gaan.|zal;zou
358|conditional|B1|Ik weet zeker dat het goed {zal} gaan.|zal;zou
359|conditional|B1|{zal} ik de deur even voor je opendoen?|zal;zou
360|conditional|B1|Zonder mijn fiets {zou} ik nooit op tijd komen.|zal;zou
361|conditional|B1|{zullen} we morgen gaan zwemmen?|zullen;zouden
362|conditional|B1|Mijn ouders {zouden} liever aan zee wonen.|zullen;zouden
363|conditional|B1|Als het niet regende, {zouden} we naar buiten gaan.|zullen;zouden
364|conditional|B1|Ik {zal} het nooit meer doen, dat beloof ik.|zal;zou
365|pluperfect|B1|Toen ik thuiskwam, {hadden} de kinderen al gegeten.
366|pluperfect|B1|Toen we op het station kwamen, {was} de trein al vertrokken.
367|pluperfect|B1|Ik was moe, omdat ik slecht {had} geslapen.
368|pluperfect|B1|Mijn zus {was} al naar huis gegaan toen ik belde.
369|pluperfect|B1|We hadden honger, omdat we niet {hadden} ontbeten.
370|pluperfect|B1|Ik kon niet naar binnen, omdat ik mijn sleutel {had} verloren.
371|pluperfect|B1|Toen de politie kwam, {was} de dief al gevlucht.
372|pluperfect|B1|Voor die reis {had} ik nog nooit gevlogen.
373|pluperfect|B1|Mijn ouders {waren} net verhuisd toen ik werd geboren.
374|pluperfect|B1|De film {was} al begonnen toen we binnenkwamen.
375|pluperfect|B1|Ik {had} de hele dag gewerkt en was erg moe.
376|pluperfect|B1|Toen ik de mail las, {had} mijn collega het probleem al opgelost.
377|passive|B1|De brief {wordt} morgen bezorgd.|nu
378|passive|B1|Dit huis {werd} in 1930 gebouwd.|toen
379|passive|B1|De straat {wordt} elke week schoongemaakt.|nu
380|passive|B1|Gisteren {werd} mijn fiets gestolen.|toen
381|passive|B1|In Brazilië {wordt} Portugees gesproken.|nu
382|passive|B1|Na het ongeluk {werden} twee mensen naar het ziekenhuis gebracht.|toen
383|passive|B1|De uitslag {wordt} vrijdag bekendgemaakt.|nu
384|passive|B1|Vorig jaar {werden} hier twintig huizen gebouwd.|toen
385|passive|B1|Mijn auto {wordt} vandaag gerepareerd.|nu
386|passive|B1|Vroeger {werd} hier kaas gemaakt.|toen
387|passive|B1|Vorige week {werden} onze plannen goedgekeurd.|toen
388|passive|B1|Deze winkel {wordt} volgende maand gesloten.|nu
389|er|A2|{er} staat een man voor de deur.|er;het
390|er|A2|{er} is nog koffie.|er;het
391|er|A2|{het} regent al de hele dag.|er;het
392|er|A2|Is {er} nog brood?|er;het
393|er|A2|{er} zitten dertig mensen in de bus.|er;het
394|er|A2|{het} is vandaag maandag.|er;het
395|er|B1|Hoeveel appels heb je? Ik heb {er} nog vijf.|er;het
396|er|B1|{er} wordt veel gelachen in onze klas.|er;het
397|er|B1|Ik moet {er} nog over nadenken.|er;het
398|er|B1|Wie heeft {het} je verteld?|er;het
399|er|B1|Ik heb {er} geen zin in.|er;het
400|er|B1|{er} is iets mis met mijn telefoon.|er;het`;
export type More = {nr: number; topic: TopicCode; level: string; text: string; key: string; help: string[]; why: number};
export const MORE: More[] = ROWS.split('\n').map(r => { const [nr, topic, level, text, help, why] = r.split('|'), l = (help || '').split(';'); return {nr: Number(nr), topic: ('nl-' + topic) as TopicCode, level, text, help: l, key: ['plural', 'comparison', 'imperative', 'reflexive'].includes(topic) ? l[0] : '', why: Number(why || 0)}; });

/** Every place equally often: the right answer never stands first all the time. The same sentence always has the same order. */
const shuffled = (b: More) => { const l = [...b.help].sort(), n = hash('vast-' + b.nr) % l.length; return [...l.slice(n), ...l.slice(0, n)]; };
/** What a learner writes who knows the ending but not the spelling (huisen, katen, sneler): a mistake against the rule, never a slip of the finger. */
const plainForms = (word: string, endings: string[], target: string) => endings.map(x => word + x).filter(x => x !== target);

const FORM = 'Vul de goede vorm van het woord in.', VERB = 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', HAVE = ['had', 'hadden', 'was', 'waren', 'heb', 'heeft', 'hebben', 'ben', 'is', 'zijn'];
const WHY: Partial<Record<TopicCode, string[]>> = {
  'nl-demonstrative': ['“Deze” en “die” bij een de-woord of meervoud, “dit” en “dat” bij een het-woord.'],
  'nl-pronoun': ['Is de persoon niet het onderwerp van de zin? Dan: me, je, hem, haar, ons, jullie, hen.', '“Onze” bij een de-woord of meervoud, “ons” bij een het-woord.', 'Van wie is het? Mijn, je, zijn, haar, ons of onze, jullie, hun.'],
  'nl-conjunction': ['“Want” en “omdat” geven een reden. Na “omdat” staat het werkwoord achteraan, na “want” niet.', 'Let op wat het woord betekent: {0}.', '“Toen” voor één keer of een periode in het verleden, “als” voor nu, later of elke keer.', '“Of” na iets wat je niet weet of vraagt, “als” bij een voorwaarde.'],
  'nl-relative': ['“Die” bij een de-woord of meervoud, “dat” bij een het-woord.'],
  'nl-question': ['Wie: een persoon. Wat: een ding. Waar: een plaats. Wanneer: een tijd. Waarom: een reden. “Welk” bij een het-woord, “welke” bij de andere.'],
  'nl-conditional': ['“Zal” en “zullen” bij een belofte, een voorstel of iets zekers. “Zou” en “zouden” bij een beleefde vraag, een wens of iets wat niet echt zo is.'],
  'nl-er': ['“Er” als er iets is of gebeurt, bij een aantal en bij een voorzetsel. “Het” bij het weer, de tijd of iets wat je al kent.'],
};
/** What the conjunctions say, for the explanation. */
const SAYS: Record<string, string> = {dus: 'dus = gevolg', maar: 'maar = tegenstelling', of: 'of = keuze', als: 'als = moment of voorwaarde', hoewel: 'hoewel = tegenstelling', zodat: 'zodat = doel of gevolg', voordat: 'voordat = eerder', terwijl: 'terwijl = tegelijk'};
export function moreExercise(b: More): Exercise {
  const target = b.text.replace(/^.*\{([^}]+)\}.*$/, '$1'), sentence = b.text.replace(/\{[^}]+\}/, '___'), [first] = b.help, whole = b.text.replace(/[{}]/g, '');
  const out = (x: Partial<Exercise> & Pick<Exercise, 'form' | 'instruction' | 'notes'>): Exercise => ({vocab_id: null, term: b.key || target, topic: b.topic, variant: 'vast-' + b.nr, sentence, cue: '', hints: [], options: [], forms: [], extra: {}, ...x, answers: [[target]]});
  switch (b.topic) {
    case 'nl-plural': return out({form: 'inflect', instruction: FORM, cue: first, hints: ['meervoud'], forms: [first, target, ...plainForms(first, ['en', 's', 'eren'], target)], notes: [{k: 'Het meervoud van {0} is {1}.', a: [first, target]}]});
    case 'nl-comparison': return out({form: 'inflect', instruction: FORM, cue: first, forms: [...new Set([...b.help, b.help[2] + 'e', target, ...plainForms(first, ['er', 'st', 'ste'], target)])], notes: [{k: 'Vergelijken: {0}, {1}, {2}.', a: b.help}]});
    case 'nl-imperative': return out({form: 'conjugate', instruction: VERB, cue: first, forms: [...new Set([target, first, ...(VERBS[first]?.present.map(x => x![0]) || [])])], notes: [{k: 'Zo vraag je iemand iets te doen: {0}.', a: [target]}]});
    case 'nl-pluperfect': return out({form: 'conjugate', instruction: 'Vul de goede vorm van hebben of zijn in.', cue: 'hebben / zijn', hints: ['verleden tijd'], forms: HAVE, notes: [{k: 'Het was al gebeurd voor iets anders in het verleden: had of was, met een voltooid deelwoord.'}]});
    case 'nl-passive': return out({form: 'conjugate', instruction: VERB, cue: 'worden', hints: [first === 'nu' ? 'tegenwoordige tijd' : 'verleden tijd'], forms: ['word', 'wordt', 'worden', 'werd', 'werden'], notes: [{k: 'Niet wie het doet is belangrijk, maar wat er gebeurt: worden met een voltooid deelwoord. Nu: wordt, worden. Vroeger: werd, werden.'}]});
    case 'nl-infinitive': { const [a, ...rest] = b.help, inf = rest.pop()!; return out({form: 'order', instruction: 'Maak de zin af. Gebruik alleen deze woorden.', cue: mixed(a, rest, inf).join(' / '), forms: [inf], extra: {inf}, notes: [{k: '“Te” staat direct voor het hele werkwoord, achteraan: {0}.', a: [target]}]}); }
    case 'nl-reflexive': return out({form: 'choice', instruction: 'Kies het goede woord.', cue: first, options: ['me', 'je', 'zich', 'ons'], notes: [{k: '{0}: ik … me, jij … je, hij of zij … zich, wij … ons.', a: [first]}]});
    case 'nl-preposition': return out({form: 'choice', instruction: 'Kies het goede woord.', options: shuffled(b), notes: [{k: 'Zo zeg je het: {0}', a: [whole]}]});
    default: return out({form: 'choice', instruction: 'Kies het goede woord.', options: shuffled(b), notes: [{k: WHY[b.topic]![b.why], a: [SAYS[target] || '']}]});
  }
}
