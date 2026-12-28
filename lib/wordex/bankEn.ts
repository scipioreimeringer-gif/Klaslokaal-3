// v199: fixed sentences for English (the owner, 28 December 2026: the daily exercises for the other languages too). Grammar that
// belongs to English (the en learning line), not translated from Dutch. How a row works: fixed.ts. Written without the AI of the site.
// A learner only gets approved numbers. Never change a number: it is stored as "vast-<nr>". Grammar from 7001, vocabulary from 8001.
import {allFormsEn, build, sameEn, type EnTense} from './enverb.ts';
import {parseRows, parseWords, type FixedLang} from './fixed.ts';
import {EN_ON} from './topics.ts';

const RULES: FixedLang['rules'] = {
  'en-be': {tense: 'pres', why: 'I am, he, she en it is, we, you en they are. Ook everybody en news krijgen is.'},
  'en-present': {tense: 'pres', near: ['past'], why: 'Bij he, she, it en één persoon of ding komt er -s of -es achter het werkwoord. Have wordt has.'},
  'en-dont': {tense: 'pres', near: ['past'], why: 'Bij he, she, it en één persoon of ding: doesn’t. Bij de andere: don’t. Daarna komt het hele werkwoord, zonder -s.'},
  'en-ask': {tense: 'pres', near: ['past'], why: 'Do of does komt voor de persoon, daarna het hele werkwoord: does she work? Vraag je met who naar de persoon zelf, dan is er geen do of does.'},
  'en-article': {why: 'A voor een medeklinkerklank, an voor een klinkerklank: a university, an hour. The als duidelijk is welke. Een – betekent: geen lidwoord, zoals bij by bus, breakfast en tennis.'},
  'en-plural': {why: 'Meestal komt er -s of -es achter. City wordt cities, knife wordt knives. Onregelmatig zijn children, people, women, teeth en feet.'},
  'en-possessive': {why: 'His hoort bij een man, her bij een vrouw, their bij meer personen. Mine, yours en ours staan alleen, zonder woord erachter. Van één broer: my brother’s.'},
  'en-demonstrative': {why: 'Dichtbij: this bij één, these bij meer. Verder weg of voorbij: that bij één, those bij meer.'},
  'en-thereis': {why: 'There is bij één ding of iets wat je niet kunt tellen, there are bij meer. In het verleden: there was en there were.'},
  'en-can': {why: 'Na can en could komt het hele werkwoord, zonder to en zonder -s. In een vraag staat can voor de persoon. In het verleden: could.'},
  'en-continuous': {tense: 'prescont', why: 'Het is nu bezig: am, is of are met een vorm op -ing. Make wordt making, run wordt running.'},
  'en-question': {why: 'Who: een persoon. What: een ding. Where: een plaats. When: een tijd. Why: een reden. Whose: van wie. How many bij wat je kunt tellen, how often: hoe vaak.'},
  'en-frequency': {why: 'Always, never en often staan voor het gewone werkwoord, maar na am, is en are. Bij twee werkwoorden staan ze ertussen: I have never been.'},
  'en-placetime': {why: 'Tijd: at bij een uur, on bij een dag of datum, in bij een maand, jaar of dagdeel, maar at night. Plaats: in is binnen, on is op of aan, at is bij een punt.'},
  'en-objectpron': {why: 'Na een werkwoord of voorzetsel: me, you, him, her, it, us, them. Doet iemand iets bij zichzelf: myself, himself, herself, ourselves.'},
  'en-howmuch': {why: 'Many en few bij wat je kunt tellen, much en little bij wat je niet kunt tellen. Some in een gewone zin, any met not of in een vraag. No staat zonder not.'},
  'en-past': {tense: 'past', why: 'Het is gebeurd en klaar. Regelmatig: -ed. Onregelmatige vormen leer je uit je hoofd, zoals went, bought en took.'},
  'en-didnt': {tense: 'past', why: 'Did en didn’t laten al zien dat het verleden tijd is. Daarna komt het hele werkwoord: did you go, I didn’t go. Bij be: was en were, zonder did.'},
  'en-simplecont': {why: 'Altijd, vaak of een feit: present simple. Nu bezig of tijdelijk: present continuous. Want, know, understand en taste staan hier niet in de -ing-vorm.'},
  'en-pastcont': {tense: 'pastcont', near: ['past'], why: 'Was of were met -ing: het was al bezig. Wat er kort tussendoor gebeurt, staat in de past simple: I was cooking when you called.'},
  'en-perfect': {tense: 'perf', near: ['past'], why: 'Have of has met het voltooid deelwoord: het is gebeurd zonder dat je zegt wanneer, of het duurt nog steeds.'},
  'en-forsince': {why: 'For: hoelang het duurt. Since: vanaf welk moment. Ago: hoelang geleden, met de past simple. Yet staat achteraan bij not. Already: het is al gebeurd.'},
  'en-future': {tense: 'goingto', near: ['will', 'goingto', 'prescont'], why: 'Een plan of iets wat je ziet aankomen: going to. Een belofte, een aanbod of wat je denkt: will. Een vaste afspraak: present continuous. Na when en until staat geen will.'},
  'en-comparison': {why: 'Korte woorden: -er en -est. Lange woorden: more en most. Good wordt better en best, bad wordt worse en worst. Gelijk: as … as.'},
  'en-obligation': {why: 'Should: een advies. Have to: het is nodig. Don’t have to: het hoeft niet. Mustn’t: het mag niet. Na must en should staat geen to.'},
  'en-geruinf': {tense: 'ing', hint: false, why: 'Na enjoy, finish en mind en na een voorzetsel: -ing. Na want, decide, hope en agree: to met het hele werkwoord. Na let: geen to.'},
  'en-relative': {why: 'Who: een persoon. Which: een ding. That: allebei. Whose: van wie. Where: een plaats waar iets gebeurt. What betekent: datgene wat.'},
  'en-firstcond': {tense: 'will', hint: false, why: 'Na if, unless en as soon as staat de present simple, ook als het over later gaat. In het andere deel staat will.'},
  'en-phrasal': {why: 'Het kleine woord hoort vast bij het werkwoord en verandert de betekenis. It en them staan ertussen: turn it up. Hele zin: {0}'},
  'en-connector': {why: 'Because: de reden, met een zin erachter. Because of en during: met een naamwoord erachter. So: het gevolg. Although en even though: toch gebeurt het. Until: tot dat moment.'},
  'en-adverb': {why: 'Hoe iets is: careful, ook na look en smell. Hoe iemand iets doet: carefully. Good wordt well, hard blijft hard. Hardly betekent bijna niet.'},
  'en-perfectpast': {why: 'Een moment dat voorbij is, zoals in 2018 of last week: past simple. Tot nu toe, sinds, of een gevolg nu: present perfect.'},
  'en-perfectcont': {tense: 'perfcont', near: ['perf'], why: 'Have of has been met -ing: het begon eerder en is nog bezig of net opgehouden. Tel je hoe vaak, of is het een woord als know, dan gebruik je de present perfect.'},
  'en-pastperfect': {tense: 'pastperf', near: ['past'], why: 'Had met het voltooid deelwoord: het was al gebeurd vóór iets anders in het verleden.'},
  'en-secondcond': {tense: 'would', hint: false, why: 'Het is niet echt zo, of niet waarschijnlijk: na if de past simple, in het andere deel would.'},
  'en-passive': {tense: 'pastpass', near: ['pastpass'], why: 'Een vorm van be met het voltooid deelwoord. Be laat de tijd zien: is made, was made, will be made. Door wie: by.'},
  'en-reported': {why: 'Je vertelt wat iemand zei. Meestal gaat de tijd een stap terug: will wordt would. Een vraag krijgt de gewone volgorde: he asked where I lived. Tell krijgt een persoon, say niet.'},
  'en-deduction': {why: 'Must: het is bijna zeker zo. Can’t: het is onmogelijk. Might, may en could: misschien.'},
  'en-usedto': {why: 'Used to met het hele werkwoord: vroeger was het zo. Be used to en get used to met -ing: eraan gewend zijn of raken.'},
  'en-tags': {why: 'Is de zin bevestigend, dan is het vraagje ontkennend, en andersom. Je herhaalt het hulpwerkwoord; zonder hulpwerkwoord gebruik je do, does of did.'},
  'en-indirect': {why: 'Na could you tell me, I wonder en I don’t know krijgt de vraag de gewone volgorde, zonder do, does of did: where she lives.'},
  'en-verbprep': {why: 'Dit voorzetsel hoort er vast bij: {0}'},
  'en-indefinite': {why: 'Some- in een gewone zin, any- met not of without, no- zonder not. Everybody en each krijgen een werkwoord met -s. Neither: geen van twee.'},
  'en-thirdcond': {tense: 'wouldperf', hint: false, why: 'Het is in het verleden anders gegaan: na if had met een deelwoord, in het andere deel would have met een deelwoord. Gaat het gevolg over nu, dan would met het hele werkwoord.'},
  'en-futureperf': {tense: 'futperf', near: ['will'], why: 'Will be met -ing: op dat moment is het bezig. Will have met een deelwoord: op dat moment is het klaar.'},
  'en-passiveadv': {why: 'It is said that he is … of he is said to be …. Gebeurde het eerder, dan to have met een deelwoord. Na like en about: being of having been.'},
  'en-pastmodal': {why: 'Should have: het was beter geweest. Must have: het is vast zo gegaan. Can’t have: het is onmogelijk zo gegaan. Might have: misschien. Needn’t have: het was niet nodig.'},
  'en-wish': {tense: 'pastperf', hint: false, why: 'Een wens over nu: past simple. Een wens over vroeger: had met een deelwoord. Iemand anders moet iets veranderen: would.'},
  'en-causative': {why: 'Iemand anders doet het voor je: have of get, dan het ding, dan het deelwoord: I had my hair cut. Een persoon laten doen: have somebody do, get somebody to do.'},
  'en-reporting': {why: 'Elk werkwoord heeft zijn eigen vervolg. Deny, admit en suggest: -ing. Refuse en promise: to. Advise, warn en urge: iemand to. Apologise for, accuse of en congratulate on: -ing.'},
  'en-participle': {why: 'De persoon doet het zelf: -ing. Het wordt met iets of iemand gedaan: het deelwoord, zoals built of seen. Eerder gebeurd: having met een deelwoord.'},
  'en-linking': {why: 'Despite en due to: met een naamwoord of -ing erachter. Whereas: een tegenstelling in één zin. However en nevertheless: toch, aan het begin van een nieuwe zin. Moreover: bovendien.'},
  'en-wordform': {why: 'Een deel ervoor of erachter maakt een nieuw woord: kindness, impossible, reliability. Kijk of de zin een naamwoord, een werkwoord of een bijvoeglijk naamwoord vraagt.'},
  'en-inversion': {why: 'Staat never, hardly, only after of under no circumstances vooraan, dan krijgt de zin de volgorde van een vraag: never have I seen.'},
  'en-cleft': {why: 'Zo leg je nadruk: what I need is …, it was my sister who …, it was only then that …, of do voor het werkwoord: I do like it.'},
  'en-subjunctive': {why: 'Na insist, demand, suggest, recommend en it is essential that staat in formeel Engels het hele werkwoord, ook bij he en she: that he stay, that it be returned.'},
  'en-condadv': {why: 'Zonder if komt had of should vooraan: had I known. Provided that en so long as: op voorwaarde dat. Unless: tenzij. In case: voor het geval dat.'},
  'en-collocation': {why: 'Deze woorden horen in het Engels vast bij elkaar: {0}'},
  'en-perfinf': {why: 'Gebeurde het eerder: to have of having met een deelwoord. Werd het met iemand gedaan: to have been of having been met een deelwoord.'},
  'en-nounprep': {why: 'Dit voorzetsel hoort vast bij het naamwoord: {0}'},
};
const ROWS = `# be
7001|A1|I {am} from Brazil.|v:be;I|Ik kom uit Brazilië.
7002|A1|My parents {are} at home.|are;is;am|Mijn ouders zijn thuis.
7003|A1|This soup {is} very hot.|is;are;am|Deze soep is erg heet.
7004|A1|We {are} late for the lesson.|v:be;we|We zijn te laat voor de les.
7005|A1|My sister {is} a nurse.|v:be;she|Mijn zus is verpleegkundige.
7006|A1|I {am not} hungry, thank you.|v:be;I;not|Ik heb geen honger, dank je.
7007|A1|The shops {aren't} open today.|v:be;they;not|De winkels zijn vandaag niet open.
7008|A1|{are} you ready to go?|are;is;do|Ben je klaar om te gaan?
7009|A2|Everybody {is} very friendly here.|is;are;am|Iedereen is hier heel vriendelijk.
7010|A2|My glasses {are} on the kitchen table.|are;is;am|Mijn bril ligt op de keukentafel.
7011|A2|The news {is} not very good today.|is;are;am|Het nieuws is vandaag niet zo goed.
7012|A2|My brother and I {are} very different.|are;am;is|Mijn broer en ik zijn heel verschillend.
# present
7013|A1|My sister {works} in a hospital.|v:work;she|Mijn zus werkt in een ziekenhuis.
7014|A1|My parents {live} near the station.|live;lives;living|Mijn ouders wonen vlak bij het station.
7015|A1|My son {goes} to school by bike.|v:go;he|Mijn zoon gaat op de fiets naar school.
7016|A1|The lesson {starts} at nine o'clock.|v:start;it|De les begint om negen uur.
7017|A1|I {speak} English with my colleagues.|speak;speaks;speaking|Ik spreek Engels met mijn collega's.
7018|A1|My husband {has} two brothers.|v:have;he|Mijn man heeft twee broers.
7019|A1|My mother {watches} the news every evening.|v:watch;she|Mijn moeder kijkt elke avond naar het nieuws.
7020|A1|We {eat} at six o'clock.|eat;eats;eating|We eten om zes uur.
7021|A2|My neighbour {studies} medicine.|v:study;he|Mijn buurman studeert geneeskunde.
7022|A2|My daughter {does} her homework in the kitchen.|v:do;she|Mijn dochter maakt haar huiswerk in de keuken.
7023|A2|This train {stops} at every station.|v:stop;it|Deze trein stopt op elk station.
7024|A2|Everyone in my family {plays} an instrument.|plays;play;playing|Iedereen in mijn familie bespeelt een instrument.
# dont
7025|A1|I {don't like} coffee.|v:like;I;not|Ik hou niet van koffie.
7026|A1|My brother {doesn't eat} meat.|v:eat;he;not|Mijn broer eet geen vlees.
7027|A1|We {don't have} a car.|v:have;we;not|We hebben geen auto.
7028|A1|She {doesn't} live here any more.|doesn't;don't;isn't|Ze woont hier niet meer.
7029|A1|The bus {doesn't stop} here.|v:stop;it;not|De bus stopt hier niet.
7030|A1|My children {don't} like fish.|don't;doesn't;aren't|Mijn kinderen houden niet van vis.
7031|A1|I'm sorry, I {don't understand} the question.|v:understand;I;not|Sorry, ik begrijp de vraag niet.
7032|A1|It {doesn't} rain much in summer.|doesn't;don't;isn't|Het regent niet veel in de zomer.
7033|A2|My phone {doesn't work}. Can I use yours?|v:work;it;not|Mijn telefoon doet het niet. Mag ik die van jou gebruiken?
7034|A2|He {doesn't have} time to cook during the week.|doesn't have;doesn't has;don't have|Hij heeft door de week geen tijd om te koken.
7035|A2|My parents {don't know} about the party yet. It's a surprise.|v:know;they;not|Mijn ouders weten nog niets van het feest. Het is een verrassing.
7036|A2|This jacket is nice, but it {doesn't fit} me.|v:fit;it;not|Deze jas is mooi, maar hij past me niet.
# ask
7037|A1|Where {do you live}?|v:live;you;?|Waar woon je?
7038|A1|{do you speak} English?|v:speak;you;?|Spreek je Engels?
7039|A1|{does} your sister have children?|does;do;is|Heeft je zus kinderen?
7040|A1|What time {does the shop close}?|v:close;the shop;?|Hoe laat gaat de winkel dicht?
7041|A1|{do} your parents live in Brazil?|do;does;are|Wonen je ouders in Brazilië?
7042|A1|What {do you want} to drink?|v:want;you;?|Wat wil je drinken?
7043|A1|{does this bus go} to the airport?|v:go;this bus;?|Gaat deze bus naar het vliegveld?
7044|A1|How much {does it cost}?|v:cost;it;?|Hoeveel kost het?
7045|A2|How often {does your brother call} you?|v:call;your brother;?|Hoe vaak belt je broer je?
7046|A2|What {does} this word mean?|does;is;do|Wat betekent dit woord?
7047|A2|Why {do they get up} so early?|v:get up;they;?|Waarom staan ze zo vroeg op?
7048|A2|Who {lives} in that big house?|lives;does live;live|Wie woont er in dat grote huis?
# article
7049|A1|I have {an} apple in my bag.|an;a;–|Ik heb een appel in mijn tas.
7050|A1|My father is {a} teacher.|a;an;–|Mijn vader is leraar.
7051|A1|Can you close {the} door, please?|the;a;–|Kun je de deur dichtdoen, alsjeblieft?
7052|A1|I go to work by {–} bus.|–;the;a|Ik ga met de bus naar mijn werk.
7053|A1|We have a dog and a cat. {the} dog is very old.|the;a;an|We hebben een hond en een kat. De hond is heel oud.
7054|A1|She works in {an} office.|an;a;–|Ze werkt op een kantoor.
7055|A1|We usually have {–} breakfast at seven.|–;a;the|We ontbijten meestal om zeven uur.
7056|A1|{the} sun is very strong today.|the;a;–|De zon is vandaag erg fel.
7057|A2|I'll be back in {an} hour.|an;a;–|Ik ben over een uur terug.
7058|A2|My cousin studies at {a} university in London.|a;an;–|Mijn nicht studeert aan een universiteit in Londen.
7059|A2|She plays {–} tennis twice a week.|–;the;a|Ze tennist twee keer per week.
7060|A2|This is {the} best pizza in town.|the;a;–|Dit is de beste pizza van de stad.
# plural
7061|A1|I have two {brothers}.|w:brother|Ik heb twee broers.
7062|A1|They have three {children}.|w:child|Ze hebben drie kinderen.
7063|A1|We need four {boxes}.|w:box|We hebben vier dozen nodig.
7064|A1|Many {people} work from home on Fridays.|w:person|Veel mensen werken op vrijdag thuis.|~persons
7065|A1|Two {women} are waiting outside.|w:woman|Er staan twee vrouwen buiten te wachten.
7066|A1|Brush your {teeth} before you go to bed.|w:tooth|Poets je tanden voordat je naar bed gaat.
7067|A1|My {feet} are cold.|w:foot|Mijn voeten zijn koud.
7068|A2|I love big {cities}.|w:city|Ik ben dol op grote steden.
7069|A2|Can you wash the {knives} and the forks?|w:knife|Kun je de messen en de vorken afwassen?
7070|A2|We need some {potatoes} for the soup.|w:potato|We hebben wat aardappelen nodig voor de soep.
7071|A2|In autumn the {leaves} fall from the trees.|w:leaf|In de herfst vallen de bladeren van de bomen.
7072|A2|The {keys} are on the table.|w:key|De sleutels liggen op tafel.
# possessive
7073|A1|This is my husband. {his} name is Paulo.|his;her;he|Dit is mijn man. Hij heet Paulo.
7074|A1|My sister is here with {her} children.|her;his;she|Mijn zus is hier met haar kinderen.
7075|A1|We love {our} new house.|our;us;we|We zijn dol op ons nieuwe huis.
7076|A1|What is {your} phone number?|your;you;yours|Wat is je telefoonnummer?
7077|A1|My neighbours are selling {their} car.|their;them;they|Mijn buren verkopen hun auto.
7078|A1|The dog is eating {its} food.|its;it;it's|De hond eet zijn eten op.
7079|A1|That is my {brother's} bike.|brother's;brother;brothers|Dat is de fiets van mijn broer.
7080|A1|Is this coat {yours}?|yours;your;you|Is deze jas van jou?
7081|A2|This is not my bag. {mine} is black.|mine;my;me|Dit is niet mijn tas. Die van mij is zwart.
7082|A2|Her English is better than {ours}.|ours;our;us|Haar Engels is beter dan dat van ons.
7083|A2|I only have one brother. I often stay at my {brother's} house.|brother's;brothers;brother|Ik heb maar één broer. Ik logeer vaak bij hem thuis.
7084|A2|She is an old friend of {mine}.|mine;me;my|Ze is een oude vriendin van me.
# demonstrative
7085|A1|{these} shoes here are too small for me.|these;this;those|Deze schoenen hier zijn te klein voor mij.
7086|A1|Come here and look at {this} photo in my hand.|this;these;those|Kom eens kijken naar deze foto in mijn hand.
7087|A1|Who is {that} man over there?|that;those;these|Wie is die man daar?
7088|A1|Can you see {those} birds over there?|those;these;that|Zie je die vogels daar?
7089|A1|Mum, {this} is my friend Anna.|this;these;those|Mam, dit is mijn vriendin Anna.
7090|A1|How much are {these} apples here?|these;this;that|Hoeveel kosten deze appels hier?
7091|A1|{that} house on the other side of the river is very old.|that;those;these|Dat huis aan de overkant van de rivier is heel oud.
7092|A1|I'm very busy {this} week.|this;these;those|Ik heb het deze week erg druk.
7093|A2|Do you remember our first holiday? {those} were happy days.|those;that;this|Weet je nog, onze eerste vakantie? Dat waren gelukkige tijden.
7094|A2|{these} jeans are new. I'm wearing them for the first time.|these;this;that|Deze spijkerbroek is nieuw. Ik draag hem voor het eerst.
7095|A2|Can you bring me {those} glasses from the other table?|those;that;this|Kun je me die glazen van de andere tafel brengen?
7096|A2|Hello, {this} is Maria speaking. Is Tom there?|this;these;those|Hallo, met Maria. Is Tom er?
# thereis
7097|A1|{there is} a supermarket near my house.|there is;there are;it is|Er is een supermarkt bij mij in de buurt.
7098|A1|{there are} three bedrooms in our house.|there are;there is;they are|Er zijn drie slaapkamers in ons huis.
7099|A1|{is there} a toilet here?|is there;are there;is it|Is er hier een toilet?
7100|A1|{are there} any shops in your street?|are there;is there;are they|Zijn er winkels in jouw straat?
7101|A1|There {isn't} any milk in the fridge.|isn't;aren't;doesn't|Er is geen melk in de koelkast.
7102|A1|There {aren't} any chairs in this room.|aren't;isn't;don't|Er zijn geen stoelen in deze kamer.
7103|A1|There {are} a lot of people on the beach.|are;is;have|Er zijn veel mensen op het strand.
7104|A1|How many students {are there} in your class?|are there;is there;are they|Hoeveel leerlingen zitten er in jouw klas?
7105|A2|There {was} a problem with the train this morning, but it's fine now.|was;were;had|Er was vanmorgen een probleem met de trein, maar nu is het goed.
7106|A2|There {were} only two people at the meeting yesterday.|were;was;are|Er waren gisteren maar twee mensen op de vergadering.
7107|A2|{there is} someone at the door.|there is;there are;it has|Er staat iemand voor de deur.
7108|A2|Is there {any} bread left?|any;many;a|Is er nog brood?
# can
7109|A1|My daughter is only three, but she {can swim}.|can swim;can swims;can to swim|Mijn dochter is pas drie, maar ze kan zwemmen.
7110|A1|I'm sorry, I {can't} come tonight. I have to work.|can't;don't can;can|Sorry, ik kan vanavond niet komen. Ik moet werken.
7111|A1|{can you help} me, please?|o:can/you/help|Kun je me helpen, alsjeblieft?
7112|A1|It's very dark. I {can't} see anything.|can't;can;am not|Het is erg donker. Ik kan niets zien.
7113|A1|{can} I open the window?|can;am;does|Mag ik het raam opendoen?
7114|A1|What languages {can your sister speak}?|o:can/your sister/speak|Welke talen kan je zus spreken?
7115|A1|My grandmother can't {use} a computer.|use;uses;to use|Mijn oma kan niet met een computer omgaan.
7116|A1|{can your parents hear} us?|o:can/your parents/hear|Kunnen je ouders ons horen?
7117|A2|I {couldn't} sleep last night, so I'm very tired now.|couldn't;can't;didn't can|Ik kon vannacht niet slapen, dus nu ben ik erg moe.
7118|A2|When I was five, I {could} already read.|could;can;can to|Toen ik vijf was, kon ik al lezen.
7119|A2|You {can't} park here. Look at the sign.|can't;don't can;can|Je mag hier niet parkeren. Kijk maar naar het bord.
7120|A2|{could} you say that again, please?|could;are;do|Zou je dat nog eens kunnen zeggen, alsjeblieft?
# continuous
7121|A1|I can't talk now. I {am driving}.|v:drive;I|Ik kan nu niet praten. Ik zit achter het stuur.
7122|A1|Be quiet, please. The baby {is sleeping}.|v:sleep;it|Stil, alsjeblieft. De baby slaapt.
7123|A1|Look! It {is snowing}.|v:snow;it|Kijk! Het sneeuwt.
7124|A1|We {are waiting} for the bus.|v:wait;we|We staan op de bus te wachten.
7125|A1|My sister {is making} dinner at the moment.|v:make;she|Mijn zus is nu aan het koken.
7126|A1|What {are you doing}?|v:do;you;?|Wat ben je aan het doen?
7127|A1|The children {are playing} in the garden right now.|v:play;they|De kinderen spelen nu in de tuin.
7128|A1|Listen! Somebody {is singing}.|v:sing;he|Luister! Er zingt iemand.
7129|A2|You can turn off the TV. I {am not watching} it.|v:watch;I;not|Je mag de tv uitzetten. Ik kijk niet.
7130|A2|Why {are you running}? We have plenty of time.|v:run;you;?|Waarom ren je? We hebben tijd genoeg.
7131|A2|Sorry, she can't come to the phone. She {is having} a shower.|v:have;she|Sorry, ze kan niet aan de telefoon komen. Ze staat onder de douche.
7132|A2|They {are staying} with friends this week.|v:stay;they|Ze logeren deze week bij vrienden.
# question
7133|A1|{where} do you work? – In a restaurant.|where;when;who|Waar werk je? – In een restaurant.
7134|A1|{who} is that man? – He's my uncle.|who;what;where|Wie is die man? – Dat is mijn oom.
7135|A1|{when} is your birthday? – In May.|when;where;what|Wanneer ben je jarig? – In mei.
7136|A1|{what} is your name?|what;how;who|Hoe heet je?
7137|A1|{how} are you? – Fine, thanks.|how;what;who|Hoe gaat het? – Goed, dank je.
7138|A1|{why} are you tired? – Because I slept badly.|why;how;when|Waarom ben je moe? – Omdat ik slecht heb geslapen.
7139|A1|How {old} is your son? – He's six.|old;many;long|Hoe oud is je zoon? – Hij is zes.
7140|A1|How {many} brothers do you have? – Two.|many;much;old|Hoeveel broers heb je? – Twee.
7141|A2|{whose} coat is this? – It's mine.|whose;who's;who|Van wie is deze jas? – Van mij.
7142|A2|{which} do you prefer, the red one or the blue one?|which;who;how|Welke vind je mooier, de rode of de blauwe?
7143|A2|How {long} does the journey take? – About two hours.|long;far;often|Hoelang duurt de reis? – Ongeveer twee uur.
7144|A2|How {often} do you go to the gym? – Twice a week.|often;long;far|Hoe vaak ga je naar de sportschool? – Twee keer per week.
# frequency
7145|A1|I {am always tired} on Mondays.|o:am/always/tired|Ik ben op maandag altijd moe.
7146|A1|My brother {never eats breakfast}.|o:never/eats/breakfast|Mijn broer ontbijt nooit.
7147|A1|She {is never late}.|o:is/never/late|Ze komt nooit te laat.
7148|A1|We {always walk to} school.|o:always/walk/to|We gaan altijd lopend naar school.
7149|A1|My parents {never drink coffee} in the evening.|o:never/drink/coffee|Mijn ouders drinken 's avonds nooit koffie.
7150|A1|He {always has} lunch at his desk.|always has;has always;is always|Hij luncht altijd aan zijn bureau.
7151|A1|It {is often cold} here in winter.|is often cold;often cold is;has often cold|Het is hier in de winter vaak koud.
7152|A2|I {have never been} to Japan.|o:have/never/been|Ik ben nog nooit in Japan geweest.
7153|A2|I can {never remember her} name.|o:never/remember/her|Ik kan haar naam nooit onthouden.
7154|A2|The trains {are hardly ever} on time.|o:are/hardly/ever|De treinen rijden bijna nooit op tijd.
7155|A2|You {should always wear} a helmet.|o:should/always/wear|Je moet altijd een helm dragen.
7156|A2|She {doesn't always answer} her phone.|o:doesn't/always/answer|Ze neemt haar telefoon niet altijd op.
# placetime
7157|A1|The lesson starts {at} eight o'clock.|at;on;in|De les begint om acht uur.
7158|A1|My birthday is {in} July.|in;on;at|Ik ben in juli jarig.
7159|A1|We play football {on} Saturday.|on;in;at|We voetballen op zaterdag.
7160|A1|The children are swimming {in} the sea.|in;on;at|De kinderen zwemmen in zee.
7161|A1|There's a lovely picture {on} the wall.|on;in;at|Er hangt een mooi schilderij aan de muur.
7162|A1|I drink tea {in} the morning.|in;on;at|Ik drink 's morgens thee.
7163|A1|I'm waiting for you {at} the bus stop.|at;in;to|Ik wacht op je bij de bushalte.
7164|A1|My parents live {in} Portugal.|in;at;on|Mijn ouders wonen in Portugal.
7165|A2|She was born {on} 5 May.|on;in;at|Ze is op 5 mei geboren.
7166|A2|I don't like driving {at} night.|at;in;on|Ik rijd niet graag 's nachts.
7167|A2|We met {on} a train to Paris.|on;at;to|We hebben elkaar in een trein naar Parijs ontmoet.
7168|A2|They got married {in} 2015.|in;on;at|Ze zijn in 2015 getrouwd.
# objectpron
7169|A1|That's my brother. Do you know {him}?|him;he;his|Dat is mijn broer. Ken je hem?
7170|A1|Can you help {me}, please?|me;I;my|Kun je me helpen, alsjeblieft?
7171|A1|My sister lives far away, but I call {her} every day.|her;she;hers|Mijn zus woont ver weg, maar ik bel haar elke dag.
7172|A1|These shoes are nice. I want to buy {them}.|them;they;it|Deze schoenen zijn mooi. Ik wil ze kopen.
7173|A1|We're going to the beach. Do you want to come with {us}?|us;we;our|We gaan naar het strand. Wil je met ons mee?
7174|A1|I like this song. Do you like {it} too?|it;him;them|Ik vind dit een mooi liedje. Vind jij het ook mooi?
7175|A1|This present is for {you}.|you;your;yours|Dit cadeau is voor jou.
7176|A1|My children are at school. I pick {them} up at three.|them;they;their|Mijn kinderen zijn op school. Ik haal ze om drie uur op.
7177|A2|He cut {himself} while he was cooking.|himself;herself;themselves|Hij sneed zich tijdens het koken.
7178|A2|She taught {herself} to play the piano.|herself;himself;itself|Ze heeft zichzelf piano leren spelen.
7179|A2|There is no difference between you and {me}.|me;my;mine|Er is geen verschil tussen jou en mij.
7180|A2|My wife and I enjoyed {ourselves} at the party.|ourselves;themselves;us|Mijn vrouw en ik hebben het naar ons zin gehad op het feest.
# howmuch
7181|A1|How {much} milk do you need?|much;many;any|Hoeveel melk heb je nodig?
7182|A1|How {many} eggs do we have?|many;much;any|Hoeveel eieren hebben we?
7183|A1|I don't have {any} money with me.|any;some;no|Ik heb geen geld bij me.
7184|A1|There are {some} apples on the table.|some;any;much|Er liggen een paar appels op tafel.
7185|A1|She doesn't have {many} friends here.|many;much;some|Ze heeft hier niet veel vrienden.
7186|A1|We don't have {much} time.|much;many;a lot|We hebben niet veel tijd.
7187|A2|I have a {few} questions about the exam.|few;little;bit|Ik heb een paar vragen over het examen.
7188|A2|Can I have a {little} sugar in my tea, please?|little;few;lot|Mag ik een beetje suiker in mijn thee, alsjeblieft?
7189|A2|There is too {much} noise in this room.|much;many;lot|Er is te veel lawaai in deze kamer.
7190|A2|You ate too {many} sweets. That's why you feel ill.|many;much;lot|Je hebt te veel snoep gegeten. Daarom voel je je niet lekker.
7191|A2|We can't all sit down. There aren't {enough} chairs.|enough;much;too many|We kunnen niet allemaal zitten. Er zijn niet genoeg stoelen.
7192|A2|There is {no} bread left. Can you buy some?|no;any;none|Er is geen brood meer. Kun jij wat kopen?
# past
7193|A2|We {went} to the beach yesterday.|v:go|We zijn gisteren naar het strand gegaan.
7194|A2|I {watched} a good film last night.|v:watch|Ik heb gisteravond een goede film gekeken.
7195|A2|She {bought} a new bike last week.|v:buy|Ze heeft vorige week een nieuwe fiets gekocht.
7196|A2|My grandfather {died} ten years ago.|v:die|Mijn opa is tien jaar geleden overleden.
7197|A2|They {were} very tired after the trip last weekend.|v:be;they|Ze waren erg moe na de reis van afgelopen weekend.
7198|A2|The taxi {stopped} in front of our house five minutes ago.|v:stop|De taxi is vijf minuten geleden voor ons huis gestopt.
7199|A2|I {met} my wife in 2012.|v:meet|Ik heb mijn vrouw in 2012 leren kennen.
7200|A2|He {took} the wrong train this morning and came home late.|v:take|Hij nam vanmorgen de verkeerde trein en kwam laat thuis.
7201|B1|She {left} without saying goodbye last night.|v:leave|Ze ging gisteravond weg zonder gedag te zeggen.
7202|B1|The company {chose} a new director last month.|v:choose|Het bedrijf heeft vorige maand een nieuwe directeur gekozen.
7203|B1|I {felt} so nervous before my first interview that I couldn't eat.|v:feel|Ik was zo zenuwachtig voor mijn eerste sollicitatiegesprek dat ik niet kon eten.
7204|B1|My phone {fell} into the water while I was taking a photo.|v:fall|Mijn telefoon viel in het water terwijl ik een foto maakte.
# didnt
7205|A2|I {didn't see} you at the party last night.|v:see;I;not|Ik heb je gisteravond niet op het feest gezien.
7206|A2|{did you sleep} well last night?|v:sleep;you;?|Heb je vannacht goed geslapen?
7207|A2|She {didn't call} me yesterday.|v:call;she;not|Ze heeft me gisteren niet gebeld.
7208|A2|Where {did you buy} those shoes?|v:buy;you;?|Waar heb je die schoenen gekocht?
7209|A2|We {didn't have} time for breakfast this morning, so we're hungry now.|v:have;we;not|We hadden vanmorgen geen tijd om te ontbijten, dus nu hebben we honger.
7210|A2|What {did he say} when you told him?|v:say;he;?|Wat zei hij toen je het hem vertelde?
7211|A2|Did you {go} to school in this town?|go;went;gone|Ben je in deze stad naar school gegaan?
7212|A2|They {weren't} at home when I called.|weren't;didn't;wasn't|Ze waren niet thuis toen ik belde.
7213|B1|Why {didn't you tell} me earlier?|o:didn't/you/tell|Waarom heb je me dat niet eerder verteld?
7214|B1|Who {told} you about the job?|told;telled;did you tell|Wie heeft je over de baan verteld?
7215|B1|How long {did it take} you to finish the report?|v:take;it;?|Hoelang heb je over het verslag gedaan?
7216|B1|The hotel {didn't have} any free rooms, so we slept in the car.|v:have;it;not|Het hotel had geen kamers vrij, dus sliepen we in de auto.
# simplecont
7217|A2|I usually {take} the bus, but today I'm walking.|take;am taking;taking|Ik neem meestal de bus, maar vandaag loop ik.
7218|A2|Quiet, please. I {'m trying} to work.|'m trying;try;tries|Stil, alsjeblieft. Ik probeer te werken.
7219|A2|She {wants} to buy a new car.|wants;is wanting;want|Ze wil een nieuwe auto kopen.
7220|A2|Water {boils} at 100 degrees.|boils;is boiling;boil|Water kookt bij 100 graden.
7221|A2|Take an umbrella. It {'s raining} right now.|'s raining;rains;rain|Neem een paraplu mee. Het regent nu.
7222|A2|I {know} the answer!|know;am knowing;knowing|Ik weet het antwoord!
7223|A2|Can you call back later? We {are having} dinner.|are having;have;having|Kun je later terugbellen? We zitten te eten.
7224|A2|My father {goes} for a walk every morning.|goes;is going;go|Mijn vader maakt elke ochtend een wandeling.
7225|B1|Do you see that man? Why {is he staring} at us?|is he staring;does he stare;he is staring|Zie je die man? Waarom staart hij naar ons?
7226|B1|I {don't understand} what this letter means. Can you help me?|don't understand;am not understanding;not understand|Ik begrijp niet wat deze brief betekent. Kun je me helpen?
7227|B1|This cake {tastes} strange. Did you use salt instead of sugar?|tastes;is tasting;taste|Deze taart smaakt vreemd. Heb je zout gebruikt in plaats van suiker?
7228|B1|I normally drive to work, but my car is at the garage, so I {'m taking} the bus at the moment.|'m taking;take;takes|Normaal ga ik met de auto naar mijn werk, maar mijn auto staat bij de garage, dus nu neem ik de bus.
# pastcont
7229|A2|I {was cooking} when you called.|v:cook;I|Ik was aan het koken toen je belde.
7230|A2|They {were watching} TV when the lights went out.|v:watch;they|Ze zaten tv te kijken toen het licht uitviel.
7231|A2|What {were you doing} at eight o'clock last night?|v:do;you;?|Wat was je gisteravond om acht uur aan het doen?
7232|A2|She {was waiting} for the bus when it started to rain.|v:wait;she|Ze stond op de bus te wachten toen het begon te regenen.
7233|A2|I was having a shower when the doorbell {rang}.|rang;has rung;ring|Ik stond onder de douche toen de bel ging.
7234|A2|He {wasn't listening} when I explained it.|v:listen;he;not|Hij luisterde niet toen ik het uitlegde.
7235|A2|We {were driving} home when we saw the accident.|v:drive;we|We reden naar huis toen we het ongeluk zagen.
7236|B1|While I {was running} in the park, I lost my keys.|v:run;I|Terwijl ik in het park aan het hardlopen was, verloor ik mijn sleutels.
7237|B1|He broke his leg while he {was skiing} in Austria.|v:ski;he|Hij brak zijn been toen hij in Oostenrijk aan het skiën was.
7238|B1|She opened the letter, read it and {threw} it away.|threw;was throwing;throwing|Ze maakte de brief open, las hem en gooide hem weg.
7239|B1|The sun {was shining} when we left, but an hour later it was pouring.|v:shine;it|De zon scheen toen we vertrokken, maar een uur later goot het.
7240|B1|I {knew} the answer, but I was too shy to say it.|knew;was knowing;know|Ik wist het antwoord, maar ik was te verlegen om het te zeggen.
# perfect
7241|A2|I {have lost} my keys, so I can't get in.|v:lose;I|Ik ben mijn sleutels kwijt, dus ik kan niet naar binnen.
7242|A2|{have you ever eaten} sushi?|o:have/you/ever/eaten|Heb je ooit sushi gegeten?
7243|A2|She {has never flown} before, so she's nervous.|o:has/never/flown|Ze heeft nog nooit gevlogen, dus ze is zenuwachtig.
7244|A2|We {haven't finished} yet.|v:finish;we;not|We zijn nog niet klaar.
7245|A2|My brother {has broken} his arm, so he can't drive.|v:break;he|Mijn broer heeft zijn arm gebroken, dus hij kan niet rijden.
7246|A2|They {have been} married for twenty years.|v:be;they|Ze zijn twintig jaar getrouwd.
7247|A2|I {have already seen} this film three times.|o:have/already/seen|Ik heb deze film al drie keer gezien.
7248|A2|{has the post arrived} yet?|v:arrive;the post;?|Is de post er al?
7249|B1|This is the best book I {have ever read}.|o:have/ever/read|Dit is het beste boek dat ik ooit heb gelezen.
7250|B1|I {have known} my best friend since primary school.|v:know;I|Ik ken mijn beste vriend al sinds de basisschool.
7251|B1|Prices {have risen} a lot since last year.|v:rise;they|De prijzen zijn sinds vorig jaar flink gestegen.
7252|B1|She isn't here. She {has gone} to the bank.|has gone;has been;has went|Ze is er niet. Ze is naar de bank.
# forsince
7253|A2|We have lived here {for} ten years.|for;since;during|We wonen hier al tien jaar.
7254|A2|She has worked here {since} 2019.|since;for;from|Ze werkt hier al sinds 2019.
7255|A2|I moved to this city two years {ago}.|ago;before;since|Ik ben twee jaar geleden naar deze stad verhuisd.
7256|A2|I haven't had lunch {yet}.|yet;already;ago|Ik heb nog niet geluncht.
7257|A2|Hurry up! The film has {already} started.|already;yet;ago|Schiet op! De film is al begonnen.
7258|A2|Is it {still} raining, or can we go out?|still;yet;ever|Regent het nog, of kunnen we naar buiten?
7259|A2|I haven't seen him {since} Monday.|since;for;from|Ik heb hem sinds maandag niet gezien.
7260|A2|How {long} have you known her?|long;much;far|Hoelang ken je haar al?
7261|B1|It's the first time I have {ever} eaten oysters.|ever;never;yet|Het is de eerste keer dat ik oesters eet.
7262|B1|She has been ill {for} the last few days.|for;since;ago|Ze is de laatste paar dagen ziek.
7263|B1|He has loved music {since} he was a child.|since;for;when|Hij houdt al sinds zijn kindertijd van muziek.
7264|B1|I haven't been to the cinema {for} ages.|for;since;from|Ik ben al eeuwen niet naar de bioscoop geweest.
# future
7265|A2|We {are going to paint} the kitchen this weekend.|v:paint;we;=goingto|We gaan dit weekend de keuken schilderen.
7266|A2|Your bag looks heavy. I {'ll carry} it for you.|'ll carry;carry;carried|Je tas ziet er zwaar uit. Ik draag hem wel voor je.
7267|A2|Look at those dark clouds. It {'s going to rain}.|'s going to rain;rains;is rain|Kijk eens naar die donkere wolken. Het gaat regenen.
7268|A2|I'm sorry, I can't tonight. I {am having} dinner with my boss.|am having;am have;will had|Sorry, vanavond kan ik niet. Ik ga met mijn baas eten.
7269|A2|What {are you going to do} after your exams?|v:do;you;?=goingto|Wat ga je doen na je examens?
7270|A2|I promise I {won't tell} anyone.|v:tell;I;not=will|Ik beloof dat ik het tegen niemand zeg.
7271|A2|My sister {is going to have} a baby in June.|v:have;she;=goingto|Mijn zus krijgt in juni een baby.
7272|A2|I think Brazil {will win} the match.|v:win;it;=will|Ik denk dat Brazilië de wedstrijd wint.
7273|B1|I'll call you when I {get} home.|get;will get;got|Ik bel je als ik thuiskom.
7274|B1|The flight {leaves} at 6.40 tomorrow, according to the timetable.|leaves;leave;left|De vlucht vertrekt morgen volgens de dienstregeling om 6.40 uur.
7275|B1|Don't worry, you {won't fail} the exam. You've studied so hard.|v:fail;you;not=will|Maak je geen zorgen, je zakt niet voor het examen. Je hebt zo hard geleerd.
7276|B1|Please wait here until the doctor {is} ready.|is;will be;was|Wacht u hier alstublieft tot de dokter klaar is.
# comparison
7277|A2|My brother is {taller} than me.|w:tall|Mijn broer is langer dan ik.
7278|A2|Today is {hotter} than yesterday.|w:hot|Vandaag is het warmer dan gisteren.
7279|A2|This exercise is {easier} than the last one.|w:easy|Deze oefening is makkelijker dan de vorige.
7280|A2|Trains are {more expensive} than buses here.|w:expensive|Treinen zijn hier duurder dan bussen.
7281|A2|This is the {best} restaurant in town.|w:good|Dit is het beste restaurant van de stad.
7282|A2|My new job is {better} than my old one.|w:good|Mijn nieuwe baan is beter dan mijn oude.
7283|A2|It was the {worst} day of my life.|w:bad|Het was de slechtste dag van mijn leven.
7284|A2|She is as old {as} my mother.|as;than;like|Ze is net zo oud als mijn moeder.
7285|B1|This is the {most interesting} book I've ever read.|w:interesting|Dit is het interessantste boek dat ik ooit heb gelezen.
7286|B1|The new office is much {further} from my house than the old one.|further;more far;farrer|Het nieuwe kantoor is veel verder van mijn huis dan het oude.
7287|B1|The more you practise, {the easier} it gets.|the easier;easier;the easiest|Hoe meer je oefent, hoe makkelijker het wordt.
7288|B1|He is {far} more patient than his brother.|far;very;too|Hij is veel geduldiger dan zijn broer.
# obligation
7289|A2|You look tired. You {should} go to bed early.|should;ought;have|Je ziet er moe uit. Je zou vroeg naar bed moeten gaan.
7290|A2|My sister {has to} get up at five every day.|has to;must to;have to|Mijn zus moet elke dag om vijf uur opstaan.
7291|A2|You {mustn't} touch that wire! It could kill you.|mustn't;don't have to;needn't|Je mag die draad niet aanraken! Dat kan je dood zijn.
7292|A2|It's free, so you {don't have to} pay.|don't have to;mustn't;haven't|Het is gratis, dus je hoeft niet te betalen.
7293|A2|We {had to} wait for an hour yesterday.|had to;must;have to|We moesten gisteren een uur wachten.
7294|A2|Do I {have to} wear a tie?|have to;must;should|Moet ik een stropdas dragen?
7295|A2|You {shouldn't} eat so much sugar. It's bad for you.|shouldn't;don't should;ought not|Je zou niet zoveel suiker moeten eten. Dat is slecht voor je.
7296|A2|{should} I call her or send an email?|should;ought;have|Zal ik haar bellen of een mail sturen?
7297|B1|Tomorrow is a holiday, so I {don't have to} set my alarm.|don't have to;don't must;haven't|Morgen is het een feestdag, dus ik hoef mijn wekker niet te zetten.
7298|B1|If you miss the last bus, you'll {have to} walk.|have to;must;should|Als je de laatste bus mist, moet je lopen.
7299|B1|You really {ought to} see a doctor about that cough.|ought to;ought;should to|Je zou met die hoest echt naar de dokter moeten gaan.
7300|B1|You {needn't} bring anything. There's plenty of food.|needn't;don't have;don't need|Je hoeft niets mee te nemen. Er is genoeg eten.
# geruinf
7301|A2|I enjoy {reading} in bed.|v:read|Ik lees graag in bed.
7302|A2|I want {to learn} English.|v:learn;=to|Ik wil Engels leren.
7303|A2|Would you like {to come} with us?|v:come;=to|Wil je met ons mee?
7304|A2|She finished {writing} the report last night.|v:write|Ze was gisteravond klaar met het schrijven van het verslag.
7305|A2|We decided {to stay} at home.|v:stay;=to|We hebben besloten thuis te blijven.
7306|A2|He is very good at {cooking}.|v:cook|Hij kan heel goed koken.
7307|A2|Do you mind {opening} the window?|v:open|Vind je het erg om het raam open te doen?
7308|A2|I hope {to see} you soon.|v:see;=to|Ik hoop je snel te zien.
7309|B1|They agreed {to help} us with the move.|to help;helping;help|Ze hebben toegezegd ons te helpen met de verhuizing.
7310|B1|You can't lose weight without {changing} your habits.|changing;to change;change|Je kunt niet afvallen zonder je gewoontes te veranderen.
7311|B1|My parents never let me {stay} out late.|stay;to stay;staying|Van mijn ouders mocht ik nooit laat uitgaan.
7312|B1|I'm looking forward to {meeting} your family.|meeting;meet;have met|Ik kijk ernaar uit om je familie te leren kennen.
# relative
7313|A2|The woman {who} lives next door is a doctor.|who;which;whose|De vrouw die hiernaast woont, is arts.
7314|A2|The phone {that} I bought last week is already broken.|that;who;what|De telefoon die ik vorige week heb gekocht, is nu al kapot.
7315|A2|This is the house {where} I was born.|where;which;what|Dit is het huis waar ik ben geboren.
7316|A2|I have a friend {who} speaks five languages.|who;which;he|Ik heb een vriend die vijf talen spreekt.
7317|A2|A dictionary is a book {which} explains words.|which;who;what|Een woordenboek is een boek dat woorden uitlegt.
7318|A2|Do you know a shop {that} sells good bread?|that;where;who|Ken je een winkel die goed brood verkoopt?
7319|B1|That's the man {whose} car was stolen.|whose;who;who's|Dat is de man van wie de auto is gestolen.
7320|B1|I'll never forget the day {when} we met.|when;which;where|Ik zal de dag waarop we elkaar ontmoetten nooit vergeten.
7321|B1|Is there anything {that} I can do to help?|that;what;who|Kan ik iets doen om te helpen?
7322|B1|The hotel {where} we stayed had no lift.|where;which;what|Het hotel waar we verbleven, had geen lift.
7323|B1|The people {who} work here are very friendly.|who;which;whose|De mensen die hier werken, zijn heel vriendelijk.
7324|B1|I didn't understand {what} she said.|what;that;which|Ik begreep niet wat ze zei.
# firstcond
7325|A2|If it rains tomorrow, we {will stay} at home.|v:stay;we;=will|Als het morgen regent, blijven we thuis.|~are going to stay;~'re going to stay
7326|A2|If you {are} hungry, I'll make you a sandwich.|are;will be;were|Als je honger hebt, maak ik een boterham voor je.
7327|A2|You'll miss the bus if you {don't hurry}.|v:hurry;you;not=pres|Je mist de bus als je niet opschiet.
7328|A2|If she {passes} the exam, she'll be very happy.|v:pass;she;=pres|Als ze slaagt voor het examen, is ze dolblij.
7329|A2|I {will help} you if you ask me.|v:help;I;=will|Ik help je als je het me vraagt.
7330|A2|What will you do if you {don't get} the job?|v:get;you;not=pres|Wat doe je als je de baan niet krijgt?
7331|A2|If you heat ice, it {melts}.|melts;melt;melted|Als je ijs verwarmt, smelt het.
7332|A2|If he calls, {tell} him I'm busy.|tell;telling;to tell|Als hij belt, zeg dan dat ik bezig ben.
7333|B1|We'll be late {unless} we leave now.|unless;without;in case|We komen te laat, tenzij we nu vertrekken.
7334|B1|Unless you {book} early, you won't get a table.|book;will book;don't book|Als je niet vroeg reserveert, krijg je geen tafel.
7335|B1|Take my number in case you {get} lost.|get;will get;got|Neem mijn nummer mee voor het geval je verdwaalt.
7336|B1|As soon as the rain {stops}, we'll go out.|v:stop;it;=pres|Zodra het ophoudt met regenen, gaan we naar buiten.|has stopped;'s stopped
# phrasal
7337|A2|It's dark in here. Can you turn {on} the light?|on;off;in|Het is hier donker. Kun je het licht aandoen?
7338|A2|I get {up} at half past six every morning.|up;over;down|Ik sta elke ochtend om half zeven op.
7339|A2|Please take {off} your shoes before you come in.|off;out;up|Trek alsjeblieft je schoenen uit voordat je binnenkomt.
7340|A2|I'm looking {for} my glasses. Have you seen them?|for;after;up|Ik zoek mijn bril. Heb jij hem gezien?
7341|A2|It's cold outside. Put {on} your coat.|on;off;in|Het is koud buiten. Trek je jas aan.
7342|A2|My grandmother looks {after} my children when I'm at work.|after;for;up|Mijn oma past op mijn kinderen als ik aan het werk ben.
7343|A2|I can't hear the radio. Can you {turn it up}?|turn it up;turn up it;turn it off|Ik kan de radio niet horen. Kun je hem harder zetten?
7344|B1|He gave {up} smoking five years ago.|up;off;out|Hij is vijf jaar geleden gestopt met roken.
7345|B1|We've run {out} of milk. I'll go to the shop.|out;off;away|De melk is op. Ik ga even naar de winkel.
7346|B1|They had to call {off} the match because of the storm.|off;out;up|Ze moesten de wedstrijd afgelasten vanwege de storm.
7347|B1|I don't know this word. I'll {look it up}.|look it up;look up it;look it after|Ik ken dit woord niet. Ik zoek het op.
7348|B1|She gets {on} very well with her colleagues.|on;up;over|Ze kan heel goed met haar collega's opschieten.
# connector
7349|A2|I'm staying at home {because} I feel ill.|because;so;but|Ik blijf thuis omdat ik me niet lekker voel.
7350|A2|It was raining, {so} we took a taxi.|so;because;although|Het regende, dus namen we een taxi.
7351|A2|I like the house, {but} it's too expensive.|but;so;because|Ik vind het huis mooi, maar het is te duur.
7352|A2|Do you want to eat now {or} later?|or;so;but|Wil je nu eten of later?
7353|A2|Wash your hands {before} you eat.|before;until;during|Was je handen voordat je eet.
7354|A2|I listen to music {while} I'm cooking.|while;during;until|Ik luister naar muziek terwijl ik kook.
7355|B1|{although} it was late, nobody wanted to go home.|although;because;despite|Hoewel het laat was, wilde niemand naar huis.
7356|B1|The match was cancelled {because of} the snow.|because of;because;although|De wedstrijd ging niet door vanwege de sneeuw.
7357|B1|I wrote it down {so that} I wouldn't forget it.|so that;in order to;unless|Ik schreef het op zodat ik het niet zou vergeten.
7358|B1|Let's wait here {until} the rain stops.|until;by;during|Laten we hier wachten tot het ophoudt met regenen.
7359|B1|He passed the exam {even though} he hadn't studied.|even though;because;in spite of|Hij slaagde voor het examen, ook al had hij niet geleerd.
7360|B1|She fell asleep {during} the film.|during;while;when|Ze viel tijdens de film in slaap.
# adverb
7361|A2|She speaks English very {well}.|well;good;goodly|Ze spreekt heel goed Engels.
7362|A2|Please drive {carefully}. The road is wet.|w:careful|Rijd alsjeblieft voorzichtig. De weg is nat.
7363|A2|He is a very {careful} driver.|careful;carefully;care|Hij is een heel voorzichtige chauffeur.
7364|A2|The children are playing {quietly} in their room.|w:quiet|De kinderen spelen rustig op hun kamer.
7365|A2|You work too {hard}. Take a break!|hard;hardly;harder|Je werkt te hard. Neem even pauze!
7366|A2|This soup smells {good}.|good;well;goodly|Deze soep ruikt lekker.
7367|A2|Luckily, we found the hotel {easily}.|w:easy|Gelukkig vonden we het hotel makkelijk.
7368|B1|You look {tired}. Did you sleep badly?|tired;tiredly;tiring|Je ziet er moe uit. Heb je slecht geslapen?
7369|B1|I can {hardly} hear you. The line is very bad.|hardly;hard;badly|Ik kan je nauwelijks horen. De verbinding is erg slecht.
7370|B1|The film was so {boring} that I fell asleep.|boring;bored;boringly|De film was zo saai dat ik in slaap viel.
7371|B1|It was an {extremely} difficult decision.|w:extreme|Het was een uiterst moeilijke beslissing.
7372|B1|Have you seen any good films {lately}?|lately;late;later|Heb je de laatste tijd nog goede films gezien?
# perfectpast
7373|B1|I {have been} to Rome three times. I'd love to go again.|have been;was;have went|Ik ben drie keer in Rome geweest. Ik zou graag nog eens gaan.
7374|B1|We {went} to Rome in 2018.|went;have gone;have been|We zijn in 2018 naar Rome gegaan.
7375|B1|Oh no! I {'ve left} my wallet at home. Can you pay?|'ve left;'d left;leave|O nee! Ik heb mijn portemonnee thuis laten liggen. Kun jij betalen?
7376|B1|When {did you start} your new job?|did you start;have you started;you started|Wanneer ben je met je nieuwe baan begonnen?
7377|B1|She {has worked} here since January.|has worked;worked;works|Ze werkt hier al sinds januari.
7378|B1|Shakespeare {wrote} more than thirty plays.|wrote;has written;writes|Shakespeare heeft meer dan dertig toneelstukken geschreven.
7379|B1|He {was} ill last week, but he's fine now.|was;has been;is|Hij was vorige week ziek, maar nu gaat het goed.
7380|B1|How long {have you had} this car? – For six years. It still runs perfectly.|have you had;did you have;do you have|Hoelang heb je deze auto al? – Zes jaar. Hij rijdt nog perfect.
7381|B2|Up to now, the police {have received} more than fifty calls about the accident.|have received;received;receive|Tot nu toe heeft de politie meer dan vijftig telefoontjes over het ongeluk gekregen.
7382|B2|My grandmother {lived} in the same village until she died.|lived;has lived;has been living|Mijn oma woonde tot haar dood in hetzelfde dorp.
7383|B2|This is the third time you {'ve asked} me that question today.|'ve asked;'d asked;ask|Dit is vandaag al de derde keer dat je me die vraag stelt.
7384|B2|Over the past ten years, the number of cyclists {has doubled}, and it is still rising.|has doubled;had doubled;is doubling|In de afgelopen tien jaar is het aantal fietsers verdubbeld, en het stijgt nog steeds.
# perfectcont
7385|B1|I {have been waiting} for you for an hour!|v:wait;I|Ik sta al een uur op je te wachten!
7386|B1|She {has been learning} English since last summer.|v:learn;she|Ze leert sinds vorige zomer Engels.
7387|B1|How long {have you been living} here?|v:live;you;?|Hoelang woon je hier al?
7388|B1|It {has been raining} all day.|v:rain;it|Het regent al de hele dag.
7389|B1|You look tired. {have you been working} too hard?|v:work;you;?|Je ziet er moe uit. Heb je te hard gewerkt?
7390|B1|They {have been building} that road for two years.|v:build;they|Ze zijn al twee jaar met die weg bezig.
7391|B1|He's out of breath because he {has been running}.|v:run;he|Hij is buiten adem omdat hij heeft gerend.
7392|B1|I {haven't been sleeping} well lately.|v:sleep;I;not|Ik slaap de laatste tijd niet goed.
7393|B2|I've {known} her since we were at school.|known;been knowing;know|Ik ken haar al sinds we op school zaten.
7394|B2|She has {written} six emails so far this morning.|written;been writing;wrote|Ze heeft vanmorgen al zes mails geschreven.
7395|B2|My hands are dirty because I {have been repairing} my bike.|v:repair;I|Mijn handen zijn vies omdat ik mijn fiets aan het repareren was.
7396|B2|Scientists {have been studying} this disease for decades without finding a cure.|v:study;they|Wetenschappers onderzoeken deze ziekte al tientallen jaren zonder een geneesmiddel te vinden.
# pastperfect
7397|B1|When we arrived, the film {had already started}.|o:had/already/started|Toen we aankwamen, was de film al begonnen.
7398|B1|I couldn't get in because I {had lost} my key.|v:lose|Ik kon niet naar binnen omdat ik mijn sleutel kwijt was.
7399|B1|She {had never seen} snow before she moved to Canada.|o:had/never/seen|Ze had nog nooit sneeuw gezien voordat ze naar Canada verhuisde.
7400|B1|He was hungry because he {hadn't eaten} all day.|v:eat;he;not|Hij had honger omdat hij de hele dag niet had gegeten.
7401|B1|After they {had finished} dinner, they went for a walk.|v:finish|Nadat ze hadden gegeten, gingen ze een wandeling maken.
7402|B1|I recognised her because we {had met} before.|v:meet|Ik herkende haar omdat we elkaar al eerder hadden ontmoet.
7403|B1|By the time the ambulance came, he {had stopped} breathing.|v:stop|Toen de ambulance kwam, ademde hij al niet meer.
7404|B1|The house was empty. Everyone {had gone} home.|v:go|Het huis was leeg. Iedereen was naar huis gegaan.
7405|B2|She realised that somebody {had been reading} her diary.|had been reading;has been reading;had been read|Ze besefte dat iemand haar dagboek had zitten lezen.
7406|B2|No sooner had we sat down {than} the fire alarm went off.|than;when;that|We zaten nog maar net of het brandalarm ging af.
7407|B2|The roads were wet because it {had been raining} all night.|had been raining;has been raining;rains|De wegen waren nat omdat het de hele nacht had geregend.
7408|B2|He admitted that he {hadn't read} the contract before signing it.|v:read;he;not|Hij gaf toe dat hij het contract niet had gelezen voordat hij het tekende.
# secondcond
7409|B1|If I {had} more time, I would read more.|v:have;I;=past|Als ik meer tijd had, zou ik meer lezen.
7410|B1|If I were you, I {would talk} to her.|v:talk;I;=would|Als ik jou was, zou ik met haar praten.
7411|B1|What {would you do} if you won a million euros?|v:do;you;?=would|Wat zou je doen als je een miljoen euro won?
7412|B1|She would come if she {didn't have} to work.|v:have;she;not=past|Ze zou komen als ze niet hoefde te werken.
7413|B1|If we {lived} closer, we would see each other more often.|v:live;we;=past|Als we dichter bij elkaar woonden, zouden we elkaar vaker zien.
7414|B1|I {wouldn't buy} that car if I were you.|v:buy;I;not=would|Als ik jou was, zou ik die auto niet kopen.
7415|B1|If he {spoke} better English, he would get the job.|v:speak;he;=past|Als hij beter Engels sprak, zou hij de baan krijgen.
7416|B1|If it {weren't} so cold, we could eat outside.|weren't;isn't;won't be|Als het niet zo koud was, konden we buiten eten.
7417|B2|If the tickets {cost} less, more people would come to the concert.|cost;would cost;costed|Als de kaartjes minder kostten, zouden er meer mensen naar het concert komen.
7418|B2|What would happen if the computers suddenly {stopped} working?|stopped;would stop;have stopped|Wat zou er gebeuren als de computers het opeens niet meer deden?
7419|B2|If the government {were to raise} taxes, many families would struggle.|were to raise;would raise;will raise|Als de regering de belastingen zou verhogen, zouden veel gezinnen het moeilijk krijgen.
7420|B2|Suppose you {lost} your passport abroad. Who would you call?|lost;would lose;losing|Stel dat je in het buitenland je paspoort kwijtraakt. Wie zou je dan bellen?
# passive
7421|B1|This house {was built} in 1920.|v:build;it;=pastpass|Dit huis is in 1920 gebouwd.
7422|B1|English {is spoken} all over the world.|v:speak;it;=prespass|Over de hele wereld wordt Engels gesproken.
7423|B1|My bike {was stolen} last night.|v:steal;it;=pastpass|Mijn fiets is vannacht gestolen.
7424|B1|These cars {are made} in Germany.|v:make;they;=prespass|Deze auto's worden in Duitsland gemaakt.
7425|B1|The letters {were sent} yesterday.|v:send;they;=pastpass|De brieven zijn gisteren verstuurd.
7426|B1|When {was the telephone invented}?|v:invent;the telephone;?=pastpass|Wanneer is de telefoon uitgevonden?
7427|B1|The winners {will be announced} tomorrow.|v:announce;they;=willpass|De winnaars worden morgen bekendgemaakt.
7428|B1|This picture was painted {by} my grandfather.|by;from;of|Dit schilderij is door mijn opa gemaakt.
7429|B2|The road {has been closed} since Monday because of flooding.|v:close;it;=perfpass|De weg is sinds maandag afgesloten vanwege een overstroming.
7430|B2|We can't use the meeting room because it {is being cleaned} at the moment.|v:clean;it;=contpass|We kunnen de vergaderzaal niet gebruiken omdat die nu wordt schoongemaakt.
7431|B2|All applications {must be received} before 1 March.|must be received;must received;must be receiving|Alle aanvragen moeten vóór 1 maart binnen zijn.
7432|B2|By the time the police arrived, the evidence {had been destroyed}.|v:destroy;it;=pastperfpass|Toen de politie kwam, was het bewijs al vernietigd.
# reported
7433|B1|He told {me} that he was moving to Spain.|me;to me;I|Hij vertelde me dat hij naar Spanje ging verhuizen.
7434|B1|She {said} that she didn't like the food.|said;told;spoke|Ze zei dat ze het eten niet lekker vond.
7435|B1|The teacher told us {to be} quiet.|to be;be;being|De docent zei dat we stil moesten zijn.
7436|B1|“I will help you.” – He said he {would help} me.|would help;helps;had help|‘Ik zal je helpen.’ – Hij zei dat hij me zou helpen.
7437|B1|He asked me where I {lived}.|lived;did live;do live|Hij vroeg me waar ik woonde.
7438|B1|“Are you hungry?” – She asked me {if} I was hungry.|if;that;what|‘Heb je honger?’ – Ze vroeg me of ik honger had.
7439|B1|My mother told me {not to worry}.|o:not/to/worry|Mijn moeder zei dat ik me geen zorgen moest maken.
7440|B2|“I saw him yesterday.” – She said she had seen him {the day before}.|the day before;tomorrow;the next day|‘Ik heb hem gisteren gezien.’ – Ze zei dat ze hem de dag ervoor had gezien.
7441|B2|The customer wanted to know how much {the repair would cost}.|o:the repair/would/cost|De klant wilde weten hoeveel de reparatie zou kosten.
7442|B2|The guide asked us {not to touch} the paintings.|o:not/to/touch|De gids vroeg ons de schilderijen niet aan te raken.
7443|B2|The minister {told} journalists that no decision had been made.|told;said;explained|De minister vertelde journalisten dat er nog geen beslissing was genomen.
7444|B2|She asked whether anyone {had seen} her dog the night before.|had seen;has seen;sees|Ze vroeg of iemand de avond ervoor haar hond had gezien.
# deduction
7445|B1|You've been travelling all day. You {must} be tired.|must;can't;mustn't|Je hebt de hele dag gereisd. Je zult wel moe zijn.
7446|B1|That {can't} be Tom. He's in New York this week.|can't;must;might|Dat kan Tom niet zijn. Hij is deze week in New York.
7447|B1|I'm not sure where she is. She {might} be in the garden.|might;must;can't|Ik weet niet zeker waar ze is. Misschien is ze in de tuin.
7448|B1|Their lights are on, so they {must} be at home.|must;can't;must to|Hun lichten zijn aan, dus ze zijn vast thuis.
7449|B1|Take a coat. It {may} be cold later.|may;can't;has|Neem een jas mee. Het kan straks koud zijn.
7450|B1|She {can't} be forty! She looks twenty-five.|can't;must;has to|Ze kan geen veertig zijn! Ze lijkt vijfentwintig.
7451|B1|There's a lot of traffic, so we {might not} arrive on time.|might not;mustn't;may not to|Er is veel verkeer, dus misschien komen we niet op tijd aan.
7452|B1|He drives a very expensive car. He {must} earn a lot of money.|must;must to;can't|Hij rijdt in een heel dure auto. Hij verdient vast veel geld.
7453|B2|Nobody is answering the phone. They {must be having} lunch.|must be having;must have;can't be having|Er neemt niemand op. Ze zijn vast aan het lunchen.
7454|B2|I'd check the figures again if I were you. There {could} be a mistake in them.|could;can't;wouldn't|Ik zou de cijfers nog eens controleren als ik jou was. Er zou een fout in kunnen zitten.
7455|B2|This {can't be} the right address. Nobody has lived here for years.|can't be;must be;has to be|Dit kan het goede adres niet zijn. Hier woont al jaren niemand meer.
7456|B2|She's bound {to be} disappointed when she hears the news.|to be;be;being|Ze zal zeker teleurgesteld zijn als ze het nieuws hoort.
# usedto
7457|B1|I {used to} smoke, but I stopped five years ago.|used to;use to;am used to|Vroeger rookte ik, maar ik ben vijf jaar geleden gestopt.
7458|B1|There {used to be} a cinema here, but now it's a car park.|used to be;is used to be;was used to be|Er was hier vroeger een bioscoop, maar nu is het een parkeerplaats.
7459|B1|I grew up in Norway, so I'm used to {driving} in snow.|driving;drive;drove|Ik ben in Noorwegen opgegroeid, dus ik ben gewend om in de sneeuw te rijden.
7460|B1|My father used to {tell} us stories before bed.|tell;telling;told|Mijn vader vertelde ons vroeger verhalen voor het slapengaan.
7461|B1|It took me a year to {get used to} the cold.|get used to;use to;used to|Het duurde een jaar voordat ik aan de kou gewend was.
7462|B1|She lives near the airport, but she {is used to} the noise.|is used to;used to;use to|Ze woont vlak bij het vliegveld, maar ze is aan het lawaai gewend.
7463|B1|He {used to play} the guitar, but he sold it last year.|used to play;use to play;is used to play|Vroeger speelde hij gitaar, maar hij heeft hem vorig jaar verkocht.
7464|B2|Every Sunday my grandfather {would take} us to the harbour to look at the ships.|would take;is used to take;was used to take|Elke zondag nam mijn opa ons mee naar de haven om naar de schepen te kijken.
7465|B2|After ten years in Japan, he still wasn't used to {being} stared at.|being;be;been|Na tien jaar in Japan was hij er nog steeds niet aan gewend dat mensen hem aanstaarden.
7466|B2|I {used to have} long hair when I was a student.|used to have;would have had;was used to have|Toen ik studeerde, had ik lang haar.
7467|B2|You'll soon get used to {working} at night.|working;work;have worked|Je went er snel aan om 's nachts te werken.
7468|B2|As a child, I {was used to having} everything done for me.|was used to having;used to having;was used to have|Als kind was ik gewend dat alles voor me werd gedaan.
# tags
7469|B1|It's cold today, {isn't it}?|isn't it;isn't he;doesn't it|Het is koud vandaag, hè?
7470|B1|You live here, {don't you}?|don't you;aren't you;haven't you|Jij woont hier, toch?
7471|B1|She can't swim, {can she}?|can she;can't she;does she|Ze kan niet zwemmen, hè?
7472|B1|They went home, {didn't they}?|didn't they;weren't they;haven't they|Ze zijn naar huis gegaan, toch?
7473|B1|He hasn't called you, {has he}?|has he;hasn't he;does he|Hij heeft je niet gebeld, hè?
7474|B1|You will help me, {won't you}?|won't you;don't you;aren't you|Je helpt me toch wel?
7475|B1|Your sister works here, {doesn't she}?|doesn't she;isn't she;don't she|Je zus werkt hier, toch?
7476|B1|We don't have any milk, {do we}?|do we;don't we;have we|We hebben geen melk, hè?
7477|B2|Let's go for a walk, {shall we}?|shall we;do we;don't we|Zullen we een wandeling gaan maken?
7478|B2|I'm late again, {aren't I}?|aren't I;isn't it;don't I|Ik ben weer te laat, hè?
7479|B2|Nobody phoned while I was out, {did they}?|did they;didn't they;weren't they|Er heeft toch niemand gebeld toen ik weg was?
7480|B2|She'd rather stay at home, {wouldn't she}?|wouldn't she;didn't she;doesn't she|Ze blijft liever thuis, hè?
# indirect
7481|B1|Could you tell me where {the station is}?|the station is;is the station;does the station is|Kunt u me vertellen waar het station is?
7482|B1|Do you know what time {it is}?|it is;is it;it be|Weet jij hoe laat het is?
7483|B1|I'd like to know how much {this ticket costs}.|this ticket costs;does this ticket cost;costs this ticket|Ik zou graag willen weten hoeveel dit kaartje kost.
7484|B1|I don't know where {she lives}.|she lives;does she live;lives she|Ik weet niet waar ze woont.
7485|B1|Can you tell me when {the shop opens}?|the shop opens;does the shop open;opens the shop|Kunt u me vertellen wanneer de winkel opengaat?
7486|B1|I wonder why {he is so late}.|o:he/is/so late|Ik vraag me af waarom hij zo laat is.
7487|B1|Do you know {if} there is a bank near here?|if;that;what|Weet u of hier een bank in de buurt is?
7488|B1|I can't remember what {I said}.|I said;did I say;said I|Ik weet niet meer wat ik heb gezegd.
7489|B2|Could you explain how {this machine works}?|this machine works;does this machine work;works this machine|Zou u kunnen uitleggen hoe deze machine werkt?
7490|B2|Have you any idea {how long it will take}?|o:how long/it/will/take|Heb je enig idee hoelang het gaat duren?
7491|B2|Nobody seems to know {who broke} the window.|who broke;who has broke;who it broke|Niemand lijkt te weten wie het raam heeft gebroken.
7492|B2|I was wondering {whether you could} help me with something.|whether you could;whether could you;that you could|Ik vroeg me af of je me ergens mee zou kunnen helpen.
# verbprep
7493|B1|I'm listening {to} the radio.|to;at;for|Ik luister naar de radio.
7494|B1|It depends {on} the weather.|on;of;from|Het hangt van het weer af.
7495|B1|She is afraid {of} spiders.|of;for;from|Ze is bang voor spinnen.
7496|B1|Are you interested {in} history?|in;for;on|Ben je geïnteresseerd in geschiedenis?
7497|B1|We're waiting {for} the doctor.|for;after;to|We wachten op de dokter.
7498|B1|He is married {to} a Brazilian woman.|to;with;at|Hij is getrouwd met een Braziliaanse vrouw.
7499|B1|I agree {with} you.|with;to;by|Ik ben het met je eens.
7500|B1|She's good {at} swimming.|at;in;on|Ze is goed in zwemmen.
7501|B2|He was accused {of} stealing company money.|of;for;from|Hij werd ervan beschuldigd geld van het bedrijf te stelen.
7502|B2|The new law prevents companies {from} selling personal data.|from;of;to|De nieuwe wet voorkomt dat bedrijven persoonlijke gegevens verkopen.
7503|B2|She insisted {on} paying for the meal.|on;to;for|Ze stond erop het eten te betalen.
7504|B2|Many people are not aware {of} the risks.|of;for;from|Veel mensen zijn zich niet bewust van de risico's.
# indefinite
7505|B1|I don't know {anybody} in this town.|anybody;nobody;none|Ik ken niemand in deze stad.
7506|B1|There's {somebody} at the door. Can you open it?|somebody;anybody;everything|Er staat iemand voor de deur. Kun je opendoen?
7507|B1|I'm bored. There's {nothing} to do here.|nothing;anything;nobody|Ik verveel me. Er is hier niets te doen.
7508|B1|I've looked {everywhere}, but I can't find my phone.|everywhere;nowhere;everything|Ik heb overal gezocht, maar ik kan mijn telefoon niet vinden.
7509|B1|Everybody {likes} my grandmother's soup.|likes;like;are liking|Iedereen vindt de soep van mijn oma lekker.
7510|B1|It's very quiet. {nobody} lives here in winter.|nobody;anybody;nothing|Het is erg stil. In de winter woont hier niemand.
7511|B1|We didn't go {anywhere} last weekend. We stayed at home.|anywhere;nowhere;everywhere|We zijn afgelopen weekend nergens naartoe gegaan. We zijn thuisgebleven.
7512|B1|You can ask me {anything}. I'll answer every question.|anything;nothing;anywhere|Je kunt me alles vragen. Ik beantwoord elke vraag.
7513|B2|{none} of the answers is completely correct.|none;no one;no|Geen van de antwoorden is helemaal goed.
7514|B2|I have two brothers, but {neither} of them lives in this country.|neither;both;either|Ik heb twee broers, maar geen van beiden woont in dit land.
7515|B2|He left the room without saying {anything} to anyone.|anything;nothing;something|Hij verliet de kamer zonder iets tegen iemand te zeggen.
7516|B2|{each} of the students has to give a short presentation.|each;every;all|Elk van de studenten moet een korte presentatie geven.
# thirdcond
7517|B2|If I had known about the traffic, I {would have left} earlier.|v:leave;I;=wouldperf|Als ik van de files had geweten, was ik eerder vertrokken.
7518|B2|If you {had asked} me, I would have helped you.|v:ask;you;=pastperf|Als je het me had gevraagd, had ik je geholpen.
7519|B2|We wouldn't have missed the train if you {had woken} up on time.|had woken;would have woken;have woken|We hadden de trein niet gemist als jij op tijd wakker was geworden.
7520|B2|If she {hadn't worn} a helmet, she would have been badly injured.|v:wear;she;not=pastperf|Als ze geen helm had gedragen, was ze zwaargewond geraakt.|hadn't been wearing
7521|B2|What {would you have done} if they had refused to help?|v:do;you;?=wouldperf|Wat zou je hebben gedaan als ze hadden geweigerd te helpen?
7522|B2|If I had studied medicine, I {would be} a doctor now.|would be;would have been;had been|Als ik geneeskunde had gestudeerd, zou ik nu arts zijn.
7523|B2|If I weren't so shy, I {would have spoken} to her at the party last night.|would have spoken;will have spoken;had spoken|Als ik niet zo verlegen was, had ik haar gisteravond op het feest aangesproken.
7524|B2|You wouldn't be so tired now if you {had gone} to bed earlier last night.|had gone;would have gone;have gone|Je zou nu niet zo moe zijn als je gisteravond eerder naar bed was gegaan.
7525|C1|{had} the pilot not reacted so quickly, the plane would have crashed.|had;if;would|Als de piloot niet zo snel had gereageerd, was het vliegtuig neergestort.
7526|C1|But for your advice, I {would have made} a terrible mistake.|would have made;had made;will have made|Zonder jouw advies had ik een vreselijke fout gemaakt.
7527|C1|If the company had invested earlier, it {wouldn't be facing} bankruptcy today.|wouldn't be facing;hadn't been facing;won't have faced|Als het bedrijf eerder had geïnvesteerd, zou het nu niet op de rand van een faillissement staan.
7528|C1|Supposing the witness {had lied}, would anyone have found out?|had lied;would have lied;has lied|Stel dat de getuige had gelogen, zou iemand daar dan achter zijn gekomen?
# futureperf
7529|B2|This time tomorrow, I {will be sitting} on a beach in Spain.|v:sit;I;=willcont|Morgen om deze tijd zit ik op een strand in Spanje.
7530|B2|By the end of the year, we {will have saved} enough money for a new car.|v:save;we;=futperf|Tegen het einde van het jaar hebben we genoeg geld gespaard voor een nieuwe auto.
7531|B2|Don't call me at eight. I {will be putting} the children to bed then.|v:put;I;=willcont|Bel me niet om acht uur. Dan breng ik de kinderen naar bed.
7532|B2|{will you have finished} the report by Friday?|v:finish;you;?=futperf|Heb je het verslag vrijdag af?
7533|B2|By 2040, most petrol cars {will have disappeared} from our cities.|v:disappear;they;=futperf|Tegen 2040 zijn de meeste benzineauto's uit onze steden verdwenen.
7534|B2|You can't miss her at the station. She {will be wearing} a bright red coat.|v:wear;she;=willcont|Je kunt haar op het station niet missen. Ze draagt een felrode jas.
7535|B2|Next month I {will have been working} here for ten years.|will have been working;will be working;have been working|Volgende maand werk ik hier tien jaar.
7536|B2|Hurry up! By the time we get there, the shops {will have closed}.|will have closed;have closed;had closed|Schiet op! Tegen de tijd dat we er zijn, zijn de winkels dicht.
7537|C1|By the time the bridge opens, it {will have cost} taxpayers twice the original estimate.|will have cost;will be costing;has cost|Tegen de tijd dat de brug opengaat, heeft hij de belastingbetaler twee keer het oorspronkelijke bedrag gekost.
7538|C1|If nothing changes, by next spring the patients {will have been waiting} for surgery for over two years.|will have been waiting;will be waiting;have been waiting|Als er niets verandert, wachten de patiënten volgend voorjaar al meer dan twee jaar op een operatie.
7539|C1|The committee {will have reached} a decision by the time you read this letter.|will have reached;will be reaching;has been reaching|De commissie heeft al een beslissing genomen wanneer u deze brief leest.
7540|C1|I'd rather not visit them at noon tomorrow, as they {will be having} lunch.|will be having;will have had;have had|Ik ga morgen liever niet om twaalf uur bij ze langs, want dan zitten ze te eten.
# passiveadv
7541|B2|He is said {to be} one of the richest men in the country.|to be;being;that he is|Hij schijnt een van de rijkste mannen van het land te zijn.
7542|B2|{it} is believed that the painting was stolen during the war.|it;there;he|Men denkt dat het schilderij in de oorlog is gestolen.
7543|B2|The thieves are thought {to have escaped} through a window last night.|to have escaped;to escape;having escaped|De dieven zijn vannacht vermoedelijk door een raam ontsnapt.
7544|B2|I don't like {being told} what to do.|being told;telling;be told|Ik hou er niet van als mensen me vertellen wat ik moet doen.
7545|B2|She was {given} a gold watch when she retired.|given;been given;giving|Ze kreeg een gouden horloge toen ze met pensioen ging.
7546|B2|The children were made {to apologise}.|to apologise;apologise;apologising|De kinderen moesten hun excuses aanbieden.
7547|B2|This problem needs {to be solved} as soon as possible.|to be solved;to solve;be solved|Dit probleem moet zo snel mogelijk worden opgelost.
7548|B2|The new hospital is expected {to open} next spring.|to open;opening;that it opens|Het nieuwe ziekenhuis gaat naar verwachting volgend voorjaar open.
7549|C1|The suspect is alleged {to have been seen} near the bank shortly before the robbery.|to have been seen;to have seen;to be seen|De verdachte zou kort voor de overval in de buurt van de bank zijn gezien.
7550|C1|{there} are thought to be fewer than fifty of these birds left in the wild.|there;it;they|Er zouden in het wild nog minder dan vijftig van deze vogels over zijn.
7551|C1|Several employees complained about {having been misled} by the management.|having been misled;having misled;been misled|Verschillende werknemers klaagden dat ze door de directie waren misleid.
7552|C1|The report, {which} is understood to have been leaked by a minister, has caused an outcry.|which;that;what|Het rapport, dat naar verluidt door een minister is gelekt, heeft voor veel ophef gezorgd.
# pastmodal
7553|B2|I have a terrible headache. I {shouldn't have drunk} so much wine last night.|shouldn't have drunk;mustn't have drunk;shouldn't drunk|Ik heb vreselijke hoofdpijn. Ik had gisteravond niet zoveel wijn moeten drinken.
7554|B2|The ground is wet. It {must have rained} during the night.|must have rained;should have rained;can't have rained|De grond is nat. Het heeft vannacht vast geregend.
7555|B2|She {can't have seen} us, because she didn't say hello.|can't have seen;must have seen;shouldn't have seen|Ze kan ons niet gezien hebben, want ze zei geen hallo.
7556|B2|You {should have told} me you were coming! I would have cooked something.|should have told;must have told;should told|Je had me moeten vertellen dat je kwam! Dan had ik iets gekookt.
7557|B2|I'm not sure why he's late. He {might have missed} the bus.|might have missed;can't have missed;should have missed|Ik weet niet zeker waarom hij te laat is. Misschien heeft hij de bus gemist.
7558|B2|You {needn't have bought} any bread. We already have two loaves.|needn't have bought;can't have bought;mustn't have bought|Je had geen brood hoeven kopen. We hebben al twee broden.
7559|B2|Why did you climb on the roof? You {could have killed} yourself!|could have killed;can have killed;must have killed|Waarom ben je op het dak geklommen? Je had wel dood kunnen zijn!
7560|B2|My wallet isn't in my bag. I {must have left} it in the taxi.|must have left;must left;should have left|Mijn portemonnee zit niet in mijn tas. Ik heb hem vast in de taxi laten liggen.
7561|C1|He resigned the very next morning, so he {must have been planning} it for some time.|must have been planning;must be planning;should have planned|Hij nam meteen de volgende ochtend ontslag, dus hij was het vast al een tijdje van plan.
7562|C1|The letter {may well have been} written by someone else; the handwriting is quite different.|may well have been;may well has been;may well have|De brief is heel goed mogelijk door iemand anders geschreven, want het handschrift is heel anders.
7563|C1|You {might at least have apologised} for keeping us waiting!|o:might/at least/have/apologised|Je had op zijn minst je excuses kunnen aanbieden omdat je ons liet wachten!|might have at least apologised;might have apologised at least;at least might have apologised
7564|C1|The accident {would never have happened} if the brakes had been checked.|o:would/never/have/happened|Het ongeluk was nooit gebeurd als de remmen waren gecontroleerd.|would have never happened;never would have happened
# wish
7565|B2|I wish I {had} more free time. I'm always working.|had;have;would have|Ik wou dat ik meer vrije tijd had. Ik ben altijd aan het werk.
7566|B2|I wish I {hadn't eaten} so much last night.|v:eat;I;not=pastperf|Ik wou dat ik gisteravond niet zoveel had gegeten.
7567|B2|I wish it {would stop} raining. We've been inside all day.|would stop;will stop;stops|Hield het maar op met regenen. We zitten al de hele dag binnen.
7568|B2|If only I {could} remember where I put my passport!|could;can;would|Kon ik me maar herinneren waar ik mijn paspoort heb gelegd!
7569|B2|She wishes she {had studied} harder when she was at school.|had studied;would study;has studied|Ze zou willen dat ze op school harder had geleerd.
7570|B2|I wish you {wouldn't leave} your shoes in the hall. I always fall over them.|wouldn't leave;won't leave;don't leave|Ik wou dat je je schoenen niet steeds in de gang liet staan. Ik struikel er altijd over.
7571|B2|It's time we {went} home. The children are tired.|went;will go;have gone|Het wordt tijd dat we naar huis gaan. De kinderen zijn moe.
7572|B2|I'd rather you {didn't smoke} in here.|didn't smoke;won't smoke;not smoke|Ik heb liever dat je hier niet rookt.
7573|C1|He spoke to us as if we {were} children.|were;are being;would be|Hij sprak tegen ons alsof we kinderen waren.
7574|C1|If only the engineers {had listened} to the warnings before the disaster!|v:listen;they;=pastperf|Hadden de ingenieurs voor de ramp maar naar de waarschuwingen geluisterd!
7575|C1|It's high time the government {took} the housing shortage seriously.|took;will take;has taken|Het wordt hoog tijd dat de regering het woningtekort serieus neemt.
7576|C1|I'd rather you {hadn't mentioned} it to him yesterday; now he's worried.|hadn't mentioned;haven't mentioned;wouldn't mention|Ik had liever gehad dat je het gisteren niet tegen hem had gezegd, want nu maakt hij zich zorgen.
# causative
7577|B2|I {had my hair cut} yesterday.|had my hair cut;have cut my hair;had my hair cutting|Ik ben gisteren naar de kapper geweest.
7578|B2|We're having our kitchen {painted} this week.|painted;paint;painting|We laten deze week onze keuken schilderen.
7579|B2|You should have your eyes {tested}.|tested;test;testing|Je zou je ogen eens moeten laten controleren.
7580|B2|She got her brother {to fix} the car.|to fix;fix;fixed|Ze heeft haar broer zover gekregen dat hij de auto repareerde.
7581|B2|Where did you {have that suit made}?|o:have/that suit/made|Waar heb je dat pak laten maken?
7582|B2|The boss had us {work} late every day last week.|work;to work;worked|We moesten vorige week elke dag overwerken van de baas.
7583|B2|I need to {get my passport renewed} before the summer.|o:get/my passport/renewed|Ik moet voor de zomer mijn paspoort laten verlengen.
7584|B2|Have you had the heating {repaired} yet?|repaired;repair;to repair|Heb je de verwarming al laten repareren?
7585|C1|He had his licence {taken} away after driving through three red lights.|taken;taking;been taken|Zijn rijbewijs werd ingenomen nadat hij door drie rode lichten was gereden.
7586|C1|The editor won't have her decisions {questioned} by anyone.|questioned;question;to question|De hoofdredacteur accepteert het niet dat iemand haar beslissingen in twijfel trekt.
7587|C1|We finally got the photocopier {working} again after an hour.|working;work;worked|Na een uur kregen we het kopieerapparaat eindelijk weer aan de praat.
7588|C1|The museum is {having the statue restored} by a team from Florence.|o:having/the statue/restored|Het museum laat het standbeeld door een team uit Florence restaureren.
# reporting
7589|B2|He denied {taking} the money.|taking;to take;take|Hij ontkende dat hij het geld had gepakt.
7590|B2|My doctor advised me {to do} more exercise.|to do;doing;do|Mijn arts raadde me aan meer te bewegen.
7591|B2|She suggested {going} to the cinema.|going;to go;us to go|Ze stelde voor om naar de bioscoop te gaan.
7592|B2|They refused {to pay} the bill.|to pay;paying;pay|Ze weigerden de rekening te betalen.
7593|B2|He apologised {for being} late.|for being;to be;being|Hij bood zijn excuses aan omdat hij te laat was.
7594|B2|She warned us {not to swim} in the river.|not to swim;to not swimming;don't swim|Ze waarschuwde ons niet in de rivier te zwemmen.
7595|B2|The company promised {to replace} the broken machine.|to replace;replacing;replace|Het bedrijf beloofde de kapotte machine te vervangen.
7596|B2|He congratulated me {on passing} my driving test.|on passing;to pass;for pass|Hij feliciteerde me met het halen van mijn rijexamen.
7597|C1|The minister admitted {having known} about the risks for months.|having known;to have known;to know|De minister gaf toe al maanden van de risico's te hebben geweten.
7598|C1|She accused the newspaper {of distorting} her words.|of distorting;for distorting;to distort|Ze beschuldigde de krant ervan haar woorden te verdraaien.
7599|C1|The union urged its members {to reject} the offer.|to reject;rejecting;that they reject|De vakbond riep zijn leden op het aanbod af te wijzen.
7600|C1|He was reminded {that} the deadline could not be extended.|that;to;of|Hij werd eraan herinnerd dat de deadline niet kon worden verlengd.
# participle
7601|B2|{walking} down the street, I met an old school friend.|walking;walked;to walk|Toen ik over straat liep, kwam ik een oude schoolvriend tegen.
7602|B2|The man {sitting} next to me on the plane talked for hours.|sitting;sat;who sitting|De man die in het vliegtuig naast me zat, praatte urenlang.
7603|B2|Most of the people {invited} to the wedding couldn't come.|invited;inviting;who invited|De meeste mensen die voor de bruiloft waren uitgenodigd, konden niet komen.
7604|B2|{having finished} his homework, he went out to play.|having finished;finished;have finished|Nadat hij zijn huiswerk had gemaakt, ging hij buiten spelen.
7605|B2|Not {knowing} what to say, she just smiled.|knowing;known;to know|Omdat ze niet wist wat ze moest zeggen, glimlachte ze alleen maar.
7606|B2|The bridge, {built} in 1890, is still in use.|built;building;was built|De brug, die in 1890 is gebouwd, is nog steeds in gebruik.
7607|B2|He hurt his back {lifting} a heavy box.|lifting;lifted;to lift|Hij bezeerde zijn rug toen hij een zware doos optilde.
7608|B2|I left the house early so as {not to miss} the train.|not to miss;to not missing;not missing|Ik ging vroeg van huis om de trein niet te missen.
7609|C1|{seen} from the air, the forest looks like a green carpet.|seen;seeing;having seen|Vanuit de lucht gezien lijkt het bos op een groen tapijt.
7610|C1|The talks {having} broken down, both sides returned home without an agreement.|having;have;had|Nu de onderhandelingen waren mislukt, keerden beide partijen zonder akkoord naar huis terug.
7611|C1|{having been warned} about the storm, the fishermen stayed in the harbour.|having been warned;having warned;being warning|Omdat ze voor de storm waren gewaarschuwd, bleven de vissers in de haven.
7612|C1|With so many staff {working} from home, the office feels deserted.|working;work;are working|Nu zoveel medewerkers thuiswerken, voelt het kantoor verlaten.
# linking
7613|B2|{despite} the heavy rain, the match went ahead.|despite;although;even though|Ondanks de zware regen ging de wedstrijd door.
7614|B2|She loves the city, {whereas} her husband prefers the countryside.|whereas;despite;unless|Zij is dol op de stad, terwijl haar man liever op het platteland zit.
7615|B2|The flight was cancelled {due to} fog.|due to;because;since|De vlucht is geannuleerd vanwege mist.
7616|B2|You can borrow my car {as long as} you drive carefully.|as long as;unless;as far as|Je mag mijn auto lenen, zolang je maar voorzichtig rijdt.
7617|B2|The hotel was expensive. {however}, the service was excellent.|however;although;whereas|Het hotel was duur. De service was echter uitstekend.
7618|B2|In spite of {feeling} ill, he gave his speech.|feeling;he felt;felt|Hoewel hij zich ziek voelde, hield hij zijn toespraak.
7619|B2|{instead of} complaining, you could try to help.|instead of;in case of;because of|In plaats van te klagen zou je kunnen proberen te helpen.
7620|B2|Sales have fallen sharply. {as a result}, two shops will have to close.|as a result;on the other hand;in contrast|De verkoop is sterk gedaald. Daardoor moeten er twee winkels sluiten.
7621|C1|The plan is risky. {nevertheless}, the board has decided to go ahead with it.|nevertheless;therefore;otherwise|Het plan is riskant. Toch heeft het bestuur besloten ermee door te gaan.
7622|C1|{much as} I admire her work, I can't agree with her conclusions.|much as;as much;however|Hoezeer ik haar werk ook bewonder, ik kan het niet eens zijn met haar conclusies.
7623|C1|The old system was slow and unreliable. {moreover}, it was expensive to maintain.|moreover;nevertheless;otherwise|Het oude systeem was traag en onbetrouwbaar. Bovendien was het onderhoud duur.
7624|C1|No decision will be made {until such time as} all the facts are known.|until such time as;as far as;in such time as|Er wordt geen beslissing genomen totdat alle feiten bekend zijn.
# wordform
7625|B2|We were impressed by the {kindness} of the local people.|w:kind|We waren onder de indruk van de vriendelijkheid van de mensen daar.
7626|B2|It is {impossible} to park here on Saturdays.|w:possible|Het is onmogelijk om hier op zaterdag te parkeren.
7627|B2|Regular exercise can {strengthen} your heart.|w:strong|Regelmatig bewegen kan je hart sterker maken.
7628|B2|She got the job because of her {ability} to solve problems quickly.|w:able|Ze kreeg de baan vanwege haar vermogen om problemen snel op te lossen.
7629|B2|I'm sorry, but his behaviour was completely {unacceptable}.|w:accept|Het spijt me, maar zijn gedrag was volstrekt onacceptabel.
7630|B2|The {growth} of the city has caused serious traffic problems.|w:grow|De groei van de stad heeft ernstige verkeersproblemen veroorzaakt.
7631|B2|Please check the {length} of the table before you buy it.|w:long|Controleer de lengte van de tafel voordat je hem koopt.
7632|B2|He apologised for his {rudeness} to the waiter.|w:rude|Hij bood zijn excuses aan voor zijn onbeleefdheid tegen de ober.
7633|C1|The witness's story sounded highly {unlikely}, so the police didn't believe him.|w:likely|Het verhaal van de getuige klonk hoogst onwaarschijnlijk, dus de politie geloofde hem niet.
7634|C1|Many people {underestimate} how long it takes to learn a language and expect to be fluent within a year.|underestimate;overestimate;undervalue|Veel mensen onderschatten hoelang het duurt om een taal te leren en verwachten binnen een jaar vloeiend te zijn.
7635|C1|The {withdrawal} of the troops was completed ahead of schedule.|w:withdraw|De terugtrekking van de troepen was eerder klaar dan gepland.
7636|C1|The judge questioned the {reliability} of the evidence.|w:reliable|De rechter twijfelde aan de betrouwbaarheid van het bewijs.
# inversion
7637|B2|Never {have I seen} such a beautiful sunset.|o:have/I/seen|Nog nooit heb ik zo'n mooie zonsondergang gezien.
7638|B2|Not only {did he forget} my birthday, but he also blamed me for it.|did he forget;he forgot;forgot he|Niet alleen vergat hij mijn verjaardag, hij gaf mij daar ook nog de schuld van.
7639|B2|Under no circumstances {should you open} this door.|should you open;you should open;should open you|U mag deze deur onder geen enkele omstandigheid openen.
7640|B2|Only after the meeting {did I realise} my mistake.|did I realise;I realised;realised I|Pas na de vergadering besefte ik mijn fout.
7641|C1|Rarely {does the committee change} its mind.|does the committee change;the committee changes;changes the committee|Zelden verandert de commissie van gedachten.
7642|C1|Hardly had the concert begun {when} the power failed.|when;than;that|Het concert was nog maar net begonnen of de stroom viel uit.
7643|C1|Little {did they know} that they were being watched.|o:did/they/know|Ze hadden geen idee dat ze in de gaten werden gehouden.
7644|C1|Not until the following day {was the full extent} of the damage discovered.|was the full extent;the full extent was;did the full extent|Pas de volgende dag werd de volledige omvang van de schade ontdekt.
7645|C1|So convincing {was his story} that nobody questioned it.|was his story;his story was;did his story|Zijn verhaal was zo overtuigend dat niemand eraan twijfelde.
7646|C1|At no time {were the passengers} in any danger.|were the passengers;the passengers were;did the passengers|De passagiers zijn op geen enkel moment in gevaar geweest.
7647|C1|On no account {must this information be} passed on to the press.|o:must/this information/be|Deze informatie mag in geen geval aan de pers worden doorgegeven.
7648|C1|I didn't believe a word of it, and nor {did anyone else}.|o:did/anyone/else|Ik geloofde er geen woord van, en niemand anders trouwens.
# cleft
7649|B2|{what} I need is a long holiday.|what;that;which|Wat ik nodig heb, is een lange vakantie.
7650|B2|It was my sister {who} found the money, not me.|who;which;what|Het was mijn zus die het geld vond, niet ik.
7651|B2|I {do} like your new haircut! It really suits you.|do;am;does|Ik vind je nieuwe kapsel écht mooi! Het staat je goed.
7652|B2|It wasn't until midnight {that} we got home.|that;than;what|Het was al middernacht toen we thuiskwamen.
7653|C1|All I did {was ask} a simple question.|was ask;was asked;did ask|Ik stelde alleen maar een simpele vraag.
7654|C1|What annoys me {is the way} he interrupts everyone.|is the way;are the way;the way is|Wat me ergert, is de manier waarop hij iedereen onderbreekt.
7655|C1|It is precisely because she is so honest {that} people trust her.|that;why;what|Juist omdat ze zo eerlijk is, vertrouwen mensen haar.
7656|C1|The reason {why} the project failed is still unclear.|why;because;how|De reden waarom het project mislukte, is nog steeds onduidelijk.
7657|C1|What the report {does not mention} is who paid for the research.|does not mention;is not mention;not mentions|Wat het rapport niet vermeldt, is wie het onderzoek heeft betaald.
7658|C1|It was only when the lights came on {that we noticed} the damage.|that we noticed;did we notice;we had noticed|Pas toen het licht aanging, zagen we de schade.
7659|C1|What happened {was that} the driver fell asleep at the wheel.|was that;was what;that was|Wat er gebeurde, was dat de chauffeur achter het stuur in slaap viel.
7660|C1|The last thing I want {is to cause} any trouble.|o:is/to/cause|Het laatste wat ik wil, is problemen veroorzaken.
# subjunctive
7661|C1|The doctor insisted that he {stay} in bed for a week.|stay;to stay;staying|De dokter stond erop dat hij een week in bed bleef.
7662|C1|It is essential that every student {be} present at the exam.|be;being;to be|Het is van essentieel belang dat elke student bij het examen aanwezig is.
7663|C1|They demanded that the money {be returned} immediately.|be returned;returned;to be returned|Ze eisten dat het geld onmiddellijk werd teruggegeven.
7664|C1|I suggest that she {speak} to a lawyer before signing anything.|speak;to speak;speaking|Ik stel voor dat ze met een advocaat praat voordat ze iets tekent.
7665|C1|We propose that the meeting {be postponed} until May.|be postponed;postponed;to postpone|We stellen voor de vergadering tot mei uit te stellen.
7666|C1|{were} the company to close, hundreds of people would lose their jobs.|were;if;would|Als het bedrijf zou sluiten, zouden honderden mensen hun baan verliezen.
7667|C1|The contract requires that all work {be completed} by the end of June.|be completed;to be completed;completing|Het contract vereist dat al het werk eind juni klaar is.
7668|C1|She asked that her name {not be mentioned} in the article.|o:not/be/mentioned|Ze vroeg of haar naam niet in het artikel kon worden genoemd.
7669|C1|{come} what may, we will finish the job.|come;comes;coming|Wat er ook gebeurt, we maken het werk af.
7670|C1|The judge ordered that the documents {be made} public.|be made;made;making|De rechter bepaalde dat de documenten openbaar moesten worden gemaakt.
7671|C1|Far {be it from me} to criticise, but this design won't work.|o:be/it/from/me|Ik wil echt geen kritiek leveren, maar dit ontwerp gaat niet werken.
7672|C1|Her lawyer advised that she {remain} silent during the interview.|remain;to remain;remaining|Haar advocaat adviseerde haar om tijdens het verhoor te zwijgen.
# condadv
7673|C1|{had I known} you were ill, I would have come sooner.|o:had/I/known|Had ik geweten dat je ziek was, dan was ik eerder gekomen.
7674|C1|{should you need} any help, please don't hesitate to contact us.|should you need;would you need;you should need|Mocht u hulp nodig hebben, neem dan gerust contact met ons op.
7675|C1|You may use the hall {provided that} you leave it clean.|provided that;unless;in case|U mag de zaal gebruiken, op voorwaarde dat u hem schoon achterlaat.
7676|C1|{if it weren't for} my parents, I couldn't afford to study.|if it weren't for;if it wasn't;unless it were|Zonder mijn ouders zou ik mijn studie niet kunnen betalen.
7677|C1|Take your passport with you {in case} they ask for identification.|in case;provided that;unless|Neem je paspoort mee, voor het geval ze om een legitimatie vragen.
7678|C1|{even if} they offered me twice the salary, I wouldn't go back.|even if;unless;as if|Zelfs als ze me twee keer zoveel salaris boden, zou ik niet teruggaan.
7679|C1|{whether} you like it or not, the rules apply to everyone.|whether;if;unless|Of je het nu leuk vindt of niet, de regels gelden voor iedereen.
7680|C1|The theatre will have to close {unless} new funding is found soon.|unless;provided;in case|Het theater moet sluiten, tenzij er snel nieuwe financiering wordt gevonden.
7681|C1|{no matter how} hard I try, I can't remember his name.|no matter how;no matter what;how much|Hoe hard ik ook mijn best doe, ik kan me zijn naam niet herinneren.
7682|C1|We must act now; {otherwise}, it will be too late.|otherwise;unless;therefore|We moeten nu ingrijpen, anders is het te laat.
7683|C1|{had it not been for} the firefighters, the whole street would have burned down.|had it not been for;if it wasn't;would it not be for|Zonder de brandweer was de hele straat afgebrand.
7684|C1|The tent is fine {so long as} it doesn't rain.|so long as;unless;as far as|De tent is prima, zolang het maar niet regent.
# collocation
7685|C1|We need to {make} a decision by tomorrow.|make;do;set|We moeten uiterlijk morgen een beslissing nemen.
7686|C1|The scandal {did} serious damage to his reputation.|did;made;gave|Het schandaal heeft zijn reputatie ernstig geschaad.
7687|C1|She has a {heavy} cold and has lost her voice.|heavy;strong;big|Ze is zwaar verkouden en is haar stem kwijt.
7688|C1|The speech {drew} attention to the housing shortage.|drew;took;made|De toespraak vestigde de aandacht op het woningtekort.
7689|C1|After hours of talks, they finally {reached} an agreement.|reached;arrived;came|Na urenlang overleg bereikten ze eindelijk een akkoord.
7690|C1|The new rules come into {force} on 1 January.|force;power;work|De nieuwe regels treden op 1 januari in werking.
7691|C1|He {took} advantage of the situation to make money.|took;made;had|Hij maakte van de situatie gebruik om geld te verdienen.
7692|C1|There was a {sharp} rise in prices last year.|sharp;heavy;hard|Er was vorig jaar een scherpe prijsstijging.
7693|C1|I {strongly} recommend that you read the contract first.|strongly;deeply;heavily|Ik raad je ten zeerste aan eerst het contract te lezen.
7694|C1|The witness {bears} no resemblance to the man in the photo.|bears;wears;makes|De getuige lijkt helemaal niet op de man op de foto.
7695|C1|She was {bitterly} disappointed when she didn't get the part.|bitterly;strongly;heavily|Ze was bitter teleurgesteld toen ze de rol niet kreeg.
7696|C1|We should {bear} in mind that prices may rise.|bear;take;make|We moeten in gedachten houden dat de prijzen kunnen stijgen.
# perfinf
7697|C1|He seems {to have forgotten} our appointment; he isn't here.|to have forgotten;to forget;having forgotten|Hij lijkt onze afspraak te zijn vergeten, want hij is er niet.
7698|C1|I'm sorry {to have kept} you waiting so long.|to have kept;to have keep;having kept|Het spijt me dat ik u zo lang heb laten wachten.
7699|C1|She appears {to be recovering} well from the operation.|to be recovering;be recovering;that she recovers|Ze lijkt goed van de operatie te herstellen.
7700|C1|He claims {to have met} the president twice.|to have met;to meet;having met|Hij beweert dat hij de president twee keer heeft ontmoet.
7701|C1|We were to {have moved} last month, but the house wasn't ready.|have moved;had moved;moved|We hadden vorige maand zullen verhuizen, maar het huis was niet klaar.
7702|C1|I regret {not having told} her the truth at the time.|o:not/having/told|Ik heb er spijt van dat ik haar destijds niet de waarheid heb verteld.|having not told
7703|C1|The vase is too old {to be repaired}.|to be repaired;to be repairing;being repaired|De vaas is te oud om nog gerepareerd te worden.
7704|C1|She is the first woman {to have won} the prize twice.|to have won;to have win;having won|Ze is de eerste vrouw die de prijs twee keer heeft gewonnen.
7705|C1|He resents {having been treated} like a child.|having been treated;having treated;to have been treated|Hij neemt het kwalijk dat hij als een kind is behandeld.
7706|C1|The files turned out {to have been deleted} by mistake the week before.|to have been deleted;to have deleted;being deleted|De bestanden bleken de week ervoor per ongeluk te zijn verwijderd.
7707|C1|I would love {to have seen} his face when you told him!|to have seen;having seen;to have saw|Ik had zijn gezicht wel eens willen zien toen je het hem vertelde!
7708|C1|They were lucky not {to have been hurt} in the crash.|to have been hurt;to have hurt;having been hurt|Ze hadden geluk dat ze bij het ongeluk niet gewond zijn geraakt.
# nounprep
7709|C1|There has been a sharp increase {in} the price of food.|in;of;at|De prijs van voedsel is sterk gestegen.
7710|C1|What is the main reason {for} the delay?|for;of;to|Wat is de belangrijkste reden voor de vertraging?
7711|C1|Is there any alternative {to} surgery?|to;of;from|Is er een alternatief voor een operatie?
7712|C1|Smoking has a harmful effect {on} your lungs.|on;to;at|Roken heeft een schadelijk effect op je longen.
7713|C1|Nobody has found a solution {to} the problem yet.|to;on;at|Niemand heeft nog een oplossing voor het probleem gevonden.
7714|C1|She has a good relationship {with} her stepfather.|with;at;of|Ze heeft een goede band met haar stiefvader.
7715|C1|There is a growing demand {for} electric cars.|for;of;to|Er is een groeiende vraag naar elektrische auto's.
7716|C1|His attitude {towards} his colleagues has improved.|towards;from;at|Zijn houding tegenover zijn collega's is verbeterd.
7717|C1|The report puts great emphasis {on} safety.|on;to;in|Het rapport legt veel nadruk op veiligheid.
7718|C1|I have no intention {of} apologising.|of;to;for|Ik ben niet van plan mijn excuses aan te bieden.
7719|C1|There is a lack {of} affordable housing in the region.|of;in;to|Er is in de regio een gebrek aan betaalbare woningen.
7720|C1|The witness has no recollection {of} the accident.|of;to;at|De getuige herinnert zich niets van het ongeluk.`;
// nr | level | sentence with {word} | Dutch | meaning in Dutch (for the owner) | * = another word starts with the same letter, so the meaning stays
const WORDS = `8001|A1|I'm tired. I want to go to {bed}.|Ik ben moe. Ik wil naar bed.|bed|
8002|A1|We live in a {house} with a big garden.|We wonen in een huis met een grote tuin.|huis|*
8003|A1|Dinner is ready. Come and sit at the {table}.|Het eten is klaar. Kom aan tafel zitten.|tafel|
8004|A1|Someone is knocking. Can you open the {door}?|Er klopt iemand. Kun je de deur opendoen?|deur|
8005|A1|It's cold in here. Please close the {window}.|Het is hier koud. Doe het raam dicht, alsjeblieft.|raam|
8006|A1|I can't buy it. I don't have any {money}.|Ik kan het niet kopen. Ik heb geen geld.|geld|
8007|A1|I'm ill. I'm going to the {doctor} this afternoon.|Ik ben ziek. Ik ga vanmiddag naar de dokter.|dokter|
8008|A1|I can't call you. I left my {phone} at home.|Ik kan je niet bellen. Ik heb mijn telefoon thuis laten liggen.|telefoon|
8009|A1|It's warm today and the {sun} is shining.|Het is warm vandaag en de zon schijnt.|zon|
8010|A1|Take an umbrella because of the {rain}.|Neem een paraplu mee vanwege de regen.|regen|
8011|A1|My father is in the {kitchen}, making dinner.|Mijn vader is in de keuken aan het koken.|keuken|
8012|A1|My children go to {school} by bike.|Mijn kinderen gaan op de fiets naar school.|school|
8013|A1|I'm reading a very good {book}.|Ik lees een heel goed boek.|boek|
8014|A1|Our English {teacher} gives us homework every week.|Onze docent Engels geeft ons elke week huiswerk.|docent|
8015|A1|I'm thirsty. Can I have a glass of {water}?|Ik heb dorst. Mag ik een glas water?|water|*
8016|A1|The baby drinks {milk} before bed.|De baby drinkt melk voor het slapengaan.|melk|
8017|A1|I buy fresh {bread} at the baker's.|Ik koop vers brood bij de bakker.|brood|*
8018|A1|The {train} to London leaves from platform two.|De trein naar Londen vertrekt van perron twee.|trein|
8019|A1|There are too many people on the bus, so I go to work by {car}.|Er zitten te veel mensen in de bus, dus ga ik met de auto naar mijn werk.|auto|*
8020|A1|My {birthday} is on 3 May. I'll be thirty.|Op 3 mei is mijn verjaardag. Ik word dertig.|verjaardag|
8021|A1|My {mother} is sixty and my father is sixty-two.|Mijn moeder is zestig en mijn vader is tweeënzestig.|moeder|
8022|A1|My sister has one child, a {daughter} called Emma.|Mijn zus heeft één kind, een dochter die Emma heet.|dochter|
8023|A1|There are seven days in a {week}.|Er zitten zeven dagen in een week.|week|
8024|A1|December is the last {month} of the year.|December is de laatste maand van het jaar.|maand|
8025|A1|We have {breakfast} at seven in the morning.|We ontbijten om zeven uur 's morgens.|ontbijt|
8026|A1|It's cold outside. Put on your {coat}.|Het is koud buiten. Trek je jas aan.|jas|*
8027|A1|These {shoes} are too small. My feet hurt.|Deze schoenen zijn te klein. Mijn voeten doen pijn.|schoenen|
8028|A1|Our {dog} barks when somebody comes to the door.|Onze hond blaft als er iemand aan de deur komt.|hond|
8029|A1|We swim in the {sea} every summer.|We zwemmen elke zomer in zee.|zee|
8030|A1|I can't open the door. I've lost my {key}.|Ik kan de deur niet openen. Ik ben mijn sleutel kwijt.|sleutel|
8031|A1|Red is my favourite {colour}.|Rood is mijn lievelingskleur.|kleur|
8032|A1|What time do you {get up} in the morning?|Hoe laat sta je 's morgens op?|opstaan|
8033|A1|I {work} in an office five days a week.|Ik werk vijf dagen per week op kantoor.|werken|
8034|A1|I'm hungry. I want to {eat} something.|Ik heb honger. Ik wil iets eten.|eten|
8035|A1|Are you thirsty? What would you like to {drink}?|Heb je dorst? Wat wil je drinken?|drinken|
8036|A1|I can't {sleep}. The neighbours are making too much noise.|Ik kan niet slapen. De buren maken te veel lawaai.|slapen|*
8037|A1|I like to {read} the newspaper in the morning.|Ik lees 's morgens graag de krant.|lezen|
8038|A1|Can you {write} your name here, please?|Wilt u hier uw naam schrijven, alstublieft?|schrijven|
8039|A1|Do you {speak} English?|Spreek je Engels?|spreken|
8040|A1|We need milk. I'll {buy} some at the supermarket.|We hebben melk nodig. Ik koop wel wat bij de supermarkt.|kopen|*
8041|A1|The film was very {long}. It took three hours.|De film was erg lang. Hij duurde drie uur.|lang|
8042|A1|This soup isn't {hot}. Can you warm it up?|Deze soep is niet heet. Kun je hem opwarmen?|heet|*
8043|A1|I'm {hungry}. Is there anything to eat?|Ik heb honger. Is er iets te eten?|hongerig|
8044|A1|I've worked all day. I'm very {tired}.|Ik heb de hele dag gewerkt. Ik ben erg moe.|moe|*
8045|A1|My grandfather is ninety. He is very {old}.|Mijn opa is negentig. Hij is heel oud.|oud|
8046|A1|A Ferrari is very {expensive}. I can't buy one.|Een Ferrari is heel duur. Ik kan er geen kopen.|duur|
8047|A1|I got up at five today. That's very {early}!|Ik ben vandaag om vijf uur opgestaan. Dat is heel vroeg!|vroeg|
8048|A1|{yesterday} was Monday, so today is Tuesday.|Gisteren was het maandag, dus vandaag is het dinsdag.|gisteren|
8049|A1|Today is Friday, so {tomorrow} is Saturday.|Vandaag is het vrijdag, dus morgen is het zaterdag.|morgen|
8050|A1|I don't work at the {weekend}, only from Monday to Friday.|Ik werk niet in het weekend, alleen van maandag tot en met vrijdag.|weekend|
8051|A2|I have an {appointment} with the dentist at ten.|Ik heb om tien uur een afspraak bij de tandarts.|afspraak|
8052|A2|Our {neighbour} lives in the house next door.|Onze buurman woont in het huis hiernaast.|buurman, buurvrouw|
8053|A2|The plane leaves in two hours. We have to go to the {airport} now.|Het vliegtuig vertrekt over twee uur. We moeten nu naar het vliegveld.|vliegveld|
8054|A2|You can't travel to Brazil without a {passport}.|Zonder paspoort kun je niet naar Brazilië reizen.|paspoort|
8055|A2|I've packed my {suitcase} for the holiday.|Ik heb mijn koffer voor de vakantie ingepakt.|koffer|
8056|A2|He broke his leg, so he had to stay in {hospital} for a week.|Hij heeft zijn been gebroken, dus moest hij een week in het ziekenhuis blijven.|ziekenhuis|
8057|A2|The {weather} is terrible today. It's cold, wet and windy.|Het weer is vandaag verschrikkelijk. Het is koud, nat en winderig.|weer|
8058|A2|I have a terrible {headache}. Do you have an aspirin?|Ik heb vreselijke hoofdpijn. Heb je een aspirine?|hoofdpijn|
8059|A2|Can you help me carry the {shopping} in from the car?|Kun je me helpen de boodschappen uit de auto te halen?|boodschappen|*
8060|A2|Waiter, could we have the {bill}, please? We'd like to pay.|Ober, mogen we de rekening? We willen graag betalen.|rekening|
8061|A2|You can put the butter back in the {fridge}. It has to stay cold.|Je kunt de boter terugzetten in de koelkast. Die moet koud blijven.|koelkast|*
8062|A2|We live on the fifth floor, but there's no {lift}, so we have to walk up.|We wonen op de vijfde verdieping, maar er is geen lift, dus we moeten met de trap.|lift|
8063|A2|Stop! The {traffic light} is red.|Stop! Het stoplicht staat op rood.|verkeerslicht|
8064|A2|It's my mum's birthday. I've bought her a {present}.|Mijn moeder is jarig. Ik heb een cadeau voor haar gekocht.|cadeau|
8065|A2|I'm going to a {wedding} on Saturday. My cousin is getting married.|Ik ga zaterdag naar een bruiloft. Mijn nicht trouwt.|bruiloft|
8066|A2|You need a {ticket} to get on this train.|Je hebt een kaartje nodig om met deze trein te mogen.|kaartje|
8067|A2|I'd like to {borrow} your pen for a moment. I'll give it back.|Ik wil je pen graag even lenen. Je krijgt hem terug.|lenen (van iemand)|
8068|A2|Can you {lend} me ten euros? I'll pay you back tomorrow.|Kun je me tien euro lenen? Ik betaal je morgen terug.|uitlenen|*
8069|A2|Don't {forget} your keys! They're still on the table.|Vergeet je sleutels niet! Ze liggen nog op tafel.|vergeten|
8070|A2|I can't {find} my glasses. I've looked everywhere.|Ik kan mijn bril niet vinden. Ik heb overal gezocht.|vinden|
8071|A2|It's dark. Turn on the light so that you can {see}.|Het is donker. Doe het licht aan, dan kun je iets zien.|zien|
8072|A2|Let's {meet} in front of the cinema at eight.|Laten we om acht uur voor de bioscoop afspreken.|afspreken|*
8073|A2|I'm going to {cook} dinner tonight. Do you like fish?|Ik ga vanavond koken. Hou je van vis?|koken|*
8074|A2|The kitchen is dirty. We have to {clean} it.|De keuken is vies. We moeten hem schoonmaken.|schoonmaken|*
8075|A2|I need to {learn} these words for the test.|Ik moet deze woorden leren voor de toets.|leren|*
8076|A2|I don't {understand} this question. Can you explain it?|Ik begrijp deze vraag niet. Kun je hem uitleggen?|begrijpen|
8077|A2|Hurry up, or we'll {miss} the bus!|Schiet op, anders missen we de bus!|missen (te laat zijn voor)|
8078|A2|She's {afraid} of dogs, so she never goes to that park.|Ze is bang voor honden, dus ze gaat nooit naar dat park.|bang|
8079|A2|This box is too {heavy}. I can't lift it.|Deze doos is te zwaar. Ik kan hem niet optillen.|zwaar|
8080|A2|Shh! Be {quiet}. The baby is asleep.|Sst! Wees stil. De baby slaapt.|stil|
8081|A2|I got ten out of ten. The test was very {easy}!|Ik had een tien. De toets was heel makkelijk!|makkelijk|
8082|A2|The glass was {empty}, so I filled it again.|Het glas was leeg, dus ik heb het weer gevuld.|leeg|
8083|A2|It's {dangerous} to swim here. The water is very deep and fast.|Het is gevaarlijk om hier te zwemmen. Het water is heel diep en snel.|gevaarlijk|
8084|A2|I can't come on Friday. I'm very {busy} with work.|Ik kan vrijdag niet komen. Ik heb het erg druk met mijn werk.|druk|
8085|A2|The shop is {closed} on Sundays. It opens again on Monday.|De winkel is op zondag gesloten. Maandag gaat hij weer open.|gesloten|
8086|B1|He lost his job last year and is still {unemployed}.|Hij is vorig jaar zijn baan kwijtgeraakt en is nog steeds werkloos.|werkloos|
8087|B1|He's a good {employee}. He's never late and he works hard for the company.|Hij is een goede werknemer. Hij is nooit te laat en werkt hard voor het bedrijf.|werknemer|
8088|B1|She earns a good {salary} in her new job.|Ze verdient een goed salaris in haar nieuwe baan.|salaris|
8089|B1|I agree with you. In my {opinion}, the plan is too expensive.|Ik ben het met je eens. Naar mijn mening is het plan te duur.|mening|
8090|B1|I'm a nurse. This week I'm working the night {shift}, so I sleep during the day.|Ik ben verpleegkundige. Deze week heb ik nachtdienst, dus slaap ik overdag.|dienst (werk)|
8091|B1|We've made a {decision}: we're moving to Spain.|We hebben een beslissing genomen: we verhuizen naar Spanje.|beslissing|
8092|B1|The roads were icy, and there was a serious {accident} on the motorway.|De wegen waren glad en er was een ernstig ongeluk op de snelweg.|ongeluk|
8093|B1|He has a lot of {experience}. He's been a teacher for thirty years.|Hij heeft veel ervaring. Hij is al dertig jaar docent.|ervaring|
8094|B1|We were stuck in a {traffic jam} on the motorway for two hours.|We stonden op de snelweg twee uur vast in een file.|file (verkeer)|
8095|B1|I'm trying to {improve} my English by watching films.|Ik probeer mijn Engels te verbeteren door films te kijken.|verbeteren|
8096|B1|I can't {afford} a new car. I don't have enough money.|Ik kan me geen nieuwe auto veroorloven. Ik heb niet genoeg geld.|zich veroorloven|
8097|B1|The concert was cancelled, and everyone was very {disappointed}.|Het concert ging niet door en iedereen was erg teleurgesteld.|teleurgesteld|
8098|B1|My son is very {proud} of his first medal.|Mijn zoon is heel trots op zijn eerste medaille.|trots|
8099|B1|She's very {shy}. She doesn't like talking to people she doesn't know.|Ze is erg verlegen. Ze praat niet graag met mensen die ze niet kent.|verlegen|
8100|B1|If your laptop is broken, you can take it back to the shop and ask for a {refund}.|Als je laptop kapot is, kun je hem terugbrengen naar de winkel en je geld terugvragen.|terugbetaling|`;
const PASSIVE = 'lijdende vorm';
const rows = parseRows('en', ROWS), words = parseWords(WORDS);
export const EN: FixedLang = {
  lang: 'en', rules: RULES, rows, words, approved: EN_ON ? [...rows, ...words].map(b => b.nr) : [],
  verb: v => build(v.inf, v.tense as EnTense, v.subject, {not: v.not, ask: v.ask}),
  names: {pres: ['present simple'], past: ['past simple'], prescont: ['present continuous'], pastcont: ['past continuous'], perf: ['present perfect'], perfcont: ['present perfect continuous'], pastperf: ['past perfect'], will: ['toekomst met will'], goingto: ['toekomst met going to'], willcont: ['future continuous'], futperf: ['future perfect'],
    prespass: ['present simple', PASSIVE], pastpass: ['past simple', PASSIVE], perfpass: ['present perfect', PASSIVE], willpass: ['toekomst met will', PASSIVE], contpass: ['present continuous', PASSIVE], pastperfpass: ['past perfect', PASSIVE]},
  // a past tense is no good sentence next to now, since or yet; a present tense none next to yesterday or ago
  allows: (text, tense) => !(/^past/.test(tense) ? /\b(now|since|yet|at the moment|tomorrow|any more)\b|look!/i : /^pres|^will|^going/.test(tense) ? /\b(yesterday|ago|last (night|week|month|year|summer)|in \d{4}|since)\b/i : /\b(yesterday|ago|last (night|week|month|year)|in \d{4}|at the moment)\b/i).test(text),
  same: sameEn, forms: allFormsEn,
  slips: w => { const y = w.replace(/y$/, 'i'), f = w.replace(/fe?$/, 'v'); return [...new Set([w, ...['s', 'es', 'er', 'est', 'r', 'st', 'ly', 'y', 'ness', 'ment', 'ity'].flatMap(x => [w + x, y + x, f + x])])]; },
  small: /^(the|an?|to) /, common: new Set('the and for with you she his her him are was were not have has had does did don can this that they our your from when what who will would very'.split(' ')),
};
