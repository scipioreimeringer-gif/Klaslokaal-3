// Ingebouwde Nederlandse woordenbank voor 30 Seconds en Taboe (geen AI nodig).
// Eén regel per item:  woord of uitdrukking | verboden woord, verboden woord, verboden woord | korte betekenis (optioneel)
// Niveaus zijn indicatief (ERK). Uitbreiden: regels toevoegen; de ID wordt afgeleid van taal, niveau,
// categorie en woord, en blijft dus stabiel zolang het woord zelf niet verandert.
import type {BankData} from './types.ts';

export const NL: BankData = {
  A1: {
    daily: `
hallo | groeten, dag, binnenkomen
dank je wel | bedanken, cadeau, aardig
alsjeblieft | vragen, beleefd, geven
sorry | fout, spijt, excuus
goedemorgen | ochtend, groeten, wakker
welterusten | slapen, nacht, bed
tot ziens | weggaan, groeten, later
eet smakelijk | eten, maaltijd, tafel
gefeliciteerd | verjaardag, feest, taart
beterschap | ziek, gezond, dokter
het ontbijt | ochtend, brood, eten
de lunch | middag, eten, boterham
het avondeten | koken, tafel, diner
de boodschappen | supermarkt, kopen, tas
het weekend | zaterdag, zondag, vrij
de vakantie | reizen, zomer, vrij
het weer | zon, regen, buiten
de verjaardag | jarig, taart, feest
de buurman | naast, huis, wonen
de afspraak | agenda, tijd, ontmoeten`,
    noun: `
de fiets | wiel, trappen, rijden
het huis | wonen, deur, dak
de auto | rijden, wielen, garage
de hond | blaffen, huisdier, uitlaten
de kat | miauwen, huisdier, muis
het brood | bakker, boterham, eten
de kaas | Gouda, geel, melk
de appel | fruit, rood, boom
de koffie | drinken, warm, kopje
de thee | drinken, kopje, zakje
het water | drinken, nat, kraan
de tafel | eten, stoel, poten
de stoel | zitten, tafel, poten
het bed | slapen, kussen, slaapkamer
de deur | open, dicht, sleutel
het raam | glas, kijken, gordijn
de school | leerling, leraar, leren
de trein | station, spoor, reizen
de winkel | kopen, geld, verkoper
het geld | betalen, euro, portemonnee
de dokter | ziek, ziekenhuis, patiënt
de telefoon | bellen, mobiel, nummer
het boek | lezen, bladzijde, schrijver
de zon | warm, licht, lucht
de regen | nat, paraplu, wolk
de keuken | koken, eten, fornuis
de supermarkt | boodschappen, kopen, kar
de bus | halte, chauffeur, rijden
het kind | jong, ouders, spelen
de moeder | vader, kind, ouder`,
    verb: `
eten | honger, mond, voedsel
drinken | dorst, glas, water
slapen | bed, nacht, moe
lopen | voeten, wandelen, benen
werken | baan, kantoor, geld
wonen | huis, adres, stad
lezen | boek, tekst, woorden
schrijven | pen, papier, brief
koken | keuken, eten, pan
kopen | winkel, betalen, geld
praten | zeggen, mond, gesprek
luisteren | oren, horen, muziek
zwemmen | water, zwembad, badpak
fietsen | wiel, trappen, sturen
spelen | kinderen, speelgoed, plezier
wachten | tijd, geduld, rij
zingen | lied, muziek, stem
dansen | muziek, feest, bewegen
leren | school, studeren, les
bellen | telefoon, nummer, praten
douchen | water, badkamer, zeep
helpen | hulp, samen, vragen
zoeken | vinden, kwijt, kijken
betalen | geld, kassa, rekening
openen | dicht, deur, sleutel`,
    adjective: `
groot | klein, enorm, maat
klein | groot, mini, kort
warm | koud, zon, heet
koud | warm, winter, ijs
mooi | lelijk, knap, prachtig
lekker | eten, smaak, heerlijk
duur | goedkoop, geld, prijs
goedkoop | duur, geld, prijs
oud | jong, nieuw, leeftijd
nieuw | oud, winkel, net
blij | vrolijk, lachen, gelukkig
moe | slapen, energie, uitgeput
snel | langzaam, vlug, hard
langzaam | snel, slak, rustig
druk | rustig, veel, mensen
leuk | plezier, saai, grappig
ziek | dokter, gezond, koorts
lang | kort, groot, tijd
schoon | vies, wassen, poetsen
vies | schoon, smerig, vuil`,
    expression: `
hoe gaat het? | vragen, goed, gezondheid
ik weet het niet | weten, antwoord, idee
een kopje koffie | drinken, warm, café
tot morgen | groeten, dag, later
geen idee | weten, antwoord, vraag
dat klopt | waar, goed, juist
in de buurt | dichtbij, ver, straat
op tijd | laat, vroeg, klok
het maakt niet uit | belangrijk, kiezen, allebei
even wachten | geduld, moment, tijd`,
  },
  A2: {
    daily: `
de huur | wonen, betalen, maand
de rekening | betalen, geld, restaurant
het rooster | school, tijden, les
de reservering | restaurant, tafel, boeken
de vergadering | werk, collega's, overleg
de file | auto, snelweg, spits
de spits | druk, ochtend, file
het abonnement | maand, betalen, krant
de huisarts | dokter, ziek, praktijk
de apotheek | medicijnen, recept, pillen
de bibliotheek | boeken, lenen, lezen
het gemeentehuis | paspoort, stad, ambtenaar
het sollicitatiegesprek | baan, werkgever, vragen
de verhuizing | dozen, huis, nieuw
het verjaardagsfeest | jarig, taart, gasten`,
    noun: `
de paraplu | regen, nat, openklappen
de sleutel | deur, slot, openen
de portemonnee | geld, pasjes, tas
het station | trein, perron, reizen
het vliegveld | landen, koffer, reizen
de koffer | reizen, inpakken, kleren
de wekker | wakker, ochtend, klok
de koelkast | koud, keuken, melk
de stofzuiger | schoonmaken, vloer, tapijt
de magnetron | opwarmen, keuken, eten
het strand | zee, zand, zon
de berg | hoog, klimmen, sneeuw
de rivier | water, stromen, brug
het ziekenhuis | dokter, patiënt, operatie
de collega | werk, kantoor, samenwerken
de baas | werk, chef, leiding
het salaris | geld, werk, maand
de krant | nieuws, lezen, papier
de muziek | luisteren, liedje, horen
de pinpas | betalen, bank, pincode
het recept | koken, ingrediënten, dokter
de buurt | wijk, straat, buren
de tuin | bloemen, gras, buiten
het park | groen, bomen, wandelen
de bakker | brood, winkel, taart
de oma | opa, grootmoeder, kleinkind`,
    verb: `
verhuizen | dozen, nieuw, huis
solliciteren | baan, brief, werkgever
onthouden | vergeten, geheugen, weten
vergeten | onthouden, geheugen, kwijt
uitleggen | vertellen, begrijpen, leraar
afspreken | agenda, datum, ontmoeten
bestellen | restaurant, kopen, menu
ruilen | wisselen, geven, winkel
lenen | terugbrengen, geld, bibliotheek
huren | betalen, maand, woning
schoonmaken | poetsen, vies, opruimen
opruimen | rommel, kast, netjes
klagen | ontevreden, zeuren, probleem
verdienen | salaris, geld, werken
sparen | geld, bank, later
reizen | vakantie, koffer, land
verliezen | winnen, kwijt, wedstrijd
winnen | verliezen, prijs, eerste
proberen | poging, testen, oefenen
ontmoeten | kennismaken, mensen, afspraak`,
    adjective: `
gezellig | sfeer, samen, knus
saai | leuk, vervelend, interessant
spannend | film, eng, avontuur
eng | bang, griezelig, spin
verdrietig | huilen, triest, blij
boos | kwaad, woedend, ruzie
zenuwachtig | stress, examen, bang
tevreden | blij, gelukkig, klagen
beleefd | netjes, vriendelijk, alsjeblieft
eerlijk | waarheid, liegen, oprecht
handig | praktisch, nuttig, makkelijk
ingewikkeld | moeilijk, simpel, lastig
lui | werken, bank, moe
nieuwsgierig | vragen, weten, benieuwd
gezond | sporten, groente, ziek`,
    expression: `
zin hebben in | willen, leuk, uitkijken | ergens naar uitkijken, iets graag willen
ik heb haast | snel, tijd, laat
het valt mee | verwacht, slecht, oké | het is minder erg dan je dacht
dat is jammer | helaas, spijt, teleurgesteld
geen zin hebben | willen, lui, motivatie
op vakantie gaan | reizen, weg, zomer
boodschappen doen | supermarkt, kopen, lijstje
de was doen | kleren, wasmachine, schoon
een afspraak maken | agenda, datum, dokter
koffie zetten | apparaat, filter, kopje
in de file staan | auto, snelweg, vast
het eens zijn | mening, akkoord, gelijk | dezelfde mening hebben`,
  },
  B1: {
    daily: `
de wachtlijst | rij, lang, ziekenhuis
de huisregels | afspraken, mogen, verboden
de inburgering | examen, taal, Nederland
de zorgverzekering | ziek, dokter, betalen
het contract | tekenen, werk, afspraak
de opzegtermijn | stoppen, contract, maand
de klantenservice | bellen, vragen, klacht`,
    noun: `
de ervaring | meemaken, kennis, leren
de gewoonte | altijd, routine, vaak
de mening | denken, vinden, standpunt
de oplossing | probleem, antwoord, idee
de verantwoordelijkheid | taak, plicht, zorgen
de vooruitgang | beter, verbeteren, ontwikkeling
de samenleving | mensen, maatschappij, land
de gezondheid | ziek, lichaam, fit
het milieu | natuur, vervuiling, klimaat
de verkiezingen | stemmen, partij, politiek
de belasting | betalen, overheid, geld
de werkloosheid | baan, uitkering, ontslagen
het vertrouwen | geloven, eerlijk, relatie
de toekomst | later, morgen, plannen
het nadeel | voordeel, negatief, minpunt`,
    verb: `
overleggen | bespreken, samen, vergadering
beslissen | kiezen, besluit, knoop
voorkomen | vermijden, preventie, ongeluk
beïnvloeden | veranderen, sturen, effect
vergelijken | verschil, hetzelfde, naast
ontwikkelen | groeien, maken, nieuw
ondersteunen | helpen, hulp, achter
waarschuwen | gevaar, voorzichtig, alarm
toegeven | fout, bekennen, gelijk
opgeven | stoppen, doorzetten, moe
zich voorbereiden | plannen, klaar, examen
zich aanpassen | veranderen, wennen, nieuw`,
    adjective: `
betrouwbaar | vertrouwen, eerlijk, zeker
duurzaam | milieu, lang, groen
verplicht | moeten, regel, vrijwillig
zelfstandig | alleen, hulp, onafhankelijk
geduldig | wachten, rustig, kalm
ambitieus | carrière, doel, willen
teleurgesteld | verwachting, verdrietig, jammer
opgelucht | zorgen, blij, eindelijk
behulpzaam | helpen, aardig, vriendelijk
onverwacht | verrassing, plotseling, plannen`,
    expression: `
rekening houden met | denken, aandacht, anderen | aan anderen denken als je iets doet
in de gaten houden | letten, kijken, oppassen | goed opletten
aan de slag gaan | beginnen, werken, starten | met iets beginnen
het eens worden | akkoord, onderhandelen, mening | na overleg dezelfde mening krijgen
op de hoogte zijn | weten, informatie, nieuws | iets weten, geïnformeerd zijn
ergens tegen opzien | bang, moeilijk, liever | iets eng of vervelend vinden dat nog moet gebeuren
iets voor elkaar krijgen | lukken, regelen, slagen | iets moeilijks toch kunnen regelen
zich zorgen maken | piekeren, bang, stress | bang zijn dat er iets mis gaat
de moeite waard | nut, zinvol, investeren | het is goed om het te doen
in het algemeen | meestal, vaak, normaal
van mening veranderen | denken, anders, standpunt
op het laatste moment | nog net, deadline, haast | net voordat het te laat is`,
    saying: `
iets onder de knie hebben | beheersen, oefenen, kunnen | iets goed kunnen na veel oefenen
de knoop doorhakken | beslissen, kiezen, besluit | een moeilijke beslissing nemen
met de deur in huis vallen | direct, meteen, inleiding | meteen zeggen waar het om gaat
de kat uit de boom kijken | afwachten, voorzichtig, eerst | eerst afwachten hoe een situatie zich ontwikkelt
door de mand vallen | betrapt, liegen, ontdekt | ontmaskerd worden
een oogje in het zeil houden | opletten, toezicht, kijken | opletten dat alles goed gaat
iemand in de maling nemen | grap, plagen, foppen | iemand voor de gek houden
de draad weer oppakken | verder, opnieuw, beginnen | weer verdergaan waar je gebleven was
in de war zijn | verward, snappen, begrijpen | niet goed weten wat er aan de hand is
iets op de lange baan schuiven | uitstellen, later, wachten | iets uitstellen
het hoofd koel houden | rustig, kalm, paniek | rustig blijven in een moeilijke situatie
voor de hand liggen | logisch, duidelijk, vanzelfsprekend | heel logisch zijn
een steentje bijdragen | helpen, meedoen, deel | een beetje helpen
het niet zien zitten | geen zin, somber, opgeven | er geen vertrouwen in hebben
op rolletjes lopen | soepel, vlot, probleem | zonder problemen verlopen
met je neus in de boter vallen | geluk, toevallig, precies | precies op het goede moment ergens komen
een gat in de lucht springen | blij, vrolijk, juichen | heel erg blij zijn
uit de lucht vallen | verrast, niets, weten | ergens niets van weten
de spijker op de kop slaan | gelijk, precies, raak | precies het goede zeggen
in het water vallen | mislukken, doorgaan, afgelast | niet doorgaan`,
    proverb: `
oefening baart kunst | trainen, beter, herhalen | door veel te oefenen word je goed
beter laat dan nooit | uiteindelijk, toch, wachten | het is goed dat iets toch gebeurt, ook al is het laat
wie niet waagt, wie niet wint | risico, durven, proberen | wie geen risico neemt, bereikt niets
eind goed, al goed | slot, afloop, gelukkig | als het uiteindelijk goed afloopt, is het niet erg dat er problemen waren
haastige spoed is zelden goed | snel, fouten, rustig | wie te snel werkt, maakt fouten
na regen komt zonneschijn | slecht, beter, weer | na een moeilijke tijd komt een betere tijd
de appel valt niet ver van de boom | ouders, kinderen, lijken | kinderen lijken op hun ouders
wie het laatst lacht, lacht het best | winnen, einde, grappig | wie uiteindelijk wint, heeft het meeste plezier
oost west, thuis best | reizen, eigen, terugkomen | het is nergens zo fijn als thuis`,
  },
  B2: {
    daily: `
de werkdruk | stress, deadline, overuren
de thuiswerkdag | laptop, kantoor, online
de burn-out | stress, moe, ziek
de kinderopvang | crèche, ouders, werken
het pensioen | oud, stoppen, werken`,
    noun: `
de onderhandeling | afspraak, praten, compromis
het compromis | toegeven, midden, afspraak
de bezuiniging | geld, minder, overheid
het vooroordeel | discriminatie, mening, onterecht
de veerkracht | sterk, tegenslag, doorgaan
de bureaucratie | regels, formulieren, overheid
de nuance | detail, verschil, precies
de consequentie | gevolg, resultaat, daarom
de prioriteit | belangrijk, eerst, lijst
het dilemma | kiezen, lastig, keuze`,
    verb: `
relativeren | overdrijven, minder, perspectief
benadrukken | belangrijk, herhalen, duidelijk
onderbouwen | argument, bewijs, uitleggen
uitstellen | later, wachten, deadline
overtuigen | argument, mening, eens
afwegen | voordelen, nadelen, kiezen
tegemoetkomen | helpen, compromis, toegeven
zich ergeren | irritant, boos, storen`,
    adjective: `
vanzelfsprekend | logisch, normaal, natuurlijk
doorslaggevend | beslissend, belangrijk, uiteindelijk
onvermijdelijk | zeker, gebeuren, voorkomen
kwetsbaar | zwak, gevoelig, pijn
veelzijdig | talent, breed, allround
terughoudend | voorzichtig, afstand, verlegen
uitgebreid | lang, details, compleet
bescheiden | trots, opscheppen, rustig`,
    expression: `
iets ter sprake brengen | onderwerp, praten, noemen | over een onderwerp beginnen
ergens niet omheen kunnen | vermijden, moeten, feit | iets niet kunnen negeren
iets in twijfel trekken | kritisch, geloven, vragen | niet zeker weten of iets klopt
voet bij stuk houden | volhouden, mening, koppig | niet toegeven
de kern van de zaak | belangrijkste, essentie, punt | het belangrijkste
een kwestie van tijd | binnenkort, wachten, zeker | het gebeurt zeker, alleen niet nu
uit de hand lopen | controle, chaos, erger | niet meer te beheersen zijn`,
    saying: `
iemand de wind van voren geven | kritiek, boos, streng | iemand flink de waarheid zeggen
de kool en de geit sparen | kiezen, iedereen, tevreden | het iedereen naar de zin willen maken
tussen wal en schip vallen | hulp, vergeten, regels | nergens bij horen en daardoor geen hulp krijgen
het hart op de tong hebben | eerlijk, direct, zeggen | altijd meteen zeggen wat je denkt
iets door de vingers zien | toestaan, vergeven, oogluikend | een fout niet bestraffen
de boot afhouden | uitstellen, vermijden, nee | iets proberen te vermijden of uit te stellen
het onderspit delven | verliezen, winnen, strijd | verliezen
voet aan de grond krijgen | succes, beginnen, plek | een beetje succes of invloed krijgen
de handdoek in de ring gooien | opgeven, stoppen, boksen | opgeven
iemand een hart onder de riem steken | moed, steunen, troosten | iemand bemoedigen
iets aan de grote klok hangen | vertellen, iedereen, geheim | iets aan iedereen vertellen
zijn hand overspelen | te veel, vragen, verliezen | te veel willen en daardoor verliezen
roet in het eten gooien | verpesten, plan, mislukken | iemands plan verstoren
een kat in de zak kopen | tegenvallen, bedrogen, product | iets kopen dat slechter is dan verwacht
het ijzer smeden als het heet is | kans, meteen, gebruiken | een kans meteen benutten`,
    proverb: `
wie a zegt, moet ook b zeggen | beginnen, afmaken, consequent | als je aan iets begint, moet je het ook afmaken
de beste stuurlui staan aan wal | kritiek, makkelijk, zelf | wie niet meedoet, weet het altijd beter
stille wateren hebben diepe gronden | rustig, verborgen, mensen | rustige mensen hebben vaak meer gedachten dan je denkt
een goed begin is het halve werk | starten, helft, voorbereiding | als je goed begint, gaat de rest makkelijker
geen rook zonder vuur | gerucht, waarheid, reden | elk gerucht heeft wel een kern van waarheid
beter één vogel in de hand dan tien in de lucht | zekerheid, risico, liever | liever iets zekers dan veel onzekers
de aanhouder wint | volhouden, doorzetten, opgeven | wie volhoudt, bereikt zijn doel
wie zijn billen brandt, moet op de blaren zitten | gevolgen, fout, verantwoordelijk | wie een fout maakt, moet de gevolgen dragen`,
  },
};
