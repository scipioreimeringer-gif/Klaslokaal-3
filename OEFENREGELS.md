# Oefenregels

Alle afspraken over goede oefeningen. **Lees dit bestand voordat je iets aan de oefeningen verandert.** Werk het na elke
feedbackronde bij: nieuwe regel erbij, met de ronde erachter. De docent beslist; bij twijfel vragen, niet zelf kiezen.

Code: `lib/wordex/` (generator `plan.ts`, controle `check.ts`, stappen `steps.ts`, derde uitkomst `near.ts`, tweede controle `second.ts`, afwisseling
`variety.ts`, dagelijkse set `daily.ts`, kennis over werkwoorden `verbs.ts`). Tests per regel: `tests/unit/v165.test.mjs`, `v167.test.mjs` (ronde 1), `v192.test.mjs` (ronde 2). Rondes: `testrondes/`.

## 1. De zin

1. Een oefening is een hele, natuurlijke zin met een goedgekeurd woord uit de woordenlijst van de leerling. Woorden worden nooit verzonnen.
2. De woordenlijst bepaalt waar de zin over gaat, de gekozen grammatica wat er geoefend wordt.
   **Drie bronnen (eis van Scipio, 27 december 2026):** de grammatica die de docent bij de leerling aanvinkt, de goedgekeurde woorden (ook uit het canvas) en de fouten uit de lesopname. Van de fouten tellen alleen zekere fouten uit een gepubliceerd lesverslag die de docent niet heeft afgekeurd. Een fout zorgt dat het aangevinkte onderwerp vaker terugkomt, en het woord van de fout gaat voor. De zin van de leerling gaat niet naar de AI. (`lib/wordex/mistakes.ts`)
   **Vaste zinnen bij alle grammatica (Scipio, 27 december 2026):** grammatica gebruikt alleen zinnen die Scipio heeft goedgekeurd, geen zinnen van de AI van de site. Ze hoeven niet over een woord uit de lijst te gaan; een zin met een woord van een lesfout of uit de eigen lijst gaat wel voor. (`lib/wordex/bank.ts`, `bankGap.ts`, `APPROVED`)
3. Een Nederlander moet de zin in een gewoon gesprek kunnen zeggen. "Correct maar vreemd" is niet goed genoeg: weggooien.
4. Oorzaak en gevolg kloppen, vooral bij *omdat*, *als* en *blij zijn*. Fout: "Mijn zus blijft binnen, omdat de buurman thee maakt."
5. De andere woorden zijn op of onder het niveau van de leerling. Geen namen van personen.
6. Eén grammaticaonderwerp per zin. Scheidbare werkwoorden in de verleden tijd alleen als *Verleden tijd* en *Scheidbare werkwoorden* allebei gekozen zijn, bij welk van de twee ook. (ronde 1)
7. Tijdwoorden staan vooraan of direct na het werkwoord, niet achteraan. *We* in plaats van het stijve *wij*.
8. **Object en voorzetsel (ronde 1):** per werkwoord en betekenis is bewaard of een object of vast voorzetsel verplicht is. *Toegeven* (to admit) heeft een object: "gaf het meteen toe"; *toegeven* (to give in) niet. Staat het werkwoord niet in `verbs.ts`, dan vraagt de generator het één keer en bewaart het bij het woord.
9. **De tijd past bij de handeling (ronde 1):** *vorig jaar* alleen bij iets groots of langs (verhuizen, werken), nooit bij iets kleins (de keuken schoonmaken).
10. **Eén keer in het verleden (ronde 1):** "afgelopen maandag", nooit "op maandag".
11. **Genoeg context (ronde 1):** vanaf A2 vertelt een zin bij een werkwoord ook waar, met wie, waarom of waarvoor, of er staat een korte zin voor. Een tijd alleen is geen context. Fout: "Gisteren gaven we meteen toe."
12. **Geen vertaald Engels (ronde 1):** *ontmoeten* is vooral voor iemand die je voor het eerst ziet.
13. **Mensen vertel je niet wat ze zelf weten (ronde 2):** met *jij* en *jullie* een vraag, een verzoek, een plan of een afspraak. Dezelfde mensen in beide delen van de zin; geen plaats of persoon die niets met de handeling te maken heeft. Ook niet wat ze zelf net deden ("Je hebt de tafel opgeruimd"): bij de voltooide tijd en bij niet/geen kiest de code nooit *jij* of *jullie*. (ronde 4)

## 2. Antwoorden

1. Elk goed antwoord dat op de plek past wordt goedgekeurd, of een hint sluit het uit, of de oefening gaat weg.
2. In een bijzin staat de persoonsvorm achteraan. Een volgorde met een zinsdeel na het werkwoord wordt nooit goedgekeurd.
3. Bij inversie en bijzinnen kiest de generator een gewoon werkwoord dat iedereen kent (werken, eten, komen) bij een woord uit de lijst van de leerling. Een moeilijk werkwoord uit de lijst komt daar alleen als er niets anders is. (akkoord van de docent, 27 december 2026)
4. Zinsvolgorde heeft altijd een vast begin. De woorden tussen haakjes staan door elkaar, nooit in de volgorde van het antwoord. (docent bij ronde 4, nr 34) Twee goede volgordes worden allebei goedgekeurd.
5. Woorden met dezelfde betekenis zijn ook goed (*lenen* en *uitlenen* bij "to lend"; *dutje*, *slaapje*, *tukje*).
6. Hoofdletters en leestekens tellen niet. Een typefout is geen fout: de leerling mag het opnieuw proberen.
7. **Derde uitkomst:** "Goede zin, maar gebruik hier …" als de zin correct Nederlands is, maar een andere tijd of een extra werkwoord heeft
   (*zijn aangekomen*, *gaat opbellen*). Telt niet als fout, de leerling mag het opnieuw proberen.
8. Antwoorden waar de controle over twijfelt worden bewaard en nooit fout gerekend.
9. **Elk goedgekeurd antwoord past precies bij het aantal lege plekken en bij het onderwerp (ronde 1).** Twee plekken = de twee delen van één scheidbaar werkwoord. *Zwichtten* of *belde* past daar niet: dat krijgt "Goede zin, maar gebruik hier een ander woord", niet fout en niet goed.
10. *Getroffen* is geen antwoord bij *ontmoeten*. (ronde 1)

## 3. Hints en opdracht

1. Bij elke oefening met een werkwoord staat de tijd: (aankomen, verleden tijd). *Vanavond*, *vanmiddag* en *vandaag* bepalen de tijd niet. Dit geldt ook bij inversie en bijzinnen.
2. Opdracht bij werkwoorden: "Gebruik alleen het werkwoord tussen haakjes."
3. De hint staat direct achter de eerste lege plek: "Vorige week ____ (opbellen, verleden tijd) mijn zus de tandarts ____."
4. Een betekenis staat er zonder lidwoord: *turtle*, niet *the turtle*. Alleen de betekenis die in deze zin bedoeld is.
5. Bij een uitdrukking staat altijd de betekenis van de hele uitdrukking.
6. Een hint verklapt nooit wat er geoefend wordt (geen "het-woord" bij de of het).
7. Tegenwoordige tijd en modale werkwoorden: geen *we*, *jullie* of *zij* als het antwoord gelijk is aan de infinitief in de hint ("De buren ____ (fietsen)"). (ronde 1)
8. Niet of geen: nooit met een beroep of rol ("Ze is geen moeder" en "Ze is niet moeder" kunnen allebei). (ronde 1)

## 4. Woordenschat: de leerling bedenkt het woord zelf

1. Toon nooit het antwoord of de basisvorm, ook niet bij een meervoud en niet verstopt in een ander woord (*zwembad* bij *zwemmen*).
2. De zin leidt naar het woord: "Ik heb kiespijn. Morgen ga ik naar de t____."
3. Drie stappen per woord:
   - **a, nieuw:** de zin met de betekenis in de eigen taal én de eerste letter, bijvoorbeeld a____ (appointment, meervoud). (akkoord van de docent, 27 december 2026)
   - **b, één keer goed:** de zin met alleen de eerste letter.
   - Past er bij b of c nog een ander woord met dezelfde letter, dan staat er alleen de betekenis, zonder letter: een bekend woord krijgt minder hulp dan een nieuw woord. (akkoord van de docent, 27 december 2026)
   - **c, drie keer goed:** alleen de zin, als er maar één woord past. Anders blijft de eerste letter staan. Bij een werkwoord blijft de eerste letter altijd staan: er past bijna altijd een ander werkwoord. (ronde 2)
4. Bij een fout gaat het woord een stap terug en komt het morgen terug.
5. Knop **Hulp**: eerst de betekenis, dan de eerste letter, dan het woord. Is het woord getoond, dan telt het niet als goed en komt het morgen terug.
6. Vervoegingen houden de infinitief met de tijd. Kent de leerling het werkwoord goed (stap c), dan staat er de betekenis en zijn gelijkwaardige werkwoorden ook goed, als ze op de lege plekken passen (zie 2.9).
7. Bijvoeglijke naamwoorden uit de lijst komen ook aan de beurt.

## 5. De set

1. Per set van 10: dezelfde persoon hoogstens 2 keer, hetzelfde tijdwoord hoogstens 2 keer, nooit twee zinnen met hetzelfde woord en dezelfde opbouw.
2. Eerst herhaling, dan nieuw. Oefenvormen wisselen elkaar af. Te weinig materiaal: een kortere set, nooit verzonnen woorden.
3. Grammatica: goed is terug na 3 en 7 dagen, de derde keer goed is klaar. Een woord: na 3, 7 en 16 dagen; de vierde keer goed (zonder hulp) is beheerst.
4. **Verdeling van antwoorden (ronde 1):** hebben of zijn: minstens 40% *zijn*. Te weinig zulke werkwoorden in de lijst: gaan, komen, blijven, vertrekken of worden, met een ander woord uit de lijst in de zin. Bij elke andere keuze (niet/geen, de/het) is hetzelfde antwoord hoogstens twee van de drie keer goed. Komt er in een set maar één zo'n oefening voor, dan mag het antwoord allebei zijn.

5. **Ken ik (v194, wens docent 27 december 2026):** flashcards, spellen, woordenlijst en eigen fouten: één keer "Ken ik" of goed = morgen terug, twee keer = een maand rust, daarna 2 en 4 maanden. Fout = snel terug en opnieuw tellen. Maakt de leerling een bekende fout weer in een les, dan komt hij terug. Regel 3 geldt alleen nog voor de nieuwe zinnen-oefeningen (`word_schedule`).

## 6. Controle

1. Nakijken is een aparte stap, los van het maken. De controle ziet het antwoord niet en krijgt de vraag: "Welke andere correcte antwoorden passen op deze plek?"
2. Een tweede lezer beoordeelt de hele zin: zegt iemand dit echt, en is het logisch?
3. Wat de code zelf kan controleren (vormen, volgorde, persoon, tijd) laat zij niet aan de AI over.
4. De controle gebruikt een sterker model (`OPENAI_MODEL_CHECK`, standaard `gpt-5.4`) dan het schrijven.
5. Elke fout die de docent vindt wordt een automatische test.
6. **Tweede controle (ronde 2):** wat de eerste controle goedkeurt, gaat langs twee losse controles (`second.ts`): een tweede lezer die alleen vraagt "zou je dit zo zeggen?" en een controle die alleen zoekt naar andere goede antwoorden. Twijfel is weggooien.
7. **Verbeteren in plaats van weggooien (ronde 2):** heeft de eerste lezer een betere zin, dan gaat die versie nog één keer door de hele controle.
8. **Vaste proef (ronde 2):** `testrondes/proef.json` met gevonden fouten en goede zinnen; draaien met `scripts/proef-controle.mjs` als er iets aan de controle verandert, vóór een nieuwe testronde.

## 7. Testrondes

1. Als de docent "testronde" zegt: 50 nieuwe oefeningen in de testomgeving, willekeurig gekozen, precies zoals een leerling ze krijgt. Niets weghalen omdat het op elkaar lijkt.
2. Verdeeld over A1, A2 en B1, alle oefenvormen en alle grammaticaonderwerpen. Elke ronde andere woorden dan in de vorige ronde; eerst woorden die nog nooit gebruikt zijn. (ronde 1)
   - 16 × A1, 17 × A2, 17 × B1. Minstens 40% woordenschat, verdeeld over stap a, b en c en over zelfstandige naamwoorden, werkwoorden en bijvoeglijke naamwoorden.
   - B1 heeft ook inversie, bijzinnen (samen de zinsvolgorde) en uitdrukkingen.
   - Hetzelfde werkwoord hoogstens 2 keer per ronde, dezelfde uitdrukking hoogstens 1 keer. (ronde 2)
3. Eén tabel: nummer, niveau, onderwerp, stap, de oefening zoals de leerling die ziet met hint, alle goedgekeurde antwoorden.
4. Geen eigen oordeel per oefening. Onder de tabel alleen: hoeveel er gemaakt en weggegooid is en waarom, **per oefenvorm**, en bij welke nummers er twijfel is. De controle wordt nooit soepeler gemaakt om aan 50 te komen. (ronde 1)
   - Het script kijkt eerst of er genoeg AI-aanroepen over zijn en begint anders niet.
5. Bewaren als `testrondes/ronde-01.md`, `ronde-02.md`, enzovoort.
6. Na feedback: oorzaak zoeken, herstellen in de generator of de controle, automatische test maken, alle oude tests draaien, dit bestand bijwerken, kort melden en wachten op het volgende "testronde".

## 8. Vast

- Leerlingen zien de oefeningen pas als de docent uitdrukkelijk akkoord geeft. Geen AI-aanroep per klik van de leerling.
- Alleen fictieve leerlingen en de testomgeving. Geen namen of contactgegevens naar de AI.
- Braziliaans Portugees (v197, v206) heeft dezelfde opzet met eigen grammatica: 67 onderwerpen van A1 tot en met C1, niet uit het Nederlands vertaald. Alleen vaste zinnen, ook bij woorden. Vormen met tu, vós en Europees Portugees worden niet gevraagd.
- Engels (v199) heeft dezelfde opzet met eigen grammatica: 60 onderwerpen, A1 t/m C1, niet uit het Nederlands vertaald. Alleen vaste zinnen, ook bij woorden. Britse spelling; Amerikaanse spelling en korte of lange vormen (don't, do not) zijn ook goed.
- Duits (v216) heeft dezelfde opzet met eigen grammatica: 66 onderwerpen, A1 t/m C1, niet uit het Nederlands vertaald. Alleen vaste zinnen, ook bij woorden. ss voor ß en ae, oe, ue voor ä, ö, ü zijn goed; een vergeten umlaut is fout.
- Spaans (v215) heeft dezelfde opzet met eigen grammatica: 65 onderwerpen, A1 t/m C1, niet uit het Nederlands vertaald. Alleen vaste zinnen, ook bij woorden. Algemeen Spaans dat in Spanje en in Latijns-Amerika goed is; vormen met vosotros en vos worden niet gevraagd, vormen op -ra en op -se zijn allebei goed. Een woord met een verkeerd of vergeten accent is bijna goed, tenzij het daardoor een andere vorm is (hablo, habló).
- **Fouten verbeteren (v215):** Engels en Spaans krijgen daar ook vaste zinnen. Een zin wordt alleen als fout getoond als hij op zichzelf fout is.
- Frans (v217) heeft dezelfde opzet met eigen grammatica: 64 onderwerpen, A1 t/m C1, niet uit het Nederlands vertaald. Alleen vaste zinnen, ook bij woorden. Frans uit Frankrijk; ook goed zijn oe voor œ en de spelling van 1990 (connait). Een woord uit de lijst staat er met le, la of les.
- **Elke dag zes korte rondes (v207, wens docent 28 december 2026):** 5 flashcards, 6 woorden invullen, 3 zinnen per gekozen grammaticaonderwerp (hoogstens 3 onderwerpen) en 3 fouten uit de eigen lessen; zijn er minder dan zes rondes, dan komt woorden koppelen erbij. Ongeveer 12 minuten. De docent kiest per leerling Kort, Gewoon of Lang.
- **Woorden komen vanzelf (v207):** eerst woorden van het canvas en uit de les, bij te weinig woorden van het niveau van de leerling. Elke dag minstens 2 nieuwe. Weigert de docent een woord, dan komt het niet terug. Kiest de docent "eerst goedkeuren", dan wachten woorden van het canvas daarop.
- **Woord zonder vaste zin (v207):** de betekenis en de eerste letter, zonder zin. Kost niets. Gekozen door Claude; de docent kan dit veranderen.
- **Terugkomen (v207):** een woord na 3, 7 en 16 dagen en daarna na een maand; een vaste zin op zijn vroegst na 2 dagen, de langst geleden zin eerst. Niets hiervan gaat naar OpenAI.
- **Niets verklappen (v209):** in een ronde staat het antwoord van een zin nooit in een zin die eerder kwam. Twee woordzinnen mogen elkaar niet allebei verklappen.
- **Fouten nog een keer (v211):** na de laatste ronde kan de leerling de foute zinnen meteen opnieuw doen, met de meeste hulp. Dat telt niet mee en verandert niet wanneer iets terugkomt.
- **Lesfouten (v218):** de naam van de fout uit het lesverslag wordt bewaard (`rule`), want daarmee en met de veranderde woorden vindt een fout haar onderwerp (`topicOf`). Terug komen alleen zekere fouten of fouten die de docent goedkeurde, geen versprekingen. Is de fout een stuk van een zin, dan staat de hele zin erbij en is de hele verbeterde zin ook goed. De fout herhalen is nooit goed. Volgorde: vorige keer fout, dan nog nooit gevraagd, dan een keer goed.
- **Lesfouten testen (v218):** per taal nagemaakte lessen in `tests/fixtures/lesfouten/`. Elke fout moet bij het verwachte onderwerp komen en terugkomen in "Fouten verbeteren". Een nieuwe taal krijgt eerst zo'n les; schrijf de laatste les pas na de code.
- **Spelletjes (v218):** een tweede betekenis van een woord is nooit een foute keuze; alle betekenissen in een spel zijn in een taal; bij een werkwoord staat de tijd. Talen zonder eigen woordenbank (Engels en later toegevoegde) gebruiken de woorden en zinnen van de dagelijkse oefeningen (`lib/wordex/gameBank.ts`).
- **Alleen woorden van de lestaal (v222, wens docent 29 december 2026):** een woord dat duidelijk bij een andere taal hoort (*krekel*, *trip* bij Portugees) komt niet in de lijst en niet in flashcards, oefeningen of spelletjes. Dat beslist de code (`lib/vocab/language.ts`), zonder AI. Staat het op het canvas verkeerd om ("krekel = grilo"), dan wordt het omgedraaid. Leenwoorden die echt gebruikt worden (*feedback*, *show*) en onbekende woorden blijven. Wat al in de lijst staat wordt niet verwijderd: het wacht bij de docent onder "Zinnen om na te kijken". Wat de docent of leerling zelf in de lijst typt, blijft altijd.
- **Eén antwoord, zes talen (v237, wens docent 30 december 2026):** lees een keuzevraag met elke andere keuze erin. Is dat ook een goede zin, dan is de afleider fout: kies een vorm die echt niet kan, of zet er een woord bij dat beslist. Vaak vergeten: een/de/dit, een andere tijd zonder tijdwoord, zal/zou/kan/moet, me/ons naast zich (bij *zich vervelen*, *zich voelen*), maar/dus/omdat, ook/al/als naast een formeel woord. Dezelfde controle (`moreRight` in `lib/dailyAi.ts`) geldt voor vragen van de AI, nieuw en al bewaard.
- **Goede volgorde met iets na het werkwoord (v237):** *omdat ik wacht op een pakketje* is goed Nederlands. Het telt niet als goed (regel 2 bij Antwoorden), maar ook niet als fout: "Goede zin. Oefen hier de volgorde …". In de bank: `~` voor die volgorde.
- **Grammaticafouten uit de les (v237):** "Fouten verbeteren" gaat over grammatica. Een ander woord (*maken* / *lezen*) komt daar alleen als de docent de fout goedkeurde. Na elke eigen fout volgt één vaste zin over dezelfde regel (`lib/wordex/sameRule.ts`), ook als dat onderwerp niet is aangevinkt; nooit boven het niveau van de leerling. Een hele ronde over een onderwerp blijft de keuze van de docent.
- **Verkeerd verstaan is geen fout (v237):** woorden die hetzelfde klinken (*vind* / *vindt*, *mas* / *mais*, *manger* / *mangé*), een los of vast geschreven woord en een woord dat er alleen op lijkt (*peuk* / *boek*) tellen niet als fout van de leerling (`lib/misheard.ts`), tenzij de docent de fout goedkeurde of verbeterde.
- **Huiswerk (v243, wens docent 30 december 2026):** huiswerk van de docent bestaat uit dezelfde vaste zinnen als de dagelijkse oefeningen, zonder AI. Alleen oefeningen die de leerling zelf laat maken, komen van de AI. Eerst zinnen die lijken op een eigen lesfout en die de leerling nog niet had; nooit boven het niveau (tenzij het gekozen onderwerp hoger begint).
- **Niet te streng nakijken (v243):** na *en* mag de persoon weer vooraan (*Dan klik ik … en ik krijg …*), ook in het Duits. Los of vast schrijven (*uiteten*) of een verkeerde letter in een woord dat al in de zin stond (*keep* / *keer*) is bijna goed. Bij een vraag over een tekst telt de inhoud.
- **Hele uitdrukking (v248):** een uitdrukking zonder vaste zin wordt gevraagd zoals hij in de lijst staat (*een afspraak maken*); zonder *de*, *het*, *een* of *zich* ervoor is hij ook goed. Alleen Nederlands.
- **Letter beslist niet (v248):** past er in een woordzin nog een gewoon woord met dezelfde eerste letter, dan krijgt de zin een `*` en blijft de betekenis staan.
- Andere talen krijgen later dezelfde opzet met passende grammatica.

## Feedbackrondes

| Ronde | Datum | Wat is er veranderd |
|---|---|---|
| Nakijken van de 30 (fase 3) | 26 december 2026 | Alle regels hierboven over tijd in de hint, bijzinnen, derde uitkomst, logische zinnen, drie stappen, Hulp en de aparte controle (v165) |
| Testronde 1 (26 oefeningen) | 26 december 2026 | Object en voorzetsel per betekenis, antwoorden passen bij de plekken, tijd en context, ontmoeten, verdeling van antwoorden, geen hint die het antwoord is, samenstelling van de ronde (v167) |
| Testronde 4 (50 oefeningen), nagekeken door Claude, nog niet door de docent | 27 december 2026 | Meeste hulp bij een nieuw woord (akkoord docent), vormen zonder voornaamwoord en regelmatige verleden tijd door de code, betere zin ook bij inversie en bijzin, tweede lezer iets minder streng (v192) |
| Testronde 2 (34 oefeningen, zonder A1), nagekeken door Claude, nog niet door de docent | 27 december 2026 | Tweede lezer en aparte zoekactie naar andere antwoorden, betere zin opnieuw nakijken, eerste letter blijft staan bij werkwoorden, uitdrukking één keer per ronde, vaste proef, A1 hersteld in het script (v192) |
| Nagemaakte lessen en spelletjes in Nederlands, Portugees en Engels, nagekeken door Claude, nog niet door de docent | 29 december 2026 | Lesfouten bij het goede onderwerp, hele zin erbij, volgorde van fouten, spelletjes voor Engels, keuzes met twee goede antwoorden weg (v218) |
- **Niveau (v254, wens docent 31 december 2026):** de zinnen zijn op het niveau dat de docent koos. Gaat van een onderwerp de helft of meer van de laatste zes fout, dan komen er oefeningen van één niveau lager bij (twee van de drie), nooit lager dan dat; zonder lager niveau krijgt de leerling keuzes in plaats van typen. Drie keer achter elkaar goed is terug naar het eigen niveau. De app verandert het niveau van de leerling nooit zelf: de docent krijgt een advies. Koos de docent geen grammatica, dan kiest de app elke dag twee onderwerpen van het niveau.
- **Oefenen vanuit de leerlijn (v255, wens docent 31 december 2026):** per punt verschillende spelvormen en niet steeds dezelfde zinnen: eerst nieuwe, dan wat fout ging. Een foute zin mag alleen getoond worden als die voor iedereen fout is, ook zonder uitleg. Een typefout telt niet als fout.
