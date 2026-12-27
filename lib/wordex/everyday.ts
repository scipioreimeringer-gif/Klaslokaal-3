// v192: verbs everybody knows, for the two word-order topics (the owner, 27 December 2026). There the order is practised, not
// the verb; with ontwikkelen or beïnvloeden from the list hardly any ordinary sentence came out (2 of 15). Pure, no AI.
import type {Verb} from './plan.ts';

// infinitive: ik · hij · past (one) · past (several) · participle · hebben or zijn. Not separable: one difficulty per sentence.
const ROWS = `eten eet eet at aten gegeten H|drinken drink drinkt dronk dronken gedronken H|koken kook kookt kookte kookten gekookt H|werken werk werkt werkte werkten gewerkt H
wonen woon woont woonde woonden gewoond H|slapen slaap slaapt sliep sliepen geslapen H|lezen lees leest las lazen gelezen H|kijken kijk kijkt keek keken gekeken H
kopen koop koopt kocht kochten gekocht H|halen haal haalt haalde haalden gehaald H|brengen breng brengt bracht brachten gebracht H|maken maak maakt maakte maakten gemaakt H
nemen neem neemt nam namen genomen H|betalen betaal betaalt betaalde betaalden betaald H|zoeken zoek zoekt zocht zochten gezocht H|krijgen krijg krijgt kreeg kregen gekregen H
hebben heb heeft had hadden gehad H|bellen bel belt belde belden gebeld H|wachten wacht wacht wachtte wachtten gewacht H|spelen speel speelt speelde speelden gespeeld H
gaan ga gaat ging gingen gegaan Z|komen kom komt kwam kwamen gekomen Z|blijven blijf blijft bleef bleven gebleven Z|fietsen fiets fietst fietste fietsten gefietst H/Z`;
export const EVERYDAY: Record<string, Verb> = Object.fromEntries(ROWS.split(/[|\n]/).map(r => {
  const [inf, ik, hij, sg, pl, participle, aux] = r.trim().split(' '), jij = inf === 'hebben' ? 'hebt' : hij;
  return [inf, {inf, part: '', reflexive: false, prep: '', aux, present: [[ik], [jij], [hij], [inf]], pastSg: [sg], pastPl: [pl], participle}];
}));
export const EVERYDAY_VERBS = Object.keys(EVERYDAY);
/** Verbs of the learner's own list that are just as ordinary, so they come first in turn like the others. */
const OWN = new Set('lopen schrijven helpen zingen dansen praten luisteren leren douchen openen zwemmen huren reizen verhuizen lenen bestellen opbellen ophalen meenemen aankomen vertrekken'.split(' '));
export const isEveryday = (inf: string) => !!EVERYDAY[inf] || OWN.has(inf);
