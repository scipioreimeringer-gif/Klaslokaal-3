// v196: fixed sentences for the rest of the Dutch grammar, A1 to C1, after the teacher's own learning line (lib/curriculum/nt2.ts;
// the owner, 28 December 2026: "grammatica gaat toch veel verder dan dit"), and twelve more for plural and prepositions.
// Written without the AI of the site. Hidden until approved: ready in topics.ts and the numbers in APPROVED (bank.ts).
import {REST_2} from './bankNl2.ts';
import {hash} from './plan.ts';
import {mixed, type Exercise} from './check.ts';
import type {TopicCode} from './topics.ts';

// nr | topic | level | sentence: {answer}, or {} for word order | choices with ; or the word to change, or the words in the right order | which explanation | other right orders
const ROWS = `401|personal|A1|{ik} kom uit Brazilië.|ik;hij
402|personal|A1|{zij} komt uit Spanje.|zij;ik
403|personal|A1|{wij} hebben twee kinderen.|wij;hij
404|personal|A1|Mijn broer woont in Utrecht. {Hij} werkt daar ook.|Hij;Zij
405|personal|A1|Mijn zus is ziek. {Zij} blijft thuis.|Hij;Zij
406|personal|A1|Dit is Anna. {Zij} is mijn collega.|Zij;Hij
407|personal|A1|Peter en ik zijn klaar. {Wij} gaan naar huis.|Wij;Hij
408|personal|A1|Goedemiddag mevrouw, hoe heet {u}?|u;ik
409|personal|A1|Waar woon {je}?|je;hij
410|personal|A2|Mijn buren zijn aardig. {Ze} helpen ons vaak.|Ze;Hij
411|personal|A2|Kinderen, hebben {jullie} honger?|jullie;hij
412|personal|A2|Waar is mijn jas? {Hij} hangt in de kast.|Hij;Het
413|ask|A1|Een vraag: {}?|werk;je;vandaag
414|ask|A1|Een vraag: {}?|kom;je;uit Brazilië
415|ask|A1|Een vraag: {}?|is;de winkel;open
416|ask|A1|Een vraag: {}?|heeft;je broer;kinderen
417|ask|A1|Een vraag: {}?|spreken;je ouders;Nederlands
418|ask|A1|Wanneer {}?|begint;de les;morgen||begint morgen de les
419|ask|A1|Waar {}?|werkt;je vrouw;nu||werkt nu je vrouw
420|ask|A1|Hoe laat {}?|gaat;de trein;naar Utrecht
421|ask|A1|Waarom {}?|ben;je;zo moe
422|ask|A2|Wat {}?|drinkt;je moeder;graag
423|ask|A2|Een vraag: {}?|kan;ik;hier;betalen
424|ask|A2|Een vraag: {}?|heb;je;de huur;al;betaald||heb je al de huur betaald
425|going|A1|Ik {ga} morgen werken.|gaan
426|going|A1|We {gaan} vanavond koken.|gaan
427|going|A1|Mijn zus {gaat} volgende week verhuizen.|gaan
428|going|A1|Mijn ouders {gaan} een huis kopen.|gaan
429|going|A1|Morgen {}.|ga;ik;zwemmen
430|going|A1|Vanavond {}.|gaat;mijn man;koken
431|going|A2|Het {gaat} straks regenen.|gaan
432|going|A2|{Ga} je morgen sporten?|gaan
433|going|A2|{Gaan} jullie in de zomer kamperen?|gaan
434|going|A2|Volgend jaar {}.|gaan;we;trouwen
435|going|A2|Ik {}.|ga;straks;een film;kijken||ga een film kijken straks
436|going|A2|Mijn dochter {}.|gaat;morgen;haar kamer;opruimen||gaat haar kamer morgen opruimen;gaat haar kamer opruimen morgen
437|gladly|A1|Ik drink {graag} koffie.|graag;leuk
438|gladly|A1|Mijn zus leest {graag}.|graag;leuk
439|gladly|A1|We eten {graag} vis.|graag;leuk
440|gladly|A1|Wil je koffie? Ja, {graag}.|graag;liever||
441|gladly|A1|Mijn kinderen gaan {graag} naar opa.|graag;leuk
442|gladly|A1|Ik zwem {niet graag} in zee.|niet graag;niet leuk
443|gladly|A2|Ik drink {liever} thee dan koffie.|graag;liever
444|gladly|A2|Mijn man eet {liever} thuis dan in een restaurant.|graag;liever
445|gladly|A2|Ik ga {liever} met de trein dan met de auto.|graag;liever
446|gladly|A2|Mijn vader woont {liever} in een dorp dan in de stad.|graag;liever
447|gladly|A2|Van alle sporten kijk ik het {liefst} naar voetbal.|liever;liefst
448|gladly|A2|In de zomer zit ik het {liefst} buiten.|liever;liefst
449|clock|A1|Het is 8.30 uur. Dat is {half negen}.|half acht;half negen
450|clock|A1|Het is 14.30 uur. Dat is {half drie}.|half twee;half drie
451|clock|A1|Het is 15.15 uur. Dat is {kwart over drie}.|kwart voor drie;kwart over drie|1
452|clock|A1|Het is 10.45 uur. Dat is {kwart voor elf}.|kwart voor tien;kwart voor elf|1
453|clock|A1|Vandaag is het maandag. Morgen is het {dinsdag}.|dinsdag;zondag|2
454|clock|A1|Het is juni. Volgende maand is het {juli}.|juli;mei|2
455|clock|A1|{op} maandag heb ik les.|op;in|3
456|clock|A1|Ik werk {van} maandag tot vrijdag.|van;op|3
457|clock|A2|Het is 9.20 uur. Dat is {tien voor half tien}.|tien voor half tien;tien over half tien
458|clock|A2|Het is 16.35 uur. Dat is {vijf over half vijf}.|vijf over half vier;vijf over half vijf
459|clock|A2|Mijn zoon is geboren {op} 3 mei.|op;in|3
460|clock|A2|{in} 2024 zijn we verhuisd.|in;op|3
461|diminutive|A2|Wil je een {kopje} thee?|kop
462|diminutive|A2|We hebben een klein {huisje} gehuurd.|huis
463|diminutive|A2|Er staat een {boompje} in de tuin.|boom
464|diminutive|A2|Ik heb een {cadeautje} voor je.|cadeau
465|diminutive|A2|Het {hondje} van de buren blaft.|hond
466|diminutive|A2|Mag ik een {stukje} taart?|stuk
467|diminutive|A2|Mijn dochter tekent een {sterretje}.|ster
468|diminutive|A2|We drinken iets op een {terrasje}.|terras
469|diminutive|A2|Onze zoon heeft een {broertje} gekregen.|broer
470|diminutive|A2|Zullen we een {filmpje} kijken?|film
471|diminutive|A2|In het dorp is een gezellig {winkeltje}.|winkel
472|diminutive|A2|Er ligt een {balletje} onder de bank.|bal
473|placeorder|A2|Ik {}.|ga;morgen;met de trein;naar Utrecht||ga morgen naar Utrecht met de trein;ga met de trein morgen naar Utrecht;ga met de trein naar Utrecht morgen
474|placeorder|A2|We {}.|fietsen;elke dag;samen;naar school||fietsen samen elke dag naar school;fietsen samen naar school elke dag
475|placeorder|A2|Mijn zus {}.|werkt;op maandag;altijd;thuis||werkt altijd op maandag thuis;werkt altijd thuis op maandag
476|placeorder|A2|Mijn man {}.|brengt;'s ochtends;de kinderen;naar school||brengt de kinderen 's ochtends naar school;brengt de kinderen naar school 's ochtends
477|placeorder|A2|We {}.|gaan;in juli;met de auto;naar Spanje||gaan in juli naar Spanje met de auto;gaan met de auto in juli naar Spanje;gaan met de auto naar Spanje in juli;gaan naar Spanje met de auto in juli;gaan naar Spanje in juli met de auto
478|placeorder|A2|De kinderen {}.|spelen;vanmiddag;buiten;in de tuin||spelen vanmiddag in de tuin buiten;spelen buiten in de tuin vanmiddag
479|placeorder|A2|Mijn ouders {}.|komen;zondag;met de bus;naar ons||komen zondag naar ons met de bus
480|placeorder|A2|Mijn vriendin {}.|zit;elke avond;alleen;op de bank||zit alleen elke avond op de bank;zit elke avond op de bank alleen;zit alleen op de bank elke avond
481|placeorder|B1|Ik {}.|loop;na het eten;snel;naar huis||loop snel na het eten naar huis;loop snel naar huis na het eten
482|placeorder|B1|Ik {}.|eet;om twaalf uur;met mijn collega's;in de kantine||eet om twaalf uur in de kantine met mijn collega's;eet met mijn collega's om twaalf uur in de kantine;eet met mijn collega's in de kantine om twaalf uur;eet in de kantine met mijn collega's om twaalf uur
483|placeorder|B1|Mijn collega {}.|gaat;iedere ochtend;op de fiets;naar zijn werk||gaat iedere ochtend naar zijn werk op de fiets;gaat op de fiets iedere ochtend naar zijn werk;gaat op de fiets naar zijn werk iedere ochtend
484|placeorder|B1|Mijn broer {}.|vliegt;volgende week;met zijn vriendin;naar Lissabon||vliegt volgende week naar Lissabon met zijn vriendin;vliegt met zijn vriendin volgende week naar Lissabon;vliegt met zijn vriendin naar Lissabon volgende week;vliegt naar Lissabon met zijn vriendin volgende week
485|modalpast|A2|Ik {kon} gisteren niet komen.|kunnen
486|modalpast|A2|Mijn zus {kon} gisteren haar sleutels niet vinden.|kunnen
487|modalpast|A2|Ik {moest} gisteren tot acht uur werken.|moeten
488|modalpast|A2|Vorige week {moest} mijn man naar het ziekenhuis.|moeten
489|modalpast|A2|We {moesten} gisteren lang op de bus wachten.|moeten
490|modalpast|A2|Mijn zoon {wilde} gisteren geen soep eten.|willen||wou
491|modalpast|A2|Ik {wilde} je gisteren bellen.|willen||wou
492|modalpast|A2|De kinderen {wilden} gisteren niet naar bed.|willen
493|modalpast|B1|Mijn ouders {konden} vroeger goed dansen.|kunnen
494|modalpast|B1|Vroeger {mocht} ik niet alleen naar de stad.|mogen
495|modalpast|B1|We {mochten} gisteren eerder naar huis.|mogen
496|modalpast|B1|Vanmorgen {konden} we geen plek vinden.|kunnen
497|timeconj|B1|Bel me {zodra} je thuis bent.|zodra;totdat;hoewel
498|timeconj|B1|Wacht hier {totdat} ik terug ben.|totdat;sinds;hoewel
499|timeconj|B1|{sinds} ik hier woon, slaap ik beter.|sinds;totdat;zodat
500|timeconj|B1|{toen} ik tien was, verhuisden we.|toen;als|1
501|timeconj|B1|Mijn telefoon viel {toen} ik de trap op liep.|toen;als|1
502|timeconj|B1|{als} het morgen regent, blijven we thuis.|als;toen|1
503|timeconj|B1|We gaan fietsen, {tenzij} het regent.|tenzij;mits;zodat
504|timeconj|B1|Je krijgt je geld terug, {mits} je de bon hebt.|mits;tenzij;zodat
505|timeconj|B1|{nadat} ik de deur had opengedaan, kwam de hond naar binnen.|nadat;totdat
506|timeconj|B1|Doe het licht uit {voordat} je weggaat.|voordat;nadat;hoewel
507|timeconj|B1|Ik kon niet slapen, {doordat} de buren feest hadden.|doordat;zodat;tenzij
508|timeconj|B1|{zolang} je koorts hebt, moet je thuisblijven.|zolang;totdat;hoewel
509|verbprep|B1|Mijn dochter luistert graag {naar} muziek.|naar;op;aan
510|verbprep|B1|We praten {over} de vakantie.|over;naar;aan
511|verbprep|B1|Ik maak me zorgen {over} mijn vader.|over;aan;naar
512|verbprep|B1|Mijn broer is verliefd {op} een collega.|op;aan;met
513|verbprep|B1|Ik ben trots {op} mijn kinderen.|op;van;aan
514|verbprep|B1|We zijn blij {met} ons nieuwe huis.|met;aan;op
515|verbprep|B1|Mijn buurman klaagt altijd {over} het weer.|over;aan;naar
516|verbprep|B1|Mijn collega vroeg {om} hulp.|om;aan;over
517|verbprep|B1|Ik heb geen zin {in} koken.|in;op;aan
518|verbprep|B1|Dat hangt {van} het weer af.|van;aan;op
519|verbprep|B1|We rekenen {op} je hulp.|op;aan;met
520|verbprep|B1|Mijn zus is goed {in} talen.|in;op;aan
521|preppron|B1|Vergeet je de afspraak niet? Nee, ik denk {eraan}.|eraan;aan het
522|preppron|B1|{waar} denk je aan?|waar;wat
523|preppron|B1|{waar} gaat die film over?|waar;wat
524|preppron|B1|Waar wacht je {op}?|op;aan
525|preppron|B1|{daar} heb ik geen zin in.|daar;dat
526|preppron|B1|Dit is een mooi plan. Ik ben {ervoor}.|ervoor;voor het
527|preppron|B1|Het boek is spannend. We praten {erover}.|erover;over het
528|preppron|B1|Ik heb een nieuwe fiets. Ik ben {er blij mee}.|er blij mee;blij met het
529|preppron|B1|Mijn zus is laat. Ik wacht {op haar}.|erop;op haar
530|preppron|B1|Daar staat een stoel. Ga {erop} zitten.|erop;op het
531|preppron|B1|De soep is klaar. Er zit geen vlees {in}.|in;op
532|preppron|B1|Ik heb het formulier. Wat moet ik {ermee} doen?|ermee;met het
533|relprep|B1|De vrouw met {wie} ik werk, is aardig.|wie;die;dat
534|relprep|B1|Dit is de vriend op {wie} ik wacht.|wie;die;dat
535|relprep|B1|De man aan {wie} ik het boek gaf, is mijn oom.|wie;die;dat
536|relprep|B1|Ken je iemand {met wie} ik kan praten?|met wie;met die
537|relprep|B1|De collega {van wie} ik dit leende, is ziek.|van wie;van die
538|relprep|B1|De buren {voor wie} we koken, komen om zes uur.|voor wie;voor die
539|relprep|B1|Het mes {waarmee} ik snijd, is bot.|waarmee;met dat;met wat
540|relprep|B1|De stoel {waarop} je zit, is oud.|waarop;op die;op wat
541|relprep|B1|Het huis {waarin} we wonen, is klein.|waarin;in dat;in wat
542|relprep|B1|De film {waarover} iedereen praat, draait nu.|waarover;over die;over wat
543|relprep|B1|De trein {waarmee} ik reis, is altijd vol.|waarmee;met die;met wat
544|relprep|B1|Het bedrijf {waarvoor} ik werk, groeit snel.|waarvoor;voor dat;voor wat
545|progressive|B1|Mijn man is {aan het} koken.|aan het;om te
546|progressive|B1|Ik ben de hele dag {aan het} schoonmaken.|aan het;te;om te
547|progressive|B1|Ik ben mijn sleutels {aan het} zoeken.|aan het;te;om te
548|progressive|B1|Mijn zoon is zijn huiswerk {aan het} maken.|aan het;te;om te
549|progressive|B1|De kinderen zitten {te} tekenen.|te;aan het
550|progressive|B1|Mijn vader ligt {te} slapen.|te;aan het
551|progressive|B1|We staan al een uur {te} wachten.|te;aan het
552|progressive|B1|Mijn collega staat {te} bellen.|te;aan het
553|progressive|B1|Ik {}.|ben;een brief;aan het schrijven
554|progressive|B1|De buren {}.|zijn;de muur;aan het verven
555|progressive|B1|Mijn zus {}.|zit;een boek;te lezen
556|progressive|B1|Mijn oma {}.|ligt;op de bank;te slapen||ligt te slapen op de bank
557|letting|B1|Ik laat mijn haar {knippen}.|knippen;geknipt;te knippen
558|letting|B1|We laten de auto {repareren}.|repareren;gerepareerd;te repareren
559|letting|B1|Ik heb mijn jas laten {maken}.|maken;gemaakt;te maken
560|letting|B1|De docent laat ons veel {oefenen}.|oefenen;te oefenen;geoefend
561|letting|B1|Laat me even {nadenken}.|nadenken;na te denken;nagedacht
562|letting|B1|Mijn vader laat zijn ogen {controleren}.|controleren;gecontroleerd;te controleren
563|letting|B1|{laat} me met rust.|laat;laten|1
564|letting|B1|{laten} we naar huis gaan.|laten;laat|1
565|letting|B1|Ik {}.|laat;morgen;mijn fiets;maken||laat mijn fiets morgen maken;laat mijn fiets maken morgen
566|letting|B1|Mijn zus {}.|laat;haar huis;schilderen
567|letting|B1|We {}.|laten;de kinderen;buiten;spelen
568|letting|B1|Mijn ouders {}.|laten;een nieuwe keuken;maken
569|needing|B1|Je {hoeft} morgen niet te werken.|hoeft;moet
570|needing|B1|We {hoeven} geen kaartje te kopen.|hoeven;moeten
571|needing|B1|Ik {hoef} vandaag niet te koken.|hoef;moet
572|needing|B1|Mijn zoon {hoeft} geen medicijnen te nemen.|hoeft;moet
573|needing|B1|Ik {moet} vandaag werken, want mijn collega is ziek.|moet;hoef|1
574|needing|B1|Morgen ben ik vrij. Ik hoef niet {te werken}.|te werken;werken;gewerkt
575|needing|B1|Je hoeft niet {te betalen}, het is gratis.|te betalen;betalen;betaald
576|needing|B1|Je hoeft alleen je naam {in te vullen}.|in te vullen;invullen;te invullen
577|needing|B1|Ik hoef morgen niet vroeg {op te staan}.|op te staan;opstaan;te opstaan
578|needing|B1|Je {}.|hoeft;niet;op me;te wachten||hoeft niet te wachten op me
579|needing|B1|We {}.|hoeven;geen boodschappen;te doen
580|needing|B1|Je {}.|hoeft;je schoenen;niet;uit te doen||hoeft niet je schoenen uit te doen
581|indirect|B1|Ze wil weten {of} ik meega.|of;dat;als||
582|indirect|B1|De dokter vroeg {of} ik pijn had.|of;dat;als||
583|indirect|B1|Mijn broer denkt {dat} hij later komt.|dat;of;als||
584|indirect|B1|Ik hoop {dat} je snel beter bent.|dat;of;als||
585|indirect|B1|Ik weet niet {wie} er heeft gebeld.|wie;dat
586|indirect|B1|Ik weet niet {}.|waar;hij;woont
587|indirect|B1|Mijn moeder zegt {}.|dat;ze;moe;is
588|indirect|B1|Ze vraagt {}.|of;ik;morgen;kom
589|indirect|B1|Kun je me zeggen {}?|hoe laat;de trein;vertrekt
590|indirect|B1|Weet je {}?|wanneer;de winkel;opengaat
591|indirect|B1|Ik vraag me af {}.|waarom;hij;niet;belt
592|indirect|B1|Hij vroeg {}.|of;we;honger;hadden
593|doubleinf|B1|Ik heb vannacht niet {kunnen} slapen.|kunnen;gekund;konden
594|doubleinf|B1|We hebben de auto {laten} repareren.|laten;gelaten;lieten
595|doubleinf|B1|Mijn zus heeft niet {willen} komen.|willen;gewild;wilde
596|doubleinf|B1|Mijn vader heeft lang {moeten} wachten.|moeten;gemoeten;moest
597|doubleinf|B1|Ik heb de buren {horen} praten.|horen;gehoord;hoorde
598|doubleinf|B1|Heb je de kinderen {zien} spelen?|zien;gezien;zag
599|doubleinf|B1|We zijn {blijven} eten.|blijven;gebleven;bleven
600|doubleinf|B1|Mijn man is boodschappen {gaan} doen.|gaan;gegaan;ging
601|doubleinf|B1|Ik heb niet kunnen {komen}.|komen;gekomen
602|doubleinf|B1|Ik {}.|heb;mijn haar;laten;knippen
603|doubleinf|B1|We {}.|hebben;lang;moeten;wachten
604|doubleinf|B1|Mijn zoon {}.|heeft;het;niet;kunnen;vinden
605|indefinite|B1|Er is {niemand} thuis. Het huis is leeg.|iemand;niemand;iets
606|indefinite|B1|Hoor je dat? Er is {iemand} aan de deur.|iemand;niemand
607|indefinite|B1|{iedereen} is er, dus we kunnen beginnen.|iedereen;niemand
608|indefinite|B1|Ik zie {niets}, want het is donker.|iets;niets
609|indefinite|B1|Heb je al {iets} gegeten?|iets;nergens||
610|indefinite|B1|Ik kan mijn bril {nergens} vinden, dus ik koop een nieuwe.|ergens;nergens;overal
611|indefinite|B1|Mijn sleutels moeten hier {ergens} liggen.|ergens;nergens;overal
612|indefinite|B1|{alle} kinderen krijgen een ijsje.|alle;alles|1
613|indefinite|B1|Ik heb {alles} gedaan. Ik ben klaar.|alle;alles|1
614|indefinite|B1|{elk} kind krijgt een boek.|elk;elke|1
615|indefinite|B1|{elke} dag loop ik een uur.|elk;elke|1
616|indefinite|B1|We hebben {weinig} tijd, dus we moeten opschieten.|weinig;veel|2
617|signal|B1|Ik ben ziek. {Daarom} blijf ik thuis.|Daarom;Toch;Anders
618|signal|B1|Het regent hard. {Toch} gaan we wandelen.|Toch;Daarom;Daardoor
619|signal|B1|Het huis is te klein. {Bovendien} is het duur.|Bovendien;Bijvoorbeeld;Daardoor
620|signal|B1|{eerst} doe je de deur dicht, daarna doe je hem op slot.|eerst;bovendien
621|signal|B1|We gaan eerst eten. {Daarna} kijken we een film.|Daarna;Daarom;Daardoor
622|signal|B1|Ik ken veel landen, {bijvoorbeeld} Spanje en Italië.|bijvoorbeeld;bovendien;daardoor
623|signal|B1|De trein reed niet. {Daardoor} kwam ik te laat.|Daardoor;Toch
624|signal|B1|Mijn zus is groot. Ik ben {juist} klein.|juist;ook
625|signal|B1|Neem een jas mee. {Anders} krijg je het koud.|Anders;Daarom
626|signal|B1|Ik kan niet komen. Ik moet {namelijk} werken.|namelijk;daarom
627|signal|B1|We hebben hard gewerkt. {Uiteindelijk} was alles op tijd klaar.|Uiteindelijk;Bijvoorbeeld;Daarentegen
628|signal|B1|Ten eerste is het te ver. {Ten tweede} is het te duur.|Ten eerste;Ten tweede
629|wordform|B1|Dat kan niet. Het is {onmogelijk}.|onmogelijk;mogelijkheid;mogelijk
630|wordform|B1|Mijn {gezondheid} is belangrijk.|gezondheid;gezond;gezonde
631|wordform|B1|De {opleiding} duurt twee jaar.|opleiding;opleiden;opgeleid
632|wordform|B1|De {verhuizing} kost veel geld.|verhuizing;verhuizen;verhuisd
633|wordform|B1|Bedankt voor uw {vriendelijkheid}.|vriendelijkheid;vriendelijk;vriendelijke
634|wordform|B1|Mijn broer is {bakker}.|bakker;bakken;bakkerij
635|wordform|B1|Mijn dochter wil {schrijver} worden.|schrijver;schrijven;schriftelijk
636|wordform|B1|Hij is zijn baan kwijt. Hij is {werkloos}.|werkloos;werkelijk;werkzaam
637|wordform|B1|Er zit geen zout in. De soep is {smakeloos}.|smakeloos;smakelijk;smaakvol
638|wordform|B1|Het is hier {gevaarlijk}.|gevaarlijk;gevaar;gevaren
639|wordform|B1|Het weer is {zonnig}.|zonnig;zon;zonnen
640|wordform|B1|Dit water is niet {drinkbaar}.|drinkbaar;drinker;dronken
641|passiveperf|B1|De brief {is} gisteren verstuurd.|is;heeft
642|passiveperf|B1|Mijn fiets {is} gestolen.|is;heeft
643|passiveperf|B1|De uitslag {is} nog niet bekendgemaakt.|is;heeft
644|passiveperf|B1|De ramen {zijn} vorige week schoongemaakt.|zijn;hebben
645|passiveperf|B1|Alle kaartjes {zijn} al verkocht.|zijn;hebben
646|passiveperf|B1|Mijn auto {is} vorige week gerepareerd.|is;wordt
647|passiveperf|B1|De afspraak {is} gisteren afgezegd.|is;wordt
648|passiveperf|B1|Het huis is in 1950 {gebouwd}.|gebouwd;bouwen
649|passiveperf|B1|Deze foto is {door} mijn zus gemaakt.|door;bij
650|passiveperf|B1|Het boek is {door} veel mensen gelezen.|door;van
651|passiveperf|B2|De toegangsweg {was} al afgesloten toen de hulpdiensten aankwamen.|was;had;heeft
652|passiveperf|B2|De nieuwe computers {waren} nog niet geleverd toen het project begon.|waren;hadden;hebben
653|reduced|B2|Hij tekende het contract {zonder} het te lezen, en daar kreeg hij spijt van.|zonder;door;om
654|reduced|B2|{door} de kosten over drie jaar te spreiden, blijft de verbouwing betaalbaar.|door;om;na||
655|reduced|B2|{om} files te vermijden, werken veel mensen op vrijdag thuis.|om;zonder;na
656|reduced|B2|{in plaats van} over de werkdruk te klagen, kun je beter een oplossing voorstellen.|in plaats van;door;om
657|reduced|B2|{na} jaren in het buitenland te hebben gewerkt, keerde ze terug naar Nederland.|na;om;door
658|reduced|B2|Ze nam de trein {in plaats van} met de auto te gaan.|in plaats van;door;zonder
659|reduced|B2|{door} gevoelige gegevens te delen, overtrad de medewerker de regels.|door;na;in plaats van||
660|reduced|B2|{zonder} iemand te raadplegen, nam ze het besluit. Niemand wist ervan.|zonder;door;na||
661|reduced|B2|Hij liep weg {}.|zonder;iets;te zeggen
662|reduced|B2|Ze bespaart veel {}.|door;haar eigen energie;op te wekken||
663|reduced|B2|Hij deed het zelf {}.|in plaats van;een vakman;in te schakelen||
664|reduced|B2|Ik ging slapen {}.|na;mijn tanden;te hebben gepoetst||na mijn tanden gepoetst te hebben
665|participial|B2|De {gestolen} schilderijen zijn na tien jaar teruggevonden.|gestolen;stelende;stelen
666|participial|B2|De {afgewezen} kandidaat diende een klacht in tegen de commissie.|afgewezen;afwijzende;afwijzen||
667|participial|B2|Al {betaalde} facturen hoeft u niet opnieuw in te sturen.|betaalde;betalende;betalen
668|participial|B2|De onderhandelingen vonden achter {gesloten} deuren plaats.|gesloten;sluitende;sluiten
669|participial|B2|De door de storm {beschadigde} daken zijn hersteld.|beschadigde;beschadigende;beschadigen
670|participial|B2|De eerder {gemaakte} afspraken staan in het verslag.|gemaakte;makende;maken
671|participial|B2|Het {huilende} kind werd door een agent getroost.|huilende;gehuilde;huilen
672|participial|B2|De {wachtende} reizigers kregen gratis koffie van het vervoersbedrijf.|wachtende;gewachte;wachten||
673|participial|B2|Door de {aanhoudende} droogte mogen boeren minder water gebruiken.|aanhoudende;aangehouden;aanhouden||
674|participial|B2|De {slapende} passagiers merkten niets van de storing.|slapende;geslapen;slapen
675|participial|B2|{hopend} op een snelle oplossing, tekenden ze het voorstel.|hopend;gehoopt;hopen
676|participial|B2|{zwijgend} luisterde hij naar de kritiek van zijn collega's.|zwijgend;gezwegen;zwijgen
677|nominal|B2|Het {verhogen} van de huurprijs vraagt een goede reden.|verhogen;verhoogd;verhoging
678|nominal|B2|Bij het {betreden} van de fabriek moet u een helm dragen.|betreden;betreedt;betreding
679|nominal|B2|Het {aanvragen} van een vergunning duurt soms maanden.|aanvragen;aangevraagd;aanvraag||
680|nominal|B2|Het {invullen} van het formulier kost ongeveer tien minuten.|invullen;ingevuld;invulling
681|nominal|B2|De {verbetering} van de werksfeer kost tijd.|verbetering;verbeteren;verbeterd
682|nominal|B2|De {behandeling} van uw klacht duurt gemiddeld twee weken.|behandeling;behandelen;behandeld
683|nominal|B2|De {vergoeding} van de schade laat op zich wachten.|vergoeding;vergoeden;vergoed||
684|nominal|B2|Na de {sluiting} van de fabriek verloren honderden mensen hun baan.|sluiting;sluiten;gesloten
685|nominal|B2|De {verkoop} van het bedrijf is nog niet rond.|verkoop;verkopen;verkocht|1
686|nominal|B2|Het {gebruik} van telefoons is tijdens de vergadering niet toegestaan.|gebruik;gebruikt;gebruiker|1
687|nominal|B2|De {daling} van de rente kwam voor beleggers onverwacht.|daling;dalen;gedaald|1|
688|nominal|B2|De {aankomst} van de minister is met een uur uitgesteld.|aankomst;aankomen;aangekomen|1
689|particle|B2|Hij ontkent het, maar volgens de krant is het {wel} waar.|wel;niet;nog
690|particle|B2|De salarissen stijgen niet, maar de prijzen {wel}.|wel;niet;even
691|particle|B2|Het was slecht weer, maar de wedstrijd ging {toch} door.|toch;eens;niet
692|particle|B2|Je bent morgen {toch} bij de vergadering? Ik reken op je.|toch;eens;maar
693|particle|B2|Wacht {even}, mijn collega komt er zo aan.|even;al;wel
694|particle|B2|Dit duurt maar {even}: over een minuut ben ik klaar.|even;al;nog
695|particle|B2|Neemt u {maar} rustig de tijd, er is geen haast.|maar;al;niet
696|particle|B2|Stuur de rekening {maar} naar mijn werk, dan betaal ik die.|maar;al;niet
697|particle|B2|Vertel {eens} hoe je dat probleem hebt opgelost.|eens;al;nog
698|particle|B2|Ben je {al} klaar met het verslag? Dat is snel.|al;eens;nog
699|particle|B2|Het bedrijf bestaat pas een jaar, maar het maakt {al} winst.|al;nog;eens
700|particle|B2|Het onderzoek is {nog} niet klaar, de uitslag komt pas in juni.|nog;al;maar
701|passivemodal|B2|Het rapport moet vandaag worden {geschreven}.|geschreven;schrijven;schreef
702|passivemodal|B2|Dit formulier kan online worden {ingevuld}.|ingevuld;invullen;invult
703|passivemodal|B2|De kamer kan per uur worden {gehuurd}.|gehuurd;huren;huurt
704|passivemodal|B2|Er moet een oplossing worden {gevonden}.|gevonden;vinden;vond
705|passivemodal|B2|Deze rekening moet binnen dertig dagen {worden} betaald.|worden;hebben;wordt
706|passivemodal|B2|Vertrouwelijke stukken mogen niet {worden} gedeeld.|worden;hebben;werden
707|passivemodal|B2|De deur {}.|moet;op slot;worden gedaan||moet op slot gedaan worden
708|passivemodal|B2|Het pakket {}.|kan;morgen;worden opgehaald||kan morgen opgehaald worden
709|passivemodal|B2|De fietsen {}.|mogen;hier;niet;worden gezet||mogen hier niet gezet worden;mogen niet hier worden gezet;mogen niet hier gezet worden
710|passivemodal|B2|{men} verwacht dat de rente volgend jaar verder daalt.|men;er;hun|1
711|passivemodal|B2|Zonder pasje kom {je} het gebouw niet in.|je;er;men|1
712|passivemodal|B2|In deze sector kent {men} elkaar al jaren.|men;er;jullie|1
713|reference|B2|We hebben een nieuwe printer gekocht. {Hij} staat op de gang.|Hij;Het;Dit
714|reference|B2|Waar is het contract? {Het} lag gisteren nog op mijn bureau.|Het;Hij;Die
715|reference|B2|Er zijn twee sollicitanten over. {Die} komen morgen op gesprek.|Die;Dat;Dit
716|reference|B2|De vergadering is verplaatst. {Deze} begint nu om tien uur.|Deze;Dit;Dat
717|reference|B2|Het rapport is eindelijk klaar. {Dit} wordt morgen met de directie besproken.|Dit;Deze;Die
718|reference|B2|Het aantal klachten daalt al maanden, en {dat} is goed nieuws.|dat;die;deze
719|reference|B2|We hebben drie uur op een antwoord gewacht. {Dat} was niet nodig.|Dat;Die;Deze
720|reference|B2|Het bedrijf is verhuisd. {Het} heeft nu een kantoor in Breda.|Het;Hij;Deze||
721|reference|B2|De medewerkers kregen {hun} salaris een week te laat.|hun;hen;zij|1
722|reference|B2|De directeur heeft {hun} een hoger salaris beloofd.|hun;zij;hij|1
723|reference|B2|De twee kandidaten waren goed. We hebben {hen} allebei aangenomen.|hun;hen;zij|1
724|reference|B2|De bewoners zijn boos. De gemeente gaat met {hen} in gesprek.|hen;hun;zij|1
725|collocation|B2|We moeten vandaag een besluit {nemen}.|nemen;maken;doen
726|collocation|B2|Ze moesten alles op alles {zetten} om op tijd klaar te zijn.|zetten;doen;maken||
727|collocation|B2|De gemeente heeft strenge eisen {gesteld}.|gesteld;gemaakt;gedaan||
728|collocation|B2|Het bedrijf moet nu maatregelen {nemen}.|nemen;maken;doen||
729|collocation|B2|We kunnen helaas geen uitzondering {maken}.|maken;doen;nemen
730|collocation|B2|Houd {rekening} met de file.|rekening;zorgen;gedachte
731|collocation|B2|Ik ben {van} mening dat het kan.|van;in;op
732|collocation|B2|Ze houdt me {op} de hoogte.|op;in;aan
733|collocation|B2|Geld speelt hier een belangrijke {rol}.|rol;deel;plaats
734|collocation|B2|Ik neem {afscheid} van mijn collega's.|afscheid;vertrek;einde
735|collocation|B2|Het plan gaat niet {door}.|door;af;aan
736|collocation|B2|De nieuwe regels gaan morgen {in}.|in;op;aan
737|irrealis|B2|Als ik het op tijd had geweten, {was} ik naar de vergadering gekomen.|was;ben;had
738|irrealis|B2|Als er geen staking was geweest, {waren} we op tijd aangekomen.|waren;zijn;hadden
739|irrealis|B2|Als u eerder had gebeld, {hadden} we u kunnen helpen.|hadden;hebben;waren
740|irrealis|B2|Als de brandweer niet zo snel was gekomen, {had} niemand het overleefd.|had;heeft;was
741|irrealis|B2|Als hij de regels beter {had} gelezen, was deze fout niet gemaakt.|had;heeft;was
742|irrealis|B2|Als we de trein {hadden} gehaald, waren we nu al op kantoor.|hadden;hebben;waren
743|irrealis|B2|Met een beter salaris zou ze bij het bedrijf {zijn} gebleven.|zijn;hebben;worden
744|irrealis|B2|Stel dat je je baan {zou} verliezen, wat zou je dan doen?|zou;zal;had
745|irrealis|B2|Ik wou dat we meer tijd voor dit project {hadden}.|hadden;hebben;zijn
746|irrealis|B2|{had} ik maar naar je advies geluisterd.|had;heb;was
747|irrealis|B2|{was} ik maar langer bij dat bedrijf gebleven.|was;ben;had
748|irrealis|B2|{mocht} u nog vragen hebben, neem dan contact met ons op.|mocht;mag;kunt
749|midfield|B2|Ik {}.|heb;het;hem;gegeven||heb hem het gegeven
750|midfield|B2|Ik {}.|heb;hem;gisteren;gezien
751|midfield|B2|We {}.|hebben;het;al;besproken
752|midfield|B2|Mijn vader {}.|heeft;me;een cadeau;gestuurd
753|midfield|B2|Ik {}.|heb;je;dat;al;verteld||heb dat je al verteld
754|midfield|B2|Hij {}.|heeft;zich;vandaag;ziek gemeld
755|midfield|B2|Ik {}.|heb;er;nog nooit;over nagedacht
756|midfield|B2|De docent {}.|legt;het;ons;nog een keer;uit||legt ons het nog een keer uit
757|midfield|B2|Ik {}.|geef;mijn zus;morgen;een boek|1|geef morgen mijn zus een boek
758|midfield|B2|Ze {}.|heeft;haar moeder;gisteren;gebeld|1|heeft gisteren haar moeder gebeld
759|midfield|B2|Ik {}.|wil;het boek;morgen;terugbrengen|1|wil morgen het boek terugbrengen
760|midfield|B2|Mijn man {}.|heeft;het eten;gisteren;gekookt|1|heeft gisteren het eten gekookt
761|relwhat|B2|Alles {wat} de minister zegt, staat morgen in de krant.|wat;die;waar
762|relwhat|B2|Er is niets {wat} we nu nog kunnen veranderen.|wat;die;waar
763|relwhat|B2|Iets {wat} je zelf hebt ontdekt, vergeet je niet snel.|wat;die;waar
764|relwhat|B2|Dit is het beste {wat} het bedrijf ooit heeft gemaakt.|wat;die;waar
765|relwhat|B2|De directeur trad plotseling af, {wat} niemand had verwacht.|wat;dat;waar||
766|relwhat|B2|Ze belde meteen terug, {wat} ik erg waardeer.|wat;wie;waar||
767|relwhat|B2|{wat} er in het contract staat, geldt voor iedereen.|wat;dat;wie
768|relwhat|B2|{wie} te laat reageert, krijgt geen plaats.|wie;wat;waar
769|relwhat|B2|De medewerker van {wie} het contract afloopt, zoekt nieuw werk.|wie;wat;die
770|relwhat|B2|De fabriek {waar} mijn vader werkte, is gesloten.|waar;die;wat
771|relwhat|B2|De dag {waarop} het bedrijf failliet ging, vergeet hij nooit.|waarop;wat;die
772|relwhat|B2|Het voorstel {dat} de gemeente heeft gedaan, is afgewezen.|dat;wat;die|1
773|supposition|B2|Hij {schijnt} ziek te zijn. Dat heb ik gehoord.|schijnt;moet;zal
774|supposition|B2|De onderhandelingen {schijnen} vast te zitten.|schijnen;kunnen;zullen||
775|supposition|B2|Het {lijkt} te gaan regenen.|lijkt;moet;zal
776|supposition|B2|De software {blijkt} al maanden onveilig te zijn.|blijkt;zal;kan
777|supposition|B2|Volgens de krant {zou} de minister ontslag nemen.|zou;hoeft;heeft
778|supposition|B2|De winkel is donker. Ze {zullen} wel gesloten zijn.|zullen;hoeven;hebben
779|supposition|B2|Hij is er nog niet. Hij {zal} de afspraak wel vergeten zijn.|zal;wil;heeft
780|supposition|B2|Dat bedrag {moet} een vergissing zijn, want ik heb al betaald.|moet;hoeft;wil
781|supposition|B2|Er {moet} iemand op kantoor zijn, want het licht brandt.|moet;hoeft;wil
782|supposition|B2|Hij {kan} het niet hebben geweten: hij was er niet bij.|kan;hoeft;heeft
783|supposition|B2|Het {kan} zijn dat de levering een dag later komt.|kan;wil;hoeft
784|supposition|B2|{misschien} wordt de vergadering verplaatst, maar dat is nog niet zeker.|misschien;beslist;uiteraard
785|dtspelling|B2|Wat is er precies met de gegevens {gebeurd}?|gebeurd;gebeurt;gebeurde
786|dtspelling|B2|Dat {gebeurt} bij ons op kantoor bijna elke dag.|gebeurd;gebeurt;gebeurdt
787|dtspelling|B2|Het rapport {wordt} morgen gepubliceerd.|word;wordt;wort
788|dtspelling|B2|{word} je vaak gebeld door verkopers?|word;wordt;wort
789|dtspelling|B2|De afdeling {beantwoordt} alle klachten binnen een week.|beantwoord;beantwoordt;beantwoort||
790|dtspelling|B2|{vind} je de nieuwe werktijden beter?|vind;vindt;vint
791|dtspelling|B2|Ik {antwoord} morgen op uw mail.|antwoord;antwoordt;antwoort
792|dtspelling|B2|De gemeente {antwoordt} meestal binnen een week.|antwoord;antwoordt;antwoort
793|dtspelling|B2|{houdt} je leidinggevende rekening met je wensen?|houd;houdt;hout
794|dtspelling|B2|Het bedrijf {verhuist} volgende maand naar Utrecht.|verhuist;verhuisd;verhuisdt
795|dtspelling|B2|De school is vorig jaar {verhuisd}.|verhuist;verhuisd;verhuisde
796|dtspelling|B2|We {wachtten} gisteren drie uur op de uitslag.|wachten;wachtten;wachtte|1
797|linking|C1|De kosten stegen. {Desalniettemin} ging het project door.|Desalniettemin;Dientengevolge;Derhalve
798|linking|C1|Mijn broer is altijd op tijd. Ik {daarentegen} kom vaak te laat.|daarentegen;derhalve;aldus
799|linking|C1|De subsidie is gestopt. {Dientengevolge} moet het museum sluiten.|Desalniettemin;Dientengevolge;Daarentegen
800|linking|C1|U mag de zaal gebruiken, {met dien verstande dat} u zelf schoonmaakt.|met dien verstande dat;ten gevolge van;naar aanleiding van
801|linking|C1|{ondanks} de kritiek blijft de minister bij het plan.|ondanks;dankzij;vanwege
802|linking|C1|{dankzij} een gift kon de school worden verbouwd.|ondanks;dankzij;ongeacht
803|linking|C1|{naarmate} de dag vorderde, werd het warmer.|naarmate;tenzij;mits
804|linking|C1|De regel geldt voor iedereen, {ongeacht} leeftijd.|ongeacht;wegens;dankzij
805|linking|C1|{gezien} de drukte raden we u aan te reserveren.|gezien;ondanks;namens
806|linking|C1|{aangezien} niemand reageerde, gaat de vergadering niet door.|aangezien;hoewel;tenzij
807|linking|C1|De zaal is te klein. {Derhalve} zoeken we een andere locatie.|Derhalve;Niettemin;Daarentegen
808|linking|C1|{enerzijds} wil ze blijven, anderzijds wil ze naar het buitenland.|enerzijds;bovendien;hoewel
809|focus|C1|{wat} mij het meest verbaast, is de onverschilligheid van het bestuur.|wat;dat;die
810|focus|C1|{wat} deze aanpak onderscheidt, is de nadruk op samenwerking.|wat;die;waar
811|focus|C1|Het is juist die onzekerheid {die} veel ondernemers parten speelt.|die;wat;dat
812|focus|C1|Het was de burgemeester {die} uiteindelijk de knoop doorhakte.|die;wat;dat
813|focus|C1|Het zijn vooral de vaste lasten {die} gezinnen in de problemen brengen.|die;wat;dat
814|focus|C1|Het is met name in de winter {dat} het tekort aan opvangplekken voelbaar wordt.|dat;die;wat
815|focus|C1|Niet de maatregel zelf, {maar} de uitvoering ervan stuit op verzet.|maar;want;dus|2
816|focus|C1|Pas toen de cijfers uitlekten, {}.|gaf;de directie;haar fout;toe|1
817|focus|C1|Zelden {}.|heeft;een voorstel;zoveel weerstand;opgeroepen|1
818|focus|C1|Nooit eerder {}.|was;de belangstelling;zo groot|1
819|focus|C1|Juist om die reden {}.|dient;het beleid;te worden herzien|1|dient het beleid herzien te worden
820|focus|C1|Van die toezegging {}.|is;tot nu toe;weinig;terechtgekomen|1|is weinig terechtgekomen tot nu toe
821|modalperf|C1|De schade had voorkomen {kunnen} worden.|kunnen;gekund;konden
822|modalperf|C1|Zonder jouw tussenkomst had het veel erger {kunnen} aflopen.|kunnen;gekund;konden
823|modalperf|C1|De aannemer had ons eerder {moeten} inlichten.|moeten;gemoeten;moest
824|modalperf|C1|Achteraf gezien hadden we het risico beter {moeten} inschatten.|moeten;gemoeten;moesten
825|modalperf|C1|Dat misverstand had nooit {mogen} ontstaan.|mogen;gemogen;mocht
826|modalperf|C1|Ze {}.|had;ons;tijdig;moeten waarschuwen||had tijdig ons moeten waarschuwen
827|modalperf|C1|De fout {}.|had;eerder;kunnen;worden ontdekt||had eerder ontdekt kunnen worden
828|modalperf|C1|Ik {}.|zou;het;heel anders;hebben aangepakt|1|zou het heel anders aangepakt hebben
829|modalperf|C1|Volgens de advocaat zou de getuige {hebben} gelogen.|hebben;zijn;worden|1
830|modalperf|C1|Zonder subsidie zou het theater failliet {zijn} gegaan.|zijn;hebben;worden|1
831|modalperf|C1|De brief moet inmiddels {zijn} bezorgd.|zijn;hebben;geweest|1
832|modalperf|C1|De inbreker moet via het dak {zijn} ontsnapt.|zijn;hebben;worden|1
833|pairs|C1|{zowel} de oppositie als de coalitie steunt het voorstel.|zowel;noch;ofwel
834|pairs|C1|Zowel de huurder {als} de verhuurder heeft rechten en plichten.|als;of;noch
835|pairs|C1|Niet alleen de kosten, {maar ook} de risico's nemen toe.|maar ook;en ook;noch
836|pairs|C1|Ze heeft het plan niet alleen bedacht, {maar ook} uitgevoerd.|maar ook;als ook;noch
837|pairs|C1|Het rapport biedt {noch} een analyse noch een oplossing.|noch;zowel;ofwel
838|pairs|C1|Noch de directeur {noch} de commissarissen waren op de hoogte.|noch;als;ofwel
839|pairs|C1|U betaalt {ofwel} vooraf, ofwel in termijnen.|ofwel;zowel;noch
840|pairs|C1|{hoe} langer we wachten, hoe hoger de kosten oplopen.|hoe;zo;als
841|pairs|C1|Hoe strenger de regels worden, {des te} groter wordt de weerstand.|des te;zo;als
842|pairs|C1|Enerzijds is het voorstel ambitieus, {anderzijds} is het nauwelijks betaalbaar.|anderzijds;ofwel;noch
843|pairs|C1|De tweede editie is {even} omvangrijk als de eerste.|even;meer;zeer
844|pairs|C1|Ze hield zich bezig met plannen, onderhandelen en {rapporteren}.|rapporteren;te rapporteren;gerapporteerd|1
845|agreement|C1|De politie {heeft} nog geen verdachten aangehouden.|heeft;hebben
846|agreement|C1|Het publiek {reageerde} enthousiast op de uitvoering.|reageerde;reageerden
847|agreement|C1|Het personeel {eist} een hogere vergoeding voor overuren.|eist;eisen
848|agreement|C1|Elk van de voorgestelde maatregelen {heeft} nadelen.|heeft;hebben
849|agreement|C1|Niemand van de aanwezigen {durfde} bezwaar te maken.|durfde;durfden
850|agreement|C1|Wie van de kandidaten {komt} volgens jou het meest in aanmerking?|komt;komen
851|agreement|C1|De voorzitter {heeft} samen met de penningmeester ontslag genomen.|heeft;hebben
852|agreement|C1|De media {besteden} nauwelijks aandacht aan de kwestie.|besteden;besteedt
853|agreement|C1|De financiën {zijn} sinds vorig jaar weer op orde.|zijn;is
854|agreement|C1|De Verenigde Staten {hebben} het verdrag niet ondertekend.|hebben;heeft
855|agreement|C1|Dat {waren} destijds de voornaamste bezwaren.|waren;was|1
856|agreement|C1|Vijftienhonderd euro {is} een aanzienlijk bedrag voor een reparatie.|is;zijn|2
857|register|C1|De formele brief begint met: {Geachte} mevrouw Jansen.|Geachte;Hoi;Dag
858|register|C1|De formele brief eindigt met: {Met vriendelijke groet}, Anna Smit.|Met vriendelijke groet;Doei;Groetjes
859|register|C1|Meneer De Vries, waarmee kan ik {u} van dienst zijn?|u;je;jou
860|register|C1|In een formele brief: {hierbij} ontvangt u de gevraagde documenten.|hierbij;hierdoor;hiervoor
861|register|C1|In een formele brief: wij {betreuren} de gang van zaken.|betreuren;balen van;zitten met
862|register|C1|In een formele brief: ik {verzoek} u het formulier te ondertekenen.|verzoek;roep;zeg
863|register|C1|In een formele brief: de regeling geldt {tevens} voor zelfstandigen.|tevens;ook nog eens;net zo goed
864|register|C1|In een formele brief: {indien} u vragen hebt, kunt u contact opnemen.|indien;mocht;voor als
865|register|C1|In een formele brief: {wegens} omstandigheden is het kantoor gesloten.|wegens;omdat er;want
866|register|C1|In een formele brief: u kunt {uitsluitend} digitaal bezwaar maken.|uitsluitend;alleen maar;gewoon
867|register|C1|In een formele brief: uw aanvraag is {reeds} in behandeling genomen.|reeds;al lang en breed;allang
868|register|C1|In een formele brief: u {dient} zich te kunnen legitimeren.|dient;hoeft;moet
869|plural|A1|Ik heb drie {broers}.|broer
870|plural|A1|In de tuin staan twee {bomen}.|boom
871|plural|A1|We eten vandaag {eieren}.|ei
872|plural|A1|Mijn {ouders} wonen ver weg.|ouder
873|plural|A1|De {winkels} zijn zondag dicht.|winkel
874|plural|A1|Ik koop zes {appels}.|appel
875|plural|A1|Vanavond rijden er geen {bussen}.|bus
876|plural|A1|Mijn dochter heeft nieuwe {schoenen}.|schoen
877|plural|A1|Op het station staan twee {treinen}.|trein
878|plural|A2|De {ramen} zijn vies.|raam
879|plural|A2|De {muren} zijn wit.|muur
880|plural|A2|We hebben drie {weken} vakantie.|week
881|preposition|A1|De kat slaapt {onder} de tafel.|onder;om;uit
882|preposition|A1|We eten {om} zes uur.|om;aan;op
883|preposition|A1|Mijn jas hangt {in} de kast.|in;om;uit
884|preposition|A1|{op} zaterdag werk ik niet.|op;in;aan
885|preposition|A1|Ik kom {uit} Brazilië.|uit;aan;bij
886|preposition|A1|De bank is {naast} het station.|naast;om;uit
887|preposition|A1|We zitten {aan} tafel.|aan;in;uit
888|preposition|A1|Mijn dochter gaat {naar} school.|naar;bij;aan
889|preposition|A1|Suiker is ongezond. Ik drink koffie {zonder} suiker.|zonder;met;van
890|preposition|A1|Het cadeau is {voor} mijn moeder.|voor;op;in
891|preposition|A2|De trein rijdt {tussen} Utrecht en Den Haag.|tussen;aan;bij
892|preposition|A2|Ik woon al tien jaar {bij} mijn ouders.|bij;naar;uit`;
export type Rest = {nr: number; topic: TopicCode; level: string; mode: 'choice' | 'type' | 'order'; text: string; key: string; parts: string[]; why: number; also: string[]};
const NOUN = ['plural', 'diminutive'];
export const REST: Rest[] = [ROWS, REST_2].join('\n').split('\n').map(r => { const [nr, topic, level, text, help, why, also] = r.split('|'), parts = help.split(';');
  return {nr: Number(nr), topic: ('nl-' + topic) as TopicCode, level, text, mode: text.includes('{}') ? 'order' : parts.length > 1 ? 'choice' : 'type', key: NOUN.includes(topic) ? parts[0] : '', parts, why: Number(why || 0), also: also ? also.split(';') : []}; });

const MEANING = 'Let op wat het woord betekent: {0}.', SAY = 'Zo zeg je het: {0}', PERSON_THING = 'Bij een persoon: een voorzetsel met wie. Bij een ding: waar met het voorzetsel.';
const WHY: Partial<Record<TopicCode, string[]>> = {
  'nl-personal': ['Over wie gaat het? Ik, je of u, hij, zij, het, wij, jullie of zij. Kijk ook naar het werkwoord.'],
  'nl-ask': ['In een vraag staat het werkwoord voor de persoon: {0}.'],
  'nl-going': ['Iets wat je gaat doen: de goede vorm van gaan, en het andere werkwoord achteraan.'],
  'nl-gladly': ['“Graag” als je iets fijn vindt om te doen, “liever … dan” bij twee dingen, “het liefst” bij alles.'],
  'nl-clock': ['“Half drie” is een half uur voor drie. Tel dus naar het volgende uur.', '“Kwart over” is na het uur, “kwart voor” is ervoor.', 'De dagen en maanden hebben een vaste volgorde.', '“Op” bij een dag of datum, “in” bij een maand of jaar, “van … tot” bij een begin en een einde.'],
  'nl-placeorder': ['Meestal eerst wanneer, dan hoe of met wie, dan waar: {0}.'],
  'nl-timeconj': [MEANING, '“Toen” voor één keer of een periode in het verleden, “als” voor nu, later of elke keer.'],
  'nl-verbprep': [SAY], 'nl-preposition': [SAY], 'nl-collocation': [SAY],
  'nl-preppron': ['Bij dingen: er, daar of waar met het voorzetsel. Bij personen: het voorzetsel met hem, haar of hen.'],
  'nl-relprep': [PERSON_THING],
  'nl-progressive': ['Je bent er nu mee bezig: zijn met “aan het”, of zitten, staan en liggen met “te”.'],
  'nl-letting': ['Na laten staat het hele werkwoord, zonder “te”.', '“Laten we” als je iets samen wilt doen, “laat me” als je iets voor jezelf vraagt.'],
  'nl-needing': ['Is iets niet nodig? Dan: hoeven met “niet”, “geen” of “alleen”, en “te”.', 'Is iets nodig? Dan: moeten, zonder “te”.'],
  'nl-indirect': ['Een zin in een andere zin begint met “dat”, “of” of een vraagwoord. Het werkwoord staat achteraan.'],
  'nl-doubleinf': ['Twee werkwoorden samen in de voltooide tijd: allebei het hele werkwoord, zonder ge-.'],
  'nl-indefinite': ['Personen: iemand, niemand, iedereen. Dingen: iets, niets, alles. Plaatsen: ergens, nergens, overal.', '“Elk” bij een het-woord, “elke” bij een de-woord. “Alle” staat voor een meervoud, “alles” staat alleen.', MEANING],
  'nl-signal': [MEANING], 'nl-linking': [MEANING],
  'nl-wordform': ['Kijk naar het begin en het einde: on- is niet, -loos is zonder, -baar is het kan, -er is een persoon, -ing en -heid maken een naamwoord.'],
  'nl-passiveperf': ['Iets is al gedaan: zijn met een voltooid deelwoord. Wie het deed, zeg je met “door”.'],
  'nl-reduced': ['Door: zo lukt het. Zonder: dat gebeurt niet. Om: het doel. Na: eerst dat. In plaats van: niet dit, maar het andere.'],
  'nl-participial': ['Is het al gedaan? Dan het voltooid deelwoord: de gestolen fiets. Is het bezig? Dan het hele werkwoord met -d of -de: een huilend kind.'],
  'nl-nominal': ['Een werkwoord als naamwoord: “het” met het hele werkwoord, of een woord op -ing met “de”.', SAY],
  'nl-particle': ['Wel: het is niet “niet”. Toch: ondanks dat, of “dat is zo, hè?”. Even: kort. Maar en eens maken het vriendelijk. Al: eerder dan je denkt. Nog: het gaat door.'],
  'nl-passivemodal': ['Na kunnen, moeten of mogen: “worden” met een voltooid deelwoord.', '“Men” en “je” betekenen hier: iedereen, de mensen.'],
  'nl-reference': ['Een de-woord: hij, die of deze. Een het-woord: het, dat of dit. Een hele zin: dat.', '“Hun” bij bezit en als je iets aan mensen geeft. “Hen” na een voorzetsel en bij bijvoorbeeld uitnodigen of zien.', 'Van wie is het? Mijn, je, zijn, haar, ons of onze, jullie, hun.'],
  'nl-irrealis': ['Het is niet echt zo of niet echt gebeurd: had, was of zou. “Mocht u” betekent: als u misschien.'],
  'nl-midfield': ['Korte woorden zoals het, hem, me en zich staan direct na het werkwoord.', 'Iets wat je al kent, staat meestal voor de tijd. Na de tijd kan ook.'],
  'nl-relwhat': ['“Wat” na alles, iets, niets, het mooiste of een hele zin. “Wie” voor een persoon, “waar” voor een plaats, “waarop” voor een dag.', '“Die” bij een de-woord of meervoud, “dat” bij een het-woord.'],
  'nl-supposition': ['Schijnen, lijken en blijken krijgen “te”. Zou: dat zeggen anderen. Zal wel: dat denk ik. Moet: het kan niet anders. Kan: het is mogelijk.'],
  'nl-dtspelling': ['Nu: ik zonder -t, hij en zij met -t. Staat “je” of “jij” achter het werkwoord, dan geen -t. Voltooid: -d of -t zoals in de verleden tijd.', 'Verleden tijd: de stam met -te of -de, meervoud met -n erbij.'],
  'nl-focus': ['Zo geef je nadruk: “Wat …, is …” of “Het is … die …” of “… dat …”.', 'Staat er iets anders vooraan, dan komt eerst het werkwoord en dan de persoon.', '“Niet dit, maar dat”: na “maar” zeg je wat het wel is.'],
  'nl-modalperf': ['Het had anders kunnen gaan: “had” vooraan, en kunnen, moeten of mogen als heel werkwoord.', 'Achteraan staat hebben of zijn met het voltooid deelwoord.'],
  'nl-pairs': ['Deze woorden horen bij elkaar: zowel … als, niet alleen … maar ook, noch … noch, ofwel … ofwel, enerzijds … anderzijds, hoe … hoe of des te, even … als.', 'Bij een opsomming krijgt elk woord dezelfde vorm.'],
  'nl-agreement': ['Politie, publiek, personeel, niemand, elk en “wie van” zijn enkelvoud. Media, financiën en Verenigde Staten zijn meervoud.', 'Bij “dit” en “dat” met zijn telt wat erna komt.', 'Een tijd of een bedrag is één geheel: enkelvoud.'],
  'nl-register': ['Aan iemand die je niet kent, schrijf je formeel: u, geachte, hierbij, tevens (ook), indien (als), reeds (al), wegens (door), uitsluitend (alleen).'],
};
/** What the linking words say, for the explanation. */
const SAYS: Record<string, string> = {zodra: 'zodra = meteen als', totdat: 'totdat = tot dat moment', sinds: 'sinds = vanaf dat moment', tenzij: 'tenzij = behalve als', mits: 'mits = alleen als', nadat: 'nadat = eerst dit, dan het andere', voordat: 'voordat = eerder', doordat: 'doordat = oorzaak', zolang: 'zolang = de hele tijd dat', weinig: 'weinig = niet veel',
  daarom: 'daarom = reden', toch: 'toch = anders dan je verwacht', bovendien: 'bovendien = er komt nog iets bij', eerst: 'eerst = het begin', daarna: 'daarna = later', bijvoorbeeld: 'bijvoorbeeld = een voorbeeld', daardoor: 'daardoor = gevolg', juist: 'juist = tegenstelling', anders: 'anders = als je het niet doet', namelijk: 'namelijk = reden', uiteindelijk: 'uiteindelijk = aan het einde', 'ten tweede': 'ten tweede = het volgende punt',
  desalniettemin: 'desalniettemin = toch', daarentegen: 'daarentegen = tegenstelling', dientengevolge: 'dientengevolge = daardoor', 'met dien verstande dat': 'met dien verstande dat = maar met deze voorwaarde', ondanks: 'ondanks = het houdt niet tegen', dankzij: 'dankzij = door iets goeds', naarmate: 'naarmate = terwijl het steeds meer wordt', ongeacht: 'ongeacht = het maakt niet uit', gezien: 'gezien = omdat we dit zien', aangezien: 'aangezien = omdat', derhalve: 'derhalve = daarom', enerzijds: 'enerzijds = aan de ene kant'};
const PAST: Record<string, [string, string, string, string]> = {kunnen: ['kon', 'konden', 'kan', 'kunt'], moeten: ['moest', 'moesten', 'moet', 'moet'], willen: ['wilde', 'wilden', 'wil', 'wilt'], mogen: ['mocht', 'mochten', 'mag', 'mag']};
/** The right answer never stands first all the time; the same sentence always has the same order. */
export const shuffled = (nr: number, options: string[]) => { const l = [...options].sort(), n = hash('vast-' + nr) % l.length; return [...l.slice(n), ...l.slice(0, n)]; };
/** What a learner writes who knows the ending but not the spelling (huisen, katen, sneler): a mistake against the rule, never a slip of the finger. */
export const plainForms = (word: string, endings: string[], target: string) => endings.map(x => word + x).filter(x => x !== target);
export function restExercise(b: Rest): Exercise {
  const order = b.mode === 'order', target = order ? b.parts.join(' ') : b.text.replace(/^.*\{([^}]+)\}.*$/, '$1'), sentence = b.text.replace(/\{[^}]*\}/, '___'), whole = b.text.replace(/\{[^}]*\}/, target), [first] = b.parts;
  const out = (x: Partial<Exercise> & Pick<Exercise, 'form' | 'instruction' | 'notes'>): Exercise => ({vocab_id: null, term: b.key || (order ? first : target), topic: b.topic, variant: 'vast-' + b.nr, sentence, cue: '', hints: [], options: [], forms: [], extra: {}, ...x, answers: [target, ...b.also].map(a => [a])});
  const k = WHY[b.topic]?.[b.why] || SAY, notes = [{k, a: [k === MEANING ? SAYS[target.toLowerCase()] || '' : k === SAY || b.topic === 'nl-placeorder' ? whole.replace(/\.$/, '') : b.parts.slice(0, 2).join(' ')]}];
  if (order) return out({form: 'order', instruction: 'Maak de zin af. Gebruik alleen deze woorden.', cue: mixed(first, b.parts.slice(1, -1), b.parts.at(-1)!).join(' / '), notes});
  if (b.mode === 'choice') return out({form: 'choice', instruction: b.topic === 'nl-register' ? 'Kies het formele woord.' : 'Kies het goede woord.', options: shuffled(b.nr, b.parts), notes});
  if (b.topic === 'nl-plural') return out({form: 'inflect', instruction: 'Vul de goede vorm van het woord in.', cue: first, hints: ['meervoud'], forms: [first, target, ...plainForms(first, ['en', 's', 'eren'], target)], notes: [{k: 'Het meervoud van {0} is {1}.', a: [first, target]}]});
  if (b.topic === 'nl-diminutive') return out({form: 'inflect', instruction: 'Maak het woord klein.', cue: first, forms: [first, target, ...plainForms(first, ['je', 'tje', 'pje', 'etje'], target)], notes: [{k: 'Het verkleinwoord van {0} is {1}. Het is altijd een het-woord.', a: [first, target]}]});
  const verb = {form: 'conjugate' as const, instruction: 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', cue: first};
  if (b.topic === 'nl-modalpast') return out({...verb, hints: ['verleden tijd'], forms: [...new Set([...PAST[first], first])], notes: [{k: 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', a: [first, PAST[first][0], PAST[first][1]]}]});
  return out({...verb, hints: ['tegenwoordige tijd'], forms: ['ga', 'gaat', 'gaan', 'ging', 'gingen'], notes});
}
