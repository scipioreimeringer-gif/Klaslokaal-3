// Collects every interface translation key used in the app source:
// literal first arguments of t()/tt()/tx()/T(), values of translated({...}) tables,
// language names L('xx','Name'), plus texts that are translated dynamically (DYNAMIC below).
import {createRequire} from 'node:module';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ts = createRequire(path.join(root, 'package.json'))('typescript');
const TFN = new Set(['t', 'tt', 'tx', 'T']);

/** Texts passed to t() through a variable (tab labels, field labels, server messages). */
export const DYNAMIC = [
  // v214 the exercise on the homepage (lib/landing/tryIt.ts)
  "Bij gaan gebruik je zijn: ik ben gegaan.", "Begint de zin met een tijd, dan komt het werkwoord vóór de persoon.", "Het is het huis. Na een krijgt het woord dan geen -e.", "Bij een beroep gebruik je ser: eu sou.", "Bij nós eindigt het werkwoord op -mos.", "Het is o Brasil. Em en o worden samen no.", "Yesterday is voorbij. De verleden tijd van go is went.", "Bij he, she en it gebruik je doesn't.", "Child heeft een eigen meervoud: children.",
  // v200/v213 why AI is off (lib/server/ai.ts)
  'AI staat uit voor deze leerling. De leerling kan dit aanzetten bij Instellingen.',
  // v207 the daily session (lib/wordex/session.ts, app/api/word-exercises/fill)
  'Schrijf het woord bij deze betekenis.', 'Voer eerst supabase/v207.sql uit.', 'Kort', 'Gewoon', 'Lang', 'Woorden invullen',
  // v175 notifications (lib/notifications.ts)
  'Nieuw huiswerk: {0}', 'Feedback op je huiswerk: {0}', 'Nieuw bericht van {0}', '{0} nieuwe berichten van {1}', 'Nieuw woord in je woordenlijst', '{0} nieuwe woorden in je woordenlijst', 'Onbekend',
  // v170 three kinds (lib/work.ts, lib/notifications.ts, components/WorkBits.tsx)
  'Eigen oefening', 'Dagelijks', 'Zelf geoefend', 'Concept', 'Verstuurd', 'Bezig', 'Gemaakt', 'Goed', 'Bijna goed', 'Fout', 'Je leerling', '{0} heeft de dagelijkse oefeningen gemaakt: {1} van {2} goed.', '{0} heeft de dagelijkse oefeningen gemaakt.', '{0} heeft je huiswerk gemaakt: {1}, {2} van {3} goed.', '{0} heeft je huiswerk gemaakt: {1}.', '{0} heeft zelf extra geoefend: {1}, {2} van {3} goed.', '{0} heeft zelf extra geoefend: {1}.',
  // v160 word order and expressions (lib/wordex)
  'Maak de zin af met deze woorden, in de tegenwoordige tijd.', 'Vul het ontbrekende woord van de uitdrukking in.', 'Na “{0}” komt eerst het werkwoord en dan pas “{1}”: {2}.', 'Na “{0}” staat het werkwoord achteraan: {1}.',
  // v155 word exercises (lib/wordex: topics, instructions, hints, explanations)
  // v165: steps, help and the third outcome (lib/wordex/check.ts nearText, steps.ts)
  'Maak de zin af. Gebruik alleen deze woorden.', 'Vul de goede vorm van hebben of zijn in.', 'Vul het goede werkwoord in, in de goede vorm.', 'voltooide tijd', 'heel werkwoord', 'Met hebben of zijn, zoals: ik heb gewerkt.', 'De vorm uit het woordenboek, zoals: werken.',
  'Goede zin, maar gebruik hier de verleden tijd.', 'Goede zin, maar gebruik hier de tegenwoordige tijd.', 'Goede zin, maar gebruik hier de voltooide tijd.', 'Goede zin, maar gebruik hier alleen het werkwoord “{0}”.', 'Goede zin, maar gebruik hier een ander woord.', 'Goede zin, maar gebruik hier het meervoud.', 'Goede zin, maar gebruik hier het enkelvoud.', 'Goede zin, maar gebruik hier een woord met de letter “{0}”.', 'Voer eerst supabase/v165.sql uit.',
  'Vul de goede vorm van het werkwoord in.', 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', 'Vul de goede vorm van het woord in.', 'Het werkwoord {0} is scheidbaar: “{1}” staat achteraan.', 'Tegenwoordige tijd van {0} bij “{1}”: {2}.', 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', 'Het voltooid deelwoord van {0} is {1}.', 'Vul de goede vorm van hebben of zijn in, in de tegenwoordige tijd.', '“{0}” krijgt in de voltooide tijd {1}.', 'Het andere werkwoord staat achteraan, als heel werkwoord: {0}.', 'Kies niet of geen.', '“Niet” gebruik je bij een werkwoord, een bijvoeglijk naamwoord of een woord met de, het of mijn.', 'Vul het ontbrekende woord in.', '{0} = {1}', 'Kies de of het.', 'Het is: {0}.', '“Geen” staat voor een woord zonder lidwoord, of waar je anders “een” zegt.', 'Het meervoud van {0} is {1}.', 'Met -e: voor een de-woord, een meervoud, of na het, dit, dat en mijn.', 'Zonder -e: na “een” of “geen” bij een het-woord, of als het woord achter het naamwoord staat.', 'Tegenwoordige tijd', 'Verleden tijd', 'Voltooid deelwoord', 'Hebben of zijn', 'Scheidbare werkwoorden', 'Modale werkwoorden', 'De of het', 'Bijvoeglijk naamwoord met of zonder -e', 'Niet of geen', 'Inversie', 'Bijzinnen', 'Woordenschat', 'meervoud', 'Meer dan één persoon of ding.', 'enkelvoud', 'Eén persoon of ding.', 'verleden tijd', 'Het is al gebeurd.', 'tegenwoordige tijd', 'Het gebeurt nu, straks of altijd.', 'Alleen de docent maakt oefeningen.', 'Voor deze taal zijn er nog geen oefeningen.',
  // v149 notifications (lib/notifications.ts)
  'Nieuwe les gepland', 'Les verplaatst', 'Les geannuleerd', 'Feedback op je huiswerk', '{0} nieuwe lessen gepland', '{0} lessen verplaatst', '{0} lessen geannuleerd',
  // v148 word forms (lib/vocab/forms.ts field labels)
  'ik', 'jij', 'hij/zij', 'wij', 'verleden tijd, enkelvoud', 'verleden tijd, meervoud', 'voltooid deelwoord', 'hebben of zijn', 'scheidbaar', 'met zich', 'vast voorzetsel', 'lidwoord', 'meervoud', 'tegenwoordige tijd', 'verleden tijd', 'zonder -e', 'met -e',
  // v64 NT2 stages (lib/curriculum/nt2.ts) and status labels
  'A0 → A1', 'A1 → A2', 'A2 → B1', 'B1 → B2', 'B2 → C1', 'C1 → C2', 'Doorlopende leerlijnen', 'Nog niet behandeld', 'In ontwikkeling', 'Extra oefenen', 'Leerlijn',
  // v61 payments (PAY_LABEL, task titles)
  'Openstaand', 'Betaling gemeld', 'Betaald', 'Niet van toepassing', 'Betaling van {0} controleren', 'Openstaande betaling van {0} opvolgen', 'Lespakket van {0} bijna op', 'Nieuw lespakket registreren voor {0}', 'Registreren', 'Betalingen',
  // v60 AI memory (status labels, tab)
  'Nieuw', 'Aan het leren', 'Redelijk beheerst', 'Beheerst', 'Herhaling nodig', 'AI-geheugen', 'onzeker',
  // v57 tasks (lib/tasks.ts titles/actions/priorities, translated in components/Tasks.tsx)
  'Huiswerk nakijken: {0}', 'AI-lesverslag mislukt', 'Les inplannen met {0}', 'Geen les in de komende 2 weken', 'Nakijken', 'Bekijken', 'Inplannen',
  'Huiswerk maken: {0}', 'Maken', 'Les volgen bij {0}', 'Les volgen', 'Toestemming voor AI-lesverslag', 'Naar het klaslokaal', 'Openen', 'Hoog', 'Normaal', 'Laag',
  // components/StudentData.tsx tabs
  'Overzicht', 'Lessen', 'Lesanalyses', 'Samenvattingen', 'Woordenschat', 'Leerdoelen', 'Huiswerk', 'Oefenen', 'Bord & canvas', 'Opnames', 'Privé',
  // app/portugees tabs
  'Spreekvragen', 'Werkwoorden', 'Checklist', 'Oefenopname',
  // app/leerlingen FIELDS
  'Algemene notities en feedback', 'Wat wil deze leerling bereiken?', 'Zichtbaar voor de leerling', 'Algemeen huiswerk', 'Lesgeschiedenis (vrije tekst)', 'Oudere aantekeningen; nieuwe lessen worden automatisch per datum bewaard',
  // lib/data.ts
  'De database-update v27 is nog niet uitgevoerd. Voer supabase/v27.sql uit in de Supabase SQL Editor.',
  // server messages shown through t(error) (app/api/ai/*, lib/server/*)
  'Log eerst in', 'Ongeldige sessie, log opnieuw in', 'Supabase-configuratie ontbreekt', 'Onbekende fout',
  'De leerling heeft nog geen toestemming gegeven voor AI-analyse van deze opname.', 'Geef eerst zelf toestemming voor AI-analyse van deze opname.',
  'Alleen beheerders mogen testtranscripten importeren.', 'Kies een testleerling.', 'Het transcript is te lang (maximaal 400.000 tekens).', 'Kies een leerling aan wie jij lesgeeft.', 'Voer eerst supabase/v33.sql uit.',
  // v34: analysis 2.0 (route messages, stage labels and relevance labels in components/AnalysisV2.tsx)
  'Ongeldige analyse', 'Analyse niet gevonden', 'Voer eerst supabase/v34.sql uit.', 'Alleen de docent start een analyse',
  'Bronnen verzamelen en transcriberen', 'Transcript in delen analyseren', 'Fouten samenvoegen en tellen', 'Verslag en uitleg schrijven', 'Huiswerkconcept maken', 'Klaar',
  'Lesdoel van vandaag', 'Al behandeld', 'Vandaag uitgelegd', 'Relevant', 'Voor later', 'Leertraject',
  // v35: word list and classroom games (components/Games.tsx labels, route messages)
  'Woordenlijst', 'Flashcards', '30 Seconds', 'Taboe', 'Woorden uit de vorige les', 'Woorden uit de laatste vijf lessen', 'Alle woorden', 'Woorden die de leerling moeilijk vindt', 'Zelf kiezen',
  'Alleen de docent kan woorden van het canvas laten herkennen.', 'Alleen de docent start een spelronde.', 'Ongeldige spelronde', 'De leerling heeft nog geen account gekoppeld en kan daarom niet uitleggen.', 'Voer eerst supabase/v35.sql uit.', 'Deze ronde is al gestart.',
  // v43: countdown wording (lib/lessons.ts), grammar groups (lib/analysis/groups.ts), word classes (lib/vocab/grammar.ts)
  'Over {0} dag en {1} uur', 'Over {0} dagen en {1} uur', 'Over {0} dag', 'Over {0} dagen', 'Over 1 minuut', 'Over {0} minuten',
  'Woordvolgorde', 'Lidwoorden (de/het)', 'Meervoud', 'Bijvoeglijk naamwoord', 'Voorzetsels', 'Voornaamwoorden', 'Werkwoorden en tijden', 'Woordkeuze', 'Uitspraak', 'Spelling',
  'Ser en estar', 'Overeenstemming (concordância)', 'Geslacht en lidwoorden', 'Voorzetsels en samentrekkingen', 'Spelling en accenten', 'Overig',
  'Zelfstandige naamwoorden', 'Bijvoeglijke naamwoorden', 'Bijwoorden', 'Voegwoorden', 'Uitdrukkingen', 'Voorbeeldzinnen',
  // v44: workspace tabs (components/StudentData.tsx), homework kinds and statuses (app/huiswerk-client.tsx)
  'Mijn lessen', 'Voortgang', 'Leerpad', 'Meer', 'Privé', 'Grammatica', 'Woorden', 'Schrijven', 'Lezen', 'Concept', 'Klaar voor controle', 'Klaargezet', 'Ingeleverd', 'Feedback gegeven', 'Open', 'Te laat',
  // v46 phase 2: main error categories (lib/analysis/core.ts ERROR_TYPE_LABEL)
  'Grammatica', 'Werkwoordvervoegingen', 'Woordvolgorde en zinsbouw', 'Verkeerd woordgebruik', 'Ontbrekende woorden', 'Lidwoorden', 'Voorzetsels', 'Uitspraak', 'Overig',
  // v46 phase 3: daily practice question texts (lib/daily.ts, shown with t(q.sub))
  'Wat betekent dit?', 'Welk woord past?', 'Schrijf een korte zin met dit woord', 'Vul het ontbrekende woord in', 'Vul in zoals het goed is', 'Zeg de zin goed', 'Verbeter de zin', 'Welke zin is goed?',
  // v51: daily practice — production tasks (lib/daily.ts)
  'Schrijf een zin met dit woord in de verleden tijd', 'Beantwoord de vraag in een hele zin',
  // v56: processing states of AI lesson reports (components/LessonCards.tsx STATE_TEXT)
  'Geen toestemming voor AI-verslag', 'Opname verwerken', 'Transcriptie maken', 'AI-verslag genereren', 'Verslag beschikbaar', 'Verwerking mislukt', 'Verslag verborgen door je docent',
  // v93 public landing page (components/Landing.tsx FEATURES / TEACHERS / STUDENTS / PRIVACY)
  'Interactief klaslokaal', 'Video en audio, een gedeeld canvas en whiteboard, scherm delen, reacties en taalspelletjes. Alles in de browser, zonder installatie.', 'Persoonlijke oefeningen', 'Elke dag een korte leerroute op basis van de laatste lessen, met woorden die terugkomen op het juiste moment.', 'AI-lesanalyse', 'Na een opgenomen les (alleen met toestemming) maakt Lingavio een verslag met nieuwe woorden, verbeterpunten en oefeningen. De docent controleert en past aan.', 'Voortgang', 'Leerdoelen per niveau, oefenresultaten, reeksen en werkpunten laten zien wat al beheerst wordt en wat extra aandacht nodig heeft.', 'Huiswerk', 'Docenten maken opdrachten zelf of met AI-hulp; leerlingen leveren in en krijgen feedback op dezelfde plek.', 'Agenda', 'Lessen plannen en verplaatsen, en desgewenst synchroniseren met Google Agenda, zodat je planning overal klopt.', 'Alle leerlingen, lessen en materialen op één plek', 'Lesverslagen en huiswerk in minuten in plaats van uren', 'Lesprijzen, betalingen en verdiensten overzichtelijk bij elkaar', 'Leerlijnen (zoals NT2 A0–C1) om voortgang te volgen', 'Elke les terugkijken: woorden, notities en het bord', 'Dagelijks een korte, persoonlijke oefenroute', 'Duidelijk zien wat je al kunt en waar je aan werkt', 'Werkt op computer, tablet en telefoon', 'Lessen worden alleen opgenomen als de leerling daar zelf toestemming voor geeft.', 'Docenten zien alleen hun eigen leerlingen; leerlingen alleen hun eigen gegevens.', 'Google Agenda is optioneel. Lingavio gebruikt die toegang alleen om je Lingavio-lessen in je agenda te zetten en bij te werken.', 'Geen advertenties, geen trackingcookies en we verkopen geen gegevens.',
];

function sourceFiles() {
  const out = [];
  const walk = (d, rec) => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) { if (rec && !/node_modules|\.next|[\\/]api$|server|[\\/]i18n$/.test(p)) walk(p, rec); } else if (/\.tsx?$/.test(f)) out.push(p); } };
  walk(path.join(root, 'app'), true); walk(path.join(root, 'components'), false); walk(path.join(root, 'lib'), false);
  return out;
}

export function collectKeys() {
  const keys = new Map();
  const add = (k, where) => { if (!keys.has(k)) keys.set(k, where); };
  for (const file of sourceFiles()) {
    const src = readFileSync(file, 'utf8');
    const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const rel = path.relative(root, file);
    (function visit(n) {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
        const name = n.expression.text, a0 = n.arguments[0];
        if (TFN.has(name) && a0 && (ts.isStringLiteral(a0) || ts.isNoSubstitutionTemplateLiteral(a0))) add(a0.text, rel);
        if (name === 'translated' && a0) {
          let o = a0; while (ts.isAsExpression(o) || ts.isParenthesizedExpression(o)) o = o.expression;
          if (ts.isObjectLiteralExpression(o)) for (const p of o.properties) if (ts.isPropertyAssignment(p) && ts.isStringLiteral(p.initializer)) add(p.initializer.text, rel);
        }
        if (name === 'L' && n.arguments[1] && ts.isStringLiteral(n.arguments[1])) add(n.arguments[1].text, rel);
      }
      ts.forEachChild(n, visit);
    })(sf);
  }
  for (const k of DYNAMIC) add(k, 'DYNAMIC');
  return keys;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const keys = collectKeys();
  const {M} = await import('../../lib/i18n/messages.ts');
  const missing = [...keys.keys()].filter(k => !M[k]);
  if (process.argv.includes('--missing')) console.log(JSON.stringify(missing, null, 0));
  else console.log(`keys: ${keys.size}, missing: ${missing.length}`);
}
