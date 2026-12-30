// v216: fixed sentences for German (the owner, 28 and 29 December 2026: the daily exercises for every language). Grammar that belongs
// to German (the de learning line), not translated from Dutch. How a row works: fixed.ts. Written without the AI of the site.
// A learner only gets approved numbers. Never change a number: it is stored as "vast-<nr>". Grammar from 10001, vocabulary from 10851.
import {allFormsDe, build, sameDe, type DeTense} from './deverb.ts';
import {parseRows, parseWords, type FixedLang} from './fixed.ts';
import {DE_ON} from './topics.ts';

const RULES: FixedLang['rules'] = {
  'de-be': {tense: 'pres', near: ['past'], why: 'Ich bin, du bist, er ist, wir sind, ihr seid, sie sind. Ich habe, du hast, er hat, wir haben, ihr habt, sie haben.'},
  'de-present': {tense: 'pres', near: ['past'], why: 'Ich: -e, du: -st, er, sie en es: -t, wir en sie: -en, ihr: -t. Na een d of t komt er een e tussen: er arbeitet.'},
  'de-strong': {tense: 'pres', near: ['past'], why: 'Bij du en bij er, sie en es verandert de klinker: a wordt ä (fährt), e wordt i of ie (isst, liest). Bij de andere personen niet.'},
  'de-article': {why: 'Leer elk woord met der, die of das. Woorden op -ung, -heit en -schaft en de meeste op -e zijn die, woorden op -chen zijn altijd das.'},
  'de-plural': {why: 'Het meervoud leer je bij het woord: -e, -er, -n, -en, -s of geen uitgang. Vaak krijgt de klinker een umlaut: Buch wordt Bücher.'},
  'de-accusative': {why: 'Bij het lijdend voorwerp en na für, ohne en durch verandert alleen der: der wordt den, ein wordt einen. Die, das en eine blijven gelijk.'},
  'de-negation': {why: 'Kein staat voor een woord zonder lidwoord of met ein: kein Auto, keine Zeit. In de andere zinnen staat nicht. Nichts betekent: niet één ding.'},
  'de-possessive': {why: 'Sein hoort bij een man, ihr bij een vrouw of bij meer personen, Ihr is beleefd. De uitgang is dezelfde als bij ein: mein, meine, meinen.'},
  'de-question': {why: 'Wo: op welke plaats. Wohin: naar welke plaats. Woher: uit welke plaats. Wer, wen en wem vragen naar een persoon, was naar een ding.'},
  'de-ask': {tense: 'pres', near: ['past'], why: 'In een vraag staat het werkwoord voor de persoon: kommst du? Met een vraagwoord staat het werkwoord op de tweede plaats: wo wohnst du?'},
  'de-inversion': {why: 'Het werkwoord staat op de tweede plaats. Begint de zin met iets anders, dan komt de persoon na het werkwoord: heute gehe ich.'},
  'de-separable': {tense: 'pres', near: ['past'], why: 'Het eerste deel staat aan het eind van de zin: ich rufe dich an. Na een modaal werkwoord en in een bijzin blijft het woord heel: anrufen.'},
  'de-modal': {tense: 'pres', near: ['past'], why: 'Ich en er hebben dezelfde vorm, zonder uitgang: ich kann, er kann. Het andere werkwoord staat heel aan het eind, zonder zu.'},
  'de-timeprep': {why: 'Um bij een uur, am bij een dag, datum of dagdeel, im bij een maand of seizoen, maar in der Nacht. Seit: het duurt nog. Vor: geleden. In: over een tijd.'},
  'de-dativeprep': {why: 'Na deze voorzetsels komt altijd de datief. Zu: naar een persoon. Nach: naar een stad of land. Bei: op dezelfde plek als iemand. Aus: ergens vandaan.'},
  'de-imperative': {tense: 'imp', why: 'Tegen één persoon: komm, zonder -st. Tegen meer personen: kommt. Beleefd: kommen Sie. E wordt vaak i: gib, hilf, iss, maar a blijft a: fahr.'},
  'de-pronoun': {why: 'Accusatief: mich, dich, ihn, sie, es, uns, euch, sie, Sie. Ook voor dingen: der Tisch wordt ihn, die Zeitung wordt sie, das Buch wordt es.'},
  'de-perfect': {tense: 'pp', why: 'Regelmatig: ge- en -t. Sterk: ge- en -en, vaak met een andere klinker. Geen ge- bij be-, ver- en -ieren. Bij scheidbare werkwoorden staat ge ertussen.'},
  'de-aux': {why: 'Sein bij beweging naar een andere plaats (gehen, fahren), bij een verandering (werden, steigen) en bij bleiben en passieren. Bij de andere: haben.'},
  'de-pastbe': {tense: 'past', near: ['pres'], why: 'Bij sein, haben en de modale werkwoorden gebruik je voor vroeger meestal het Präteritum. Können, müssen en dürfen verliezen hun umlaut: konnte, musste, durfte.'},
  'de-dative': {why: 'Der en das worden dem, die wordt der, het meervoud krijgt den. Zo is het bij de persoon die iets krijgt, na mit, bei en seit, en na helfen, danken, gehören en gefallen.'},
  'de-dativepron': {why: 'Datief: mir, dir, ihm, ihr, uns, euch, ihnen, Ihnen. Je gebruikt hem na helfen, gefallen, schmecken, glauben en geben, en in wie geht es dir.'},
  'de-twoway': {why: 'Waar is het? Dan datief: im Garten, auf dem Tisch. Waar gaat het heen? Dan accusatief: ins Kino, auf den Tisch.'},
  'de-adjective': {why: 'Na der, die en das: -e of -en. Na ein laat de uitgang zien welk woord het is: ein schöner Garten, ein kleines Haus. In de datief en het meervoud met lidwoord: -en.'},
  'de-comparison': {why: 'Verschil: -er met als, vaak met een umlaut: älter als. Gelijk: so … wie. Het meest: am …sten. Onregelmatig: gut, besser; gern, lieber; viel, mehr.'},
  'de-reflexive': {tense: 'pres', near: ['past'], why: 'Ich freue mich, du freust dich, er freut sich, wir freuen uns, ihr freut euch. Staat er nog een lijdend voorwerp bij, dan mir en dir: ich wasche mir die Hände.'},
  'de-subclause': {why: 'Na weil, dass en wenn staat de persoonsvorm helemaal achteraan: weil ich krank bin, dass du kommen kannst.'},
  'de-connector': {why: 'Na aber, denn, und en oder blijft de volgorde gewoon. Na deshalb, trotzdem en dann komt eerst het werkwoord. Sondern staat na nicht of kein.'},
  'de-infinitive': {why: 'Met zu na versuchen, vergessen, brauchen, Lust, Zeit en es ist wichtig. Zonder zu na een modaal werkwoord, gehen en lassen. Zu staat in het scheidbare werkwoord: anzurufen.'},
  'de-polite': {tense: 'konj2', near: ['pres'], why: 'Met de Konjunktiv II vraag je iets beleefd: könnten, hätte, würde, dürfte en wäre. De umlaut maakt het verschil: konnte is verleden tijd, könnte is beleefd.'},
  'de-future': {tense: 'pres', hint: false, why: 'Ich werde, du wirst, er wird, wir werden, ihr werdet. Het andere werkwoord staat heel aan het eind: es wird regnen. Werden alleen betekent: worden.'},
  'de-verbprep': {why: 'Dit voorzetsel hoort er vast bij: {0}'},
  'de-indirect': {why: 'Staat de vraag in een andere zin, dan komt het werkwoord achteraan: wo er wohnt. Is er geen vraagwoord, dan begin je met ob, niet met wenn.'},
  'de-demonstrative': {why: 'Dieser, welcher en jeder krijgen dezelfde uitgang als der, die, das: der wordt dieser, den wordt diesen, dem wordt diesem. Jeder bij één, alle bij meer.'},
  'de-direction': {why: 'Nach: een stad, een land zonder lidwoord en nach Hause. In: een land met lidwoord en een gebouw. Zu: een persoon of een doel. Ans Meer. Thuis zijn is zu Hause.'},
  'de-past': {tense: 'past', near: ['pres'], why: 'In verhalen en berichten staat het Präteritum. Regelmatig: -te. Sterke werkwoorden krijgen een andere klinker; ich en er hebben geen uitgang: er ging, er kam.'},
  'de-pluperfect': {tense: 'pquam', why: 'Het was al gebeurd voor iets anders in het verleden: hatte of war met het voltooid deelwoord. Vaak met nachdem.'},
  'de-timeconj': {why: 'Als: één keer in het verleden. Wenn: elke keer, of nu en later. Wann is alleen een vraag. Nachdem: het andere was eerst klaar. Sobald: meteen daarna.'},
  'de-relative': {why: 'Der, die of das hoort bij het woord ervoor. De naamval hangt af van de bijzin: der Film, den ich sehe; der Mann, dem ich helfe. Van wie: dessen en deren.'},
  'de-relprep': {why: 'Het voorzetsel staat voor der, die of das en bepaalt de naamval: warten auf met accusatief geeft auf den, arbeiten mit geeft mit dem en in het meervoud mit denen.'},
  'de-genitive': {why: 'Der en das worden des, en het woord krijgt -s of -es. Die en het meervoud worden der. Ook na wegen, trotz, während, statt en innerhalb.'},
  'de-adjbare': {why: 'Zonder lidwoord krijgt het bijvoeglijk naamwoord de uitgang van der, die, das: kalter Kaffee, mit großem Balkon. In de genitief van der- en das-woorden: -en.'},
  'de-secondcond': {tense: 'konj2', hint: false, why: 'Is het niet echt zo, dan staat er Konjunktiv II: hätte, wäre, könnte, wüsste. Bij de andere werkwoorden meestal würde met het hele werkwoord.'},
  'de-passive': {tense: 'pp', why: 'Werden met het voltooid deelwoord: wird gebaut, wurde gebaut, ist gebaut worden. Door wie: von. Waardoor: durch. Na een modaal werkwoord: gebaut werden.'},
  'de-purpose': {why: 'Um … zu en damit: een doel. Is het dezelfde persoon, dan kan um … zu; is het een andere persoon, dan damit. Ohne … zu: het gebeurt niet. Statt … zu: in plaats daarvan.'},
  'de-dacompound': {why: 'Bij een ding: da of wo met het voorzetsel, en een r voor een klinker: darauf, worüber, damit. Het werkwoord bepaalt welk voorzetsel: warten auf wordt worauf.'},
  'de-ndecl': {why: 'Sommige mannelijke woorden krijgen overal -n of -en, behalve als onderwerp: der Kollege, den Kollegen, dem Kollegen. Bijvoorbeeld Student, Herr, Name en Nachbar.'},
  'de-although': {why: 'Obwohl: met een bijzin, werkwoord achteraan. Trotzdem: in een nieuwe zin, daarna het werkwoord. Trotz: met een naamwoord. So … dass en sodass: het gevolg.'},
  'de-pairs': {why: 'Entweder … oder: een van de twee. Weder … noch: geen van beide. Sowohl … als auch: allebei. Zwar … aber: wel, maar. Je … desto: hoe meer, hoe meer.'},
  'de-pastcond': {tense: 'kperf', hint: false, why: 'Het is anders gegaan: hätte of wäre met het voltooid deelwoord, in beide delen van de zin. Met een modaal werkwoord: hätte sagen sollen.'},
  'de-reported': {tense: 'konj1', near: ['pres', 'konj2'], why: 'In nieuws en formele taal staat wat iemand zei in de Konjunktiv I: er sei, er habe, er könne. Is die vorm gelijk aan het Präsens, dan Konjunktiv II: sie hätten.'},
  'de-modalguess': {why: 'Muss: bijna zeker. Dürfte: waarschijnlijk. Könnte en mag: misschien. Kann nicht: onmogelijk. Soll: dat zeggen anderen. Will: dat zegt de persoon zelf.'},
  'de-passivestate': {why: 'Wird of wurde: iemand doet het op dat moment. Ist of war: het is al gedaan, je ziet het resultaat, zoals bij schon en seit.'},
  'de-passivealt': {why: 'Drie manieren om te zeggen dat iets kan of moet: es lässt sich lösen, es ist zu lösen en es ist lösbar. Na lässt sich staat geen zu.'},
  'de-participle': {why: 'Is het bezig, dan -end: das weinende Kind. Is het klaar of met iets gedaan, dan het voltooid deelwoord: der gestohlene Wagen. Daarna de gewone uitgang.'},
  'de-nominal': {why: 'Veel naamwoorden komen van een werkwoord: entscheiden, die Entscheidung; umziehen, der Umzug. Het hele werkwoord met das kan ook: das Rauchen, beim Kochen.'},
  'de-relwhat': {why: 'Was staat na alles, nichts en das Schönste, en als je de hele zin bedoelt. Wer: iedereen die. Van wie: dessen bij der en das, deren bij die en het meervoud.'},
  'de-linking': {why: 'Indem: op welke manier. Falls en sofern: op voorwaarde dat. Da: omdat. Während: terwijl het bij de ander anders is. Es sei denn: tenzij. Zumal: vooral omdat.'},
  'de-midfield': {why: 'Eerst tijd, dan reden, dan manier, dan plaats. Voornaamwoorden staan zo ver mogelijk vooraan, en dan eerst de accusatief: er hat es mir gegeben.'},
  'de-nounverb': {why: 'Deze woorden horen in het Duits vast bij elkaar: {0}'},
  'de-nounprep': {why: 'Dit voorzetsel hoort vast bij dit woord: {0}'},
  'de-condadv': {why: 'Zonder wenn staat het werkwoord vooraan: hätte ich das gewusst, sollte es regnen. Wie … auch en was auch immer: het maakt niet uit hoe of wat.'},
  'de-particle': {why: 'Denn: belangstelling in een vraag. Mal: vriendelijk verzoek. Doch: aandringen. Ja: verrassing, of een dringende waarschuwing. Eben: niets aan te doen. Etwa: hopelijk niet.'},
  'de-gerundive': {why: 'Zu met -end voor een naamwoord: het moet of kan nog gebeuren. Bij scheidbare werkwoorden staat zu in het midden: auszufüllende. Daarna de gewone uitgang.'},
  'de-formal': {why: 'Laut staat ervoor, zufolge erachter: volgens. Aufgrund en infolge: de oorzaak. Mangels: bij gebrek aan. Anhand: met behulp van. Ungeachtet: ondanks. Angesichts: gezien.'},
  'de-collocation': {why: 'Deze woorden horen in het Duits vast bij elkaar: {0}'},
};
const ROWS = `# be
10001|A1|Ich {bin} müde.|v:sein;ich|Ik ben moe.
10002|A1|Meine Mutter {hat} heute keine Zeit.|v:haben;er|Mijn moeder heeft vandaag geen tijd.
10003|A1|Meine Schwester {ist} Ärztin.|v:sein;er|Mijn zus is arts.
10004|A1|{hast du} einen Hund?|v:haben;du;?|Heb je een hond?
10005|A1|Meine Eltern {sind} zu Hause.|sind;ist;seid|Mijn ouders zijn thuis.
10006|A1|Der Kaffee {ist} sehr heiß.|v:sein;er|De koffie is heel heet.
10007|A1|Mein Bruder {hat} zwei Kinder.|v:haben;er|Mijn broer heeft twee kinderen.
10008|A1|{seid ihr} schon fertig?|v:sein;ihr;?|Zijn jullie al klaar?
10009|A2|Ihr {habt} wirklich Glück mit dem Wetter.|v:haben;ihr|Jullie hebben echt geluk met het weer.
10010|A2|Meine Brille {ist} kaputt.|ist;sind;bin|Mijn bril is kapot.
10011|A2|Meine Familie {ist} sehr groß.|ist;sind;seid|Mijn familie is heel groot.
10012|A2|Ich {habe} großen Hunger.|habe;bin;hat|Ik heb erge honger.
# present
10013|A1|Ich {lerne} seit einem Jahr Deutsch.|v:lernen;ich|Ik leer sinds een jaar Duits.
10014|A1|Mein Bruder {arbeitet} in einem Restaurant.|v:arbeiten;er|Mijn broer werkt in een restaurant.
10015|A1|Wo {wohnst du}?|v:wohnen;du;?|Waar woon je?
10016|A1|Wir {kochen} heute Abend Suppe.|kochen;kocht;koche|We koken vanavond soep.
10017|A1|Meine Tochter {spielt} gern Fußball.|v:spielen;er|Mijn dochter voetbalt graag.
10018|A1|Der Kurs {beginnt} um neun Uhr.|v:beginnen;er|De cursus begint om negen uur.
10019|A1|Meine Großeltern {wohnen} in Berlin.|wohnen;wohnt;wohne|Mijn grootouders wonen in Berlijn.
10020|A1|Wie {heißt du}?|v:heißen;du;?|Hoe heet je?
10021|A2|Meine Schwester {studiert} Medizin.|v:studieren;er|Mijn zus studeert geneeskunde.
10022|A2|Ihr {arbeitet} zu viel.|v:arbeiten;ihr|Jullie werken te veel.
10023|A2|Das Museum {öffnet} erst um zehn Uhr.|v:öffnen;er|Het museum gaat pas om tien uur open.
10024|A2|Warum {antwortest du} nicht?|v:antworten;du;?|Waarom geef je geen antwoord?
# strong
10025|A1|Mein Vater {fährt} mit dem Bus zur Arbeit.|v:fahren;er|Mijn vader gaat met de bus naar zijn werk.
10026|A1|{sprichst du} Englisch?|v:sprechen;du;?|Spreek je Engels?
10027|A1|Meine Tochter {isst} kein Fleisch.|v:essen;er|Mijn dochter eet geen vlees.
10028|A1|Das Baby {schläft} schon.|v:schlafen;er|De baby slaapt al.
10029|A1|Meine Mutter {liest} jeden Abend ein Buch.|v:lesen;er|Mijn moeder leest elke avond een boek.
10030|A1|Mein Sohn {trifft} heute seine Freunde.|trifft;trefft;treffen|Mijn zoon ziet vandaag zijn vrienden.
10031|A1|{siehst du} den Bus dort?|v:sehen;du;?|Zie je de bus daar?
10032|A1|Er {nimmt} immer den Zug um acht.|v:nehmen;er|Hij neemt altijd de trein van acht uur.
10033|A2|Mein Kollege {hilft} mir oft.|v:helfen;er|Mijn collega helpt mij vaak.
10034|A2|Meine Chefin {trägt} heute ein rotes Kleid.|v:tragen;er|Mijn bazin draagt vandaag een rode jurk.
10035|A2|{weißt du}, wann der Zug kommt?|v:wissen;du;?|Weet je wanneer de trein komt?
10036|A2|Unser Hund {läuft} gern durch den Wald.|v:laufen;er|Onze hond loopt graag door het bos.
# article
10037|A1|{der} Tisch ist neu.|der;die;das|De tafel is nieuw.
10038|A1|{die} Lampe ist kaputt.|die;der;das|De lamp is kapot.
10039|A1|{das} Buch ist sehr interessant.|das;der;die|Het boek is heel interessant.
10040|A1|Wo ist {die} Küche?|die;der;das|Waar is de keuken?
10041|A1|{das} Kind schläft.|das;der;die|Het kind slaapt.
10042|A1|{der} Zug kommt um zehn Uhr.|der;die;das|De trein komt om tien uur.
10043|A1|{das} Haus hat einen großen Garten.|das;der;die|Het huis heeft een grote tuin.
10044|A1|Wie viel kostet {die} Jacke?|die;der;das|Hoeveel kost de jas?
10045|A2|{das} Mädchen wartet vor der Schule.|das;die;der|Het meisje wacht voor de school.
10046|A2|{die} Wohnung ist leider zu teuer.|die;der;das|Het appartement is helaas te duur.
10047|A2|{der} Schlüssel liegt auf dem Tisch.|der;die;das|De sleutel ligt op tafel.
10048|A2|{die} Zeitung von gestern liegt noch hier.|die;der;das|De krant van gisteren ligt hier nog.
# plural
10049|A1|Ich habe zwei {Kinder}.|w:Kind|Ik heb twee kinderen.
10050|A1|Auf dem Tisch liegen drei {Bücher}.|w:Buch|Op tafel liggen drie boeken.
10051|A1|Wir brauchen noch vier {Stühle}.|w:Stuhl|We hebben nog vier stoelen nodig.
10052|A1|Meine Schwester hat zwei {Katzen}.|w:Katze|Mijn zus heeft twee katten.
10053|A1|In der Stadt fahren viele {Autos}.|w:Auto|In de stad rijden veel auto's.
10054|A1|Ich kaufe sechs {Äpfel}.|w:Apfel|Ik koop zes appels.
10055|A1|Das Haus hat fünf {Zimmer}.|Zimmer;Zimmern;Zimmers|Het huis heeft vijf kamers.
10056|A1|In unserer Straße stehen zwanzig {Häuser}.|w:Haus|In onze straat staan twintig huizen.
10057|A2|Auf der Party waren viele {Freunde} von mir.|w:Freund|Op het feest waren veel vrienden van mij.
10058|A2|In diesem Krankenhaus arbeiten mehr Frauen als {Männer}.|w:Mann|In dit ziekenhuis werken meer vrouwen dan mannen.
10059|A2|Die {Städte} im Süden sind im Sommer sehr voll.|w:Stadt|De steden in het zuiden zijn in de zomer erg vol.
10060|A2|Alle {Lehrerinnen} an unserer Schule sprechen Englisch.|w:Lehrerin|Alle leraressen op onze school spreken Engels.
# accusative
10061|A1|Ich habe {einen} Bruder.|einen;ein;eine|Ik heb een broer.
10062|A1|Siehst du {den} Mann dort?|den;der;dem|Zie je die man daar?
10063|A1|Wir kaufen {einen} Tisch für die Küche.|einen;ein;einem|We kopen een tafel voor de keuken.
10064|A1|Ich trinke {einen} Kaffee.|einen;ein;eine|Ik drink een koffie.
10065|A1|Meine Tochter möchte {eine} Katze.|eine;einen;ein|Mijn dochter wil graag een kat.
10066|A1|Ich nehme {das} Brot und die Butter.|das;den;der|Ik neem het brood en de boter.
10067|A1|Kennst du {die} Frau an der Kasse?|die;der;den|Ken je de vrouw bij de kassa?
10068|A1|Er sucht {den} Schlüssel.|den;der;das|Hij zoekt de sleutel.
10069|A2|Das Geschenk ist für {den} Chef.|den;der;dem|Het cadeau is voor de baas.
10070|A2|Ohne {einen} Regenschirm gehe ich nicht raus.|einen;ein;einem|Zonder paraplu ga ik niet naar buiten.
10071|A2|Wir gehen heute durch {den} Park.|den;der;dem|We lopen vandaag door het park.
10072|A2|Ich brauche {einen} neuen Computer.|einen;ein;einem|Ik heb een nieuwe computer nodig.
# negation
10073|A1|Ich habe {kein} Auto.|kein;nicht;keinen|Ik heb geen auto.
10074|A1|Das ist {nicht} teuer.|nicht;kein;keine|Dat is niet duur.
10075|A1|Ich komme heute {nicht}.|nicht;kein;nichts|Ik kom vandaag niet.
10076|A1|Wir haben {keine} Milch mehr.|keine;nicht;keinen|We hebben geen melk meer.
10077|A1|Er trinkt {keinen} Alkohol.|keinen;kein;nicht|Hij drinkt geen alcohol.
10078|A1|Meine Mutter wohnt {nicht} in Deutschland.|nicht;kein;keine|Mijn moeder woont niet in Duitsland.
10079|A1|Heute habe ich {keine} Zeit.|keine;nicht;kein|Vandaag heb ik geen tijd.
10080|A1|Das Restaurant ist heute {nicht} geöffnet.|nicht;kein;nichts|Het restaurant is vandaag niet open.
10081|A2|Das ist {nicht} mein Mantel, sondern der von meiner Schwester.|nicht;kein;keinen|Dat is niet mijn jas, maar die van mijn zus.
10082|A2|Ich habe den ganzen Tag {keinen} Menschen gesehen.|keinen;kein;nicht|Ik heb de hele dag geen mens gezien.
10083|A2|Wir haben leider {keinen} freien Tisch mehr.|keinen;nicht;kein|We hebben helaas geen vrije tafel meer.
10084|A2|Fahr bitte {nicht} so schnell!|nicht;kein;nichts|Rijd alsjeblieft niet zo hard!
# possessive
10085|A1|Ich liebe {meine} Familie.|meine;mein;meinen|Ik hou van mijn familie.
10086|A1|Wie ist {deine} Telefonnummer?|deine;dein;deinen|Wat is je telefoonnummer?
10087|A1|Das ist mein Bruder, und das ist {seine} Frau.|seine;ihre;sein|Dat is mijn broer en dat is zijn vrouw.
10088|A1|Meine Schwester sucht {ihren} Mantel.|ihren;ihre;ihr|Mijn zus zoekt haar jas.
10089|A1|Wir verkaufen {unser} Haus.|unser;unsere;unseren|We verkopen ons huis.
10090|A1|Mein Sohn liebt {seinen} Hund.|seinen;sein;seine|Mijn zoon houdt van zijn hond.
10091|A1|Die Kinder warten auf {ihre} Mutter.|ihre;ihr;ihren|De kinderen wachten op hun moeder.
10092|A1|Ist das {dein} Fahrrad?|dein;deine;deinen|Is dat jouw fiets?
10093|A2|Habt ihr {eure} Tickets schon gekauft?|eure;euer;euren|Hebben jullie je kaartjes al gekocht?
10094|A2|Haben Sie {Ihren} Ausweis dabei?|Ihren;Ihr;Ihre|Hebt u uw legitimatie bij u?
10095|A2|Meine Nachbarn suchen {ihren} Hund.|ihren;ihr;ihre|Mijn buren zoeken hun hond.
10096|A2|Unsere Chefin kommt heute mit {ihrem} Mann.|ihrem;ihren;ihr|Onze bazin komt vandaag met haar man.
# question
10097|A1|{wo} wohnst du? – In Hamburg.|wo;wohin;woher|Waar woon je? – In Hamburg.
10098|A1|{woher} kommst du? – Aus Brasilien.|woher;wo;wohin|Waar kom je vandaan? – Uit Brazilië.
10099|A1|{wann} beginnt der Film? – Um acht Uhr.|wann;was;wo|Wanneer begint de film? – Om acht uur.
10100|A1|{wer} ist das? – Das ist meine Tante.|wer;was;wen|Wie is dat? – Dat is mijn tante.
10101|A1|{wie} alt bist du?|wie;was;wann|Hoe oud ben je?
10102|A1|{was} machst du am Wochenende? – Ich lese und schlafe.|was;wer;wo|Wat doe je in het weekend? – Ik lees en slaap.
10103|A1|{warum} lernst du Deutsch? – Weil ich in Wien arbeite.|warum;wohin;wer|Waarom leer je Duits? – Omdat ik in Wenen werk.
10104|A1|{wohin} fahrt ihr im Sommer? – Ans Meer.|wohin;wo;woher|Waar gaan jullie in de zomer naartoe? – Naar zee.
10105|A2|{wie viel} kostet das Zimmer pro Nacht?|wie viel;wie viele;wie lange|Hoeveel kost de kamer per nacht?
10106|A2|{wie lange} bleibt ihr in Italien? – Zwei Wochen.|wie lange;wie oft;wie viel|Hoelang blijven jullie in Italië? – Twee weken.
10107|A2|{wen} hast du gestern getroffen? – Meinen alten Lehrer.|wen;wem;wer|Wie heb je gisteren gezien? – Mijn oude leraar.
10108|A2|{wem} gehört dieser Koffer? – Meinem Bruder.|wem;wen;wer|Van wie is deze koffer? – Van mijn broer.
# ask
10109|A1|{kommst du} heute Abend mit?|v:mitkommen;du;?|Kom je vanavond mee?
10110|A1|{haben Sie} einen Termin?|v:haben;Sie;?|Hebt u een afspraak?
10111|A1|{trinkt ihr} Kaffee oder Tee?|v:trinken;ihr;?|Drinken jullie koffie of thee?
10112|A1|{wohnt dein Bruder} auch hier?|v:wohnen;dein Bruder;?|Woont je broer hier ook?
10113|A1|Wann {fährt der Zug} nach Köln?|v:fahren;der Zug;?|Wanneer vertrekt de trein naar Keulen?
10114|A1|{ist das Zimmer} noch frei?|v:sein;das Zimmer;?|Is de kamer nog vrij?
10115|A1|{was möchtest du trinken}?|o:was/möchtest/du/trinken|Wat wil je drinken?
10116|A1|{wie heißt deine Schwester}?|o:wie/heißt/deine Schwester|Hoe heet je zus?
10117|A2|{kannst du das wiederholen}?|o:kannst/du/das/wiederholen|Kun je dat herhalen?
10118|A2|{warum kommt ihr so spät}?|o:warum/kommt/ihr/so spät|Waarom komen jullie zo laat?
10119|A2|{spielen deine Kinder} gern draußen?|v:spielen;deine Kinder;?|Spelen je kinderen graag buiten?
10120|A2|Um wie viel Uhr {steht ihr} am Sonntag auf?|v:aufstehen;ihr;?|Hoe laat staan jullie op zondag op?
# inversion
10121|A1|Heute {gehe ich ins Kino}.|o:gehe/ich/ins Kino|Vandaag ga ik naar de bioscoop.
10122|A1|Morgen {besuche ich meine Eltern}.|o:besuche/ich/meine Eltern|Morgen bezoek ik mijn ouders.
10123|A1|Am Montag {arbeite ich nicht}.|o:arbeite/ich/nicht|Maandag werk ik niet.
10124|A1|Im Sommer {fahren wir ans Meer}.|o:fahren/wir/ans Meer|In de zomer gaan we naar zee.
10125|A1|Jetzt {trinke ich einen Kaffee}.|o:trinke/ich/einen Kaffee|Nu drink ik een koffie.
10126|A1|Leider {habe ich keine Zeit}.|o:habe/ich/keine Zeit|Helaas heb ik geen tijd.
10127|A1|Nach der Arbeit {kaufe ich Brot}.|o:kaufe/ich/Brot|Na het werk koop ik brood.
10128|A1|Am Abend {sehen wir einen Film}.|o:sehen/wir/einen Film|'s Avonds kijken we een film.
10129|A2|Letzte Woche {hat es viel geregnet}.|o:hat/es/viel/geregnet|Vorige week heeft het veel geregend.
10130|A2|Nächstes Jahr {möchte ich Spanisch lernen}.|o:möchte/ich/Spanisch/lernen|Volgend jaar wil ik Spaans leren.
10131|A2|Hier {darf man nicht parken}.|o:darf/man/nicht/parken|Hier mag je niet parkeren.
10132|A2|Manchmal {muss meine Frau am Samstag arbeiten}.|o:muss/meine Frau/am Samstag/arbeiten|Soms moet mijn vrouw op zaterdag werken.|muss am Samstag meine Frau arbeiten
# separable
10133|A1|Ich stehe um sieben Uhr {auf}.|auf;ein;aus|Ik sta om zeven uur op.
10134|A1|Der Zug {fährt} um acht Uhr ab.|v:abfahren;er|De trein vertrekt om acht uur.
10135|A1|Ich {rufe} dich morgen an.|v:anrufen;ich|Ik bel je morgen.
10136|A1|Wir {kaufen} am Samstag ein.|v:einkaufen;wir|We doen zaterdag boodschappen.
10137|A1|Mach bitte das Fenster {zu}. Mir ist kalt.|zu;auf;an|Doe het raam alsjeblieft dicht. Ik heb het koud.
10138|A1|Wir gehen ins Kino. Kommst du {mit}?|mit;auf;aus|We gaan naar de bioscoop. Kom je mee?
10139|A1|Der Film {fängt} um neun Uhr an.|v:anfangen;er|De film begint om negen uur.
10140|A1|Meine Tochter {räumt} ihr Zimmer auf.|v:aufräumen;er|Mijn dochter ruimt haar kamer op.
10141|A2|Ich muss morgen früh {aufstehen}.|aufstehen;stehen auf;aufzustehen|Ik moet morgen vroeg opstaan.
10142|A2|Mein Handy ist aus. Ich schalte es wieder {ein}.|ein;ab;zu|Mijn telefoon staat uit. Ik zet hem weer aan.
10143|A2|Er {lädt} seine Nachbarn zum Essen ein.|v:einladen;er|Hij nodigt zijn buren uit om te komen eten.
10144|A2|Ich weiß nicht, wann der Zug {ankommt}.|v:ankommen;er;=sub|Ik weet niet wanneer de trein aankomt.
# modal
10145|A1|Ich {kann} gut schwimmen.|v:können;ich|Ik kan goed zwemmen.
10146|A1|Du {musst} jetzt gehen.|v:müssen;du|Je moet nu gaan.
10147|A1|Mein Sohn {will} Arzt werden.|v:wollen;er|Mijn zoon wil arts worden.
10148|A1|{kannst du} mir bitte helfen?|v:können;du;?|Kun je me alsjeblieft helpen?
10149|A1|Hier {darf} man nicht rauchen.|v:dürfen;er|Hier mag je niet roken.
10150|A1|Ich bin krank. Ich {muss} zum Arzt.|muss;musst;müssen|Ik ben ziek. Ik moet naar de dokter.
10151|A1|Ich {möchte} einen Tee, bitte.|möchte;möchtest;möchten|Ik wil graag een thee.
10152|A1|Er kann sehr gut {kochen}.|kochen;kocht;zu kochen|Hij kan heel goed koken.
10153|A2|Du {sollst} deine Mutter anrufen. Sie hat gefragt, wo du bist.|sollst;soll;sollt|Je moet je moeder bellen. Ze heeft gevraagd waar je bent.
10154|A2|{dürfen wir} hier sitzen?|v:dürfen;wir;?|Mogen we hier zitten?
10155|A2|Morgen ist Sonntag. Da {muss} ich nicht früh aufstehen.|v:müssen;ich|Morgen is het zondag. Dan hoef ik niet vroeg op te staan.
10156|A2|Ihr {könnt} eure Jacken hier lassen.|v:können;ihr|Jullie kunnen je jassen hier laten.
# timeprep
10157|A1|Das Abendessen ist {um} sieben Uhr.|um;am;im|Het avondeten is om zeven uur.
10158|A1|{am} Montag habe ich frei.|am;im;um|Maandag ben ik vrij.
10159|A1|{im} Sommer ist es hier sehr heiß.|im;am;um|In de zomer is het hier erg heet.
10160|A1|Ich habe {im} Mai Geburtstag.|im;am;um|Ik ben in mei jarig.
10161|A1|{am} Abend sehe ich gern fern.|am;im;um|'s Avonds kijk ik graag tv.
10162|A1|Wir arbeiten {von} Montag bis Freitag.|von;um;seit|We werken van maandag tot en met vrijdag.
10163|A1|{in} der Nacht war es sehr laut.|in;an;um|'s Nachts was er veel lawaai.
10164|A1|Mein Geburtstag ist {am} ersten April.|am;im;um|Mijn verjaardag is op één april.
10165|A2|Wir sind {seit} einer Stunde hier.|seit;vor;ab|We zijn hier sinds een uur.
10166|A2|{vor} zwei Jahren habe ich geheiratet.|vor;seit;ab|Twee jaar geleden ben ik getrouwd.
10167|A2|Der Zug kommt {in} zehn Minuten.|in;vor;seit|De trein komt over tien minuten.
10168|A2|{nach} dem Essen gehen wir spazieren.|nach;seit;um|Na het eten gaan we wandelen.
# dativeprep
10169|A1|Ich fahre {mit} dem Bus.|mit;bei;von|Ik ga met de bus.
10170|A1|Ich komme {aus} der Türkei.|aus;nach;bei|Ik kom uit Turkije.
10171|A1|Wir fliegen {nach} Spanien.|nach;zu;bei|We vliegen naar Spanje.
10172|A1|Ich wohne {bei} meinen Eltern.|bei;nach;aus|Ik woon bij mijn ouders.
10173|A1|Am Samstag fahre ich {zu} meiner Schwester.|zu;nach;bei|Zaterdag ga ik naar mijn zus.
10174|A1|Das ist ein Geschenk {von} meinem Mann.|von;bei;nach|Dat is een cadeau van mijn man.
10175|A1|Ich trinke den Kaffee {mit} Milch.|mit;von;bei|Ik drink de koffie met melk.
10176|A1|Meine Frau arbeitet {bei} einer Bank.|bei;zu;nach|Mijn vrouw werkt bij een bank.
10177|A2|Ich habe Zahnschmerzen und muss {zum} Zahnarzt.|zum;beim;vom|Ik heb kiespijn en moet naar de tandarts.
10178|A2|Ich komme gerade {vom} Zahnarzt. Mein Mund tut noch weh.|vom;zum;beim|Ik kom net van de tandarts. Mijn mond doet nog pijn.
10179|A2|Die Apotheke ist direkt {gegenüber} dem Bahnhof.|gegenüber;mit;aus|De apotheek is recht tegenover het station.
10180|A2|{außer} meinem Bruder waren alle da.|außer;ohne;für|Behalve mijn broer was iedereen er.
# imperative
10181|A1|Mama, {komm} schnell!|v:kommen;du|Mama, kom snel!
10182|A1|Kinder, {macht} bitte die Tür zu!|v:zumachen;ihr|Kinderen, doe de deur alsjeblieft dicht!
10183|A1|{nehmen} Sie bitte Platz!|nehmen;nehmt;nimm|Gaat u zitten!
10184|A1|Papa, {hilf} mir bitte!|v:helfen;du|Papa, help me alsjeblieft!
10185|A1|Kinder, {wartet} bitte einen Moment!|v:warten;ihr|Kinderen, wacht even!
10186|A1|Kinder, {seid} bitte leise!|v:sein;ihr|Kinderen, wees alsjeblieft stil!
10187|A1|Schatz, {iss} nicht so schnell!|v:essen;du|Schat, eet niet zo snel!
10188|A1|{sprechen} Sie bitte langsam!|sprechen;sprecht;sprich|Spreekt u alstublieft langzaam!
10189|A2|Mama, {gib} mir bitte die Schlüssel!|v:geben;du|Mama, geef me alsjeblieft de sleutels!
10190|A2|Oma, {hab} keine Angst!|hab;hat;habt|Oma, wees niet bang!
10191|A2|Oma, {fahr} bitte vorsichtig!|v:fahren;du|Oma, rijd alsjeblieft voorzichtig!|fahre
10192|A2|Kinder, {lest} den Text noch einmal!|v:lesen;ihr|Kinderen, lees de tekst nog een keer!
# pronoun
10193|A1|Das ist mein Bruder. Kennst du {ihn}?|ihn;ihm;er|Dat is mijn broer. Ken je hem?
10194|A1|Ich liebe {dich}.|dich;dir;du|Ik hou van je.
10195|A1|Wo ist die Zeitung? Ich finde {sie} nicht.|sie;ihr;ihn|Waar is de krant? Ik kan hem niet vinden.
10196|A1|Kannst du {mich} morgen anrufen?|mich;mir;ich|Kun je me morgen bellen?
10197|A1|Das Buch ist gut. Ich lese {es} gerade.|es;ihn;sie|Het boek is goed. Ik ben het aan het lezen.
10198|A1|Der Kaffee ist für {mich}.|mich;mir;ich|De koffie is voor mij.
10199|A1|Wir sind hier! Siehst du {uns}?|uns;wir;unser|We zijn hier! Zie je ons?
10200|A1|Der Tisch ist schön. Ich kaufe {ihn}.|ihn;es;ihm|De tafel is mooi. Ik koop hem.
10201|A2|Kinder, ich hole {euch} um vier Uhr ab.|euch;ihr;euer|Kinderen, ik haal jullie om vier uur op.
10202|A2|Meine Nachbarn sind nett. Ich lade {sie} oft ein.|sie;ihnen;ihn|Mijn buren zijn aardig. Ik nodig ze vaak uit.
10203|A2|Frau Doktor, darf ich {Sie} etwas fragen?|Sie;Ihnen;Ihr|Dokter, mag ik u iets vragen?
10204|A2|Ohne {dich} fahre ich nicht.|dich;dir;du|Zonder jou ga ik niet.
# perfect
10205|A2|Ich habe gestern Pizza {gegessen}.|v:essen|Ik heb gisteren pizza gegeten.
10206|A2|Wir haben im Urlaub viel {geschlafen}.|v:schlafen|We hebben op vakantie veel geslapen.
10207|A2|Hast du die E-Mail schon {geschrieben}?|v:schreiben|Heb je de e-mail al geschreven?
10208|A2|Meine Schwester hat ein Auto {gekauft}.|v:kaufen|Mijn zus heeft een auto gekocht.
10209|A2|Er ist mit dem Zug {gefahren}.|v:fahren|Hij is met de trein gegaan.
10210|A2|Ich habe meinen Schlüssel {verloren}.|v:verlieren|Ik ben mijn sleutel kwijtgeraakt.
10211|A2|Wann bist du heute {aufgestanden}?|v:aufstehen|Wanneer ben je vandaag opgestaan?
10212|A2|Wir haben das ganze Wochenende {gearbeitet}.|v:arbeiten|We hebben het hele weekend gewerkt.
10213|B1|Hast du die Rechnung schon {bezahlt}?|v:bezahlen|Heb je de rekening al betaald?
10214|B1|Der Arzt hat mit mir {telefoniert}.|v:telefonieren|De dokter heeft mij gebeld.
10215|B1|Die Firma hat mich zu einem Gespräch {eingeladen}.|v:einladen|Het bedrijf heeft me uitgenodigd voor een gesprek.
10216|B1|Ich habe sofort {gemerkt}, dass etwas nicht stimmt.|v:merken|Ik merkte meteen dat er iets niet klopte.
# aux
10217|A2|Ich {bin} gestern früh nach Hause gegangen.|bin;habe;hat|Ik ben gisteren vroeg naar huis gegaan.
10218|A2|Wir {haben} am Sonntag lange geschlafen.|haben;sind;seid|We hebben zondag lang geslapen.
10219|A2|Meine Eltern {sind} mit dem Auto gekommen.|sind;haben;ist|Mijn ouders zijn met de auto gekomen.
10220|A2|{hast} du gut geschlafen?|hast;bist;hat|Heb je goed geslapen?
10221|A2|Der Zug {ist} pünktlich abgefahren.|ist;hat;sind|De trein is op tijd vertrokken.
10222|A2|Er {hat} den ganzen Tag gearbeitet.|hat;ist;habe|Hij heeft de hele dag gewerkt.
10223|A2|Wir {sind} drei Wochen in Italien geblieben.|sind;haben;seid|We zijn drie weken in Italië gebleven.
10224|A2|Was {ist} hier passiert?|ist;hat;sind|Wat is hier gebeurd?
10225|B1|Meine Tochter {hat} sich sehr gefreut.|hat;ist;habe|Mijn dochter was heel blij.
10226|B1|Im letzten Jahr {sind} die Preise stark gestiegen.|sind;haben;ist|Het afgelopen jaar zijn de prijzen sterk gestegen.
10227|B1|Ich {habe} meinen Vater zum Flughafen gefahren.|habe;bin;ist|Ik heb mijn vader naar het vliegveld gebracht.
10228|B1|Nach dem Unfall {ist} er sehr vorsichtig geworden.|ist;hat;wird|Na het ongeluk is hij heel voorzichtig geworden.
# pastbe
10229|A2|Gestern {war} ich sehr müde.|v:sein;ich|Gisteren was ik erg moe.
10230|A2|Als Kind {hatte} ich einen Hund.|v:haben;ich|Als kind had ik een hond.
10231|A2|Wo {warst du} am Wochenende?|v:sein;du;?|Waar was je in het weekend?
10232|A2|Wir {konnten} gestern nicht kommen.|v:können;wir|We konden gisteren niet komen.
10233|A2|Ich {musste} letzten Samstag arbeiten.|v:müssen;ich|Ik moest vorige zaterdag werken.
10234|A2|Das Hotel {war} schön, aber zu teuer.|v:sein;er|Het hotel was mooi, maar te duur.
10235|A2|Meine Kinder {waren} letzte Woche krank.|waren;war;sind|Mijn kinderen waren vorige week ziek.
10236|A2|Als Kind {durfte} ich abends nicht fernsehen.|v:dürfen;ich|Als kind mocht ik 's avonds geen tv kijken.
10237|B1|Ich {wollte} dich gestern anrufen, aber mein Handy war leer.|v:wollen;ich|Ik wilde je gisteren bellen, maar mijn telefoon was leeg.
10238|B1|Er {hatte} keine Lust und blieb zu Hause.|hatte;hat;war|Hij had geen zin en bleef thuis.
10239|B1|Nach der Operation {sollte} mein Vater viel trinken.|sollte;sollten;solltet|Na de operatie moest mijn vader veel drinken.
10240|B1|Früher {konnte} man hier schwimmen. Heute ist es verboten.|v:können;er|Vroeger kon je hier zwemmen. Nu is het verboden.
# dative
10241|A2|Ich helfe {dem} Mann.|dem;den;der|Ik help de man.
10242|A2|Das Auto gehört {meiner} Schwester.|meiner;meine;meinem|De auto is van mijn zus.
10243|A2|Ich gebe {dem} Kind einen Apfel.|dem;das;den|Ik geef het kind een appel.
10244|A2|Wir danken {der} Lehrerin für ihre Hilfe.|der;die;dem|We bedanken de lerares voor haar hulp.
10245|A2|Der Pullover gefällt {meinem} Bruder nicht.|meinem;meinen;mein|Mijn broer vindt de trui niet mooi.
10246|A2|Ich schenke {meinen} Eltern eine Reise.|meinen;meine;meinem|Ik geef mijn ouders een reis cadeau.
10247|A2|Wir wohnen in {einer} kleinen Wohnung.|einer;eine;einem|We wonen in een klein appartement.
10248|A2|Er fährt mit {dem} Fahrrad zur Arbeit.|dem;das;den|Hij gaat op de fiets naar zijn werk.
10249|B1|Der Kellner bringt {den} Gästen die Speisekarte.|den;die;dem|De ober brengt de gasten de menukaart.
10250|B1|Die Suppe schmeckt {den} Kindern nicht.|den;die;der|De kinderen vinden de soep niet lekker.
10251|B1|Ich habe {einer} Kollegin von dem Problem erzählt.|einer;eine;einem|Ik heb een collega over het probleem verteld.
10252|B1|Seit {dem} Umzug wohnt er näher bei seiner Arbeit.|dem;den;der|Sinds de verhuizing woont hij dichter bij zijn werk.
# dativepron
10253|A2|Diese Übung ist schwer. Kannst du {mir} helfen?|mir;mich;ich|Deze oefening is moeilijk. Kun je me helpen?
10254|A2|Wie geht es {dir}?|dir;dich;du|Hoe gaat het met je?
10255|A2|Das ist mein Vater. Ich helfe {ihm} im Garten.|ihm;ihn;er|Dat is mijn vader. Ik help hem in de tuin.
10256|A2|Die Schuhe gefallen {mir} sehr.|mir;mich;ich|Ik vind de schoenen heel mooi.
10257|A2|Meine Mutter hat Geburtstag. Ich schenke {ihr} Blumen.|ihr;sie;ihn|Mijn moeder is jarig. Ik geef haar bloemen.
10258|A2|Kinder, schmeckt {euch} die Suppe?|euch;ihr;eure|Kinderen, vinden jullie de soep lekker?
10259|A2|Meine Nachbarn sind alt. Ich helfe {ihnen} beim Einkaufen.|ihnen;sie;ihren|Mijn buren zijn oud. Ik help hen met de boodschappen.
10260|A2|Wir haben Hunger. Kochst du {uns} etwas?|uns;wir;unser|We hebben honger. Kook je iets voor ons?
10261|B1|Entschuldigung, kann ich {Ihnen} helfen?|Ihnen;Sie;Ihrem|Pardon, kan ik u helpen?
10262|B1|Die Patientin ist müde. Der Arzt hat {ihr} geraten, weniger zu arbeiten.|ihr;sie;ihre|De patiënte is moe. De arts heeft haar aangeraden minder te werken.
10263|B1|Er hat sich entschuldigt, aber ich glaube {ihm} nicht.|ihm;ihn;er|Hij heeft zijn excuses aangeboden, maar ik geloof hem niet.
10264|B1|Es tut {mir} leid, dass du so lange warten musstest.|mir;mich;ich|Het spijt me dat je zo lang moest wachten.
# twoway
10265|A2|Das Bild hängt an {der} Wand.|der;die;dem|Het schilderij hangt aan de muur.
10266|A2|Ich hänge das Bild an {die} Wand.|die;der;den|Ik hang het schilderij aan de muur.
10267|A2|Das Buch liegt auf {dem} Tisch.|dem;den;der|Het boek ligt op tafel.
10268|A2|Leg das Buch bitte auf {den} Tisch!|den;dem;der|Leg het boek alsjeblieft op tafel!
10269|A2|Wir gehen heute {ins} Kino.|ins;im;am|We gaan vandaag naar de bioscoop.
10270|A2|Die Kinder spielen {im} Garten.|im;ins;in den|De kinderen spelen in de tuin.
10271|A2|Der Hund schläft unter {dem} Bett.|dem;das;den|De hond slaapt onder het bed.
10272|A2|Stell die Flasche bitte in {den} Kühlschrank!|den;dem;der|Zet de fles alsjeblieft in de koelkast!
10273|B1|Das Restaurant liegt zwischen {der} Post und der Bank.|der;die;den|Het restaurant ligt tussen het postkantoor en de bank.
10274|B1|Er setzt sich neben {die} Frau am Fenster.|die;der;den|Hij gaat naast de vrouw bij het raam zitten.
10275|B1|Über {dem} Sofa hängt ein Spiegel.|dem;das;den|Boven de bank hangt een spiegel.
10276|B1|Ich habe den Schlüssel in {die} Tasche gesteckt.|die;der;den|Ik heb de sleutel in de tas gestopt.
# adjective
10277|A2|Das ist ein {schöner} Garten.|schöner;schönes;schönen|Dat is een mooie tuin.
10278|A2|Ich kaufe einen {neuen} Computer.|neuen;neuer;neues|Ik koop een nieuwe computer.
10279|A2|Wir haben ein {kleines} Haus.|kleines;kleiner;kleine|We hebben een klein huis.
10280|A2|Die {alte} Frau wohnt allein.|alte;alten;alter|De oude vrouw woont alleen.
10281|A2|Er trägt eine {rote} Jacke.|rote;roten;rotes|Hij draagt een rode jas.
10282|A2|Das ist eine {gute} Idee!|gute;guten;guter|Dat is een goed idee!
10283|A2|Ich nehme das {blaue} Hemd.|blaue;blaues;blauen|Ik neem het blauwe overhemd.
10284|A2|Der {kleine} Junge weint.|kleine;kleiner;kleinen|De kleine jongen huilt.
10285|B1|Wir wohnen in einem {großen} Haus.|großen;großes;großem|We wonen in een groot huis.
10286|B1|Meine {neuen} Nachbarn sind sehr nett.|neuen;neue;neuer|Mijn nieuwe buren zijn heel aardig.
10287|B1|Mit dem {alten} Auto fahre ich nicht nach Italien.|alten;altem;alte|Met die oude auto rijd ik niet naar Italië.
10288|B1|Ich suche einen Mann mit einer {schwarzen} Tasche.|schwarzen;schwarze;schwarzer|Ik zoek een man met een zwarte tas.
# comparison
10289|A2|Mein Bruder ist {älter} als ich.|w:alt|Mijn broer is ouder dan ik.
10290|A2|Der Zug ist {schneller} als der Bus.|w:schnell|De trein is sneller dan de bus.
10291|A2|Dieses Hotel ist {teurer} als das andere.|w:teuer|Dit hotel is duurder dan het andere.
10292|A2|Im Sommer sind die Tage {länger} als im Winter.|w:lang|In de zomer zijn de dagen langer dan in de winter.
10293|A2|Kaffee schmeckt mir {besser} als Tee.|w:gut|Ik vind koffie lekkerder dan thee.
10294|A2|Meine Schwester ist so groß {wie} ich.|wie;als;dann|Mijn zus is even lang als ik.
10295|A2|Ich trinke {lieber} Wasser als Cola.|w:gern|Ik drink liever water dan cola.
10296|A2|Berlin ist größer {als} München.|als;wie;dann|Berlijn is groter dan München.
10297|B1|Das ist der {höchste} Berg in Österreich.|w:hoch|Dat is de hoogste berg van Oostenrijk.
10298|B1|Von allen Fächern mag ich Mathe am {liebsten}.|w:gern|Van alle vakken vind ik wiskunde het leukst.
10299|B1|Im Januar ist es hier am {kältesten}.|w:kalt|In januari is het hier het koudst.
10300|B1|Sie verdient {mehr} als ihr Mann.|w:viel|Ze verdient meer dan haar man.
# reflexive
10301|A2|Ich freue {mich} auf das Wochenende.|mich;mir;sich|Ik verheug me op het weekend.
10302|A2|Er wäscht {sich} die Hände.|sich;ihn;er|Hij wast zijn handen.
10303|A2|Wir treffen {uns} um acht Uhr vor dem Kino.|uns;sich;wir|We zien elkaar om acht uur voor de bioscoop.
10304|A2|{interessierst du} dich für Musik?|v:sich interessieren;du;?|Heb je belangstelling voor muziek?
10305|A2|Beeil {dich}, der Bus kommt!|dich;dir;sich|Schiet op, de bus komt eraan!
10306|A2|Meine Tochter zieht {sich} schon allein an.|sich;er;ihr|Mijn dochter kleedt zich al zelf aan.
10307|A2|Fühlst du {dich} heute besser?|dich;dir;sich|Voel je je vandaag beter?
10308|A2|Setzt {euch} bitte, Kinder!|euch;ihr;sich|Ga zitten, kinderen!
10309|B1|Ich habe {mir} den Arm gebrochen.|mir;mich;sich|Ik heb mijn arm gebroken.
10310|B1|Kannst du {dir} das vorstellen?|dir;dich;sich|Kun je je dat voorstellen?
10311|B1|Meine Eltern haben {sich} im Urlaub kennengelernt.|sich;ihnen;ihr|Mijn ouders hebben elkaar op vakantie leren kennen.
10312|B1|Ich kann {mir} kein neues Auto leisten.|mir;mich;sich|Ik kan me geen nieuwe auto veroorloven.
# subclause
10313|A2|Ich bleibe zu Hause, weil {ich krank bin}.|o:ich/krank/bin|Ik blijf thuis omdat ik ziek ben.
10314|A2|Ich glaube, dass {er heute kommt}.|o:er/heute/kommt|Ik denk dat hij vandaag komt.
10315|A2|Wenn {ich Zeit habe}, gehe ich schwimmen.|o:ich/Zeit/habe|Als ik tijd heb, ga ik zwemmen.
10316|A2|Sie lernt Deutsch, weil {sie in Wien arbeitet}.|o:sie/in Wien/arbeitet|Ze leert Duits omdat ze in Wenen werkt.
10317|A2|Ich hoffe, dass {du bald gesund bist}.|o:du/bald/gesund/bist|Ik hoop dat je gauw beter bent.
10318|A2|Er sagt, {dass} er keine Zeit hat.|dass;weil;wenn|Hij zegt dat hij geen tijd heeft.
10319|A2|Wir gehen raus, {wenn} die Sonne scheint.|wenn;dass;ob|We gaan naar buiten als de zon schijnt.
10320|A2|Ich bin müde, {weil} ich schlecht geschlafen habe.|weil;dass;ob|Ik ben moe omdat ik slecht heb geslapen.
10321|B1|Es ist schade, dass {du nicht mitkommen kannst}.|o:du/nicht/mitkommen/kannst|Het is jammer dat je niet mee kunt komen.
10322|B1|Ruf mich an, wenn {du angekommen bist}.|o:du/angekommen/bist|Bel me als je bent aangekomen.
10323|B1|Ich freue mich, dass {ihr die Prüfung bestanden habt}.|o:ihr/die Prüfung/bestanden/habt|Ik ben blij dat jullie het examen hebben gehaald.
10324|B1|Weil {der Zug Verspätung hatte}, kam ich zu spät.|o:der Zug/Verspätung/hatte|Omdat de trein vertraging had, kwam ik te laat.
# connector
10325|A2|Ich möchte kommen, {aber} ich habe keine Zeit.|aber;oder;sondern|Ik wil graag komen, maar ik heb geen tijd.
10326|A2|Das ist nicht mein Bruder, {sondern} mein Cousin.|sondern;aber;denn|Dat is niet mijn broer, maar mijn neef.
10327|A2|Möchtest du Tee {oder} Kaffee?|oder;aber;denn|Wil je thee of koffie?
10328|A2|Ich gehe nicht raus, {denn} es regnet.|denn;oder;deshalb|Ik ga niet naar buiten, want het regent.
10329|A2|Es regnet, {deshalb} nehme ich den Schirm mit.|deshalb;denn;weil|Het regent, daarom neem ik de paraplu mee.
10330|A2|Er ist krank. {trotzdem} geht er zur Arbeit.|trotzdem;deshalb;denn|Hij is ziek. Toch gaat hij naar zijn werk.
10331|A2|Zuerst frühstücke ich, {dann} gehe ich zur Arbeit.|dann;denn;als|Eerst ontbijt ik, dan ga ik naar mijn werk.
10332|A2|Meine Frau kocht {und} ich mache den Salat.|und;sondern;weil|Mijn vrouw kookt en ik maak de salade.
10333|B1|Ich war krank, {deswegen} konnte ich nicht kommen.|deswegen;trotzdem;weil|Ik was ziek, daarom kon ik niet komen.
10334|B1|Wir müssen uns beeilen, {sonst} verpassen wir den Zug.|sonst;deshalb;obwohl|We moeten opschieten, anders missen we de trein.
10335|B1|Das Hotel ist billig und {außerdem} sehr zentral.|außerdem;sonst;deshalb|Het hotel is goedkoop en bovendien heel centraal.
10336|B1|Ich habe kaum gelernt. {trotzdem} habe ich die Prüfung bestanden.|trotzdem;deshalb;sonst|Ik heb nauwelijks geleerd. Toch heb ik het examen gehaald.
# infinitive
10337|A2|Ich versuche, jeden Tag Deutsch {zu lernen}.|zu lernen;lernen;gelernt|Ik probeer elke dag Duits te leren.
10338|A2|Ich möchte heute nicht {kochen}.|kochen;zu kochen;gekocht|Ik wil vandaag niet koken.
10339|A2|Hast du Lust, ins Kino {zu gehen}?|zu gehen;gehen;gegangen|Heb je zin om naar de bioscoop te gaan?
10340|A2|Er hat vergessen, die Tür {zuzumachen}.|zuzumachen;zu zumachen;zumachen|Hij is vergeten de deur dicht te doen.
10341|A2|Es ist wichtig, genug {zu trinken}.|zu trinken;trinken;getrunken|Het is belangrijk om genoeg te drinken.
10342|A2|Wir gehen am Samstag {einkaufen}.|einkaufen;einzukaufen;eingekauft|We gaan zaterdag boodschappen doen.
10343|A2|Ich habe keine Zeit, dich {anzurufen}.|anzurufen;anrufen;zu anrufen|Ik heb geen tijd om je te bellen.
10344|A2|Kannst du bitte das Licht {ausmachen}?|ausmachen;auszumachen;ausgemacht|Kun je alsjeblieft het licht uitdoen?
10345|B1|Es hat aufgehört {zu regnen}.|zu regnen;regnen;geregnet|Het is opgehouden met regenen.
10346|B1|Du brauchst morgen nicht {zu kommen}.|zu kommen;gekommen;kommst|Je hoeft morgen niet te komen.
10347|B1|Ich lasse mein Auto {reparieren}.|reparieren;zu reparieren;repariert|Ik laat mijn auto repareren.
10348|B1|Sie hat mir versprochen, pünktlich {zu sein}.|zu sein;sein;ist|Ze heeft me beloofd op tijd te zijn.
# polite
10349|A2|{könnten Sie} mir bitte helfen?|v:können;Sie;?|Zou u me kunnen helpen?
10350|A2|Ich {hätte} gern einen Kaffee.|hätte;würde;wäre|Ik wil graag een koffie.
10351|A2|{würden} Sie bitte das Fenster schließen?|würden;wurden;hätten|Zou u het raam willen sluiten?
10352|A2|{könntest du} mir das Salz geben?|v:können;du;?|Zou je me het zout kunnen geven?
10353|A2|Wir {hätten} gern einen Tisch am Fenster.|hätten;würden;wären|We willen graag een tafel bij het raam.
10354|A2|Ich {würde} gern mehr reisen.|würde;wurde;hätte|Ik zou graag meer reizen.
10355|A2|{dürfte ich} Sie etwas fragen?|v:dürfen;ich;?|Zou ik u iets mogen vragen?
10356|A2|{wäre es} möglich, später zu kommen?|v:sein;es;?|Zou het mogelijk zijn om later te komen?
10357|B1|Du {solltest} mehr schlafen.|v:sollen;du|Je zou meer moeten slapen.
10358|B1|An deiner Stelle {würde} ich zum Arzt gehen.|würde;wurde;hätte|Als ik jou was, zou ik naar de dokter gaan.
10359|B1|{hätten Sie} einen Moment Zeit für mich?|v:haben;Sie;?|Hebt u misschien even tijd voor mij?
10360|B1|Es {wäre} schön, wenn du mitkommen könntest.|wäre;war;würde|Het zou leuk zijn als je mee kon komen.
# future
10361|A2|Morgen {wird} es regnen.|v:werden;er|Morgen gaat het regenen.
10362|A2|Ich {werde} dich morgen anrufen.|v:werden;ich|Ik zal je morgen bellen.
10363|A2|Wir {werden} im Sommer umziehen.|werden;wird;worden|We gaan in de zomer verhuizen.
10364|A2|{wirst du} mir helfen?|v:werden;du;?|Zul je me helpen?
10365|A2|Nächstes Jahr werde ich mehr Sport {machen}.|machen;gemacht;zu machen|Volgend jaar ga ik meer sporten.
10366|A2|Meine Tochter {wird} nächste Woche sechs Jahre alt.|v:werden;er|Mijn dochter wordt volgende week zes jaar.
10367|A2|Das Wetter wird morgen besser {sein}.|sein;ist;gewesen|Het weer zal morgen beter zijn.
10368|A2|Ich bin sicher, dass er kommen {wird}.|wird;wirst;werdet|Ik weet zeker dat hij zal komen.
10369|B1|Der Preis {wird} weiter steigen.|v:werden;er|De prijs zal verder stijgen.
10370|B1|Ihr {werdet} das schon schaffen!|v:werden;ihr|Het gaat jullie vast lukken!
10371|B1|In zwanzig Jahren {wird} es hier keine Autos mehr geben.|wird;werden;ist|Over twintig jaar zullen hier geen auto's meer zijn.
10372|B1|Ich weiß noch nicht, ob ich morgen kommen {werde}.|werde;bin;wird|Ik weet nog niet of ik morgen zal komen.
# verbprep
10373|A2|Ich warte {auf} den Bus.|auf;an;für|Ik wacht op de bus.
10374|A2|Ich denke oft {an} dich.|an;über;auf|Ik denk vaak aan je.
10375|A2|Wir sprechen {über} das Wetter.|über;an;auf|We praten over het weer.
10376|A2|Er interessiert sich {für} Politik.|für;in;an|Hij interesseert zich voor politiek.
10377|A2|Kannst du dich {um} die Kinder kümmern?|um;für;über|Kun je voor de kinderen zorgen?
10378|A2|Ich freue mich {auf} nächsten Samstag.|auf;an;für|Ik verheug me op volgende zaterdag.
10379|A2|Meine Tochter träumt {von} einem eigenen Pferd.|von;über;an|Mijn dochter droomt van een eigen paard.
10380|A2|Er hat mich {nach} meinem Namen gefragt.|nach;um;für|Hij heeft naar mijn naam gevraagd.
10381|B1|Das hängt {vom} Wetter ab.|vom;am;beim|Dat hangt van het weer af.
10382|B1|Wir haben uns {über} das Geschenk sehr gefreut.|über;an;für|We waren heel blij met het cadeau.
10383|B1|Ich habe mich {an} das kalte Wetter gewöhnt.|an;auf;mit|Ik ben gewend geraakt aan het koude weer.
10384|B1|Achte bitte {auf} die Kinder!|auf;an;für|Let alsjeblieft op de kinderen!
# indirect
10385|A2|Weißt du, wo {meine Brille ist}?|o:meine/Brille/ist|Weet je waar mijn bril is?
10386|A2|Ich weiß nicht, {ob} er kommt.|ob;wenn;als|Ik weet niet of hij komt.
10387|A2|Können Sie mir sagen, wann {der Zug kommt}?|o:der/Zug/kommt|Kunt u me zeggen wanneer de trein komt?
10388|A2|Weißt du, {wie} spät es ist?|wie;was;ob|Weet je hoe laat het is?
10389|A2|Ich frage mich, warum {sie nicht anruft}.|o:sie/nicht/anruft|Ik vraag me af waarom ze niet belt.
10390|A2|Weißt du, {wo} man hier Fahrkarten kaufen kann?|wo;wohin;woher|Weet je waar je hier kaartjes kunt kopen?
10391|A2|Er möchte wissen, {ob} wir morgen Zeit haben.|ob;als;wenn|Hij wil weten of we morgen tijd hebben.
10392|A2|Ich habe vergessen, wie {dieses Wort heißt}.|o:dieses/Wort/heißt|Ik ben vergeten hoe dit woord is.
10393|B1|Können Sie mir sagen, ob {das Geschäft noch geöffnet ist}?|o:das Geschäft/noch/geöffnet/ist|Kunt u me zeggen of de winkel nog open is?
10394|B1|Niemand weiß, {wem} dieser Hund gehört.|wem;wen;wer|Niemand weet van wie deze hond is.
10395|B1|Sie hat gefragt, wie lange {wir bleiben wollen}.|o:wir/bleiben/wollen|Ze heeft gevraagd hoelang we willen blijven.
10396|B1|Ich bin nicht sicher, ob {ich das richtig verstanden habe}.|o:ich/das/richtig/verstanden/habe|Ik weet niet zeker of ik dat goed heb begrepen.
# demonstrative
10397|A2|{dieser} Kaffee schmeckt sehr gut.|dieser;dieses;diese|Deze koffie is heel lekker.
10398|A2|{welche} Farbe gefällt dir am besten?|welche;welcher;welches|Welke kleur vind je het mooist?
10399|A2|Ich kaufe {dieses} Hemd hier.|dieses;diesen;dieser|Ik koop dit overhemd.
10400|A2|{jeden} Morgen trinke ich einen Tee.|jeden;jeder;jedes|Elke ochtend drink ik een thee.
10401|A2|{welchen} Film möchtest du sehen?|welchen;welcher;welches|Welke film wil je zien?
10402|A2|Kennst du {diesen} Mann?|diesen;dieser;diesem|Ken je deze man?
10403|A2|{jedes} Kind bekommt ein Geschenk.|jedes;jeder;jeden|Elk kind krijgt een cadeau.
10404|A2|{diese} Schuhe sind mir zu klein.|diese;dieser;dieses|Deze schoenen zijn me te klein.
10405|B1|Mit {welchem} Zug kommst du?|welchem;welchen;welcher|Met welke trein kom je?
10406|B1|In {diesem} Restaurant haben wir uns kennengelernt.|diesem;dieses;dieser|In dit restaurant hebben we elkaar leren kennen.
10407|B1|{alle} Zimmer haben einen Balkon.|alle;jedes;jeder|Alle kamers hebben een balkon.
10408|B1|An {jeder} Haltestelle steigen Leute ein.|jeder;jede;jedem|Bij elke halte stappen er mensen in.
# direction
10409|A2|Ich gehe jetzt {nach} Hause.|nach;zu;in|Ik ga nu naar huis.
10410|A2|Am Sonntag bin ich {zu} Hause.|zu;nach;in|Zondag ben ik thuis.
10411|A2|Wir fahren {in} die Schweiz.|in;nach;zu|We gaan naar Zwitserland.
10412|A2|Ich muss heute noch {zur} Post.|zur;nach;zum|Ik moet vandaag nog naar het postkantoor.
10413|A2|Im Urlaub fahren wir {ans} Meer.|ans;an;nach|In de vakantie gaan we naar zee.
10414|A2|Meine Kinder gehen schon {in die} Schule.|in die;in der;nach|Mijn kinderen gaan al naar school.
10415|A2|Er fliegt morgen {nach} London.|nach;zu;in|Hij vliegt morgen naar Londen.
10416|A2|Gehst du heute {zum} Supermarkt?|zum;zur;nach|Ga je vandaag naar de supermarkt?
10417|B1|Wir waren gestern {beim} Arzt.|beim;zum;am|We waren gisteren bij de dokter.
10418|B1|Kommst du am Wochenende {zu} mir?|zu;nach;bei|Kom je in het weekend naar mij toe?
10419|B1|Im August fliegen wir {auf} eine griechische Insel.|auf;nach;zu|In augustus vliegen we naar een Grieks eiland.
10420|B1|Sie ist {an den} Strand gegangen.|an den;in den;nach|Ze is naar het strand gegaan.
# past
10421|B1|Gestern Abend {kam} meine Tochter sehr spät nach Hause.|v:kommen;er|Gisteravond kwam mijn dochter erg laat thuis.
10422|B1|Vor zehn Jahren {ging} er nach Berlin.|v:gehen;er|Tien jaar geleden ging hij naar Berlijn.
10423|B1|Damals {wohnte} meine Familie auf dem Land.|v:wohnen;er|Toen woonde mijn familie op het platteland.
10424|B1|Im Jahr 1989 {fiel} die Berliner Mauer.|v:fallen;er|In 1989 viel de Berlijnse Muur.
10425|B1|Letzten Sommer {fuhren} wir mit dem Fahrrad nach Dänemark.|v:fahren;wir|Vorige zomer gingen we op de fiets naar Denemarken.
10426|B1|Früher {schrieben} die Leute noch Briefe.|v:schreiben;sie|Vroeger schreven de mensen nog brieven.
10427|B1|Als Kind {las} sie jeden Abend ein Buch.|v:lesen;er|Als kind las ze elke avond een boek.
10428|B1|Es {gab} damals noch keine Handys.|v:geben;er|Er waren toen nog geen mobiele telefoons.
10429|B2|Eines Tages {fand} er auf der Straße einen Brief.|v:finden;er|Op een dag vond hij op straat een brief.
10430|B2|Nach dem Krieg {begann} für viele Menschen ein neues Leben.|v:beginnen;er|Na de oorlog begon voor veel mensen een nieuw leven.
10431|B2|Gestern Nacht {lief} der Dieb vor der Polizei weg.|v:weglaufen;er|Gisternacht rende de dief weg voor de politie.
10432|B2|Das Unternehmen {wuchs} damals sehr schnell.|v:wachsen;er|Het bedrijf groeide toen heel snel.
# pluperfect
10433|B1|Nachdem ich {gegessen hatte}, ging ich spazieren.|v:essen;ich|Nadat ik had gegeten, ging ik wandelen.
10434|B1|Als wir ankamen, {war} der Zug schon abgefahren.|war;ist;hatte|Toen we aankwamen, was de trein al vertrokken.
10435|B1|Ich war müde, weil ich schlecht {geschlafen hatte}.|v:schlafen;ich|Ik was moe omdat ik slecht had geslapen.
10436|B1|Er {hatte} den Schlüssel verloren und konnte nicht ins Haus.|hatte;war;ist|Hij had de sleutel verloren en kon het huis niet in.
10437|B1|Nachdem er die Prüfung {bestanden hatte}, machte er eine Reise.|v:bestehen;er|Nadat hij het examen had gehaald, maakte hij een reis.
10438|B1|Sie kannte die Stadt gut, weil sie dort {studiert hatte}.|v:studieren;er|Ze kende de stad goed omdat ze daar had gestudeerd.
10439|B1|Als ich anrief, {waren} meine Eltern schon ins Bett gegangen.|waren;hatten;sind|Toen ik belde, waren mijn ouders al naar bed gegaan.
10440|B1|Nachdem der Gast {gegangen war}, räumten wir auf.|v:gehen;er|Nadat de gast was weggegaan, ruimden we op.
10441|B2|Bevor er Lehrer wurde, {hatte} er in einer Fabrik gearbeitet.|hatte;war;wurde|Voordat hij leraar werd, had hij in een fabriek gewerkt.
10442|B2|Nachdem die Firma {umgezogen war}, hatten viele einen längeren Arbeitsweg.|v:umziehen;er|Nadat het bedrijf was verhuisd, moesten velen verder reizen naar hun werk.
10443|B2|Ich erkannte ihn kaum, denn er {war} sehr alt geworden.|war;hatte;wurde|Ik herkende hem nauwelijks, want hij was erg oud geworden.
10444|B2|Das Konzert fiel aus, weil der Sänger krank {geworden war}.|v:werden;er|Het concert ging niet door omdat de zanger ziek was geworden.
# timeconj
10445|B1|{als} ich klein war, wohnten wir in Köln.|als;wenn;wann|Toen ik klein was, woonden we in Keulen.
10446|B1|Immer {wenn} es regnet, tut mir das Knie weh.|wenn;als;wann|Altijd als het regent, doet mijn knie pijn.
10447|B1|{bevor} du gehst, mach bitte das Licht aus.|bevor;nachdem;als|Doe het licht uit voordat je weggaat.
10448|B1|{nachdem} wir gegessen hatten, spülten wir das Geschirr.|nachdem;bevor;bis|Nadat we hadden gegeten, deden we de afwas.
10449|B1|{während} ich koche, deckst du den Tisch.|während;als;ob|Terwijl ik kook, dek jij de tafel.
10450|B1|Warte hier, {bis} ich zurückkomme.|bis;seit;als|Wacht hier tot ik terugkom.
10451|B1|{seit} er in Berlin wohnt, sehe ich ihn selten.|seit;als;dass|Sinds hij in Berlijn woont, zie ik hem zelden.
10452|B1|Ruf mich an, {sobald} du zu Hause bist.|sobald;als;nachdem|Bel me zodra je thuis bent.
10453|B2|{solange} es schneit, bleibt die Straße gesperrt.|solange;als;ob|Zolang het sneeuwt, blijft de weg afgesloten.
10454|B2|Er arbeitete weiter, {bis} alles fertig war.|bis;seit;dass|Hij werkte door tot alles klaar was.
10455|B2|{als} der Strom ausfiel, saßen wir gerade im Aufzug.|als;wenn;wann|Toen de stroom uitviel, zaten we net in de lift.
10456|B2|Jedes Mal, {wenn} er anrief, war ich nicht da.|wenn;als;wann|Elke keer als hij belde, was ik er niet.
# relative
10457|B1|Das ist der Mann, {der} neben uns wohnt.|der;den;dem|Dat is de man die naast ons woont.
10458|B1|Der Film, {den} wir gesehen haben, war langweilig.|den;der;dem|De film die we hebben gezien, was saai.
10459|B1|Die Frau, {die} dort steht, ist meine Chefin.|die;der;den|De vrouw die daar staat, is mijn bazin.
10460|B1|Das Buch, {das} du mir geschenkt hast, ist toll.|das;dass;der|Het boek dat je me hebt gegeven, is geweldig.
10461|B1|Ich suche ein Hotel, {das} einen Pool hat.|das;der;den|Ik zoek een hotel dat een zwembad heeft.
10462|B1|Das ist der Kollege, {dem} ich geholfen habe.|dem;den;der|Dat is de collega die ik heb geholpen.
10463|B1|Die Freundin, {der} ich schreibe, wohnt in Rom.|der;die;dem|De vriendin aan wie ik schrijf, woont in Rome.
10464|B1|Die Leute, {die} hier arbeiten, sind freundlich.|die;der;denen|De mensen die hier werken, zijn vriendelijk.
10465|B2|Die Kinder, {denen} ich das Spiel erklärt habe, hatten viel Spaß.|denen;den;die|De kinderen aan wie ik het spel heb uitgelegd, hadden veel plezier.
10466|B2|Der Nachbar, {dessen} Hund ständig bellt, ist sehr unfreundlich.|dessen;deren;dem|De buurman wiens hond steeds blaft, is erg onvriendelijk.
10467|B2|Die Kollegin, {deren} Büro neben meinem liegt, hat gekündigt.|deren;dessen;der|De collega wier kantoor naast het mijne ligt, heeft ontslag genomen.
10468|B2|Das ist eine Entscheidung, {die} niemand versteht.|die;der;deren|Dat is een beslissing die niemand begrijpt.
# relprep
10469|B1|Der Stuhl, auf {dem} du sitzt, ist kaputt.|dem;den;der|De stoel waarop je zit, is kapot.
10470|B1|Das ist die Freundin, mit {der} ich in Urlaub fahre.|der;die;dem|Dat is de vriendin met wie ik op vakantie ga.
10471|B1|Die Stadt, in {der} ich wohne, ist klein.|der;die;dem|De stad waarin ik woon, is klein.
10472|B1|Der Bus, auf {den} wir warten, hat Verspätung.|den;dem;der|De bus waarop we wachten, heeft vertraging.
10473|B1|Die Leute, mit {denen} ich arbeite, sind nett.|denen;den;die|De mensen met wie ik werk, zijn aardig.
10474|B1|Das ist das Thema, über {das} wir gesprochen haben.|das;dem;den|Dat is het onderwerp waarover we hebben gesproken.
10475|B1|Der Kurs, für {den} ich mich angemeldet habe, beginnt morgen.|den;dem;der|De cursus waarvoor ik me heb aangemeld, begint morgen.
10476|B1|Das Haus, {in dem} ich geboren bin, steht noch.|in dem;in das;in den|Het huis waarin ik geboren ben, staat er nog.
10477|B2|Der Kollege, {von dem} ich dir erzählt habe, geht in Rente.|von dem;von den;von der|De collega over wie ik je heb verteld, gaat met pensioen.
10478|B2|Die Probleme, {um die} es hier geht, sind nicht neu.|um die;um denen;über die|De problemen waar het hier om gaat, zijn niet nieuw.
10479|B2|Die Firma, {bei der} sie arbeitet, baut Züge.|bei der;bei die;bei dem|Het bedrijf waar ze werkt, bouwt treinen.
10480|B2|Das Projekt, {an dem} wir seit Monaten arbeiten, wird endlich fertig.|an dem;an das;auf dem|Het project waaraan we al maanden werken, komt eindelijk af.
# genitive
10481|B1|Das ist das Auto {meines} Bruders.|meines;meiner;meinem|Dat is de auto van mijn broer.
10482|B1|Die Farbe {der} Wand gefällt mir nicht.|der;die;des|Ik vind de kleur van de muur niet mooi.
10483|B1|Am Ende {des} Monats habe ich kein Geld mehr.|des;der;dem|Aan het eind van de maand heb ik geen geld meer.
10484|B1|{wegen} des Regens bleiben wir zu Hause.|wegen;trotz;statt|Vanwege de regen blijven we thuis.
10485|B1|{trotz} des schlechten Wetters gehen wir spazieren.|trotz;wegen;statt|Ondanks het slechte weer gaan we wandelen.
10486|B1|{während} des Essens klingelte das Telefon.|während;trotz;statt|Tijdens het eten ging de telefoon.
10487|B1|Die Eltern {des} Kindes warten draußen.|des;der;dem|De ouders van het kind wachten buiten.
10488|B1|Der Name {meiner} Lehrerin ist schwer zu schreiben.|meiner;meine;meines|De naam van mijn lerares is moeilijk te schrijven.
10489|B2|{statt} eines Geschenks hat sie mir Geld gegeben.|statt;während;innerhalb|In plaats van een cadeau heeft ze me geld gegeven.
10490|B2|Innerhalb {einer} Woche bekommen Sie eine Antwort.|einer;eine;eines|Binnen een week krijgt u antwoord.
10491|B2|Das Dach {des} alten Hauses muss erneuert werden.|des;dem;der|Het dak van het oude huis moet worden vernieuwd.
10492|B2|Außerhalb {der} Stadt sind die Wohnungen billiger.|der;die;des|Buiten de stad zijn de woningen goedkoper.
# adjbare
10493|B1|Ich trinke gern {kalten} Kaffee.|kalten;kalter;kaltes|Ik drink graag koude koffie.
10494|B1|{frisches} Obst ist gesund.|frisches;frischer;frische|Vers fruit is gezond.
10495|B1|Wir suchen eine Wohnung mit {großem} Balkon.|großem;großen;großer|We zoeken een appartement met een groot balkon.
10496|B1|{alte} Häuser gefallen mir besser.|alte;alten;alter|Oude huizen vind ik mooier.
10497|B1|Sie hat {lange} Haare.|lange;langen;langes|Ze heeft lang haar.
10498|B1|Bei {schlechtem} Wetter bleiben wir zu Hause.|schlechtem;schlechten;schlechter|Bij slecht weer blijven we thuis.
10499|B1|Auf dem Markt gibt es {frischen} Fisch.|frischen;frischer;frisches|Op de markt is er verse vis.
10500|B1|{guter} Wein muss nicht teuer sein.|guter;guten;gutes|Goede wijn hoeft niet duur te zijn.
10501|B2|Er sprach mit {leiser} Stimme.|leiser;leise;leisen|Hij sprak met zachte stem.
10502|B2|Wir haben uns mit {alten} Freunden getroffen.|alten;alte;altem|We hebben met oude vrienden afgesproken.
10503|B2|Trotz {starken} Regens fand das Spiel statt.|starken;starkes;starkem|Ondanks zware regen ging de wedstrijd door.
10504|B2|Für {kleine} Kinder ist der Film nicht geeignet.|kleine;kleinen;kleiner|Voor kleine kinderen is de film niet geschikt.
# secondcond
10505|B1|Wenn ich mehr Zeit {hätte}, würde ich Sport machen.|v:haben;ich|Als ik meer tijd had, zou ik gaan sporten.
10506|B1|Wenn ich reich {wäre}, würde ich nicht mehr arbeiten.|v:sein;ich|Als ik rijk was, zou ik niet meer werken.
10507|B1|Wenn ich du wäre, {würde} ich mit ihr reden.|würde;werde;wurde|Als ik jou was, zou ik met haar praten.
10508|B1|Wenn du mir {helfen würdest}, wären wir schneller fertig.|v:helfen;du;=wuerde|Als je me zou helpen, waren we sneller klaar.|hülfest
10509|B1|Ich wünschte, es {wäre} schon Wochenende.|v:sein;er|Ik wou dat het al weekend was.
10510|B1|Wenn wir ein Auto {hätten}, könnten wir ans Meer fahren.|v:haben;wir|Als we een auto hadden, konden we naar zee gaan.
10511|B1|Was {würdest} du tun, wenn du im Lotto gewinnen würdest?|würdest;wirst;wurdest|Wat zou je doen als je de loterij won?
10512|B1|Wenn er besser Deutsch {könnte}, würde er die Stelle bekommen.|v:können;er|Als hij beter Duits kende, zou hij de baan krijgen.
10513|B2|Wenn es nicht so teuer {wäre}, würden mehr Leute hier essen.|v:sein;er|Als het niet zo duur was, zouden hier meer mensen eten.
10514|B2|Er tut so, als ob er alles {wüsste}.|wüsste;wusste;gewusst|Hij doet alsof hij alles weet.
10515|B2|Wenn ich fliegen {könnte}, würde ich dich jeden Tag besuchen.|könnte;konnte;kann|Als ik kon vliegen, zou ik je elke dag bezoeken.
10516|B2|An seiner Stelle {hätte} ich mehr Geduld.|hätte;habe;hatte|Als ik hem was, zou ik meer geduld hebben.
# passive
10517|B1|Das Haus {wird} gerade renoviert.|wird;hatte;hat|Het huis wordt net verbouwd.
10518|B1|Das Auto {wurde} gestern repariert.|wurde;wird;hat|De auto is gisteren gerepareerd.
10519|B1|Hier {wird} Deutsch gesprochen.|wird;ist;hat|Hier wordt Duits gesproken.
10520|B1|Der Brief muss heute noch {geschrieben werden}.|geschrieben werden;schreiben werden;geschrieben worden|De brief moet vandaag nog worden geschreven.
10521|B1|In Brasilien wird Portugiesisch {gesprochen}.|v:sprechen|In Brazilië wordt Portugees gesproken.
10522|B1|Die Briefe {werden} jeden Morgen gebracht.|werden;sind;haben|De brieven worden elke ochtend gebracht.
10523|B1|Das Museum wurde 1995 {gebaut}.|v:bauen|Het museum is in 1995 gebouwd.
10524|B1|Das Fahrrad ist {gestohlen worden}.|gestohlen worden;gestohlen geworden;gestohlen wurde|De fiets is gestolen.
10525|B2|Das Problem {konnte} schnell gelöst werden.|konnte;wurde;hat|Het probleem kon snel worden opgelost.
10526|B2|Der Täter wurde {von} der Polizei gefasst.|von;bei;mit|De dader is door de politie gepakt.
10527|B2|Die Brücke ist {durch} einen Sturm zerstört worden.|durch;bei;mit|De brug is door een storm verwoest.
10528|B2|Im Krankenhaus {darf} nicht geraucht werden.|darf;hat;ist|In het ziekenhuis mag niet worden gerookt.
# purpose
10529|B1|Ich lerne Deutsch, {um} in Wien zu arbeiten.|um;damit;für|Ik leer Duits om in Wenen te werken.
10530|B1|Er ging, {ohne} sich zu verabschieden.|ohne;damit;weil|Hij ging weg zonder afscheid te nemen.
10531|B1|Ich spreche langsam, {damit} du mich verstehst.|damit;um;ob|Ik praat langzaam zodat je me begrijpt.
10532|B1|Statt {zu lernen}, spielt er am Computer.|zu lernen;lernen;gelernt|In plaats van te leren speelt hij op de computer.
10533|B1|Sie spart, um ein Auto {zu kaufen}.|zu kaufen;kaufen;gekauft|Ze spaart om een auto te kopen.
10534|B1|{um} gesund zu bleiben, esse ich viel Gemüse.|um;damit;für|Om gezond te blijven eet ik veel groente.
10535|B1|Mach das Fenster zu, {damit} es nicht so kalt wird.|damit;um;ob|Doe het raam dicht zodat het niet zo koud wordt.
10536|B1|Du kannst nicht ins Ausland reisen, {ohne} einen Ausweis zu haben.|ohne;damit;für|Je kunt niet naar het buitenland reizen zonder legitimatie.
10537|B2|{anstatt} sich zu beschweren, sollte er eine Lösung suchen.|anstatt;damit;weil|In plaats van te klagen zou hij een oplossing moeten zoeken.
10538|B2|Er hat das Haus verlassen, ohne {die Tür abzuschließen}.|o:die/Tür/abzuschließen|Hij is het huis uit gegaan zonder de deur op slot te doen.
10539|B2|Ich schreibe es mir auf, um {es nicht zu vergessen}.|o:es/nicht/zu/vergessen|Ik schrijf het op om het niet te vergeten.
10540|B2|Die Stadt baut mehr Radwege, damit {weniger Leute Auto fahren}.|o:weniger/Leute/Auto/fahren|De stad legt meer fietspaden aan zodat minder mensen met de auto gaan.
# dacompound
10541|B1|Ich freue mich {darauf}, dich zu sehen.|darauf;daran;dafür|Ik verheug me erop je te zien.
10542|B1|{worauf} wartest du?|worauf;woran;wofür|Waar wacht je op?
10543|B1|{woran} denkst du?|woran;worauf;wofür|Waar denk je aan?
10544|B1|Ich interessiere mich nicht {dafür}.|dafür;darauf;daran|Ik interesseer me daar niet voor.
10545|B1|Das ist kein Problem. Wir sprechen morgen {darüber}.|darüber;daran;dafür|Dat is geen probleem. We praten er morgen over.
10546|B1|{womit} schneidest du das Brot? – Mit diesem Messer.|womit;wofür;woran|Waarmee snijd je het brood? – Met dit mes.
10547|B1|Erinnerst du dich {daran}, wo wir geparkt haben?|daran;darauf;davon|Herinner je je waar we hebben geparkeerd?
10548|B1|{worum} geht es in dem Film?|worum;worüber;woran|Waar gaat de film over?
10549|B2|Das hängt {davon} ab, ob wir genug Geld haben.|davon;daran;darauf|Dat hangt ervan af of we genoeg geld hebben.
10550|B2|Sie hat sich {darüber} beschwert, dass der Zug zu spät kam.|darüber;darauf;daran|Ze heeft erover geklaagd dat de trein te laat kwam.
10551|B2|Ich habe mich noch nicht {daran} gewöhnt, so früh aufzustehen.|daran;damit;darauf|Ik ben er nog niet aan gewend zo vroeg op te staan.
10552|B2|{wofür} hat er sich entschuldigt? – Für seine Verspätung.|wofür;worauf;woran|Waarvoor heeft hij zijn excuses aangeboden? – Voor het te laat komen.
# ndecl
10553|B1|Ich helfe dem {Studenten}.|w:Student|Ik help de student.
10554|B1|Kennst du diesen {Herrn}?|w:Herr|Ken je deze meneer?
10555|B1|Ich habe den {Namen} vergessen.|w:Name|Ik ben de naam vergeten.
10556|B1|Unser {Nachbar} ist sehr nett.|Nachbar;Nachbarn;Nachbars|Onze buurman is heel aardig.
10557|B1|Wir haben einen neuen {Kollegen}.|w:Kollege|We hebben een nieuwe collega.
10558|B1|Der Arzt spricht mit dem {Patienten}.|w:Patient|De arts praat met de patiënt.
10559|B1|Siehst du den kleinen {Jungen} dort?|w:Junge|Zie je die kleine jongen daar?
10560|B1|Das ist das Fahrrad meines {Nachbarn}.|Nachbarn;Nachbar;Nachbarns|Dat is de fiets van mijn buurman.
10561|B2|Die Zeitung hat mit dem {Präsidenten} gesprochen.|w:Präsident|De krant heeft met de president gesproken.
10562|B2|Der Fotograf hat einen {Löwen} fotografiert.|w:Löwe|De fotograaf heeft een leeuw gefotografeerd.
10563|B2|Im Zirkus gab es früher einen {Elefanten}.|w:Elefant|In het circus was vroeger een olifant.
10564|B2|Das Herz eines {Menschen} schlägt etwa siebzigmal pro Minute.|w:Mensch|Het hart van een mens slaat ongeveer zeventig keer per minuut.
# although
10565|B1|{obwohl} es regnet, gehen wir spazieren.|obwohl;weil;damit|Hoewel het regent, gaan we wandelen.
10566|B1|Er war krank. {trotzdem} ist er gekommen.|trotzdem;obwohl;deshalb|Hij was ziek. Toch is hij gekomen.
10567|B1|{trotz} des Regens sind wir gewandert.|trotz;wegen;obwohl|Ondanks de regen hebben we gewandeld.
10568|B1|Ich mag den Job, {obwohl} ich wenig verdiene.|obwohl;trotzdem;damit|Ik vind het werk leuk, hoewel ik weinig verdien.
10569|B1|Es war so laut, {dass} ich nicht schlafen konnte.|dass;damit;weil|Er was zoveel lawaai dat ik niet kon slapen.
10570|B1|Der Bus kam nicht, {sodass} ich zu Fuß gehen musste.|sodass;damit;obwohl|De bus kwam niet, zodat ik moest lopen.
10571|B1|Sie hat viel geübt. {deshalb} spielt sie so gut.|deshalb;trotzdem;weil|Ze heeft veel geoefend. Daarom speelt ze zo goed.
10572|B1|{obwohl} er müde war, arbeitete er weiter.|obwohl;trotzdem;deshalb|Hoewel hij moe was, werkte hij door.
10573|B2|Das Zimmer war {so} klein, dass kein Schrank hineinpasste.|so;zu;sehr|De kamer was zo klein dat er geen kast in paste.
10574|B2|Das Angebot ist günstig, {allerdings} gilt es nur bis Freitag.|allerdings;obwohl;sodass|De aanbieding is voordelig, maar geldt alleen tot vrijdag.
10575|B2|Er ist zwar jung, {aber} sehr erfahren.|aber;sondern;oder|Hij is wel jong, maar heel ervaren.
10576|B2|Die Straße war gesperrt; {folglich} mussten wir umkehren.|folglich;obwohl;sodass|De weg was afgesloten; daarom moesten we omkeren.
# pairs
10577|B1|Wir fahren {entweder} nach Italien oder nach Spanien.|entweder;weder;sowohl|We gaan of naar Italië of naar Spanje.
10578|B1|Er spricht {weder} Englisch noch Französisch.|weder;entweder;sowohl|Hij spreekt geen Engels en ook geen Frans.
10579|B1|Sie ist {nicht nur} klug, sondern auch witzig.|nicht nur;sowohl;zwar|Ze is niet alleen slim, maar ook grappig.
10580|B1|Ich mag {sowohl} Kaffee als auch Tee.|sowohl;entweder;nicht nur|Ik hou zowel van koffie als van thee.
10581|B1|Das Hotel ist {zwar} teuer, aber sehr schön.|zwar;entweder;weder|Het hotel is wel duur, maar heel mooi.
10582|B1|Ich habe weder Zeit {noch} Geld.|noch;oder;und|Ik heb geen tijd en geen geld.
10583|B1|Entweder du hilfst mir, {oder} ich mache es allein.|oder;noch;aber|Of je helpt me, of ik doe het alleen.
10584|B1|Er kann nicht nur kochen, {sondern} auch backen.|sondern;aber;oder|Hij kan niet alleen koken, maar ook bakken.
10585|B2|{je} mehr ich übe, desto besser werde ich.|je;wie;so|Hoe meer ik oefen, hoe beter ik word.
10586|B2|Je früher wir losfahren, {desto} weniger Verkehr gibt es.|desto;je;als|Hoe eerder we vertrekken, hoe minder verkeer er is.
10587|B2|{einerseits} möchte ich reisen, andererseits fehlt mir das Geld.|einerseits;zwar;entweder|Aan de ene kant wil ik reizen, aan de andere kant heb ik het geld niet.
10588|B2|Sowohl die Lehrer {als auch} die Eltern waren zufrieden.|als auch;sondern auch;noch|Zowel de leraren als de ouders waren tevreden.
# pastcond
10589|B2|Wenn ich das {gewusst hätte}, wäre ich geblieben.|v:wissen;ich|Als ik dat had geweten, was ik gebleven.
10590|B2|Wenn du früher {gekommen wärst}, hättest du sie noch getroffen.|v:kommen;du|Als je eerder was gekomen, had je haar nog gezien.|gekommen wärest
10591|B2|Ohne deine Hilfe {hätte} ich das nicht geschafft.|hätte;wäre;würde|Zonder jouw hulp was het me niet gelukt.
10592|B2|Wir {wären} pünktlich gewesen, wenn der Bus nicht ausgefallen wäre.|wären;hätten;würden|We waren op tijd geweest als de bus niet was uitgevallen.
10593|B2|Wenn er besser {aufgepasst hätte}, wäre der Unfall nicht passiert.|v:aufpassen;er|Als hij beter had opgelet, was het ongeluk niet gebeurd.
10594|B2|Du {hättest} mir das früher sagen sollen.|hättest;wärst;würdest|Je had me dat eerder moeten zeggen.
10595|B2|An deiner Stelle {wäre} ich nicht hingegangen.|wäre;hätte;würde|Als ik jou was, was ik er niet heen gegaan.
10596|B2|Wenn wir ein Taxi {genommen hätten}, hätten wir den Zug erreicht.|v:nehmen;wir|Als we een taxi hadden genomen, hadden we de trein gehaald.
10597|C1|Ich hätte den Vertrag niemals {unterschreiben dürfen}.|unterschreiben dürfen;unterschrieben dürfen;unterschreiben gedurft|Ik had het contract nooit mogen ondertekenen.
10598|C1|Beinahe {wäre} ich auf der Treppe gestürzt.|wäre;hätte;würde|Bijna was ik van de trap gevallen.
10599|C1|Er benahm sich, als {hätte} er nichts gehört.|hätte;wäre;würde|Hij gedroeg zich alsof hij niets had gehoord.
10600|C1|Hätte man rechtzeitig reagiert, {wäre} der Schaden geringer ausgefallen.|wäre;hätte;würde|Had men op tijd gereageerd, dan was de schade kleiner geweest.
# reported
10601|B2|Der Minister sagte, er {habe} nichts davon gewusst.|habe;sei;werde|De minister zei dat hij er niets van had geweten.
10602|B2|Meine Chefin behauptet, sie {sei} krank.|v:sein;er|Mijn bazin beweert dat ze ziek is.
10603|B2|Der Zeuge sagt, er {könne} sich nicht erinnern.|v:können;er|De getuige zegt dat hij het zich niet kan herinneren.
10604|B2|In der Zeitung steht, die Preise {seien} gestiegen.|seien;haben;werden|In de krant staat dat de prijzen zijn gestegen.
10605|B2|Der Arzt meint, mein Vater {müsse} mehr schlafen.|v:müssen;er|De arts vindt dat mijn vader meer moet slapen.
10606|B2|Die Firma teilte mit, sie {werde} tausend neue Mitarbeiter einstellen.|werde;sei;habe|Het bedrijf liet weten dat het duizend nieuwe medewerkers zal aannemen.
10607|B2|Er fragte mich, ob ich Zeit {hätte}.|hätte;wäre;würde|Hij vroeg me of ik tijd had.
10608|B2|Der Chef sagt, das Projekt {komme} gut voran.|v:vorankommen;er|De baas zegt dat het project goed vordert.
10609|C1|Der Sprecher betonte, man {nehme} die Kritik sehr ernst.|v:nehmen;er|De woordvoerder benadrukte dat men de kritiek heel serieus neemt.
10610|C1|Der Angeklagte sagte, er {sei} an jenem Abend zu Hause gewesen.|sei;habe;werde|De verdachte zei dat hij die avond thuis was geweest.
10611|C1|Sie sagte, die Kollegen {hätten} ihr nicht geholfen.|hätten;seien;würden|Ze zei dat de collega's haar niet hadden geholpen.
10612|C1|Er bat seine Frau, sie {möge} ihm verzeihen.|möge;habe;sei|Hij vroeg zijn vrouw hem te vergeven.
# modalguess
10613|B2|Er geht nicht ans Telefon. Er {muss} schon schlafen.|muss;darf;hat|Hij neemt de telefoon niet op. Hij zal wel al slapen.
10614|B2|Sie {soll} sehr reich sein, habe ich gehört.|soll;darf;lässt|Ze schijnt heel rijk te zijn, heb ik gehoord.
10615|B2|Er {will} den Unfall genau gesehen haben, aber niemand glaubt ihm.|will;darf;hat|Hij beweert dat hij het ongeluk precies heeft gezien, maar niemand gelooft hem.
10616|B2|Das {kann} unmöglich stimmen. Ich habe es selbst überprüft.|kann;muss;soll|Dat kan onmogelijk kloppen. Ik heb het zelf gecontroleerd.
10617|B2|Morgen {dürfte} es keine Probleme mehr geben.|dürfte;durfte;hätte|Morgen zullen er waarschijnlijk geen problemen meer zijn.
10618|B2|Das Licht ist an. Es {muss} jemand zu Hause sein.|muss;darf;will|Het licht is aan. Er moet iemand thuis zijn.
10619|B2|Der Schlüssel {könnte} im Auto liegen. Schau doch mal nach!|könnte;konnte;möchte|De sleutel zou in de auto kunnen liggen. Kijk eens!
10620|B2|Der neue Film {soll} großartig sein. Das schreiben alle Zeitungen.|soll;will;darf|De nieuwe film schijnt geweldig te zijn. Dat schrijven alle kranten.
10621|C1|Sie {muss} sich geirrt haben, denn die Zahlen stimmen nicht.|muss;darf;will|Ze moet zich hebben vergist, want de cijfers kloppen niet.
10622|C1|Er {mag} recht haben, aber beweisen kann er es nicht.|mag;darf;lässt|Hij heeft misschien gelijk, maar bewijzen kan hij het niet.
10623|C1|Bei dem Brand {sollen} mehrere Häuser zerstört worden sein.|sollen;wollen;dürfen|Bij de brand zijn naar verluidt meerdere huizen verwoest.
10624|C1|Das Paket {müsste} eigentlich schon angekommen sein.|müsste;musste;möchte|Het pakket zou eigenlijk al aangekomen moeten zijn.
# passivestate
10625|B2|Das Geschäft {ist} seit acht Uhr geöffnet.|ist;wird;wurde|De winkel is sinds acht uur open.
10626|B2|Die Tür {wird} jeden Abend vom Hausmeister abgeschlossen.|wird;ist;hat|De deur wordt elke avond door de conciërge op slot gedaan.
10627|B2|Keine Sorge, die Rechnung {ist} seit gestern bezahlt.|ist;wird;hat|Geen zorgen, de rekening is sinds gisteren betaald.
10628|B2|Der Tisch {ist} seit einer Stunde gedeckt, wir können jederzeit essen.|ist;wird;hat|De tafel is al een uur gedekt, we kunnen op elk moment eten.
10629|B2|Der Verletzte {wurde} sofort ins Krankenhaus gebracht.|wurde;war;hat|De gewonde werd meteen naar het ziekenhuis gebracht.
10630|B2|Als ich kam, {war} das Geschäft leider schon seit einer Stunde geschlossen.|war;wurde;wird|Toen ik kwam, was de winkel helaas al een uur dicht.
10631|B2|Hier {wird} das Brot jeden Morgen frisch gebacken.|wird;ist;hat|Hier wordt het brood elke ochtend vers gebakken.
10632|B2|Die Stadt {ist} von Bergen umgeben.|ist;hat;lässt|De stad is omringd door bergen.
10633|C1|Die Stelle {ist} seit gestern besetzt.|ist;wird;hat|De functie is sinds gisteren bezet.
10634|C1|Die Stelle {wird} zum ersten Mai neu besetzt.|wird;ist;hat|De functie wordt per één mei opnieuw ingevuld.
10635|C1|Der Fall {gilt} als abgeschlossen.|gilt;ist;wird|De zaak geldt als afgesloten.
10636|C1|Bei unserer Ankunft {waren} die Koffer längst gepackt.|waren;wurden;hatten|Bij onze aankomst waren de koffers allang gepakt.
# passivealt
10637|B2|Das Problem {lässt} sich leicht lösen.|lässt;ist;wird|Het probleem is makkelijk op te lossen.
10638|B2|Die Aufgabe ist bis morgen {zu erledigen}.|zu erledigen;erledigen;zu erledigt|De taak moet voor morgen worden afgehandeld.
10639|B2|Das Wasser ist nicht {trinkbar}.|trinkbar;trinken;zu getrunken|Het water is niet drinkbaar.
10640|B2|Diese Schrift ist kaum zu {lesen}.|lesen;gelesen;lesbar|Dit handschrift is nauwelijks te lezen.
10641|B2|Das Fenster lässt sich nicht {öffnen}.|öffnen;geöffnet;zu öffnen|Het raam kan niet open.
10642|B2|Das Gerät ist nicht mehr {reparierbar}.|reparierbar;reparieren;zu repariert|Het apparaat is niet meer te repareren.
10643|B2|Der Plan {ist} nicht zu realisieren.|ist;lässt;wird|Het plan is niet te verwezenlijken.
10644|B2|Die beiden Farben lassen {sich} kaum unterscheiden.|sich;ihnen;uns|De twee kleuren zijn nauwelijks te onderscheiden.
10645|C1|Die Kosten {lassen} sich nur schwer abschätzen.|lassen;sind;werden|De kosten zijn moeilijk in te schatten.
10646|C1|Das Verhalten des Ministers ist nicht {nachvollziehbar}.|nachvollziehbar;nachvollziehen;nachzuvollzogen|Het gedrag van de minister is niet te begrijpen.
10647|C1|Die Formulare sind vollständig {auszufüllen}.|auszufüllen;ausfüllen;zu ausfüllen|De formulieren moeten volledig worden ingevuld.
10648|C1|Ein Ende der Krise {ist} nicht abzusehen.|ist;lässt;hat|Een einde van de crisis is niet te voorzien.
# participle
10649|B2|Das {weinende} Kind suchte seine Mutter.|weinende;geweinte;weinend|Het huilende kind zocht zijn moeder.
10650|B2|Der {gestohlene} Wagen wurde gefunden.|gestohlene;stehlende;gestohlenen|De gestolen auto is gevonden.
10651|B2|Die {steigenden} Preise machen vielen Sorgen.|steigenden;gestiegene;steigende|De stijgende prijzen baren velen zorgen.
10652|B2|Zum Frühstück esse ich gern ein {gekochtes} Ei.|gekochtes;kochendes;gekochte|Bij het ontbijt eet ik graag een gekookt ei.
10653|B2|Vorsicht, {kochendes} Wasser!|kochendes;gekochtes;kochend|Pas op, kokend water!
10654|B2|Vor der {geschlossenen} Tür standen viele Leute.|geschlossenen;schließenden;geschlossene|Voor de gesloten deur stonden veel mensen.
10655|B2|Wir haben das frisch {renovierte} Zimmer bekommen.|renovierte;renovierende;renoviertes|We hebben de net verbouwde kamer gekregen.
10656|B2|Die am Bahnhof {wartenden} Menschen froren.|wartenden;gewarteten;wartende|De mensen die op het station wachtten, hadden het koud.
10657|C1|Der von allen {erwartete} Erfolg blieb aus.|erwartete;erwartende;erwarteter|Het succes dat iedereen verwachtte, bleef uit.
10658|C1|Die im Jahr 1900 {erbaute} Brücke wird saniert.|erbaute;erbauende;erbauten|De in 1900 gebouwde brug wordt gerenoveerd.
10659|C1|Das ständig {wachsende} Angebot überfordert die Kunden.|wachsende;wachsendes;wachsenden|Het steeds groeiende aanbod is te veel voor de klanten.
10660|C1|Die aus der Studie {hervorgehenden} Zahlen sind eindeutig.|hervorgehenden;hervorgegangene;hervorgehende|De cijfers die uit het onderzoek naar voren komen, zijn duidelijk.
# nominal
10661|B2|Die {Entscheidung} fiel uns nicht leicht.|w:entscheiden|De beslissing viel ons niet makkelijk.
10662|B2|Vor der {Abfahrt} müssen wir noch tanken.|w:abfahren|Voor het vertrek moeten we nog tanken.
10663|B2|Beim {Kochen} höre ich gern Musik.|Kochen;Kochens;Gekocht|Tijdens het koken luister ik graag naar muziek.
10664|B2|Die {Eröffnung} des Museums ist am Samstag.|w:eröffnen|De opening van het museum is op zaterdag.
10665|B2|Das {Rauchen} ist hier verboten.|Rauchen;Rauchung;Geraucht|Roken is hier verboden.
10666|B2|Wir danken Ihnen für Ihren {Besuch}.|w:besuchen|We danken u voor uw bezoek.
10667|B2|Die {Reparatur} des Autos war sehr teuer.|w:reparieren|De reparatie van de auto was erg duur.
10668|B2|Der {Umzug} nach Hamburg hat viel Geld gekostet.|w:umziehen|De verhuizing naar Hamburg heeft veel geld gekost.
10669|C1|Nach langer {Suche} haben wir endlich eine Wohnung gefunden.|w:suchen|Na lang zoeken hebben we eindelijk een woning gevonden.
10670|C1|Die {Verschiebung} des Termins wurde gestern bekannt gegeben.|w:verschieben|Het uitstel van de afspraak is gisteren bekendgemaakt.
10671|C1|Nach {Abschluss} der Verhandlungen wurde der Vertrag unterschrieben.|w:abschließen|Na afronding van de onderhandelingen werd het contract getekend.
10672|C1|Zur {Verbesserung} der Luft werden Bäume gepflanzt.|w:verbessern|Om de lucht te verbeteren worden er bomen geplant.
# relwhat
10673|B2|Alles, {was} er sagt, ist wahr.|was;dass;welches|Alles wat hij zegt, is waar.
10674|B2|Das ist das Schönste, {was} ich je gesehen habe.|was;dass;der|Dat is het mooiste wat ik ooit heb gezien.
10675|B2|Dort, {wo} früher ein Park war, steht heute ein Hotel.|wo;was;wohin|Daar waar vroeger een park was, staat nu een hotel.
10676|B2|{wer} zu spät kommt, muss draußen warten.|wer;was;wen|Wie te laat komt, moet buiten wachten.
10677|B2|Er hat die Prüfung bestanden, {was} mich sehr freut.|was;das;dass|Hij heeft het examen gehaald, wat me erg blij maakt.
10678|B2|Es gibt nichts, {was} ihn stört.|was;dass;der|Er is niets wat hem stoort.
10679|B2|Der Autor, {dessen} Bücher ich sammle, kommt in unsere Stadt.|dessen;deren;denen|De schrijver wiens boeken ik verzamel, komt naar onze stad.
10680|B2|Die Nachbarin, {deren} Katze verschwunden ist, sucht überall.|deren;dessen;der|De buurvrouw wier kat verdwenen is, zoekt overal.
10681|C1|{was} man nicht kennt, kann man nicht vermissen.|was;wer;dass|Wat je niet kent, kun je niet missen.
10682|C1|Sie hat gekündigt, {worüber} sich niemand gewundert hat.|worüber;was;darüber|Ze heeft ontslag genomen, waarover niemand zich heeft verbaasd.
10683|C1|{wem} das nicht gefällt, der kann gehen.|wem;wer;wen|Wie dat niet bevalt, kan gaan.
10684|C1|Er hat mir sofort geholfen, {wofür} ich ihm sehr dankbar bin.|wofür;dafür;was|Hij heeft me meteen geholpen, waarvoor ik hem heel dankbaar ben.
# linking
10685|B2|Man lernt eine Sprache, {indem} man viel spricht.|indem;ob;als|Je leert een taal door veel te praten.
10686|B2|{falls} es regnet, feiern wir drinnen.|falls;obwohl;damit|Als het regent, vieren we het binnen.
10687|B2|{da} er krank war, konnte er nicht kommen.|da;denn;obwohl|Omdat hij ziek was, kon hij niet komen.
10688|B2|Sie ging, {ohne dass} jemand es merkte.|ohne dass;um;ohne|Ze ging weg zonder dat iemand het merkte.
10689|B2|Ich komme mit, {sofern} ich Zeit habe.|sofern;obwohl;denn|Ik kom mee, mits ik tijd heb.
10690|B2|Er verdient gut, {während} seine Schwester kaum Geld hat.|während;damit;indem|Hij verdient goed, terwijl zijn zus nauwelijks geld heeft.
10691|B2|Wir können erst anfangen, {wenn} alle da sind.|wenn;als;bis|We kunnen pas beginnen als iedereen er is.
10692|B2|{dadurch, dass} sie viel las, lernte sie schnell.|dadurch, dass;damit, dass;um|Doordat ze veel las, leerde ze snel.
10693|C1|Das Projekt wird fortgesetzt, {es sei denn}, das Geld fehlt.|es sei denn;vorausgesetzt;sofern|Het project gaat door, tenzij het geld ontbreekt.
10694|C1|Ich bleibe lieber hier, {zumal} ich morgen früh aufstehen muss.|zumal;ob;damit|Ik blijf liever hier, vooral omdat ik morgen vroeg op moet.
10695|C1|Der Bericht ist {insofern} wichtig, als er neue Daten enthält.|insofern;sofern;soweit|Het rapport is in zoverre belangrijk dat het nieuwe gegevens bevat.
10696|C1|{selbst wenn} er sich entschuldigt, verzeihe ich ihm nicht.|selbst wenn;als ob;damit|Zelfs als hij zijn excuses aanbiedt, vergeef ik het hem niet.
# midfield
10697|B2|Ich fahre {morgen mit dem Zug nach Köln}.|o:morgen/mit dem Zug/nach Köln|Ik ga morgen met de trein naar Keulen.|mit dem Zug morgen nach Köln;morgen nach Köln mit dem Zug
10698|B2|Das Buch? Er hat {es mir gestern gegeben}.|o:es/mir/gestern/gegeben|Het boek? Hij heeft het me gisteren gegeven.
10699|B2|Ich habe {meiner Schwester ein Buch geschenkt}.|o:meiner Schwester/ein Buch/geschenkt|Ik heb mijn zus een boek cadeau gegeven.|ein Buch meiner Schwester geschenkt
10700|B2|Sie hat {ihm das Geld gegeben}.|o:ihm/das Geld/gegeben|Ze heeft hem het geld gegeven.|das Geld ihm gegeben
10701|B2|Wir sind {gestern wegen des Regens zu Hause geblieben}.|o:gestern/wegen des Regens/zu Hause/geblieben|We zijn gisteren vanwege de regen thuisgebleven.|wegen des Regens gestern zu Hause geblieben;gestern zu Hause geblieben wegen des Regens
10702|B2|Ich kann {dir das morgen erklären}.|o:dir/das/morgen/erklären|Ik kan je dat morgen uitleggen.|das dir morgen erklären;dir morgen das erklären;das morgen dir erklären
10703|B2|Meine Tochter geht {jeden Morgen zu Fuß zur Schule}.|o:jeden Morgen/zu Fuß/zur Schule|Mijn dochter gaat elke ochtend lopend naar school.|zu Fuß jeden Morgen zur Schule;jeden Morgen zur Schule zu Fuß
10704|B2|Wo sind die Fotos? Hast du {sie ihm schon gezeigt}?|o:sie/ihm/schon/gezeigt|Waar zijn de foto's? Heb je ze hem al laten zien?|sie schon ihm gezeigt
10705|C1|Ich habe mich {noch nicht daran gewöhnt}.|o:noch/nicht/daran/gewöhnt|Ik ben er nog niet aan gewend.|daran noch nicht gewöhnt
10706|C1|Er hat den Brief {aus Versehen in den Müll geworfen}.|o:aus Versehen/in den Müll/geworfen|Hij heeft de brief per ongeluk in de vuilnisbak gegooid.|in den Müll aus Versehen geworfen
10707|C1|Der Minister hat {sich zu dieser Frage nicht geäußert}.|o:sich/zu dieser Frage/nicht/geäußert|De minister heeft zich over deze kwestie niet uitgelaten.|sich nicht zu dieser Frage geäußert;zu dieser Frage sich nicht geäußert
10708|C1|Er kam nicht, weil er {hat arbeiten müssen}.|o:hat/arbeiten/müssen|Hij kwam niet omdat hij heeft moeten werken.
# nounverb
10709|B2|Wir müssen eine Entscheidung {treffen}.|treffen;machen;tun|We moeten een beslissing nemen.
10710|B2|Darf ich Ihnen eine Frage {stellen}?|stellen;machen;geben|Mag ik u een vraag stellen?
10711|B2|Ich muss morgen eine Prüfung {ablegen}.|ablegen;treffen;setzen|Ik moet morgen een examen afleggen.
10712|B2|Sie hat mir einen guten Rat {gegeben}.|gegeben;gemacht;gestellt|Ze heeft me een goede raad gegeven.
10713|B2|Kannst du mir Bescheid {sagen}, wenn du da bist?|sagen;machen;stellen|Kun je het me laten weten als je er bent?
10714|B2|Das spielt keine {Rolle}.|Rolle;Frage;Sache|Dat speelt geen rol.
10715|B2|Wir sollten auf die Kinder Rücksicht {nehmen}.|nehmen;geben;machen|We moeten rekening houden met de kinderen.
10716|B2|Er hat einen Antrag {gestellt}.|gestellt;gesetzt;getroffen|Hij heeft een aanvraag ingediend.
10717|C1|Das Gesetz tritt im Januar in {Kraft}.|Kraft;Macht;Stärke|De wet treedt in januari in werking.
10718|C1|Die Frage kam gestern nicht zur {Sprache}.|Sprache;Rede;Wort|De kwestie kwam gisteren niet ter sprake.
10719|C1|Wir müssen das Risiko in {Kauf} nehmen.|Kauf;Acht;Rat|We moeten het risico op de koop toe nemen.
10720|C1|Das neue Verfahren findet kaum {Anwendung}.|Anwendung;Benutzung;Handlung|De nieuwe methode wordt nauwelijks toegepast.
# nounprep
10721|B2|Ich bin stolz {auf} meine Tochter.|auf;an;für|Ik ben trots op mijn dochter.
10722|B2|Er hat Angst {vor} dem Fliegen.|vor;von;für|Hij is bang om te vliegen.
10723|B2|Bist du {mit} deiner Arbeit zufrieden?|mit;über;an|Ben je tevreden met je werk?
10724|B2|Ich habe heute keine Lust {auf} Kino.|auf;an;für|Ik heb vandaag geen zin in de bioscoop.
10725|B2|Das Interesse {an} dem Kurs ist groß.|an;in;auf|Er is veel belangstelling voor de cursus.
10726|B2|Er ist verliebt {in} seine Kollegin.|in;auf;an|Hij is verliefd op zijn collega.
10727|B2|Rauchen ist schädlich {für} die Gesundheit.|für;an;auf|Roken is schadelijk voor de gezondheid.
10728|B2|Wir sind {an} einer Lösung interessiert.|an;für;auf|We zijn geïnteresseerd in een oplossing.
10729|C1|Der Grund {für} seinen Rücktritt ist unbekannt.|für;von;an|De reden voor zijn aftreden is onbekend.
10730|C1|Die Kritik {an} dem Plan wächst.|an;auf;für|De kritiek op het plan groeit.
10731|C1|Sein Einfluss {auf} die Partei ist gering.|auf;an;für|Zijn invloed op de partij is klein.
10732|C1|Die Region ist reich {an} Bodenschätzen.|an;von;mit|De regio is rijk aan bodemschatten.
# condadv
10733|C1|{hätte} ich das gewusst, wäre ich früher gekommen.|hätte;wäre;würde|Had ik dat geweten, dan was ik eerder gekomen.
10734|C1|{sollte} es regnen, findet das Fest in der Halle statt.|sollte;hätte;wäre|Mocht het regenen, dan is het feest in de hal.
10735|C1|{wäre} er ehrlich gewesen, hätte ich ihm geholfen.|wäre;hätte;würde|Was hij eerlijk geweest, dan had ik hem geholpen.
10736|C1|{angenommen}, du gewinnst: Was machst du mit dem Geld?|angenommen;angenommene;annehmend|Stel dat je wint: wat doe je met het geld?
10737|C1|Sie dürfen hier parken, {vorausgesetzt}, Sie haben einen Ausweis.|vorausgesetzt;es sei denn;trotzdem|U mag hier parkeren, op voorwaarde dat u een kaart hebt.
10738|C1|{wie} teuer es auch ist, ich kaufe es.|wie;was;wo|Hoe duur het ook is, ik koop het.
10739|C1|{sei} es aus Angst, sei es aus Scham: Er schwieg.|sei;ist;war|Of het nu uit angst was of uit schaamte: hij zweeg.
10740|C1|{was} auch immer passiert, ich bleibe bei dir.|was;wie;wo|Wat er ook gebeurt, ik blijf bij je.
10741|C1|{auch wenn} es schwerfällt, müssen wir ehrlich sein.|auch wenn;als ob;es sei denn|Ook als het moeilijk is, moeten we eerlijk zijn.
10742|C1|Bei {besserer} Planung wäre das nicht passiert.|besserer;besseren;bessere|Met een betere planning was dat niet gebeurd.
10743|C1|So {gern} ich dir helfen würde, ich kann es nicht.|gern;gut;viel|Hoe graag ik je ook zou helpen, ik kan het niet.
10744|C1|Es mag spät sein, {aber} wir machen weiter.|aber;sondern;obwohl|Het is misschien laat, maar we gaan door.
# particle
10745|C1|Komm {doch} mit! Das wird lustig.|doch;denn;etwa|Kom toch mee! Het wordt leuk.
10746|C1|Wie heißt du {denn}?|denn;etwa;ja|Hoe heet jij dan?
10747|C1|Das ist {ja} toll! Das wusste ich gar nicht.|ja;denn;etwa|Dat is geweldig! Dat wist ik helemaal niet.
10748|C1|Kannst du mir {mal} helfen?|mal;ja;halt|Kun je me even helpen?
10749|C1|Du hast {wohl} schlecht geschlafen. Du siehst müde aus.|wohl;denn;etwa|Je hebt zeker slecht geslapen. Je ziet er moe uit.
10750|C1|Da kann man nichts machen. Das ist {eben} so.|eben;denn;etwa|Daar kun je niets aan doen. Dat is nu eenmaal zo.
10751|C1|Das habe ich dir {doch} schon gesagt!|doch;denn;etwa|Dat heb ik je toch al gezegd!
10752|C1|Hast du {etwa} meinen Kuchen gegessen?|etwa;ja;halt|Heb je soms mijn taart opgegeten?
10753|C1|Wenn ich {bloß} mehr Zeit hätte!|bloß;denn;ja|Had ik maar meer tijd!
10754|C1|Fahr {ja} vorsichtig! Die Straßen sind glatt.|ja;denn;etwa|Rijd vooral voorzichtig! De wegen zijn glad.
10755|C1|Was machst du {denn} hier? Ich dachte, du bist in Rom.|denn;halt;mal|Wat doe jij nou hier? Ik dacht dat je in Rome was.
10756|C1|Er ist {eigentlich} Arzt, arbeitet aber als Fotograf.|eigentlich;denn;etwa|Hij is eigenlijk arts, maar werkt als fotograaf.
# gerundive
10757|C1|Die zu {lösende} Aufgabe ist schwierig.|lösende;gelöste;lösen|De op te lossen opgave is moeilijk.
10758|C1|Das ist ein nicht zu {unterschätzendes} Risiko.|unterschätzendes;unterschätztes;unterschätzende|Dat is een niet te onderschatten risico.
10759|C1|Die {auszufüllenden} Formulare liegen am Eingang.|auszufüllenden;ausfüllenden;auszufüllende|De in te vullen formulieren liggen bij de ingang.
10760|C1|Der zu {zahlende} Betrag steht auf der Rechnung.|zahlende;gezahlte;zahlender|Het te betalen bedrag staat op de rekening.
10761|C1|Eine kaum zu {beantwortende} Frage blieb offen.|beantwortende;beantwortete;beantwortenden|Een nauwelijks te beantwoorden vraag bleef open.
10762|C1|Die {abzugebenden} Arbeiten müssen unterschrieben sein.|abzugebenden;abgebenden;abzugebende|De in te leveren werkstukken moeten ondertekend zijn.
10763|C1|Das ist ein leicht zu {behebender} Fehler.|behebender;behebendes;behobener|Dat is een makkelijk te herstellen fout.
10764|C1|Die {anzuwendenden} Regeln stehen im Vertrag.|anzuwendenden;anwendenden;anzuwendende|De toe te passen regels staan in het contract.
10765|C1|Die zu {erwartenden} Kosten sind hoch.|erwartenden;erwarteten;erwartende|De te verwachten kosten zijn hoog.
10766|C1|Wir nennen Ihnen die {einzuhaltenden} Fristen.|einzuhaltenden;einhaltenden;einzuhaltende|We geven u de termijnen door die u moet aanhouden.
10767|C1|Es handelt sich um ein ernst zu {nehmendes} Problem.|nehmendes;nehmende;genommenes|Het gaat om een serieus te nemen probleem.
10768|C1|Er hinterließ ein nicht mehr zu {überblickendes} Chaos.|überblickendes;überblicktes;überblickende|Hij liet een niet meer te overziene chaos achter.
# formal
10769|C1|{laut} einer Studie schlafen viele Menschen zu wenig.|laut;mangels;samt|Volgens een onderzoek slapen veel mensen te weinig.
10770|C1|Den Angaben der Polizei {zufolge} war niemand verletzt.|zufolge;laut;wegen|Volgens de politie was niemand gewond.
10771|C1|{aufgrund} des Streiks fallen viele Züge aus.|aufgrund;trotz;anhand|Vanwege de staking vallen veel treinen uit.
10772|C1|{mangels} Beweisen wurde er freigesprochen.|mangels;samt;zwecks|Bij gebrek aan bewijs werd hij vrijgesproken.
10773|C1|{anhand} von Beispielen erklärte sie die Regel.|anhand;mangels;zwecks|Aan de hand van voorbeelden legde ze de regel uit.
10774|C1|{hinsichtlich} der Kosten gibt es noch offene Fragen.|hinsichtlich;mithilfe;zwecks|Met betrekking tot de kosten zijn er nog open vragen.
10775|C1|{dank} der schnellen Hilfe überlebten alle.|dank;trotz;mangels|Dankzij de snelle hulp overleefde iedereen het.
10776|C1|{infolge} des Unfalls kam es zu langen Staus.|infolge;anhand;zugunsten|Als gevolg van het ongeluk ontstonden er lange files.
10777|C1|Das Konzert fand {zugunsten} der Flüchtlinge statt.|zugunsten;anhand;infolge|Het concert was ten bate van de vluchtelingen.
10778|C1|{ungeachtet} der Warnungen gingen sie aufs Eis.|ungeachtet;anhand;dank|Ondanks de waarschuwingen gingen ze het ijs op.
10779|C1|Das Museum bleibt {bis auf} Weiteres geschlossen.|bis auf;bis in;bis an|Het museum blijft tot nader order gesloten.
10780|C1|{angesichts} der hohen Preise verzichten viele auf Urlaub.|angesichts;trotz;zugunsten|Gezien de hoge prijzen zien velen af van vakantie.
# collocation
10781|C1|Er hat mich völlig aus der {Fassung} gebracht.|Fassung;Haltung;Stellung|Hij heeft me volledig van mijn stuk gebracht.
10782|C1|Das liegt klar auf der {Hand}.|Hand;Tasche;Seite|Dat ligt voor de hand.
10783|C1|Sie hat kein Blatt vor den {Mund} genommen.|Mund;Kopf;Hals|Ze heeft geen blad voor de mond genomen.
10784|C1|Ich drücke dir die {Daumen}!|Daumen;Finger;Hände|Ik duim voor je!
10785|C1|Wir tappen immer noch im {Dunkeln}.|Dunkeln;Schatten;Keller|We tasten nog steeds in het duister.
10786|C1|Das Unternehmen schreibt wieder schwarze {Zahlen}.|Zahlen;Ziffern;Nummern|Het bedrijf maakt weer winst.
10787|C1|Er steht unter großem {Druck}.|Druck;Gewicht;Kampf|Hij staat onder grote druk.
10788|C1|Die Kosten sind in die {Höhe} geschossen.|Höhe;Decke;Wolke|De kosten zijn omhooggeschoten.
10789|C1|Das kommt überhaupt nicht in {Frage}.|Frage;Antwort;Rede|Dat komt helemaal niet in aanmerking.
10790|C1|Sie hat die Stelle auf {eigenen} Wunsch verlassen.|eigenen;eigenem;eigener|Ze heeft de baan op eigen verzoek verlaten.
10791|C1|Das Thema liegt mir sehr am {Herzen}.|Herzen;Kopf;Magen|Het onderwerp gaat me erg aan het hart.
10792|C1|Er hat den Nagel auf den {Kopf} getroffen.|Kopf;Punkt;Finger|Hij heeft de spijker op de kop geslagen.`;
// nr | level | sentence with {word} | Dutch | meaning in Dutch (for the owner) | * = another word starts with the same letter, so the meaning stays
const WORDS = `10851|A1|Ich bin müde. Ich gehe ins {Bett}.|Ik ben moe. Ik ga naar bed.|bed|
10852|A1|Wir wohnen in einem großen {Haus} mit Garten.|We wonen in een groot huis met tuin.|huis|
10853|A1|Das Essen steht auf dem {Tisch}.|Het eten staat op tafel.|tafel|
10854|A1|Es hat geklingelt. Kannst du bitte die {Tür} aufmachen?|Er is gebeld. Kun je de deur opendoen?|deur|
10855|A1|Es ist kalt. Mach bitte das {Fenster} zu.|Het is koud. Doe het raam dicht.|raam|
10856|A1|Das ist zu teuer. Ich habe nicht genug {Geld}.|Dat is te duur. Ik heb niet genoeg geld.|geld|
10857|A1|Ich bin krank. Ich muss zum {Arzt}.|Ik ben ziek. Ik moet naar de dokter.|dokter|
10858|A1|Ich habe Durst. Ein Glas {Wasser}, bitte.|Ik heb dorst. Een glas water, alsjeblieft.|water|*
10859|A1|Zum Frühstück esse ich {Brot} mit Käse.|Als ontbijt eet ik brood met kaas.|brood|*
10860|A1|Ohne {Kaffee} werde ich morgens nicht wach.|Zonder koffie word ik 's ochtends niet wakker.|koffie|
10861|A1|Unser {Hund} bellt jede Nacht.|Onze hond blaft elke nacht.|hond|
10862|A1|Die {Katze} fängt eine Maus.|De kat vangt een muis.|kat|
10863|A1|Meine Kinder gehen jeden Morgen zur {Schule}.|Mijn kinderen gaan elke ochtend naar school.|school|
10864|A1|Meine {Mutter} und mein Vater wohnen in Köln.|Mijn moeder en mijn vader wonen in Keulen.|moeder|
10865|A1|Ich habe einen {Bruder} und eine Schwester.|Ik heb een broer en een zus.|broer|
10866|A1|Das Mädchen auf dem Foto ist meine kleine {Schwester}.|Het meisje op de foto is mijn kleine zusje.|zus|
10867|A1|Er ist mein bester {Freund}. Wir kennen uns schon lange.|Hij is mijn beste vriend. We kennen elkaar al lang.|vriend|
10868|A1|Berlin ist eine große {Stadt}.|Berlijn is een grote stad.|stad|
10869|A1|Mein Zug fährt gleich ab. Ich muss zum {Bahnhof}.|Mijn trein vertrekt zo. Ik moet naar het station.|station|
10870|A1|Ich fahre mit dem {Fahrrad} durch den Park.|Ik fiets door het park.|fiets|
10871|A1|Abends lese ich gern ein {Buch}.|'s Avonds lees ik graag een boek.|boek|
10872|A1|Heute ist es warm und die {Sonne} scheint.|Vandaag is het warm en de zon schijnt.|zon|
10873|A1|Im Winter liegt in den Bergen viel {Schnee}.|In de winter ligt er in de bergen veel sneeuw.|sneeuw|
10874|A1|Ein {Apfel} am Tag ist gesund.|Een appel per dag is gezond.|appel|
10875|A1|Die Maus frisst gern {Käse}.|De muis eet graag kaas.|kaas|
10876|A1|Kinder trinken gern warme {Milch}.|Kinderen drinken graag warme melk.|melk|
10877|A1|Mein Vater angelt gern. Heute Abend gibt es {Fisch}.|Mijn vader hengelt graag. Vanavond eten we vis.|vis|
10878|A1|Ich bin Vegetarier. Ich esse kein {Fleisch}.|Ik ben vegetariër. Ik eet geen vlees.|vlees|*
10879|A1|Meine Frau kocht gerade in der {Küche}.|Mijn vrouw is in de keuken aan het koken.|keuken|
10880|A1|Das Hotel hat noch ein {Zimmer} frei.|Het hotel heeft nog een kamer vrij.|kamer|
10881|A1|Ich weiß nicht, wie spät es ist. Meine {Uhr} ist kaputt.|Ik weet niet hoe laat het is. Mijn horloge is kapot.|horloge|
10882|A1|Eine {Woche} hat sieben Tage.|Een week heeft zeven dagen.|week|
10883|A1|Ein {Jahr} hat zwölf Monate.|Een jaar heeft twaalf maanden.|jaar|
10884|A1|Heute ist Dienstag, also war {gestern} Montag.|Vandaag is het dinsdag, dus gisteren was het maandag.|gisteren|
10885|A1|Am {Wochenende} arbeite ich nicht, nur von Montag bis Freitag.|In het weekend werk ik niet, alleen van maandag tot en met vrijdag.|weekend|
10886|A1|Ich habe Hunger. Können wir jetzt {essen}?|Ik heb honger. Kunnen we nu eten?|eten|
10887|A1|Ich habe Durst. Ich möchte etwas {trinken}.|Ik heb dorst. Ik wil graag iets drinken.|drinken|
10888|A1|Es ist schon spät und ich bin müde. Ich gehe {schlafen}.|Het is al laat en ik ben moe. Ik ga slapen.|slapen|
10889|A1|Ich habe Urlaub. Ich muss heute nicht {arbeiten}.|Ik heb vakantie. Ik hoef vandaag niet te werken.|werken|*
10890|A1|Im Supermarkt wollen wir Obst und Gemüse {kaufen}.|In de supermarkt willen we fruit en groente kopen.|kopen|
10891|A1|Ohne Brille kann ich die Zeitung nicht {lesen}.|Zonder bril kan ik de krant niet lezen.|lezen|
10892|A1|Ich will meiner Oma einen Brief {schreiben}.|Ik wil mijn oma een brief schrijven.|schrijven|*
10893|A1|Mein Bruder ist zwei Meter {groß}.|Mijn broer is twee meter lang.|lang (van een persoon)|
10894|A1|Im Winter ist es hier sehr {kalt}.|In de winter is het hier erg koud.|koud|
10895|A1|Mein Opa ist neunzig. Er ist sehr {alt}.|Mijn opa is negentig. Hij is heel oud.|oud|
10896|A1|Das kann ich nicht bezahlen. Es ist viel zu {teuer}.|Dat kan ik niet betalen. Het is veel te duur.|duur|
10897|A1|Ich habe schlecht geschlafen. Ich bin sehr {müde}.|Ik heb slecht geslapen. Ik ben erg moe.|moe|
10898|A1|Er hat Fieber. Er ist {krank}.|Hij heeft koorts. Hij is ziek.|ziek|
10899|A1|Die Blumen sind sehr {schön}.|De bloemen zijn heel mooi.|mooi|
10900|A1|Diese Schuhe sind {neu}. Ich habe sie gestern gekauft.|Deze schoenen zijn nieuw. Ik heb ze gisteren gekocht.|nieuw|
10901|A2|Ich habe um zehn Uhr einen {Termin} beim Zahnarzt.|Ik heb om tien uur een afspraak bij de tandarts.|afspraak|
10902|A2|Unser {Nachbar} wohnt im Haus nebenan.|Onze buurman woont in het huis hiernaast.|buurman|
10903|A2|In zwei Stunden geht unser Flug. Wir müssen zum {Flughafen}.|Over twee uur gaat onze vlucht. We moeten naar het vliegveld.|vliegveld|
10904|A2|Ohne {Reisepass} kannst du nicht nach Brasilien fliegen.|Zonder paspoort kun je niet naar Brazilië vliegen.|paspoort|
10905|A2|Er hat sich das Bein gebrochen und liegt im {Krankenhaus}.|Hij heeft zijn been gebroken en ligt in het ziekenhuis.|ziekenhuis|
10906|A2|Ich habe starke {Kopfschmerzen}. Hast du eine Tablette?|Ik heb erge hoofdpijn. Heb je een pil?|hoofdpijn|
10907|A2|Wir möchten zahlen. Können Sie uns bitte die {Rechnung} bringen?|We willen graag betalen. Kunt u ons de rekening brengen?|rekening|
10908|A2|Stell die Milch bitte in den {Kühlschrank}. Sie muss kalt bleiben.|Zet de melk in de koelkast. Die moet koud blijven.|koelkast|
10909|A2|Wir wohnen im fünften Stock, aber es gibt leider keinen {Aufzug}.|We wonen op de vijfde verdieping, maar er is helaas geen lift.|lift|
10910|A2|Stopp! Die {Ampel} ist rot.|Stop! Het stoplicht staat op rood.|verkeerslicht|
10911|A2|Meine Mutter hat Geburtstag. Ich habe ein {Geschenk} für sie gekauft.|Mijn moeder is jarig. Ik heb een cadeau voor haar gekocht.|cadeau|
10912|A2|Meine Cousine heiratet. Am Samstag gehen wir zu ihrer {Hochzeit}.|Mijn nicht trouwt. Zaterdag gaan we naar haar bruiloft.|bruiloft|
10913|A2|Ich komme nicht ins Haus. Ich habe meinen {Schlüssel} vergessen.|Ik kan het huis niet in. Ik ben mijn sleutel vergeten.|sleutel|
10914|A2|Das {Wetter} ist heute schlecht. Es ist kalt und windig.|Het weer is vandaag slecht. Het is koud en winderig.|weer|
10915|A2|Im August haben wir {Urlaub}. Wir fahren ans Meer.|In augustus hebben we vakantie. We gaan naar zee.|vakantie|
10916|A2|Zum {Frühstück} trinke ich immer Kaffee.|Bij het ontbijt drink ik altijd koffie.|ontbijt|
10917|A2|Unsere {Wohnung} hat drei Zimmer und einen Balkon.|Ons appartement heeft drie kamers en een balkon.|appartement|
10918|A2|Es regnet. Nimm bitte einen {Regenschirm} mit!|Het regent. Neem een paraplu mee!|paraplu|
10919|A2|Im Zug brauchen Sie eine {Fahrkarte}.|In de trein hebt u een kaartje nodig.|treinkaartje|
10920|A2|Pass gut auf dein Handy auf! Du darfst es nicht {verlieren}.|Pas goed op je telefoon! Je mag hem niet verliezen.|verliezen|
10921|A2|Ich schreibe es auf, sonst werde ich es {vergessen}.|Ik schrijf het op, anders vergeet ik het.|vergeten|
10922|A2|Ich kann meine Brille nicht {finden}. Ich habe überall gesucht.|Ik kan mijn bril niet vinden. Ik heb overal gezocht.|vinden|
10923|A2|Können Sie langsamer sprechen? Ich kann Sie nicht {verstehen}.|Kunt u langzamer praten? Ik kan u niet verstaan.|verstaan|
10924|A2|Die Tasche ist schwer. Kannst du mir {helfen}?|De tas is zwaar. Kun je me helpen?|helpen|
10925|A2|Kann ich hier mit Karte {bezahlen}?|Kan ik hier met een kaart betalen?|betalen|
10926|A2|Das Haus ist zu klein geworden. Wir wollen nach Bremen {umziehen}.|Het huis is te klein geworden. We willen naar Bremen verhuizen.|verhuizen|
10927|A2|Dein Zimmer ist so unordentlich! Du musst es {aufräumen}.|Je kamer is zo'n rommel! Je moet hem opruimen.|opruimen|
10928|A2|Im Sommer gehen wir im See {schwimmen}.|In de zomer gaan we in het meer zwemmen.|zwemmen|
10929|A2|Obst und Gemüse sind sehr {gesund}.|Fruit en groente zijn heel gezond.|gezond|
10930|A2|Die Kiste ist sehr {schwer}. Ich kann sie nicht heben.|De kist is erg zwaar. Ik kan hem niet optillen.|zwaar|
10931|A2|Sei bitte {leise}! Das Baby schläft.|Wees stil! De baby slaapt.|stil|
10932|A2|Das Glas ist {leer}. Möchtest du noch etwas?|Het glas is leeg. Wil je nog iets?|leeg|
10933|A2|Hier darf man nicht baden. Das ist zu {gefährlich}.|Hier mag je niet zwemmen. Dat is te gevaarlijk.|gevaarlijk|
10934|A2|Der Zug ist {pünktlich}. Er kommt genau um acht Uhr.|De trein is op tijd. Hij komt precies om acht uur.|op tijd|
10935|A2|Am Sonntag sind die Geschäfte {geschlossen}.|Op zondag zijn de winkels gesloten.|gesloten|
10936|B1|Er hat letztes Jahr seine Stelle verloren und ist immer noch {arbeitslos}.|Hij is vorig jaar zijn baan kwijtgeraakt en is nog steeds werkloos.|werkloos|
10937|B1|Sie ist seit dreißig Jahren Lehrerin. Sie hat viel {Erfahrung}.|Ze is al dertig jaar lerares. Ze heeft veel ervaring.|ervaring|
10938|B1|Ich finde den Plan zu teuer. Was ist deine {Meinung}?|Ik vind het plan te duur. Wat is jouw mening?|mening|
10939|B1|Wir haben eine {Entscheidung} getroffen: Wir ziehen nach Spanien.|We hebben een beslissing genomen: we verhuizen naar Spanje.|beslissing|
10940|B1|Auf der Autobahn gab es einen schweren {Unfall}. Zwei Menschen wurden verletzt.|Op de snelweg was een zwaar ongeluk. Twee mensen raakten gewond.|ongeluk|
10941|B1|Wir standen auf der Autobahn zwei Stunden im {Stau}.|We stonden op de snelweg twee uur in de file.|file (verkeer)|
10942|B1|In ihrer neuen Stelle bekommt sie jeden Monat ein gutes {Gehalt}.|In haar nieuwe baan krijgt ze elke maand een goed salaris.|salaris|
10943|B1|Plastik ist schlecht für die {Umwelt}.|Plastic is slecht voor het milieu.|milieu|
10944|B1|Ich möchte mein Deutsch {verbessern}. Deshalb sehe ich viele deutsche Filme.|Ik wil mijn Duits verbeteren. Daarom kijk ik veel Duitse films.|verbeteren|
10945|B1|Das Konzert wurde abgesagt. Alle waren sehr {enttäuscht}.|Het concert werd afgelast. Iedereen was erg teleurgesteld.|teleurgesteld|
10946|B1|Mein Sohn hat eine Medaille gewonnen. Ich bin sehr {stolz} auf ihn.|Mijn zoon heeft een medaille gewonnen. Ik ben heel trots op hem.|trots|
10947|B1|Sie ist sehr {schüchtern}. Sie spricht nicht gern mit Fremden.|Ze is erg verlegen. Ze praat niet graag met vreemden.|verlegen|
10948|B1|Ich habe der Firma meine {Bewerbung} geschickt, aber noch keine Antwort bekommen.|Ik heb het bedrijf mijn sollicitatie gestuurd, maar nog geen antwoord gekregen.|sollicitatie|
10949|B1|Der Job gefällt mir nicht mehr. Ich werde {kündigen}.|Het werk bevalt me niet meer. Ik ga ontslag nemen.|ontslag nemen|
10950|B1|Der Zug hat zwanzig Minuten {Verspätung}.|De trein heeft twintig minuten vertraging.|vertraging|`;
/** The nouns of the list with their article: a learner always sees "das Haus" on a card and in the word list. */
const NOUNS = {der: 'Tisch Arzt Kaffee Hund Bruder Freund Bahnhof Schnee Apfel Käse Fisch Termin Nachbar Flughafen Reisepass Kühlschrank Aufzug Schlüssel Urlaub Regenschirm Unfall Stau', das: 'Bett Haus Fenster Geld Wasser Brot Fahrrad Buch Fleisch Zimmer Jahr Wochenende Krankenhaus Geschenk Wetter Frühstück Gehalt',
  die: 'Tür Katze Schule Mutter Schwester Stadt Sonne Milch Küche Uhr Woche Kopfschmerzen Rechnung Ampel Hochzeit Wohnung Fahrkarte Erfahrung Meinung Entscheidung Umwelt Bewerbung Verspätung'};
const ARTICLE = new Map(Object.entries(NOUNS).flatMap(([a, l]) => l.split(' ').map(w => [w, a] as const)));
const rows = parseRows('de', ROWS), words = parseWords(WORDS);
/** Wrong endings of a word, with and without umlaut: these are grammar, no typing mistakes (Bucher, alter, am hochsten). */
function slips(w: string): string[] {
  const flat = w.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u'), up = flat.replace(/a(?!.*[aou])|o(?!.*[aou])|u(?!.*[aou])/, x => ({a: 'ä', o: 'ö', u: 'ü'})[x]!), stem = w.replace(/e?n$/, '');
  return [...new Set([w, flat, up, stem].flatMap(x => ['', 'e', 'n', 'en', 'er', 'ern', 's', 'es', 'ens', 'em', 'ste', 'sten', 'este', 'esten', 'ung', 't'].map(e => x + e)))];
}
export const DE: FixedLang = {
  lang: 'de', rules: RULES, rows, words, approved: DE_ON ? [...rows, ...words].map(b => b.nr) : [],
  verb: v => build(v.inf, v.tense as DeTense, v.subject, {ask: v.ask}),
  names: {pres: ['Präsens'], sub: ['Präsens'], past: ['Präteritum'], pp: ['Partizip II'], imp: ['Imperativ'], konj1: ['Konjunktiv I'], konj2: ['Konjunktiv II'], pquam: ['Plusquamperfekt']},
  // a past tense is no good sentence next to heute or seit; a present tense none next to gestern or damals
  allows: (text, tense) => !(tense === 'past' ? /heute|jetzt|morgen(?! früh)|gerade|gleich|\bseit\b|nächst|immer|jeden/i : tense === 'pres' ? /gestern|letzte|damals|früher|als kind|im jahr \d|\bvor \S+ (jahren|tagen|wochen|stunden)|eines tages|nach dem krieg/i : /$^/).test(text),
  listed: w => (ARTICLE.has(w) ? `${ARTICLE.get(w)} ${w}` : w), same: sameDe, forms: allFormsDe, slips,
  small: /^(der|die|das|ein|eine|sich) /, common: new Set('der die das den dem des ein eine einen einem einer und ist sind war hat habe haben ich sie wir ihr mein meine nicht mit auf für von bei aus sich dass wenn weil sehr noch schon heute kein keine'.split(' ')),
};
