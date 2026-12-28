// v192: fixed sentences for the nine grammar topics with a gap (the owner, 27 December 2026: "Ja, alle grammatica"), written
// without the AI of the site. Which ones a learner may get: APPROVED in bank.ts. Pure, no AI. Never change a number.
import {allows, nearFor, type Near} from './near.ts';
import {EVERYDAY} from './everyday.ts';
import {verbFacts, type Plan, type Verb} from './plan.ts';
import type {Exercise} from './check.ts';
import type {TopicCode} from './topics.ts';

// infinitive (part|rest when separable): ik · hij · past (one) · past (several) · participle · hebben or zijn
const MORE = `sluiten sluit sluit sloot sloten gesloten H|begrijpen begrijp begrijpt begreep begrepen begrepen H|beginnen begin begint begon begonnen begonnen Z|heten heet heet heette heetten geheten H
spreken spreek spreekt sprak spraken gesproken H|vergeten vergeet vergeet vergat vergaten vergeten H/Z|kosten kost kost kostte kostten gekost H|vertrekken vertrek vertrekt vertrok vertrokken vertrokken Z
vinden vind vindt vond vonden gevonden H|regenen regen regent regende regenden geregend H|duren duur duurt duurde duurden geduurd H|zijn ben is was waren geweest Z
staan sta staat stond stonden gestaan H|vertellen vertel vertelt vertelde vertelden verteld H|missen mis mist miste misten gemist H|zitten zit zit zat zaten gezeten H
verdienen verdien verdient verdiende verdienden verdiend H|leren leer leert leerde leerden geleerd H|zien zie ziet zag zagen gezien H|schilderen schilder schildert schilderde schilderden geschilderd H
verhuizen verhuis verhuist verhuisde verhuisden verhuisd Z|geven geef geeft gaf gaven gegeven H|reageren reageer reageert reageerde reageerden gereageerd H|bakken bak bakt bakte bakten gebakken H|vriezen vries vriest vroor vroren gevroren H
op/staan sta staat stond stonden opgestaan Z|op/bellen bel belt belde belden opgebeld H|aan/komen kom komt kwam kwamen aangekomen Z|dicht/doen doe doet deed deden dichtgedaan H
op/ruimen ruim ruimt ruimde ruimden opgeruimd H|schoon/maken maak maakt maakte maakten schoongemaakt H|aan/trekken trek trekt trok trokken aangetrokken H|uit/doen doe doet deed deden uitgedaan H
op/halen haal haalt haalde haalden opgehaald H|mee/nemen neem neemt nam namen meegenomen H|uit/nodigen nodig nodigt nodigde nodigden uitgenodigd H|in/vullen vul vult vulde vulden ingevuld H
open/gaan ga gaat ging gingen opengegaan Z|uit/geven geef geeft gaf gaven uitgegeven H|in/schrijven schrijf schrijft schreef schreven ingeschreven H|op/passen pas past paste pasten opgepast H
uit/leggen leg legt legde legden uitgelegd H|uit/zetten zet zet zette zetten uitgezet H|op/stijgen stijg stijgt steeg stegen opgestegen Z|uit/stellen stel stelt stelde stelden uitgesteld H`;
export const VERBS: Record<string, Verb> = {...EVERYDAY, ...Object.fromEntries(MORE.split(/[|\n]/).map(r => {
  const [name, ik, hij, sg, pl, participle, aux] = r.trim().split(' '), [part, rest] = name.includes('/') ? name.split('/') : ['', name], inf = part + rest, two = (f: string) => (part ? [f, part] : [f]);
  return [inf, {inf, part, reflexive: false, prep: '', aux, present: [two(ik), two(inf === 'zijn' ? 'bent' : hij), two(hij), two(rest)], pastSg: two(sg), pastPl: two(pl), participle}];
}))};
// ik · jij · hij · wij · past (one) · past (several)
const MODALS: Record<string, string[]> = {kunnen: ['kan', 'kunt', 'kan', 'kunnen', 'kon', 'konden'], moeten: ['moet', 'moet', 'moet', 'moeten', 'moest', 'moesten'], willen: ['wil', 'wilt', 'wil', 'willen', 'wilde', 'wilden'], mogen: ['mag', 'mag', 'mag', 'mogen', 'mocht', 'mochten']};
const WHO_NL = ['ik', 'jij', 'hij / zij', 'wij / zij'], AUX = ['heb', 'hebt', 'heeft', 'hebben', 'ben', 'bent', 'is', 'zijn'], VERB = 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.';

// nr | topic | level | sentence with {answer} | verb, noun or adjective | person (0 ik · 1 jij · 2 one · 3 several) | also right
const ROWS = `41|present|A1|Mijn zus {woont} in Utrecht.|wonen|2
42|present|A1|Ik {werk} in een ziekenhuis.|werken|0
43|present|A1|Mijn vader {drinkt} geen koffie.|drinken|2
44|present|A1|Ik {koop} mijn brood altijd bij de bakker.|kopen|0
45|present|A1|De winkel {sluit} om zes uur.|sluiten|2
46|present|A1|Mijn dochter {slaapt} nog.|slapen|2
47|present|A1|Ik {begrijp} de vraag niet.|begrijpen|0
48|present|A1|De les {begint} om negen uur.|beginnen|2
49|present|A1|Hoe {heet} je nieuwe buurman?|heten|2
50|present|A1|Uit welk land {kom} je?|komen|1
51|present|A2|Mijn collega {spreekt} goed Spaans.|spreken|2
52|present|A2|Ik {vergeet} altijd mijn sleutels.|vergeten|0
53|present|A2|Deze jas {kost} tachtig euro.|kosten|2
54|present|A2|De trein {vertrekt} over vijf minuten.|vertrekken|2
55|present|A2|Mijn zoon {zoekt} een bijbaan.|zoeken|2
56|present|A2|Wat {vind} je van deze schoenen?|vinden|1
57|present|A2|Ik {betaal} meestal met mijn telefoon.|betalen|0
58|present|A2|De dokter {belt} morgen met de uitslag.|bellen|2
59|present|A2|Het {regent} al de hele week.|regenen|2
60|present|A2|Hoe lang {duurt} de film?|duren|2
61|past|A2|Gisteren {was} ik de hele dag thuis.|zijn|0
62|past|A2|Vorige week {hadden} we bezoek uit Spanje.|hebben|3
63|past|A2|Vroeger {woonde} mijn oma op een boerderij.|wonen|2
64|past|A2|Gisteravond {keken} we naar een oude film.|kijken|3
65|past|A2|Vorig jaar {werkte} mijn broer nog in een restaurant.|werken|2
66|past|A2|Toen ik klein was, {speelde} ik vaak buiten.|spelen|0
67|past|A2|Afgelopen zaterdag {gingen} we naar het strand.|gaan|3
68|past|A2|Gisteren {kookte} mijn man voor tien mensen.|koken|2
69|past|A2|Vanochtend {stond} er een lange rij bij de bakker.|staan|2
70|past|A2|Vorige zomer {regende} het bijna elke dag.|regenen|2
71|past|B1|Vroeger {fietsten} we elke dag naar school.|fietsen|3
72|past|B1|In onze vorige vakantie {sliepen} we in een tent.|slapen|3
73|past|B1|Vroeger {vertelde} mijn opa altijd spannende verhalen.|vertellen|2
74|past|B1|Gisteren {miste} ik de laatste bus.|missen|0
75|past|B1|De film {begon} gisteren een kwartier te laat.|beginnen|2
76|past|B1|Vorige week {kreeg} mijn zus een nieuwe laptop van haar werk.|krijgen|2
77|past|B1|Toen de telefoon ging, {zaten} we net aan tafel.|zitten|3
78|past|B1|In mijn vorige baan {verdiende} ik minder.|verdienen|0
79|past|B1|Gisteren {brachten} we de kinderen naar opa en oma.|brengen|3
80|past|B1|Vroeger {leerde} ik op school ook Frans.|leren|0
81|participle|A2|Ik heb vannacht slecht {geslapen}.|slapen
82|participle|A2|We hebben gisteren pizza {gegeten}.|eten
83|participle|A2|Heb je de krant al {gelezen}?|lezen
84|participle|A2|Mijn broer heeft een nieuwe auto {gekocht}.|kopen
85|participle|A2|We zijn met de trein naar Parijs {gegaan}.|gaan
86|participle|A2|Ik heb mijn moeder vanmorgen {gebeld}.|bellen
87|participle|A2|Mijn collega heeft vandaag thuis {gewerkt}.|werken
88|participle|A2|Heb je mijn sleutels {gezien}?|zien
89|participle|A2|De kinderen hebben de hele middag buiten {gespeeld}.|spelen
90|participle|A2|Ik heb een grote pan soep {gemaakt}.|maken
91|participle|B1|De trein is al {vertrokken}.|vertrekken
92|participle|B1|Mijn zoon heeft eindelijk zijn diploma {gehaald}.|halen
93|participle|B1|We hebben het hele huis {geschilderd}.|schilderen
94|participle|B1|Mijn ouders zijn vorig jaar {verhuisd}.|verhuizen
95|participle|B1|Ik heb de rekening gisteren {betaald}.|betalen
96|participle|B1|De huisarts heeft me een ander medicijn {gegeven}.|geven
97|participle|B1|Mijn huisbaas heeft nog niet op mijn mail {gereageerd}.|reageren
98|participle|B1|Wie heeft deze taart {gebakken}?|bakken
99|participle|B1|Het heeft vannacht {gevroren}.|vriezen
100|participle|B1|We hebben een uur op de bus {gewacht}.|wachten
101|aux|A2|Ik {ben} vanmorgen met de fiets gekomen.|komen|0
102|aux|A2|We {hebben} gisteren in een restaurant gegeten.|eten|3
103|aux|A2|Mijn zus {is} al naar huis gegaan.|gaan|2
104|aux|A2|Ik {heb} een cadeau voor je gekocht.|kopen|0
105|aux|A2|De kinderen {zijn} de hele dag thuis gebleven.|blijven|3
106|aux|A2|Mijn man {heeft} vandaag de afwas gedaan.|doen|2
107|aux|A2|De bus {is} net vertrokken.|vertrekken|2
108|aux|A2|Ik {heb} vandaag te veel koffie gedronken.|drinken|0
109|aux|A2|Mijn ouders {zijn} gisteren in Nederland aangekomen.|aankomen|3
110|aux|A2|We {hebben} de hele avond gepraat.|praten|3
111|aux|B1|Mijn dochter {is} gisteren tien geworden.|worden|2
112|aux|B1|Ik {ben} met een nieuwe cursus begonnen.|beginnen|0
113|aux|B1|De prijzen {zijn} weer gestegen.|stijgen|3
114|aux|B1|Ik {heb} de hele nacht gehoest.|hoesten|0
115|aux|B1|Mijn vader {is} vorig jaar gestopt met roken.|stoppen|2
116|aux|B1|We {hebben} twee uur in de file gestaan.|staan|3
117|aux|B1|Mijn vriendin {heeft} haar been gebroken.|breken|2
118|aux|B1|Mijn telefoon {is} op de grond gevallen.|vallen|2
119|aux|B1|De politie {heeft} de dief gepakt.|pakken|2
120|aux|B1|Onze vrienden {zijn} naar een dorp verhuisd.|verhuizen|3
121|separable|A1|Ik {sta} elke dag om zeven uur {op}.|opstaan|0
122|separable|A1|Mijn zus {belt} me vanavond {op}.|opbellen|2
123|separable|A1|De trein {komt} om tien uur {aan}.|aankomen|2
124|separable|A1|Ik {doe} de deur {dicht}.|dichtdoen|0
125|separable|A1|We {ruimen} vandaag de keuken {op}.|opruimen|3
126|separable|A1|Mijn man {maakt} de badkamer {schoon}.|schoonmaken|2
127|separable|A1|Ik {trek} mijn jas {aan}.|aantrekken|0
128|separable|A1|De kinderen {doen} de lamp {uit}.|uitdoen|3
129|separable|A1|Ik {haal} de kinderen om drie uur {op}.|ophalen|0
130|separable|A1|Mijn zoon {neemt} een vriend {mee}.|meenemen|2
131|separable|A2|Ik {nodig} al mijn collega's {uit}.|uitnodigen|0
132|separable|A2|Mijn dochter {vult} het formulier {in}.|invullen|2
133|separable|A2|De winkel {gaat} om negen uur {open}.|opengaan|2
134|separable|A2|We {geven} te veel geld {uit}.|uitgeven|3
135|separable|A2|Ik {schrijf} me morgen {in} voor de cursus.|inschrijven|0
136|separable|A2|Mijn ouders {passen} vanavond {op}.|oppassen|3
137|separable|A2|De docent {legt} de oefening nog een keer {uit}.|uitleggen|2
138|separable|A2|Ik {zet} 's avonds mijn telefoon {uit}.|uitzetten|0
139|separable|A2|Het vliegtuig {stijgt} over een uur {op}.|opstijgen|2
140|separable|A2|Mijn collega {stelt} de vergadering {uit}.|uitstellen|2
141|modal|A1|Ik {kan} goed zwemmen.|kunnen|0
142|modal|A1|Mijn zoon {wil} een hond hebben.|willen|2
143|modal|A1|Ik {moet} morgen vroeg opstaan.|moeten|0
144|modal|A1|Je {mag} hier niet roken.|mogen|1
145|modal|A1|Mijn oma {kan} niet goed lopen.|kunnen|2
146|modal|A1|Ik {wil} graag Nederlands leren.|willen|0
147|modal|A1|Mijn dochter {mag} tot negen uur opblijven.|mogen|2
148|modal|A1|Mijn man {moet} vandaag werken.|moeten|2
149|modal|A1|Je {moet} eerst je handen wassen.|moeten|1
150|modal|A1|Ik {kan} je niet goed horen.|kunnen|0
151|modal|A2|Wanneer {kun} je langskomen?|kunnen|1|kan
152|modal|A2|Mijn man {wil} een andere baan zoeken.|willen|2
153|modal|A2|U {moet} dit formulier invullen.|moeten|2
154|modal|A2|Ik {mag} van de dokter niet sporten.|mogen|0
155|modal|A2|Je {mag} hier maar een uur parkeren.|mogen|1
156|modal|A2|Mijn collega {kan} morgen niet komen.|kunnen|2
157|modal|A2|Waarom {wil} je verhuizen?|willen|1
158|modal|A2|Ik {moet} nog een cadeau kopen.|moeten|0
159|modal|A2|Een kind van drie {mag} gratis met de trein reizen.|mogen|2
160|modal|A2|Mijn buurman {kan} heel goed koken.|kunnen|2
161|article|A1|Waar is {het} station?|station
162|article|A1|Ik doe {de} deur open.|deur
163|article|A1|We eten in {de} keuken.|keuken
164|article|A1|Ik lees {het} boek voor de les.|boek
165|article|A1|Waar staat {de} auto?|auto
166|article|A1|Is {het} raam dicht?|raam
167|article|A1|Je jas ligt op {het} bed.|bed
168|article|A1|Ik zet de melk in {de} koelkast.|koelkast
169|article|A1|Hoe laat begint {het} feest?|feest
170|article|A1|Wat kost {de} tafel?|tafel
171|article|A2|Ik weet {het} antwoord niet.|antwoord
172|article|A2|Heb jij {de} sleutel van de voordeur?|sleutel
173|article|A2|We gaan vandaag naar {het} strand.|strand
174|article|A2|Kun je {de} rekening betalen?|rekening
175|article|A2|Ik heb {het} formulier al ingevuld.|formulier
176|article|A2|Ik moet {de} afspraak verzetten.|afspraak
177|article|A2|Ik vind {het} eten hier erg lekker.|eten
178|article|A2|De kat zit onder {de} bank.|bank
179|article|A2|Wat is {het} verschil tussen deze telefoons?|verschil
180|article|A2|Kun je {de} verwarming uitzetten?|verwarming
181|adjective|A1|Ik heb een {nieuwe} fiets.|nieuw
182|adjective|A1|We wonen in een {klein} huis.|klein
183|adjective|A1|De soep is {warm}.|warm
184|adjective|A1|Ik zoek een {rode} jas.|rood
185|adjective|A1|Dat is een {mooi} boek.|mooi
186|adjective|A1|De straat is erg {druk}.|druk
187|adjective|A1|We kopen het {grote} bed.|groot
188|adjective|A1|Mijn zus heeft {bruine} ogen.|bruin
189|adjective|A1|Dat is een {goed} idee.|goed
190|adjective|A1|Ik wil een {dikke} trui kopen.|dik
191|adjective|A2|We zoeken een {goedkope} woning.|goedkoop
192|adjective|A2|Het is vandaag een {belangrijke} dag.|belangrijk
193|adjective|A2|Mijn broer werkt bij een {internationaal} bedrijf.|internationaal
194|adjective|A2|Mijn {oude} telefoon is kapot.|oud
195|adjective|A2|Dat {zwarte} jasje staat je goed.|zwart
196|adjective|A2|Ik had vannacht een {vreemde} droom.|vreemd
197|adjective|A2|In onze straat zit een {gezellig} café.|gezellig
198|adjective|A2|Nederland heeft geen {hoge} bergen.|hoog
199|adjective|A2|Het examen was erg {moeilijk}.|moeilijk
200|adjective|A2|Ik pak even een {schoon} glas.|schoon
201|negation|A1|Ik heb {geen} tijd.
202|negation|A1|De winkel is {niet} open.
203|negation|A1|Ik drink {geen} alcohol.
204|negation|A1|Mijn broer woont {niet} in Amsterdam.
205|negation|A1|We hebben {geen} kinderen.
206|negation|A1|Ik begrijp het {niet}.
207|negation|A1|Er is {geen} melk meer.
208|negation|A1|Het is vandaag {niet} koud.
209|negation|A1|Ik heb {geen} auto.
210|negation|A1|Dat is {niet} mijn jas.
211|negation|A2|Ik kan morgen {niet} komen.
212|negation|A2|Ik heb vandaag {geen} zin om te koken.
213|negation|A2|We gaan dit jaar {niet} op vakantie.
214|negation|A2|Ik heb {geen} idee waar mijn bril ligt.
215|negation|A2|De buren zijn {niet} thuis.
216|negation|A2|Mijn zoon eet {geen} vlees.
217|negation|A2|Ik ken die man {niet}.
218|negation|A2|Er zijn {geen} kaartjes meer voor het concert.
219|negation|A2|Die schoenen zijn {niet} duur.
220|negation|A2|Dit restaurant heeft {geen} terras.`;
export type Gap = {nr: number; topic: TopicCode; level: string; text: string; key: string; person: 0 | 1 | 2 | 3; also: string[]};
export const GAPS: Gap[] = ROWS.split('\n').map(r => { const [nr, topic, level, text, key, person, also] = r.split('|'); return {nr: Number(nr), topic: ('nl-' + topic) as TopicCode, level, text, key: key || '', person: Number(person || 0) as Gap['person'], also: also ? also.split(';') : []}; });

export function gapExercise(b: Gap): Exercise {
  const target = [...b.text.matchAll(/\{([^}]+)\}/g)].map(m => m[1]), sentence = b.text.replace(/\{[^}]+\}/g, '___'), out = (x: Partial<Exercise> & Pick<Exercise, 'form' | 'instruction' | 'notes'>): Exercise => ({vocab_id: null, term: b.key || target[0], topic: b.topic, variant: 'vast-' + b.nr, sentence, cue: '', hints: [], options: [], forms: [], extra: {}, ...x, answers: [target, ...b.also.map(a => [a])]});
  if (b.topic === 'nl-article') return out({form: 'choice', instruction: 'Kies de of het.', options: ['de', 'het'], notes: [{k: 'Het is: {0}.', a: [`${target[0]} ${b.key}`]}]});
  if (b.topic === 'nl-negation') return out({form: 'choice', instruction: 'Kies niet of geen.', options: ['niet', 'geen'], notes: [{k: target[0] === 'geen' ? '“Geen” staat voor een woord zonder lidwoord, of waar je anders “een” zegt.' : '“Niet” gebruik je bij een werkwoord, een bijvoeglijk naamwoord of een woord met de, het of mijn.'}]});
  if (b.topic === 'nl-adjective') { const bare = target[0] === b.key; return out({form: 'inflect', instruction: 'Vul de goede vorm van het woord in.', cue: b.key, forms: [b.key, ...(bare ? [b.also[0] || inflected(b.key)] : [target[0]]), ...(target[0] !== b.key + 'e' && !(bare && b.also.includes(b.key + 'e')) ? [b.key + 'e'] : [])], notes: [{k: bare ? 'Zonder -e: na “een” of “geen” bij een het-woord, of als het woord achter het naamwoord staat.' : 'Met -e: voor een de-woord, een meervoud, of na het, dit, dat en mijn.'}]}); }
  if (b.topic === 'nl-modal') { const f = MODALS[b.key], near: Near[] = allows(sentence).past ? [{k: 'tense', a: [f[b.person === 3 ? 5 : 4]]}, ...(b.key === 'willen' && b.person < 3 ? [{k: 'tense' as const, a: ['wou']}] : [])] : [];
    return out({form: 'conjugate', instruction: VERB, cue: b.key, hints: ['tegenwoordige tijd'], forms: [...new Set([...f, b.key])], notes: [behind(b, sentence) || {k: 'Tegenwoordige tijd van {0} bij “{1}”: {2}.', a: [b.key, WHO_NL[b.person], target[0]]}], extra: near.length ? {near} : {}}); }
  const v = VERBS[b.key], forms = v ? [...new Set(verbFacts(v).map(x => x.f))] : [];
  if (b.topic === 'nl-aux') { const zijn = AUX.indexOf(target[0]) > 3; return out({form: 'conjugate', instruction: 'Vul de goede vorm van hebben of zijn in.', cue: 'hebben / zijn', hints: ['voltooide tijd'], forms: AUX, notes: [{k: '“{0}” krijgt in de voltooide tijd {1}.', a: [b.key, zijn ? 'zijn' : 'hebben']}], extra: {near: [{k: 'tense', a: [zijn ? (b.person === 3 ? 'waren' : 'was') : b.person === 3 ? 'hadden' : 'had']}]}}); }
  if (b.topic === 'nl-participle') return out({form: 'conjugate', instruction: VERB, cue: b.key, hints: ['voltooide tijd'], forms, notes: [{k: 'Het voltooid deelwoord van {0} is {1}.', a: [b.key, v.participle]}]});
  const tense = b.topic === 'nl-past' ? 'verleden tijd' : 'tegenwoordige tijd', plan = {form: 'conjugate', topic: b.topic, variant: 'vast', tense, verb: v, person: b.person, target} as Plan, near = nearFor(plan, sentence, '');
  return out({form: 'conjugate', instruction: VERB, cue: b.key, hints: [tense], forms, extra: near.length ? {near} : {}, notes: [b.topic === 'nl-separable' ? {k: 'Het werkwoord {0} is scheidbaar: “{1}” staat achteraan.', a: [v.inf, v.part]}
    : b.topic === 'nl-past' ? {k: 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', a: [v.inf, v.pastSg![0], v.pastPl![0]]} : behind(b, sentence) || {k: 'Tegenwoordige tijd van {0} bij “{1}”: {2}.', a: [v.inf, WHO_NL[b.person], target[0]]}]});
}
/** jij komt, but "kom je" */
const behind = (b: Gap, sentence: string) => (b.person === 1 && /___ (je|jij)(?!\p{L})/u.test(sentence) ? {k: 'Staat “je” of “jij” achter het werkwoord, dan komt er geen -t bij: {0}.', a: [b.text.replace(/^.*\{([^}]+)\}.*$/, '$1') + ' je']} : null);
const INFLECTED: Record<string, string> = {klein: 'kleine', warm: 'warme', mooi: 'mooie', druk: 'drukke', goed: 'goede', internationaal: 'internationale', gezellig: 'gezellige', moeilijk: 'moeilijke', schoon: 'schone'};
export const inflected = (base: string) => INFLECTED[base] || base + 'e';
/** The form the sentence must have, from the table: used by the test. */
export function expected(b: Gap): string[] | null {
  if (b.topic === 'nl-modal') return [MODALS[b.key][b.person]]; const v = VERBS[b.key]; if (!v) return null;
  return b.topic === 'nl-past' ? (b.person === 3 ? v.pastPl : v.pastSg) : b.topic === 'nl-participle' ? [v.participle] : b.topic === 'nl-present' || b.topic === 'nl-separable' ? v.present[b.person === 1 && behind(b, b.text.replace(/\{[^}]+\}/g, '___')) ? 0 : b.person] : null;
}
