// v215: fixed sentences for Spanish (the owner, 28 and 29 December 2026: the daily exercises for all six languages). Grammar that
// belongs to Spanish (the es learning line), not translated from Dutch. How a row works: fixed.ts. Written without the AI of the site.
// General Spanish that is right in Spain and in Latin America; vosotros is never asked. Never change a number: it is stored as
// "vast-<nr>". Grammar from 9001, vocabulary from 9801.
import {allFormsEs, buildEs, sameEs, type EsTense} from './esverb.ts';
import {parseRows, parseWords, type FixedLang} from './fixed.ts';
import {ES_ON} from './topics.ts';

const RULES: FixedLang['rules'] = {
  'es-present': {tense: 'pres', near: ['pret', 'imp'], why: 'De uitgang laat zien wie het doet: hablo, hablas, habla, hablamos, hablan. Bij -er en -ir: como, comes, come, comen, maar comemos en vivimos. La gente krijgt enkelvoud.'},
  'es-irregular': {tense: 'pres', near: ['pret', 'imp'], why: 'Deze werkwoorden zijn onregelmatig, vooral bij yo: soy, voy, tengo, hago, salgo, pongo, traigo, digo, sé, conozco.'},
  'es-stemchange': {tense: 'pres', near: ['pret', 'imp'], why: 'De klinker verandert: querer wordt quiero, poder wordt puedo, pedir wordt pido, jugar wordt juego. Bij nosotros verandert hij niet: queremos, podemos, pedimos.'},
  'es-serestar': {why: 'Ser: wat of wie iets is, afkomst, beroep, materiaal, tijd, en waar een feest of les is. Estar: hoe iemand of iets nu is, en waar iemand of iets is.'},
  'es-hay': {why: 'Hay: er is of er zijn, met un, met een getal, met muchos of zonder lidwoord. Está en están: waar iets bekends is, met el, la, mi of een naam.'},
  'es-article': {why: 'Woorden op -o zijn meestal mannelijk en op -a vrouwelijk, maar het is la mano, la foto, el problema en el mapa. El agua is vrouwelijk, met el voor de klank. Een – betekent: geen lidwoord, zoals bij een beroep.'},
  'es-plural': {why: 'Na een klinker komt -s: casas. Na een medeklinker -es: hoteles. Een z wordt c: lápiz, lápices. Habitación verliest het accent: habitaciones; joven krijgt er een: jóvenes.'},
  'es-adjective': {why: 'Het woord past bij de persoon of het ding: rojo, roja, rojos, rojas. Woorden op -e veranderen alleen in het meervoud. Voor een mannelijk woord wordt bueno buen; grande wordt voor een enkelvoud gran.'},
  'es-possessive': {why: 'Mi, tu en su krijgen -s bij meer dingen. Su is van hem, haar, u of hen. Nuestro past zich aan: nuestra casa. Mío, tuyo en suyo staan na het woord, na ser of na el en la.'},
  'es-demonstrative': {why: 'Este: hier. Ese: daar. Aquel: ver weg of lang geleden. Ze passen zich aan: esta, estos, estas. Esto en eso gebruik je zonder naamwoord, voor iets wat je niet noemt.'},
  'es-question': {why: 'Vraagwoorden hebben een accent. Qué: wat. Cuál: welke of wat bij ser, zoals cuál es tu nombre. Quién en quiénes: wie. Cuánto past zich aan: cuántos años, cuántas personas.'},
  'es-negation': {why: 'No staat voor het werkwoord. Staan nada, nadie of nunca erachter, dan blijft no staan: no hay nadie. Staan ze ervoor, dan komt er geen no: nadie quiere. Tampoco: ook niet. Ni: en ook geen.'},
  'es-gustar': {why: 'Gustar past bij het ding: me gusta el café, me gustan los gatos. Voor een werkwoord: gusta. De persoon is me, te, le, nos of les, ook als er a mi hermano staat. Zo ook encantar, doler, interesar en parecer.'},
  'es-reflexive': {tense: 'pres', near: ['pret', 'imp'], why: 'Bij deze werkwoorden hoort een woordje dat bij de persoon past: me levanto, te levantas, se levanta, nos levantamos, se levantan. Het staat voor het vervoegde werkwoord.'},
  'es-preposition': {why: 'A: ergens naartoe, bij een uur, en voor een persoon: visito a mi abuela. En: ergens in of op, met een vervoermiddel, bij een maand. De: vandaan of van. A met el wordt al, de met el wordt del.'},
  'es-modal': {tense: 'pres', near: ['pret', 'imp'], why: 'Daarna komt het hele werkwoord: quiero aprender. Moeten is tener que, met que. Hay que: je moet, voor iedereen. Kunnen omdat je het geleerd hebt, is saber: sabe leer.'},
  'es-future': {tense: 'goingto', near: ['pres', 'fut'], why: 'Een plan: een vorm van ir, dan a, dan het hele werkwoord: voy a comer, vamos a comer. Vergeet a niet.'},
  'es-gerund': {tense: 'prog', near: ['pres'], why: 'Estar met -ando bij -ar en -iendo bij -er en -ir. Tussen twee klinkers wordt het -yendo: leyendo. Soms verandert de klinker: durmiendo, vistiendo, riendo.'},
  'es-much': {why: 'Muy staat voor een eigenschap: muy fácil. Mucho hoort bij een ding en past zich aan: mucha agua, muchos amigos. Bij een werkwoord staat altijd mucho: trabajo mucho.'},
  'es-perfect': {tense: 'perf', near: ['pret'], why: 'Altijd een vorm van haber, nooit ser: he, has, ha, hemos, han. Daarna -ado of -ido, en dat verandert niet: ha ido. Onregelmatig: hecho, visto, puesto, escrito, abierto. In Latijns-Amerika zegt men vaker comí.'},
  'es-past': {tense: 'pret', near: ['imp'], why: 'Eén keer gebeurd en klaar, zoals bij ayer of anoche: hablé, hablaste, habló, hablamos, hablaron. Bij -er en -ir: comí, comió, comieron. Let op llegué, empecé, leyó, pidió en durmieron.'},
  'es-pastirreg': {tense: 'pret', near: ['imp'], why: 'Deze werkwoorden krijgen een nieuwe stam en geen accent: tuve, estuve, pude, puse, hice, quise, vine, dije, traje. Fui hoort bij ir én bij ser. Dijeron en trajeron hebben geen i.'},
  'es-imperfect': {tense: 'imp', near: ['pret'], why: 'Zo was het vroeger, of het gebeurde vaak: hablaba bij -ar, comía en vivía bij -er en -ir. Er zijn maar drie onregelmatige: era, iba en veía.'},
  'es-pastchoice': {why: 'Indefinido: wat er op een moment gebeurde, zoals sonó. Imperfecto: hoe het was, wat al bezig was of wat vaak gebeurde, zoals dormía.'},
  'es-object': {why: 'Deze woorden staan in plaats van een ding of persoon: el pan wordt lo, la tarta wordt la, las llaves wordt las. Ze staan voor het vervoegde werkwoord. Lo kan ook een hele zin vervangen.'},
  'es-indirect': {why: 'Le en les: aan hem, haar, u of hen. Ze staan er ook als de persoon genoemd wordt: le escribo a mi jefe. Voor lo, la, los en las worden le en les altijd se: se lo doy. Eerst de persoon, dan het ding.'},
  'es-pronplace': {why: 'Voor het vervoegde werkwoord, als los woord: lo quiero comprar. Of vast aan het hele werkwoord of de vorm op -ndo: quiero comprarlo, estoy buscándolo. Nooit ertussen. Bij haber altijd ervoor: lo he leído.'},
  'es-imperative': {tense: 'cmd', why: 'Bij tú meestal de vorm van él: abre, come. Onregelmatig: haz, pon, ven, di, ve. Bij usted en ustedes: pase, tome, esperen. Me, te en lo komen er vast achter: dame, siéntate.'},
  'es-porpara': {why: 'Para: doel, bestemming, voor wie, uiterlijk wanneer en mening. Por: reden, prijs, dank, middel, door een plaats heen, per keer en in plaats van iemand.'},
  'es-comparison': {why: 'Más … que en menos … que. Gelijk: tan voor een eigenschap en tanto, tanta, tantos of tantas bij een ding, allebei met como. Bueno wordt mejor, malo wordt peor. Bij een getal: más de. Overtreffend: de.'},
  'es-indefinite': {why: 'Algo: iets. Alguien: iemand. Voor een mannelijk woord: algún en ningún, los of met de: alguno en ninguno. Cada blijft gelijk; todos los días is elke dag. Otro staat zonder un.'},
  'es-relative': {why: 'Que: voor personen en dingen. Quien en quienes: een persoon na een voorzetsel, zoals con quien. Donde: een plaats. Lo que: datgene wat. El que: die of degene die.'},
  'es-periphrasis': {why: 'Acabar de: net gedaan. Dejar de: ermee stoppen. Terminar de: klaar zijn met. Empezar a en ponerse a: beginnen. Volver a: nog een keer. Na seguir en llevar komt de vorm op -ndo. Soler: meestal doen.'},
  'es-futuresimple': {tense: 'fut', near: ['goingto', 'pres'], why: 'De uitgang komt achter het hele werkwoord: hablaré, hablarás, hablará, hablaremos, hablarán. Onregelmatig: tendré, vendré, saldré, haré, diré, podré. Ook voor een vermoeden: estará en casa.'},
  'es-connector': {why: 'Porque: de reden. Como: de reden, aan het begin van de zin. Así que: het gevolg. Sino: maar wel, na een zin met no. Aunque: toch gebeurt het. Y wordt e voor een i-klank, o wordt u voor een o-klank.'},
  'es-timeword': {why: 'Desde: vanaf een moment. Desde hace: hoelang al. Hace: zo lang geleden. Dentro de: over een tijd. Hasta: tot. Ya: al. Todavía no: nog niet. Ya no: niet meer. Durante staat voor een naamwoord.'},
  'es-pluperfect': {tense: 'plup', near: ['pret'], why: 'Het was al gebeurd vóór iets anders in het verleden: había, habías, había, habíamos of habían met -ado of -ido.'},
  'es-conditional': {tense: 'cond', why: 'Wat je zou doen, een beleefde vraag, een advies, of later gezien vanuit het verleden. De uitgang -ía komt achter het hele werkwoord: hablaría. Onregelmatig: tendría, haría, saldría, sabría, podría, vendría.'},
  'es-subjunctive': {tense: 'subj', why: 'Na een wens, een gevoel, een verzoek of een oordeel met que komt de subjuntivo. -ar krijgt e: hable. -er en -ir krijgen a: coma. Is het dezelfde persoon, dan het hele werkwoord: quiero ir.'},
  'es-subjdoubt': {tense: 'subj', why: 'Zeker of een mening: de gewone vorm, zoals creo que es en es verdad que es. Twijfel, mogelijkheid of ontkenning: subjuntivo, zoals no creo que sea, dudo que en es posible que.'},
  'es-subjtime': {tense: 'subj', why: 'Gaat cuando, hasta que of en cuanto over later, dan subjuntivo: cuando llegues. Gaat het over altijd of vroeger, dan de gewone vorm. Para que en antes de que krijgen altijd subjuntivo.'},
  'es-negimperative': {tense: 'subj', why: 'Iets niet doen: no met de subjuntivo: no hables, no digas, no vayas. Lo, me en se staan dan los ervoor: no lo comas. Moet het wel, dan staan ze vast erachter: dáselo, ponla.'},
  'es-ifclause': {why: 'Het kan echt gebeuren: na si de tegenwoordige tijd: si llueve. Het is niet zo: na si tuviera of fuera, en in het andere deel -ría: si tuviera dinero, viajaría. Na si van voorwaarde nooit de toekomst of -ría.'},
  'es-reported': {why: 'Je vertelt wat iemand zei. Na dijo gaat de tijd een stap terug: tiene wordt tenía, vendrá wordt vendría, ha visto wordt había visto. Een verzoek: subjuntivo, zoals me pidió que terminara. Een vraag met ja of nee: si.'},
  'es-impersonal': {why: 'Se met het werkwoord: men doet het, of het wordt gedaan. Het werkwoord past bij het ding: se habla español, se venden pisos. Zonder ding: enkelvoud, zoals se come bien.'},
  'es-relprep': {why: 'Hoort er een voorzetsel bij, dan staat dat vooraan, met el que, la que, los que of las que: la empresa para la que trabajo. Bij personen kan ook quien. Lo que slaat op een hele zin.'},
  'es-meaningchange': {why: 'Met ser zegt het woord hoe iemand of iets is, met estar hoe het nu is. Ser listo: slim, estar listo: klaar. Ser aburrido: saai, estar aburrido: zich vervelen. Estar malo: ziek of bedorven.'},
  'es-verbprep': {why: 'Dit voorzetsel hoort er vast bij: {0}'},
  'es-linking': {why: 'Sin embargo: toch. Por eso en por lo tanto: daarom. Además: bovendien. En cambio: daarentegen. A pesar de: ondanks. Es decir: dat wil zeggen. Tanto … que: zo veel dat.'},
  'es-imperfectsubj': {tense: 'impsubj', why: 'Staat het eerste deel in het verleden of met -ría, dan komt na que de vorm op -ra: quería que vinieras. Je maakt hem van de vorm bij ellos: vinieron wordt viniera. De vorm op -se is ook goed: viniese. Na como si altijd deze vorm.'},
  'es-perfectsubj': {tense: 'perfsubj', near: ['impsubj'], why: 'Na een wens, gevoel of twijfel over iets wat al gebeurd is: haya, hayas, haya, hayamos of hayan met -ado of -ido. Weet je het zeker, dan de gewone vorm: sé que ha terminado.'},
  'es-thirdcond': {tense: 'plupsubj', why: 'Het is in het verleden anders gegaan: na si hubiera met een deelwoord, in het andere deel habría met een deelwoord. Gaat het gevolg over nu, dan -ría. De haberlo sabido betekent: als ik het had geweten.'},
  'es-condconn': {why: 'A menos que en a no ser que: tenzij. Con tal de que en siempre y cuando: op voorwaarde dat. Daarna komt de subjuntivo. Por si: voor het geval. Aunque met een feit: gewone vorm; ook al is het misschien zo: subjuntivo.'},
  'es-relsubj': {why: 'Ken je de persoon of het ding, dan de gewone vorm: conozco a una chica que habla chino. Zoek je het nog, of bestaat het niet, dan subjuntivo: busco a alguien que hable, no hay nadie que hable.'},
  'es-passive': {why: 'Ser met een deelwoord: het wordt gedaan, door wie met por. Het deelwoord past zich aan: las cartas fueron enviadas. Estar met een deelwoord: het is al klaar, zoals la mesa está puesta.'},
  'es-sevalues': {why: 'Het ging per ongeluk: eerst se, dan de persoon, dan het werkwoord dat bij het ding past: se me cayó el plato, se le cayeron los platos. Comerse: helemaal opeten. Darse cuenta: beseffen.'},
  'es-cuyo': {why: 'Cuyo: van wie of waarvan. Het past bij wat erna komt: la mujer cuya hija, un escritor cuyos libros. El cual staat na een voorzetsel en past bij het woord ervoor. Lo cual slaat op de hele zin.'},
  'es-aspect': {why: 'Llevar met een tijd: zo lang al, met -ndo of sin. Deber de: het is vast zo. Llegar a: uiteindelijk bereiken. Quedar por: moet nog gebeuren. Volverse: worden, wat zo blijft. No dejes de: vergeet niet.'},
  'es-neuterlo': {why: 'Lo met een eigenschap is geen persoon of ding, maar een idee: lo importante. Lo … que: hoe erg, en het woord past zich aan: lo cansados que estábamos. Lo de: de zaak van. Voor een persoon: el mejor.'},
  'es-wordform': {why: 'Een deel ervoor of erachter maakt een nieuw woord: amable, amabilidad; posible, imposible; llegar, llegada. Kijk of de zin een naamwoord, een werkwoord of een eigenschap vraagt.'},
  'es-mood': {why: 'Subjuntivo na el hecho de que, no es que, de ahí que, sin que, más vale que en nada indica que. Vaste vormen: que yo sepa, fuera como fuera, quién pudiera. Na sentir in de zin van merken: de gewone vorm.'},
  'es-nonfinite': {why: 'Al met het hele werkwoord: toen of terwijl. De met het hele werkwoord: als. Het deelwoord vooraan past zich aan: hechas las maletas. De vorm op -ndo hoort bij de handeling, niet bij een ding: una caja que contenía, niet conteniendo.'},
  'es-focus': {why: 'Na ser met nadruk kies je het woord dat past: quien bij een persoon, donde bij een plaats, cuando bij een tijd, como bij een manier. Staat een persoon vooraan, dan met a, en la of lo blijft staan: a Marta la vi.'},
  'es-connadv': {why: 'No obstante en ahora bien: toch. Dado que en debido a: de reden. Pese a: ondanks. Mientras que: een tegenstelling. Por consiguiente: het gevolg. Salvo: behalve. En definitiva: kortom. Al contrario: integendeel.'},
  'es-collocation': {why: 'Deze woorden horen in het Spaans vast bij elkaar: {0}'},
};
const ROWS = `# present
9001|A1|Mi hermana {trabaja} en un hospital.|v:trabajar;ella|Mijn zus werkt in een ziekenhuis.
9002|A1|Yo {hablo} español y un poco de inglés.|v:hablar;yo|Ik spreek Spaans en een beetje Engels.
9003|A1|Nosotros {vivimos} cerca de la estación.|v:vivir;nosotros|We wonen vlak bij het station.
9004|A1|¿Tú {comes} carne?|v:comer;tú|Eet jij vlees?
9005|A1|Mis padres {viven} en Valencia.|viven;vive;vivo|Mijn ouders wonen in Valencia.
9006|A1|La clase {termina} a las once.|v:terminar;ella|De les is om elf uur afgelopen.
9007|A1|Los niños {beben} mucha agua en verano.|v:beber;ellos|De kinderen drinken in de zomer veel water.
9008|A1|¿Tú dónde {compras} el pan?|v:comprar;tú|Waar koop jij brood?
9009|A2|Mi hermano y yo {cocinamos} todos los domingos.|v:cocinar;nosotros|Mijn broer en ik koken elke zondag.
9010|A2|¿Ustedes {necesitan} ayuda con las maletas?|v:necesitar;ustedes|Hebt u hulp nodig met de koffers?
9011|A2|La gente aquí {cena} muy tarde.|cena;cenan;cenamos|De mensen eten hier 's avonds erg laat.
9012|A2|Señora López, ¿usted {vende} esta casa?|v:vender;usted|Mevrouw López, verkoopt u dit huis?
# irregular
9013|A1|Yo {soy} de Colombia.|v:ser;yo|Ik kom uit Colombia.
9014|A1|Mi madre {va} al mercado los sábados.|v:ir;ella|Mijn moeder gaat op zaterdag naar de markt.
9015|A1|Nosotros {tenemos} dos gatos.|v:tener;nosotros|We hebben twee katten.
9016|A1|Yo {hago} la cena todos los días.|v:hacer;yo|Ik maak elke dag het avondeten.
9017|A1|Mis amigos {vienen} mañana a mi casa.|vienen;viene;venimos|Mijn vrienden komen morgen naar mijn huis.
9018|A1|Yo no {sé} dónde está el hotel.|v:saber;yo|Ik weet niet waar het hotel is.
9019|A1|¿Tú {estás} en casa ahora?|v:estar;tú|Ben jij nu thuis?
9020|A1|Yo siempre {salgo} de casa a las ocho.|v:salir;yo|Ik ga altijd om acht uur van huis.
9021|A2|Yo {conozco} a tu hermano del trabajo.|v:conocer;yo|Ik ken je broer van mijn werk.
9022|A2|Hoy yo {pongo} la mesa y tú cocinas.|v:poner;yo|Vandaag dek ik de tafel en kook jij.
9023|A2|Mi abuelo siempre {dice} la verdad.|v:decir;él|Mijn opa zegt altijd de waarheid.
9024|A2|Yo {traigo} el postre y mis hermanos traen las bebidas.|v:traer;yo|Ik neem het toetje mee en mijn broers nemen het drinken mee.
# stemchange
9025|A1|Yo {quiero} un café con leche, por favor.|v:querer;yo|Ik wil graag koffie met melk.
9026|A1|¿Tú {puedes} abrir la ventana, por favor?|v:poder;tú|Kun jij het raam opendoen, alsjeblieft?
9027|A1|Mi hija {duerme} nueve horas.|v:dormir;ella|Mijn dochter slaapt negen uur.
9028|A1|La película {empieza} a las ocho.|v:empezar;ella|De film begint om acht uur.
9029|A1|Mis hijos {juegan} al fútbol después de la escuela.|v:jugar;ellos|Mijn kinderen voetballen na school.
9030|A1|¿Tú {prefieres} té o café?|v:preferir;tú|Heb jij liever thee of koffie?
9031|A1|Nosotros {queremos} ir a la playa.|queremos;quieremos;quieren|We willen naar het strand.
9032|A1|Este autobús {vuelve} a las seis.|v:volver;él|Deze bus rijdt om zes uur terug.
9033|A2|Mi padre siempre {pide} la sopa del día.|v:pedir;él|Mijn vader bestelt altijd de dagsoep.
9034|A2|Nosotros {pedimos} una pizza todos los viernes.|pedimos;pidimos;piden|We bestellen elke vrijdag een pizza.
9035|A2|¿Cuánto {cuestan} estos zapatos?|cuestan;cuesta;costan|Hoeveel kosten deze schoenen?
9036|A2|Mi abuela {cuenta} historias muy divertidas.|v:contar;ella|Mijn oma vertelt heel leuke verhalen.
# serestar
9037|A1|Mi padre {es} médico.|es;está;hay|Mijn vader is arts.
9038|A1|Madrid {está} en España.|está;es;hay|Madrid ligt in Spanje.
9039|A1|Nosotros {somos} de México.|somos;estamos;son|Wij komen uit Mexico.
9040|A1|¡Camarero! La sopa {está} fría.|está;es;hay|Ober! De soep is koud.
9041|A1|¿Dónde {están} mis llaves?|están;son;hay|Waar zijn mijn sleutels?
9042|A1|La mesa nueva {es} de madera.|es;está;hay|De nieuwe tafel is van hout.
9043|A1|Hoy {estoy} muy cansado.|estoy;soy;tengo|Vandaag ben ik erg moe.
9044|A1|Mi hermana {es} alta y morena.|es;está;tiene|Mijn zus is lang en heeft donker haar.
9045|A2|La fiesta {es} en mi casa a las nueve.|es;está;hay|Het feest is bij mij thuis om negen uur.
9046|A2|Las tiendas {están} cerradas los domingos.|están;son;tienen|De winkels zijn op zondag dicht.
9047|A2|Mi abuela {está} enferma desde el lunes.|está;es;tiene|Mijn oma is sinds maandag ziek.
9048|A2|¿Qué día {es} hoy?|es;está;hay|Welke dag is het vandaag?
# hay
9049|A1|En mi calle {hay} una farmacia.|hay;está;es|In mijn straat is een apotheek.
9050|A1|El banco {está} al lado de la farmacia.|está;hay;es|De bank is naast de apotheek.
9051|A1|¿{Hay} un cajero por aquí?|Hay;Está;Es|Is er hier een geldautomaat?
9052|A1|En la nevera no {hay} leche.|hay;está;es|Er is geen melk in de koelkast.
9053|A1|Los libros {están} en la mesa.|están;hay;son|De boeken liggen op tafel.
9054|A1|En mi clase {hay} doce estudiantes.|hay;están;es|In mijn klas zitten twaalf leerlingen.
9055|A1|¿Dónde {está} el baño?|está;hay;es|Waar is de wc?
9056|A1|En el centro {hay} muchos turistas.|hay;están;es|In het centrum zijn veel toeristen.
9057|A2|Esta noche {hay} un concierto en la plaza.|hay;está;están|Vanavond is er een concert op het plein.
9058|A2|No {hay} sitio para aparcar en esta calle.|hay;está;es|Er is in deze straat geen plek om te parkeren.
9059|A2|Las entradas {están} en el cajón de la cocina.|están;hay;son|De kaartjes liggen in de keukenla.
9060|A2|En este pueblo no {hay} cines.|hay;están;es|In dit dorp zijn geen bioscopen.
# article
9061|A1|Me duele {la} mano.|la;el;los|Mijn hand doet pijn.
9062|A1|{El} agua está muy fría.|El;La;Los|Het water is erg koud.
9063|A1|Hay {un} problema con mi reserva.|un;una;unos|Er is een probleem met mijn reservering.
9064|A1|¿Tienes {el} mapa de la ciudad?|el;la;los|Heb jij de kaart van de stad?
9065|A1|Vivo en {una} ciudad pequeña.|una;un;unas|Ik woon in een kleine stad.
9066|A1|{Los} niños están en el parque.|Los;Las;El|De kinderen zijn in het park.
9067|A1|Siempre compro {la} leche en el supermercado.|la;el;los|Ik koop de melk altijd in de supermarkt.
9068|A1|{Las} flores son para mi madre.|Las;Los;La|De bloemen zijn voor mijn moeder.
9069|A2|Mi padre es {–} ingeniero.|–;un;el|Mijn vader is ingenieur.
9070|A2|Nos vemos {el} lunes a las tres.|el;en;la|We zien elkaar maandag om drie uur.
9071|A2|{La} gente es muy amable en este barrio.|La;El;Los|De mensen zijn heel aardig in deze buurt.
9072|A2|¿Dónde está {la} foto de tus abuelos?|la;el;los|Waar is de foto van je opa en oma?
# plural
9073|A1|Tengo dos {hermanos}.|w:hermano|Ik heb twee broers.
9074|A1|Queremos tres {cafés}, por favor.|w:café|Wij willen graag drie koffie.
9075|A1|Las {ciudades} grandes tienen mucho tráfico.|w:ciudad|Grote steden hebben veel verkeer.
9076|A1|En la mesa hay cuatro {vasos}.|w:vaso|Er staan vier glazen op tafel.
9077|A1|Necesito dos {lápices} para el examen.|w:lápiz|Ik heb twee potloden nodig voor het examen.
9078|A1|Mis {hijas} van a la misma escuela.|w:hija|Mijn dochters gaan naar dezelfde school.
9079|A1|Hay muchos {hoteles} cerca de la playa.|w:hotel|Er zijn veel hotels dicht bij het strand.
9080|A1|Trabajo cinco {días} a la semana.|w:día|Ik werk vijf dagen per week.
9081|A2|En este hotel solo hay dos {habitaciones} libres.|w:habitación|In dit hotel zijn maar twee kamers vrij.
9082|A2|A mi hijo le gustan mucho los {peces} del acuario.|w:pez|Mijn zoon vindt de vissen in het aquarium heel leuk.
9083|A2|Muchos {jóvenes} de mi pueblo buscan trabajo en la ciudad.|w:joven|Veel jongeren uit mijn dorp zoeken werk in de stad.
9084|A2|Conozco muchas {canciones} en español.|w:canción|Ik ken veel liedjes in het Spaans.
# adjective
9085|A1|Vivo en una casa {blanca}.|w:blanco|Ik woon in een wit huis.
9086|A1|Mis zapatos son {nuevos}.|w:nuevo|Mijn schoenen zijn nieuw.
9087|A1|La sopa está muy {rica}.|w:rico|De soep is heel lekker.
9088|A1|Mis hermanas son muy {altas}.|w:alto|Mijn zussen zijn erg lang.
9089|A1|Mi vecino tiene un coche {rojo}.|rojo;roja;rojos|Mijn buurman heeft een rode auto.
9090|A1|Las manzanas {verdes} son baratas.|w:verde|De groene appels zijn goedkoop.
9091|A1|Mi jefa es {española}.|w:español|Mijn bazin is Spaans.
9092|A1|Es una ciudad muy {interesante}.|interesante;interesanta;interesantes|Het is een heel interessante stad.
9093|A2|Hoy hace muy {buen} tiempo.|buen;bueno;buena|Het is vandaag heel mooi weer.
9094|A2|Los ejercicios de hoy son {difíciles}.|w:difícil|De oefeningen van vandaag zijn moeilijk.
9095|A2|Ana es una {gran} amiga mía.|gran;grande;grandes|Ana is een heel goede vriendin van mij.
9096|A2|Mi vecina es muy {trabajadora}.|w:trabajador|Mijn buurvrouw werkt heel hard.
# possessive
9097|A1|Me llamo Ana y este es {mi} marido.|mi;mis;mío|Ik heet Ana en dit is mijn man.
9098|A1|Tengo dos hijos. {Mis} hijos estudian en Madrid.|Mis;Mi;Míos|Ik heb twee kinderen. Mijn kinderen studeren in Madrid.
9099|A1|¿Cómo se llama {tu} madre?|tu;tus;tuya|Hoe heet je moeder?
9100|A1|Mi hermana vive en Lima con {su} familia.|su;sus;suya|Mijn zus woont in Lima met haar gezin.
9101|A1|Nosotros vivimos aquí. {Nuestra} casa es pequeña.|Nuestra;Nuestro;Nuestras|Wij wonen hier. Ons huis is klein.
9102|A1|¿Dónde están {tus} gafas?|tus;tu;tuyas|Waar is je bril?
9103|A1|Mis padres venden {su} coche.|su;sus;suyo|Mijn ouders verkopen hun auto.
9104|A1|Tenemos dos gatos. {Nuestros} gatos duermen en la cocina.|Nuestros;Nuestro;Nuestras|We hebben twee katten. Onze katten slapen in de keuken.
9105|A2|Este paraguas no es mío. ¿Es {tuyo}?|tuyo;tu;tuya|Deze paraplu is niet van mij. Is hij van jou?
9106|A2|Perdone, señor, ¿son {suyas} estas maletas?|suyas;sus;suyos|Pardon, meneer, zijn deze koffers van u?
9107|A2|Un amigo {mío} trabaja en el aeropuerto.|mío;mi;mis|Een vriend van mij werkt op het vliegveld.
9108|A2|Mi coche es rojo y el {tuyo} es azul.|tuyo;tu;tuya|Mijn auto is rood en die van jou is blauw.
# demonstrative
9109|A1|{Este} libro es muy interesante.|Este;Esta;Esto|Dit boek is heel interessant.
9110|A1|¿Cuánto cuesta {esta} camisa?|esta;este;esto|Hoeveel kost dit overhemd?
9111|A1|{Estos} zapatos son muy cómodos.|Estos;Este;Estas|Deze schoenen zitten heel lekker.
9112|A1|Mira, he encontrado una cosa en la calle. ¿Qué es {esto}?|esto;este;estos|Kijk, ik heb iets op straat gevonden. Wat is dit?
9113|A1|¿Ves {aquella} casa en la montaña, allí lejos?|aquella;aquel;aquello|Zie je dat huis op de berg, daar ver weg?
9114|A1|{Esa} chica de ahí es mi prima.|Esa;Ese;Eso|Dat meisje daar is mijn nicht.
9115|A1|{Esas} flores de ahí son muy bonitas.|Esas;Esos;Esa|Die bloemen daar zijn heel mooi.
9116|A1|{Este} es mi hermano Luis.|Este;Esto;Esta|Dit is mijn broer Luis.
9117|A2|¿Que yo hablo chino? {Eso} no es verdad.|Eso;Ese;Esa|Dat ik Chinees spreek? Dat is niet waar.
9118|A2|{Ese} señor que está junto a la puerta es mi jefe.|Ese;Eso;Esa|Die meneer bij de deur is mijn baas.
9119|A2|Nací en 1950. En {aquella} época no había internet.|aquella;aquel;aquello|Ik ben in 1950 geboren. In die tijd was er geen internet.
9120|A2|¿Quieres este helado o {aquel} de chocolate?|aquel;aquella;aquello|Wil je dit ijsje of dat daar met chocola?
# question
9121|A1|¿{Cómo} te llamas?|Cómo;Qué;Quién|Hoe heet je?
9122|A1|¿{Dónde} vives?|Dónde;Quién;Cuál|Waar woon je?
9123|A1|¿{Cuántos} años tienes?|Cuántos;Cuánto;Cuántas|Hoe oud ben je?
9124|A1|¿{Qué} hora es?|Qué;Cuál;Cómo|Hoe laat is het?
9125|A1|¿{Quién} es esa mujer?|Quién;Cuándo;Cuánto|Wie is die vrouw?
9126|A1|¿{Cuándo} es tu cumpleaños? El tres de mayo.|Cuándo;Dónde;Quién|Wanneer ben je jarig? Op drie mei.
9127|A1|¿{Cuánto} cuesta este bolso?|Cuánto;Cuántos;Cuál|Hoeveel kost deze tas?
9128|A1|¿{Por qué} estudias español? Porque mi novia es de Chile.|Por qué;Cuándo;Dónde|Waarom leer je Spaans? Omdat mijn vriendin uit Chili komt.
9129|A2|¿{Cuál} es tu número de teléfono?|Cuál;Qué;Quién|Wat is je telefoonnummer?
9130|A2|¿{Quiénes} son esos chicos?|Quiénes;Quién;Cuál|Wie zijn die jongens?
9131|A2|¿De {dónde} es tu profesora? Es de Perú.|dónde;quién;cuándo|Waar komt je docent vandaan? Uit Peru.
9132|A2|¿{Cuántas} personas vienen a la fiesta?|Cuántas;Cuántos;Cuánta|Hoeveel mensen komen er op het feest?
# negation
9133|A1|Yo {no} hablo francés.|no;nada;sin|Ik spreek geen Frans.
9134|A1|La nevera está vacía. No hay {nada}.|nada;algo;nunca|De koelkast is leeg. Er is niets.
9135|A1|En la oficina no hay {nadie}.|nadie;alguien;alguno|Er is niemand op kantoor.
9136|A1|Mi hermano {nunca} come carne. Es vegetariano.|nunca;nada;nadie|Mijn broer eet nooit vlees. Hij is vegetariër.
9137|A1|No me gusta el café y {tampoco} me gusta el té.|tampoco;también;nada|Ik hou niet van koffie en ook niet van thee.
9138|A1|A mí me gusta el mar. ¿A ti {también}?|también;tampoco;nada|Ik hou van de zee. Jij ook?
9139|A1|Mi padre no bebe vino {ni} cerveza.|ni;pero;no|Mijn vader drinkt geen wijn en geen bier.
9140|A1|{Nadie} quiere trabajar el domingo.|Nadie;Nada;No|Niemand wil op zondag werken.
9141|A2|No conozco a {nadie} en esta ciudad.|nadie;alguien;nada|Ik ken niemand in deze stad.
9142|A2|Ya {no} vivo en el centro. Ahora vivo en las afueras.|no;nada;sin|Ik woon niet meer in het centrum. Nu woon ik aan de rand van de stad.
9143|A2|Nunca como {nada} antes de correr.|nada;algo;nadie|Ik eet nooit iets voordat ik ga hardlopen.
9144|A2|{Ninguno} de mis amigos habla alemán.|Ninguno;Nada;Ningún|Geen van mijn vrienden spreekt Duits.
# gustar
9145|A1|Me {gusta} mucho el chocolate.|gusta;gustan;gusto|Ik hou veel van chocola.
9146|A1|Me {gustan} los gatos.|gustan;gusta;gusto|Ik hou van katten.
9147|A1|¿Te {gusta} bailar?|gusta;gustas;gustan|Hou je van dansen?
9148|A1|A mi hermano {le} gusta el fútbol.|le;se;lo|Mijn broer houdt van voetbal.
9149|A1|A nosotros {nos} gusta viajar.|nos;les;se|Wij houden van reizen.
9150|A1|A mis padres {les} gusta la playa.|les;le;se|Mijn ouders houden van het strand.
9151|A1|Me {encanta} esta canción.|encanta;encanto;encantan|Ik vind dit liedje geweldig.
9152|A1|¿A ti {te} gusta el pescado?|te;tú;se|Hou jij van vis?
9153|A2|Me {duelen} los pies.|duelen;duele;duelo|Mijn voeten doen pijn.
9154|A2|A mi hija no le {interesan} los deportes.|interesan;interesa;interesas|Mijn dochter is niet geïnteresseerd in sport.
9155|A2|A {mí} no me gusta el frío.|mí;yo;me|Ik hou niet van kou.
9156|A2|¿A ustedes {les} parece caro este restaurante?|les;le;se|Vindt u dit restaurant duur?
# reflexive
9157|A1|Yo siempre {me levanto} a las siete.|v:levantarse;yo|Ik sta altijd om zeven uur op.
9158|A1|¿Tú a qué hora {te acuestas}?|v:acostarse;tú|Hoe laat ga jij naar bed?
9159|A1|Mi hijo {se ducha} por la mañana.|v:ducharse;él|Mijn zoon doucht 's morgens.
9160|A1|Nosotros {nos vamos} mañana a Perú.|v:irse;nosotros|Wij vertrekken morgen naar Peru.
9161|A1|¿Cómo {se llama} tu profesor?|v:llamarse;él|Hoe heet je docent?
9162|A1|Los niños {se lavan} las manos antes de comer.|v:lavarse;ellos|De kinderen wassen hun handen voor het eten.
9163|A1|Mi padre {se} afeita todos los días.|se;su;sí|Mijn vader scheert zich elke dag.
9164|A1|Hoy no {me} siento bien.|me;se;mi|Ik voel me vandaag niet goed.
9165|A2|Mi abuela siempre {se sienta} en esta silla.|v:sentarse;ella|Mijn oma gaat altijd op deze stoel zitten.
9166|A2|Mis amigos {se divierten} mucho en la playa.|v:divertirse;ellos|Mijn vrienden hebben veel plezier op het strand.
9167|A2|Hace frío. ¿Por qué no {te pones} tú el abrigo?|v:ponerse;tú|Het is koud. Waarom trek je je jas niet aan?
9168|A2|Los domingos mi marido y yo {nos despertamos} tarde.|v:despertarse;nosotros|Op zondag worden mijn man en ik laat wakker.
# preposition
9169|A1|Voy {al} trabajo en bicicleta.|al;a la;a el|Ik ga op de fiets naar mijn werk.
9170|A1|Mi hermano trabaja {en} un banco.|en;a;de|Mijn broer werkt bij een bank.
9171|A1|El restaurante está cerca {del} hotel.|del;de el;al|Het restaurant is dicht bij het hotel.
9172|A1|El domingo vamos {a} la playa.|a;en;con|Zondag gaan we naar het strand.
9173|A1|Vengo {de} la farmacia. Aquí tienes las pastillas.|de;en;con|Ik kom van de apotheek. Hier heb je de pillen.
9174|A1|La clase empieza {a} las diez.|a;en;de|De les begint om tien uur.
9175|A1|Quiero un café {con} leche.|con;en;a|Ik wil koffie met melk.
9176|A1|Todavía vivo {con} mis padres.|con;a;en|Ik woon nog bij mijn ouders.
9177|A2|Vamos al centro {en} metro.|en;con;a|We gaan met de metro naar het centrum.
9178|A2|Todos los domingos visito {a} mi abuela.|a;–;en|Elke zondag ga ik bij mijn oma op bezoek.
9179|A2|Mi cumpleaños es {en} marzo.|en;a;el|Ik ben in maart jarig.
9180|A2|La farmacia está abierta {de} nueve a dos.|de;en;con|De apotheek is van negen tot twee open.
# modal
9181|A1|Hoy {tengo que} trabajar hasta las ocho.|tengo que;tengo;tengo a|Ik moet vandaag tot acht uur werken.
9182|A1|¿Puedo {abrir} la ventana?|abrir;abro;abre|Mag ik het raam opendoen?
9183|A1|Quiero {aprender} español este año.|aprender;aprendo;a aprender|Ik wil dit jaar Spaans leren.
9184|A1|Mi hijo no {puede} ir al colegio. Tiene fiebre.|v:poder;él|Mijn zoon kan niet naar school. Hij heeft koorts.
9185|A1|Nosotros {tenemos que} comprar leche.|tenemos que;tenemos;tenemos de|We moeten melk kopen.
9186|A1|Para el examen hay {que} estudiar mucho.|que;de;a|Voor het examen moet je veel leren.
9187|A1|Mi hermana {quiere} ser médica.|v:querer;ella|Mijn zus wil arts worden.
9188|A1|¿Qué {quieres hacer} esta tarde?|quieres hacer;quieres haces;quieres a hacer|Wat wil je vanmiddag doen?
9189|A2|{Hay que} pagar en la caja, no en la mesa.|Hay que;Hay;Hay a|Je moet aan de kassa betalen, niet aan tafel.
9190|A2|Mi hija tiene tres años y todavía no {sabe} leer.|sabe;conoce;sabe a|Mijn dochter is drie en kan nog niet lezen.
9191|A2|Mañana mis padres {tienen que} levantarse temprano.|tienen que;tienen;tienen de|Mijn ouders moeten morgen vroeg opstaan.
9192|A2|Si estás enfermo, tú {debes} quedarte en la cama.|v:deber;tú|Als je ziek bent, moet je in bed blijven.
# future
9193|A1|Mañana {voy a visitar} a mi abuela.|voy a visitar;voy visitar;voy a visito|Morgen ga ik bij mijn oma op bezoek.
9194|A1|Esta noche nosotros {vamos a cenar} en casa.|v:cenar;nosotros|Vanavond gaan we thuis eten.
9195|A1|¿Tú qué {vas a hacer} este fin de semana?|v:hacer;tú|Wat ga jij dit weekend doen?
9196|A1|Mis padres {van a comprar} un coche nuevo.|v:comprar;ellos|Mijn ouders gaan een nieuwe auto kopen.
9197|A1|El sábado que viene yo {voy a lavar} el coche.|v:lavar;yo|Zaterdag ga ik de auto wassen.
9198|A1|Esta tarde va {a} llover.|a;–;de|Vanmiddag gaat het regenen.
9199|A1|¿Ustedes {van a viajar} en tren?|v:viajar;ustedes|Gaat u met de trein reizen?
9200|A1|Llueve mucho. Hoy no {vamos a salir}.|vamos a salir;vamos salir;vamos a salimos|Het regent hard. We gaan vandaag niet naar buiten.
9201|A2|La tienda {va a cerrar} en diez minutos.|v:cerrar;ella|De winkel gaat over tien minuten dicht.
9202|A2|El año que viene mi hija {va a estudiar} en Sevilla.|v:estudiar;ella|Volgend jaar gaat mijn dochter in Sevilla studeren.
9203|A2|Mira esas nubes. {Va a nevar}.|Va a nevar;Va nevar;Va a nieva|Kijk eens naar die wolken. Het gaat sneeuwen.
9204|A2|Nosotros no {vamos a poder} ir a la boda.|v:poder;nosotros|We zullen niet naar de bruiloft kunnen gaan.
# gerund
9205|A1|Mi madre {está cocinando} ahora.|v:cocinar;ella|Mijn moeder is nu aan het koken.
9206|A1|Los niños {están jugando} en el jardín.|v:jugar;ellos|De kinderen zijn in de tuin aan het spelen.
9207|A1|¿Tú qué {estás haciendo}?|v:hacer;tú|Wat ben jij aan het doen?
9208|A1|Yo {estoy escribiendo} un correo.|v:escribir;yo|Ik ben een mail aan het schrijven.
9209|A1|¡Silencio! El bebé está {durmiendo}.|durmiendo;dormiendo;dormir|Stil! De baby slaapt.
9210|A1|Está {lloviendo}. Toma el paraguas.|lloviendo;llover;lluevendo|Het regent. Neem de paraplu mee.
9211|A1|Ahora nosotros {estamos comiendo}. Te llamo luego.|v:comer;nosotros|We zitten nu te eten. Ik bel je straks.
9212|A1|Mi padre está {leyendo} el periódico.|leyendo;leiendo;leer|Mijn vader zit de krant te lezen.
9213|A2|En este momento mi jefe {está hablando} por teléfono.|v:hablar;él|Mijn baas is op dit moment aan de telefoon.
9214|A2|Espera, me estoy {vistiendo}.|vistiendo;vestiendo;vestir|Wacht even, ik ben me aan het aankleden.
9215|A2|¿Por qué te estás {riendo}?|riendo;reyendo;reír|Waarom zit je te lachen?
9216|A2|Mis vecinos {están construyendo} una piscina.|v:construir;ellos|Mijn buren zijn een zwembad aan het bouwen.
# much
9217|A1|Hoy hace {mucho} calor.|mucho;muy;mucha|Het is vandaag erg warm.
9218|A1|Mi hermana es {muy} simpática.|muy;mucho;mucha|Mijn zus is heel aardig.
9219|A1|Tengo {muchos} amigos aquí.|muchos;muy;mucho|Ik heb hier veel vrienden.
9220|A1|Bebo {mucha} agua.|mucha;mucho;muy|Ik drink veel water.
9221|A1|Este ejercicio es {muy} fácil.|muy;mucho;muchos|Deze oefening is heel makkelijk.
9222|A1|En invierno hay {pocas} flores en el jardín.|pocas;poco;pocos|In de winter staan er weinig bloemen in de tuin.
9223|A1|Los lunes trabajo {mucho}.|mucho;muy;muchos|Op maandag werk ik veel.
9224|A1|Hay {muchas} tiendas en esta calle.|muchas;muchos;muy|Er zijn veel winkels in deze straat.
9225|A2|Habla {muy} rápido. No entiendo nada.|muy;mucho;mucha|Hij praat heel snel. Ik begrijp er niets van.
9226|A2|¿Tienes {bastante} dinero para el taxi?|bastante;bastantes;muy|Heb je genoeg geld voor de taxi?
9227|A2|Hay {demasiada} gente en la playa.|demasiada;demasiado;muy|Er zijn te veel mensen op het strand.
9228|A2|Solo tengo un {poco} de tiempo.|poco;pocos;poca|Ik heb maar een beetje tijd.
# perfect
9229|A2|Hoy yo {he comido} en un restaurante.|v:comer;yo|Ik heb vandaag in een restaurant gegeten.
9230|A2|¿Tú {has estado} alguna vez en Argentina?|v:estar;tú|Ben jij wel eens in Argentinië geweest?
9231|A2|Mi hermano todavía no {ha llegado}.|v:llegar;él|Mijn broer is nog niet aangekomen.
9232|A2|Esta semana nosotros {hemos trabajado} mucho.|v:trabajar;nosotros|We hebben deze week veel gewerkt.
9233|A2|Mis amigos ya {han visto} esa película.|v:ver;ellos|Mijn vrienden hebben die film al gezien.
9234|A2|¿Quién ha {abierto} la ventana?|abierto;abrido;abrir|Wie heeft het raam opengedaan?
9235|A2|Todavía no he {hecho} los deberes.|hecho;hacido;hecha|Ik heb mijn huiswerk nog niet gemaakt.
9236|A2|Mi hija {ha escrito} una carta a su abuela.|v:escribir;ella|Mijn dochter heeft haar oma een brief geschreven.
9237|B1|¿Dónde has {puesto} las llaves?|puesto;ponido;puesta|Waar heb je de sleutels gelegd?
9238|B1|Este año mis padres {se han mudado} dos veces.|v:mudarse;ellos|Mijn ouders zijn dit jaar twee keer verhuisd.
9239|B1|Nunca {he probado} este plato.|he probado;soy probado;he probada|Ik heb dit gerecht nog nooit geproefd.
9240|B1|Mi vecina {ha ido} al médico esta mañana.|ha ido;es ido;ha ida|Mijn buurvrouw is vanmorgen naar de dokter gegaan.
# past
9241|A2|Ayer yo {trabajé} hasta las diez.|v:trabajar;yo|Gisteren heb ik tot tien uur gewerkt.
9242|A2|El sábado pasado nosotros {comimos} paella.|v:comer;nosotros|Afgelopen zaterdag hebben we paella gegeten.
9243|A2|Mi hermana {nació} en 1995.|v:nacer;ella|Mijn zus is in 1995 geboren.
9244|A2|¿Tú {viste} el partido anoche?|v:ver;tú|Heb jij gisteravond de wedstrijd gezien?
9245|A2|Mis padres se {conocieron} en Sevilla en 1980.|conocieron;conoció;conocemos|Mijn ouders hebben elkaar in 1980 in Sevilla leren kennen.
9246|A2|Yo {llegué} tarde al trabajo ayer.|v:llegar;yo|Ik kwam gisteren te laat op mijn werk.
9247|A2|La semana pasada mi padre {compró} una bicicleta.|v:comprar;él|Mijn vader heeft vorige week een fiets gekocht.
9248|A2|¿Ustedes {escribieron} esta carta el año pasado?|v:escribir;ustedes|Hebt u deze brief vorig jaar geschreven?
9249|B1|Anoche mi hijo {leyó} un cuento antes de dormir.|v:leer;él|Mijn zoon heeft gisteravond voor het slapen een verhaaltje gelezen.
9250|B1|Ayer yo {empecé} un curso de cocina.|v:empezar;yo|Gisteren ben ik met een kookcursus begonnen.
9251|B1|El domingo pasado los niños {durmieron} hasta las once.|v:dormir;ellos|Afgelopen zondag hebben de kinderen tot elf uur geslapen.
9252|B1|Ayer en el restaurante mi madre {pidió} pescado.|v:pedir;ella|Gisteren bestelde mijn moeder vis in het restaurant.
# pastirreg
9253|A2|Ayer yo {fui} al dentista.|v:ir;yo|Ik ben gisteren naar de tandarts geweest.
9254|A2|El fin de semana pasado nosotros {hicimos} una excursión.|v:hacer;nosotros|We hebben afgelopen weekend een uitstapje gemaakt.
9255|A2|Mi hermano {tuvo} un accidente el año pasado.|v:tener;él|Mijn broer heeft vorig jaar een ongeluk gehad.
9256|A2|¿Tú dónde {estuviste} anoche?|v:estar;tú|Waar was jij gisteravond?
9257|A2|Mis abuelos {vinieron} a comer el domingo pasado.|v:venir;ellos|Mijn opa en oma kwamen afgelopen zondag eten.
9258|A2|Ayer mi jefe me {dijo} la verdad.|v:decir;él|Mijn baas heeft me gisteren de waarheid verteld.
9259|A2|Anoche yo no {pude} dormir.|v:poder;yo|Ik kon vannacht niet slapen.
9260|A2|La fiesta de ayer {fue} muy divertida.|v:ser;ella|Het feest van gisteren was heel leuk.
9261|B1|Ayer yo {puse} las llaves en la mesa.|v:poner;yo|Ik heb de sleutels gisteren op tafel gelegd.
9262|B1|Mis amigos me {dieron} un regalo en mi último cumpleaños.|v:dar;ellos|Mijn vrienden gaven me een cadeau op mijn laatste verjaardag.
9263|B1|Mis tíos {trajeron} una tarta a la cena de ayer.|v:traer;ellos|Mijn oom en tante hadden gisteren een taart bij zich voor het eten.
9264|B1|Invité a mi hermana, pero no {quiso} venir.|quiso;querió;quise|Ik heb mijn zus uitgenodigd, maar ze wilde niet komen.
# imperfect
9265|A2|De niño yo {vivía} en un pueblo.|v:vivir;yo|Als kind woonde ik in een dorp.
9266|A2|Antes mi abuela {cocinaba} para toda la familia.|v:cocinar;ella|Vroeger kookte mijn oma voor de hele familie.
9267|A2|Cuando yo {era} pequeño, tenía un perro.|v:ser;yo|Toen ik klein was, had ik een hond.
9268|A2|Todos los veranos nosotros {íbamos} a la playa.|v:ir;nosotros|Elke zomer gingen we naar het strand.
9269|A2|Antes mis padres {tenían} una tienda.|v:tener;ellos|Vroeger hadden mijn ouders een winkel.
9270|A2|¿Tú {jugabas} al fútbol de niño?|v:jugar;tú|Voetbalde jij als kind?
9271|A2|Antes no {había} internet.|había;hubo;habían|Vroeger was er geen internet.
9272|A2|Mi abuelo {leía} el periódico todas las mañanas.|v:leer;él|Mijn opa las elke ochtend de krant.
9273|B1|La casa {era} grande y tenía un jardín precioso.|v:ser;ella|Het huis was groot en had een prachtige tuin.
9274|B1|Cada domingo mis abuelos {hacían} una tarta de manzana.|v:hacer;ellos|Elke zondag maakten mijn opa en oma een appeltaart.
9275|B1|En aquella época nosotros nos {veíamos} todos los días.|veíamos;veímos;veamos|In die tijd zagen we elkaar elke dag.
9276|B1|Antes mi hermana y yo {compartíamos} habitación.|v:compartir;nosotros|Vroeger deelden mijn zus en ik een kamer.
# pastchoice
9277|A2|Ayer {compré} un libro muy bueno.|compré;compraba;compro|Gisteren heb ik een heel goed boek gekocht.
9278|A2|Cuando era niña, {jugaba} en la calle todos los días.|jugaba;jugué;juego|Toen ik klein was, speelde ik elke dag op straat.
9279|A2|Mi hermano dormía cuando {sonó} el teléfono.|sonó;sonaba;suena|Mijn broer sliep toen de telefoon ging.
9280|A2|Antes {fumaba}, pero ahora no.|fumaba;fumé;fumo|Vroeger rookte ik, maar nu niet meer.
9281|A2|El año pasado {viajamos} a Cuba una sola vez.|viajamos;viajábamos;viajaremos|Vorig jaar zijn we maar één keer naar Cuba gereisd.
9282|A2|Mientras yo cocinaba, mi marido {ponía} la mesa.|ponía;pone;pondrá|Terwijl ik kookte, dekte mijn man de tafel.
9283|A2|Ayer me quedé en casa porque {llovía} mucho.|llovía;llueve;lloverá|Gisteren ben ik thuisgebleven omdat het hard regende.
9284|A2|Mi abuelo {murió} en 2010.|murió;moría;muere|Mijn opa is in 2010 overleden.
9285|B1|Íbamos por la autopista cuando de repente un perro {cruzó} delante del coche.|cruzó;cruzaba;cruza|We reden op de snelweg toen er opeens een hond voor de auto overstak.
9286|B1|Cuando llegué a casa, los niños ya {estaban} en la cama.|estaban;estuvieron;están|Toen ik thuiskwam, lagen de kinderen al in bed.
9287|B1|El martes pasado {tuve} una entrevista de trabajo y me dieron el puesto.|tuve;tenía;tengo|Afgelopen dinsdag had ik een sollicitatiegesprek en ik kreeg de baan.
9288|B1|La mujer que me abrió la puerta {llevaba} un vestido rojo.|llevaba;llevó;lleva|De vrouw die de deur voor me opendeed, droeg een rode jurk.
# object
9289|A2|¿Compraste el pan? Sí, {lo} compré.|lo;la;le|Heb je het brood gekocht? Ja, dat heb ik gekocht.
9290|A2|¿Y las llaves? No {las} encuentro.|las;los;les|En de sleutels? Ik kan ze niet vinden.
9291|A2|Mi madre está sola. {La} llamo todos los días.|La;Las;Se|Mijn moeder is alleen. Ik bel haar elke dag.
9292|A2|¿Tienes los billetes? Sí, {los} tengo aquí.|los;las;les|Heb je de kaartjes? Ja, ik heb ze hier.
9293|A2|Esta canción es nueva. ¿{La} conoces?|La;Lo;Se|Dit liedje is nieuw. Ken je het?
9294|A2|¿{Me} oyes bien? Yo te oigo muy mal.|Me;Mi;Yo|Hoor je me goed? Ik hoor jou heel slecht.
9295|A2|Nuestros abuelos {nos} visitan todos los veranos.|nos;nosotros;a nosotros|Onze opa en oma komen elke zomer bij ons op bezoek.
9296|A2|¿Quién hizo esta tarta? {La} hizo mi hermana.|La;Lo;Le|Wie heeft deze taart gemaakt? Die heeft mijn zus gemaakt.
9297|B1|Las verduras {las} compro en el mercado, no en el supermercado.|las;los;–|De groente koop ik op de markt, niet in de supermarkt.
9298|B1|¿Sabes que Marta está embarazada? No, no {lo} sabía.|lo;la;le|Weet je dat Marta zwanger is? Nee, dat wist ik niet.
9299|B1|Busco mis gafas. ¿{Las} has visto?|Las;Los;Les|Ik zoek mijn bril. Heb je hem gezien?
9300|B1|Hay leche en la nevera. ¿{La} quieres con el café?|La;Lo;Le|Er staat melk in de koelkast. Wil je die bij de koffie?
# indirect
9301|A2|{Le} escribo un correo a mi jefe.|Le;Lo;Se|Ik schrijf mijn baas een mail.
9302|A2|¿{Me} puedes dar un vaso de agua?|Me;Yo;Mi|Kun je me een glas water geven?
9303|A2|A mis hijos {les} leo un cuento cada noche.|les;los;le|Ik lees mijn kinderen elke avond een verhaaltje voor.
9304|A2|¿El libro? Ya {se} lo di a tu hermana.|se;le;la|Het boek? Dat heb ik al aan je zus gegeven.
9305|A2|A mi madre {le} regalamos flores por su cumpleaños.|le;la;se|We geven mijn moeder bloemen voor haar verjaardag.
9306|A2|¿Te gusta esta foto? {Te} la mando ahora.|Te;Tú;Le|Vind je deze foto mooi? Ik stuur hem je nu.
9307|A2|El camarero {nos} trajo la carta enseguida.|nos;nosotros;a nosotros|De ober bracht ons meteen de kaart.
9308|A2|Señor Ruiz, ¿{le} traigo la cuenta?|le;se;te|Meneer Ruiz, zal ik u de rekening brengen?
9309|B1|Mis padres necesitan el coche. {Se} lo devuelvo mañana.|Se;Les;Le|Mijn ouders hebben de auto nodig. Ik breng hem morgen aan ze terug.
9310|B1|¿Quién {te} lo ha dicho? A mí no me han dicho nada.|te;tú;ti|Wie heeft jou dat verteld? Mij hebben ze niets verteld.
9311|B1|Si no entiendes la lección, {te la} explico otra vez.|te la;la te;te lo|Als je de les niet begrijpt, leg ik hem je nog een keer uit.
9312|B1|Mi hermano quiere mis zapatillas, pero no {se las} voy a dar.|se las;le las;se los|Mijn broer wil mijn sportschoenen, maar ik ga ze hem niet geven.
# pronplace
9313|A2|El coche está sucio. Tengo que {lavarlo}.|lavarlo;lo lavar;lávalo|De auto is vuil. Ik moet hem wassen.
9314|A2|Este vestido es precioso. {Lo quiero comprar} para la boda.|Lo quiero comprar;Quiero lo comprar;Lo quiero comprarlo|Deze jurk is prachtig. Ik wil hem kopen voor de bruiloft.
9315|A2|¿La cena? {La estoy preparando} ahora.|La estoy preparando;Estoy la preparando;La estoy preparándola|Het eten? Dat ben ik nu aan het klaarmaken.
9316|A2|¿Puedes {ayudarme} con las maletas?|ayudarme;me ayudar;ayudarmi|Kun je me met de koffers helpen?
9317|A2|Mi abuela está en el hospital. Mañana {la voy a visitar}.|o:la/voy a/visitar|Mijn oma ligt in het ziekenhuis. Morgen ga ik bij haar op bezoek.
9318|A2|Es un secreto. No {te lo puedo decir}.|o:te/lo/puedo/decir|Het is een geheim. Ik kan het je niet vertellen.
9319|A2|Los niños están cansados. Hay que {acostarlos} pronto.|acostarlos;los acostar;acostarlas|De kinderen zijn moe. We moeten ze vroeg naar bed brengen.
9320|A2|¿Has leído el libro? Sí, ya {lo he leído}.|lo he leído;he lo leído;he leídolo|Heb je het boek gelezen? Ja, ik heb het al gelezen.
9321|B1|¿Y el informe? {Lo estamos terminando}.|Lo estamos terminando;Estamos lo terminando;Lo estamos terminándolo|En het verslag? Dat zijn we aan het afmaken.
9322|B1|Si necesitas las llaves, {te las puedo dejar} en la recepción.|te las puedo dejar;te puedo las dejar;puedo te las dejar|Als je de sleutels nodig hebt, kan ik ze voor je bij de receptie achterlaten.
9323|B1|Marta no sabe la noticia. ¿Quién {se la va a contar}?|o:se/la/va a/contar|Marta weet het nieuws niet. Wie gaat het haar vertellen?
9324|B1|No encuentro mi pasaporte. Llevo una hora {buscándolo}.|buscándolo;lo buscando;buscarlo|Ik kan mijn paspoort niet vinden. Ik ben het al een uur aan het zoeken.
# imperative
9325|A2|Luis, {abre} la ventana, por favor.|v:abrir;tú|Luis, doe het raam open, alsjeblieft.
9326|A2|Tengo sed. {Dame} un vaso de agua, por favor.|Dame;Me dame;Darme|Ik heb dorst. Geef me een glas water, alsjeblieft.
9327|A2|Hijo, {come} más despacio.|v:comer;tú|Jongen, eet wat langzamer.
9328|A2|Hija, {haz} los deberes ahora mismo.|haz;haces;hace|Meisje, maak nu meteen je huiswerk.
9329|A2|Señora, {pase} por aquí, por favor.|v:pasar;usted|Mevrouw, komt u hierlangs, alstublieft.
9330|A2|Es tarde. {Vete} a la cama, hijo.|Vete;Te va;Irte|Het is laat. Ga naar bed, jongen.
9331|A2|Ana, {ven} aquí un momento.|ven;vienes;viene|Ana, kom eens even hier.
9332|A2|Señor, {tome} una pastilla después de comer.|v:tomar;usted|Meneer, neemt u een pil na het eten.
9333|B1|Mamá, {siéntate} aquí conmigo.|siéntate;te sienta;sentarte|Mama, ga hier bij mij zitten.
9334|B1|Hijo, {pon} los platos en la mesa.|pon;pones;pone|Jongen, zet de borden op tafel.
9335|B1|Tengo un regalo para ti. {Dime} qué quieres primero: la caja grande o la pequeña.|Dime;Me dice;Decirme|Ik heb een cadeau voor je. Zeg me wat je eerst wilt: de grote doos of de kleine.
9336|B1|Señores, {esperen} aquí un momento, por favor.|v:esperar;ustedes|Heren, wacht u hier even, alstublieft.
# porpara
9337|A2|Este regalo es {para} ti.|para;por;a|Dit cadeau is voor jou.
9338|A2|Gracias {por} tu ayuda.|por;para;de|Bedankt voor je hulp.
9339|A2|Estudio español {para} trabajar en México.|para;por;de|Ik leer Spaans om in Mexico te werken.
9340|A2|Paseamos {por} el parque todas las tardes.|por;para;a|We wandelen elke middag door het park.
9341|A2|Necesito el informe {para} el lunes.|para;por;en|Ik heb het verslag voor maandag nodig.
9342|A2|Compré este bolso {por} veinte euros.|por;para;desde|Ik heb deze tas voor twintig euro gekocht.
9343|A2|Te llamo {por} teléfono esta noche.|por;para;con|Ik bel je vanavond op.
9344|A2|El tren {para} Barcelona sale a las nueve.|para;por;en|De trein naar Barcelona vertrekt om negen uur.
9345|B1|Mi compañera está enferma y hoy doy la clase {por} ella.|por;para;a|Mijn collega is ziek en vandaag geef ik de les in haar plaats.
9346|B1|Cancelaron el vuelo {por} la tormenta.|por;para;con|De vlucht is geannuleerd vanwege de storm.
9347|B1|{Para} mí, este es el mejor restaurante de la ciudad.|Para;Por;A|Voor mij is dit het beste restaurant van de stad.
9348|B1|Tomo estas pastillas dos veces {por} semana.|por;para;en|Ik neem deze pillen twee keer per week.
# comparison
9349|A2|Mi hermano es {más} alto que yo.|más;muy;tan|Mijn broer is langer dan ik.
9350|A2|Este hotel es más barato {que} el otro.|que;de;como|Dit hotel is goedkoper dan het andere.
9351|A2|Mi coche es tan rápido {como} el tuyo.|como;que;de|Mijn auto is net zo snel als die van jou.
9352|A2|Este café es {mejor} que el de ayer.|mejor;bien;bueno|Deze koffie is lekkerder dan die van gisteren.
9353|A2|Tengo dos hermanos {menores}. Yo soy la mayor.|menores;más pequeño;menor|Ik heb twee jongere broers. Ik ben de oudste.
9354|A2|Es la ciudad más bonita {del} país.|del;que el;en el|Het is de mooiste stad van het land.
9355|A2|Hoy hace {tanto} calor como ayer.|tanto;tan;más|Het is vandaag net zo warm als gisteren.
9356|A2|Esta película es {peor} que la primera.|peor;más mala de;mal|Deze film is slechter dan de eerste.
9357|B1|En mi trabajo hay {tantas} mujeres como hombres.|tantas;tan;tantos|Op mijn werk zijn er net zoveel vrouwen als mannen.
9358|B1|Este viaje cuesta más {de} mil euros.|de;que;como|Deze reis kost meer dan duizend euro.
9359|B1|Trabajas {tanto} como tu jefe, pero ganas menos.|tanto;tan;tantos|Je werkt net zo veel als je baas, maar je verdient minder.
9360|B1|El examen fue más difícil {de lo que} pensaba.|de lo que;que;de que|Het examen was moeilijker dan ik dacht.
# indefinite
9361|A2|¿Quieres {algo} de beber?|algo;alguien;alguno|Wil je iets drinken?
9362|A2|Llaman a la puerta. Hay {alguien} en la calle.|alguien;algún;ninguno|Er wordt aangebeld. Er staat iemand op straat.
9363|A2|No tengo {ningún} problema con mis vecinos.|ningún;ninguno;algún|Ik heb geen enkel probleem met mijn buren.
9364|A2|¿Hay {algún} restaurante abierto por aquí?|algún;alguno;alguien|Is er hier een restaurant open?
9365|A2|{Algunas} personas llegaron tarde.|Algunas;Alguna;Algunos|Sommige mensen kwamen te laat.
9366|A2|Compré manzanas, pero no queda {ninguna}.|ninguna;ningún;nadie|Ik heb appels gekocht, maar er is er geen een over.
9367|A2|{Todos} los días tomo el autobús.|Todos;Todo;Cada|Elke dag neem ik de bus.
9368|A2|{Cada} estudiante tiene su libro.|Cada;Todos;Alguno|Elke student heeft een eigen boek.
9369|B1|Este color no me gusta. ¿Tiene {otro}?|otro;un otro;otra|Deze kleur vind ik niet mooi. Hebt u een andere?
9370|B1|¿{Alguno} de ustedes habla japonés?|Alguno;Algún;Algunos|Spreekt iemand van u Japans?
9371|B1|No he visto a {ninguna} de tus hermanas.|ninguna;ningún;alguna|Ik heb geen van je zussen gezien.
9372|B1|He leído {varios} libros sobre este tema.|varios;cada;varias|Ik heb verschillende boeken over dit onderwerp gelezen.
# relative
9373|A2|El libro {que} estoy leyendo es muy bueno.|que;quien;cual|Het boek dat ik lees, is heel goed.
9374|A2|La mujer {que} vive al lado es enfermera.|que;quien;cual|De vrouw die hiernaast woont, is verpleegkundige.
9375|A2|Este es el pueblo {donde} nací.|donde;que;quien|Dit is het dorp waar ik geboren ben.
9376|A2|La amiga con {quien} viajo vive en Quito.|quien;donde;cual|De vriendin met wie ik reis, woont in Quito.
9377|A2|No entiendo {lo que} dices.|lo que;cual;el que|Ik begrijp niet wat je zegt.
9378|A2|El restaurante {donde} cenamos ayer está cerrado hoy.|donde;que;cual|Het restaurant waar we gisteren aten, is vandaag dicht.
9379|A2|Los zapatos {que} compré me quedan pequeños.|que;los que;cuales|De schoenen die ik gekocht heb, zijn me te klein.
9380|A2|¿Quién es el chico {que} está hablando con Ana?|que;quien;donde|Wie is de jongen die met Ana praat?
9381|B1|Los amigos con {quienes} estudio son de Brasil.|quienes;quien;cuales|De vrienden met wie ik studeer, komen uit Brazilië.
9382|B1|Hay algo {que} no te he contado.|que;lo que;el que|Er is iets wat ik je niet verteld heb.
9383|B1|Este coche es viejo. {El que} quiero comprar es nuevo.|El que;Lo que;Que|Deze auto is oud. Die ik wil kopen, is nieuw.
9384|B1|Puedes comer todo {lo que} quieras.|lo que;que;el que|Je kunt alles eten wat je wilt.
# periphrasis
9385|A2|{Acabo de} comer, así que no tengo hambre.|Acabo de;Acabo a;Acabo|Ik heb net gegeten, dus ik heb geen honger.
9386|A2|Mi hija ha empezado {a} estudiar japonés.|a;de;–|Mijn dochter is Japans gaan leren.
9387|A2|Mi padre ha dejado {de} fumar.|de;a;–|Mijn vader is gestopt met roken.
9388|A2|Sigue {lloviendo}. No podemos salir.|lloviendo;llover;a llover|Het blijft regenen. We kunnen niet naar buiten.
9389|A2|¿Puedes volver {a} explicarlo, por favor?|a;de;–|Kun je het nog een keer uitleggen, alsjeblieft?
9390|A2|Llevo dos años {viviendo} aquí.|viviendo;vivir;vivido|Ik woon hier al twee jaar.
9391|A2|El tren acaba {de} salir. Tenemos que esperar.|de;a;–|De trein is net vertrokken. We moeten wachten.
9392|A2|¿Todavía {sigues trabajando} en el banco?|sigues trabajando;sigues trabajar;sigues a trabajar|Werk je nog steeds bij de bank?
9393|B1|De repente el niño se puso {a} llorar.|a;de;–|Opeens begon het kind te huilen.
9394|B1|Después de comer, mi abuelo suele {dormir} la siesta.|dormir;durmiendo;a dormir|Na het eten doet mijn opa meestal een dutje.
9395|B1|Terminé {de} leer la novela anoche.|de;a;–|Ik heb de roman gisteravond uitgelezen.
9396|B1|Estoy {a punto de} salir. ¿Te llamo luego?|a punto de;al punto de;a punto a|Ik sta op het punt om weg te gaan. Zal ik je straks bellen?
# futuresimple
9397|A2|Mañana yo te {llamaré} por la tarde.|v:llamar;yo|Ik zal je morgenmiddag bellen.
9398|A2|En 2050 nosotros {viviremos} más años.|v:vivir;nosotros|In 2050 zullen we langer leven.
9399|A2|Mi hermano {tendrá} mucho trabajo el mes que viene.|v:tener;él|Mijn broer zal volgende maand veel werk hebben.
9400|A2|¿Tú {vendrás} a mi fiesta el sábado que viene?|v:venir;tú|Kom jij zaterdag naar mijn feest?
9401|A2|Mañana {hará} sol en toda la costa.|hará;hacerá;hizo|Morgen is het zonnig langs de hele kust.
9402|A2|Los niños {estarán} cansados después del viaje.|v:estar;ellos|De kinderen zullen moe zijn na de reis.
9403|A2|Yo nunca {olvidaré} este día.|v:olvidar;yo|Ik zal deze dag nooit vergeten.
9404|A2|El próximo año ustedes {podrán} viajar gratis.|v:poder;ustedes|Volgend jaar kunt u gratis reizen.
9405|B1|Te prometo que yo {haré} la comida mañana.|v:hacer;yo|Ik beloof je dat ik morgen het eten maak.
9406|B1|El director nos {dirá} mañana la fecha del examen.|v:decir;él|De directeur zal ons morgen de datum van het examen vertellen.
9407|B1|No sé dónde está Luis. {Estará} en casa, supongo.|Estará;Estuvo;Esté|Ik weet niet waar Luis is. Hij zal wel thuis zijn, denk ik.
9408|B1|La próxima semana nosotros {saldremos} de vacaciones.|v:salir;nosotros|Volgende week gaan we op vakantie.
# connector
9409|A2|No voy a trabajar {porque} estoy enfermo.|porque;por qué;por eso|Ik ga niet werken omdat ik ziek ben.
9410|A2|Estoy cansada, {pero} quiero salir.|pero;sino;porque|Ik ben moe, maar ik wil uitgaan.
9411|A2|{Cuando} llego a casa, preparo la cena.|Cuando;Cuándo;Pero|Als ik thuiskom, maak ik het eten klaar.
9412|A2|Llueve mucho, {así que} nos quedamos en casa.|así que;porque;sino|Het regent hard, dus we blijven thuis.
9413|A2|{Si} tienes tiempo, llámame.|Si;Sí;Que|Als je tijd hebt, bel me dan.
9414|A2|Mi hermana no es médica, {sino} enfermera.|sino;pero;si no|Mijn zus is geen arts, maar verpleegkundige.
9415|A2|Madre {e} hija trabajan en la misma tienda.|e;o;y|Moeder en dochter werken in dezelfde winkel.
9416|A2|{Antes de} dormir, leo un poco.|Antes de;Antes;Antes que|Voor het slapen lees ik wat.
9417|B1|{Aunque} es caro, voy a comprarlo.|Aunque;Porque;Pero|Hoewel het duur is, ga ik het kopen.
9418|B1|{Mientras} tú cocinas, yo pongo la mesa.|Mientras;Durante;Pero|Terwijl jij kookt, dek ik de tafel.
9419|B1|{Como} no había autobús, fuimos a pie.|Como;Porque de;Así que|Omdat er geen bus was, gingen we lopend.
9420|B1|¿Prefieres ir siete {u} ocho días?|u;o;y|Wil je liever zeven of acht dagen gaan?
# timeword
9421|A2|Vivo en esta casa {desde} 2015.|desde;hace;desde hace|Ik woon sinds 2015 in dit huis.
9422|A2|Estudio español {desde hace} dos años.|desde hace;desde;hace de|Ik leer al twee jaar Spaans.
9423|A2|Mi abuelo murió {hace} diez años.|hace;desde;desde hace|Mijn opa is tien jaar geleden overleden.
9424|A2|¿{Ya} has comido? Sí, a la una.|Ya;Todavía;Aún|Heb je al gegeten? Ja, om een uur.
9425|A2|{Todavía} no he terminado el informe.|Todavía;Ya;Desde|Ik heb het verslag nog niet af.
9426|A2|La tienda está abierta {hasta} las nueve.|hasta;desde hace;hace|De winkel is tot negen uur open.
9427|A2|Trabajamos {de} lunes a viernes.|de;del;en|We werken van maandag tot en met vrijdag.
9428|A2|El curso empieza {dentro de} una semana.|dentro de;desde;hace|De cursus begint over een week.
9429|B1|¿Cuánto tiempo {hace que} vives aquí?|hace que;desde;es que|Hoelang woon je hier al?
9430|B1|{Durante} la película, nadie habló.|Durante;Mientras;Desde que|Tijdens de film zei niemand iets.
9431|B1|{Ya no} trabajo en ese hotel. Lo dejé el año pasado.|Ya no;Todavía;Ya|Ik werk niet meer in dat hotel. Ik ben er vorig jaar weggegaan.
9432|B1|No como carne {desde que} vi ese documental.|desde que;desde;hace que|Ik eet geen vlees meer sinds ik die documentaire heb gezien.
# pluperfect
9433|B1|Cuando llegué al cine, la película ya {había empezado}.|v:empezar;ella|Toen ik bij de bioscoop aankwam, was de film al begonnen.
9434|B1|Yo nunca {había visto} el mar antes de aquel viaje.|v:ver;yo|Ik had voor die reis nog nooit de zee gezien.
9435|B1|Mis padres ya {habían cenado} cuando llamé.|v:cenar;ellos|Mijn ouders hadden al gegeten toen ik belde.
9436|B1|Nosotros llegamos tarde porque {habíamos perdido} el tren.|v:perder;nosotros|We kwamen te laat omdat we de trein hadden gemist.
9437|B1|Luis no vino a cenar porque ya {había comido}.|v:comer;él|Luis kwam niet eten omdat hij al gegeten had.
9438|B1|¿Tú ya {habías estado} en Perú antes de aquel verano?|v:estar;tú|Was jij vóór die zomer al eens in Peru geweest?
9439|B1|Mi hermana me devolvió el libro que yo le {había dejado}.|v:dejar;yo|Mijn zus gaf me het boek terug dat ik haar had geleend.
9440|B1|La calle estaba mojada porque {había llovido} toda la noche.|había llovido;haya llovido;había llovida|De straat was nat omdat het de hele nacht had geregend.
9441|B2|Cuando abrí la nevera, vi que mi hijo se {había comido} toda la tarta.|había comido;hubiera comido;había comida|Toen ik de koelkast opendeed, zag ik dat mijn zoon de hele taart had opgegeten.
9442|B2|El ladrón ya se {había escapado} cuando llegó la policía.|había escapado;ha escapado;habían escapado|De dief was al ontsnapt toen de politie kwam.
9443|B2|Encontré las llaves justo donde las {había puesto} la noche anterior.|había puesto;haya puesto;había ponido|Ik vond de sleutels precies waar ik ze de avond ervoor had neergelegd.
9444|B2|Hasta entonces nadie {había resuelto} el problema.|v:resolver;él|Tot dan toe had niemand het probleem opgelost.
# conditional
9445|B1|En tu lugar, yo {hablaría} con el jefe.|v:hablar;yo|In jouw plaats zou ik met de baas praten.
9446|B1|A nosotros nos {gustaría} viajar a Japón.|gustaría;gustaríamos;gustarían|Wij zouden graag naar Japan reizen.
9447|B1|Señor, ¿{podría} decirme dónde está la estación?|podría;podrías;podré|Meneer, zou u me kunnen zeggen waar het station is?
9448|B1|Con más tiempo, nosotros {haríamos} más deporte.|v:hacer;nosotros|Met meer tijd zouden we meer sporten.
9449|B1|¿Tú qué {harías} en mi situación?|v:hacer;tú|Wat zou jij doen in mijn situatie?
9450|B1|Yo no {saldría} hoy sin paraguas.|v:salir;yo|Ik zou vandaag niet zonder paraplu naar buiten gaan.
9451|B1|Mis padres nunca {venderían} esta casa.|v:vender;ellos|Mijn ouders zouden dit huis nooit verkopen.
9452|B1|Estás muy pálido. {Deberías} ir al médico.|Deberías;Deberían;Debería|Je ziet erg bleek. Je zou naar de dokter moeten gaan.
9453|B2|Dijo que {vendría}, pero al final no apareció.|vendría;vendrá;venga|Hij zei dat hij zou komen, maar uiteindelijk kwam hij niet opdagen.
9454|B2|Con ese sueldo, cualquiera {estaría} contento.|v:estar;él|Met dat salaris zou iedereen tevreden zijn.
9455|B2|No contestó nadie al teléfono. {Serían} las tres de la mañana.|Serían;Serán;Sean|Niemand nam de telefoon op. Het zal een uur of drie 's nachts zijn geweest.
9456|B2|Sin tu ayuda, yo no {sabría} qué hacer.|v:saber;yo|Zonder jouw hulp zou ik niet weten wat ik moest doen.
# subjunctive
9457|B1|Quiero que tú {vengas} a mi fiesta.|v:venir;tú|Ik wil dat je naar mijn feest komt.
9458|B1|Espero que mañana {haga} buen tiempo.|haga;hace;hará|Ik hoop dat het morgen mooi weer is.
9459|B1|Mi madre quiere que yo {estudie} más.|v:estudiar;yo|Mijn moeder wil dat ik meer studeer.
9460|B1|Me alegro de que ustedes {estén} aquí.|v:estar;ustedes|Ik ben blij dat u hier bent.
9461|B1|Es importante que los niños {duerman} bien.|v:dormir;ellos|Het is belangrijk dat kinderen goed slapen.
9462|B1|Te pido que no {digas} nada a mi hermano.|digas;dices;dirás|Ik vraag je om niets tegen mijn broer te zeggen.
9463|B1|Ojalá {tengamos} suerte mañana.|tengamos;tenemos;tendremos|Hopelijk hebben we morgen geluk.
9464|B1|El médico me recomienda que {coma} menos sal.|coma;como;comeré|De dokter raadt me aan om minder zout te eten.
9465|B2|Me molesta que mi vecino {ponga} la música tan alta.|v:poner;él|Het stoort me dat mijn buurman de muziek zo hard zet.
9466|B2|Quiero {ir} al concierto, pero no tengo entrada.|ir;voy;a ir|Ik wil naar het concert, maar ik heb geen kaartje.
9467|B2|Es normal que la gente {sea} curiosa.|sea;es;será|Het is normaal dat mensen nieuwsgierig zijn.
9468|B2|Prefiero que nosotros {salgamos} más temprano.|v:salir;nosotros|Ik heb liever dat we eerder vertrekken.
# subjdoubt
9469|B1|No creo que {llueva} hoy.|llueva;llueve;lloverá|Ik denk niet dat het vandaag gaat regenen.
9470|B1|Creo que Ana {tiene} razón.|tiene;tenga;tener|Ik denk dat Ana gelijk heeft.
9471|B1|Dudo que la tienda {esté} abierta a esta hora.|esté;está;estará|Ik betwijfel of de winkel op dit uur open is.
9472|B1|Es verdad que Madrid {es} una ciudad cara.|es;sea;esté|Het is waar dat Madrid een dure stad is.
9473|B1|No es verdad que yo {gane} mucho dinero.|v:ganar;yo|Het is niet waar dat ik veel geld verdien.
9474|B1|Es posible que mi hermana {llegue} tarde.|v:llegar;ella|Het is mogelijk dat mijn zus te laat komt.
9475|B1|No pienso que esta idea {funcione}.|funcione;funciona;funcionará|Ik denk niet dat dit idee werkt.
9476|B1|Estoy seguro de que Marta {sabe} la respuesta.|sabe;sepa;saber|Ik weet zeker dat Marta het antwoord weet.
9477|B2|Es evidente que ustedes {necesitan} ayuda.|necesitan;necesiten;necesitar|Het is duidelijk dat u hulp nodig hebt.
9478|B2|No está claro que el plan {sea} legal.|sea;es;será|Het is niet duidelijk of het plan legaal is.
9479|B2|Me parece que este restaurante {cierra} los lunes.|cierra;cierre;cerrar|Volgens mij is dit restaurant op maandag dicht.
9480|B2|Puede ser que mis padres {vuelvan} antes del domingo.|v:volver;ellos|Het kan zijn dat mijn ouders voor zondag terugkomen.
# subjtime
9481|B1|Cuando {llegues} a casa, llámame.|llegues;llegas;llegarás|Als je thuiskomt, bel me dan.
9482|B1|Te doy dinero para que {compres} pan.|compres;compras;comprar|Ik geef je geld zodat je brood kunt kopen.
9483|B1|Siempre que voy al centro, {tomo} un café en esta plaza.|tomo;tomara;tomando|Altijd als ik naar het centrum ga, drink ik koffie op dit plein.
9484|B1|Voy a esperar hasta que tú {termines}.|v:terminar;tú|Ik wacht tot jij klaar bent.
9485|B1|Cierra la ventana antes de que {empiece} a llover.|empiece;empieza;empezará|Doe het raam dicht voordat het begint te regenen.
9486|B1|Cuando mi hijo {sea} mayor, quiere ser bombero.|v:ser;él|Als mijn zoon groot is, wil hij brandweerman worden.
9487|B1|Estudio mucho para {aprobar} el examen.|aprobar;apruebo;aprobando|Ik studeer hard om voor het examen te slagen.
9488|B1|En cuanto {sepa} algo, te aviso.|sepa;sé;sabré|Zodra ik iets weet, laat ik het je weten.
9489|B2|Cuando era niño, siempre {llegaba} tarde a la escuela.|llegaba;llegara;llegue|Toen ik klein was, kwam ik altijd te laat op school.
9490|B2|Los padres trabajan para que sus hijos {tengan} una vida mejor.|v:tener;ellos|De ouders werken zodat hun kinderen een beter leven krijgen.
9491|B2|Después de {cenar}, damos un paseo todas las noches.|cenar;cenando;cenamos|Na het avondeten maken we elke avond een wandeling.
9492|B2|Mientras {vivas} en esta casa, tienes que respetar las normas.|vivas;vivirás;vivir|Zolang je in dit huis woont, moet je je aan de regels houden.
# negimperative
9493|B1|Hijo, no {hables} con la boca llena.|v:hablar;tú|Jongen, praat niet met volle mond.
9494|B1|No {te preocupes}, todo va a salir bien.|te preocupes;te preocupas;preocúpate|Maak je geen zorgen, alles komt goed.
9495|B1|Es un secreto. No se lo {digas} a nadie.|digas;decir;di|Het is een geheim. Vertel het aan niemand.
9496|B1|Señor, por favor, no {fume} aquí.|v:fumar;usted|Meneer, rookt u hier alstublieft niet.
9497|B1|Si no quieres el pastel, no {lo comas}.|lo comas;cómelo;comas lo|Als je de taart niet wilt, eet hem dan niet op.
9498|B1|Hija, no {vayas} sola por ese camino.|v:ir;tú|Meisje, ga niet alleen over die weg.
9499|B1|Este libro es para Ana. {Dáselo} mañana.|Dáselo;Se lo dar;Dalose|Dit boek is voor Ana. Geef het haar morgen.
9500|B1|Niños, no {toquen} el horno. Está caliente.|v:tocar;ustedes|Kinderen, kom niet aan de oven. Hij is heet.
9501|B2|La leche está abierta. {Ponla} en la nevera.|Ponla;La pon;Ponlo|De melk is open. Zet hem in de koelkast.
9502|B2|No me {esperes} para cenar. Llegaré muy tarde.|esperes;esperar;espérame|Wacht niet op me met eten. Ik kom heel laat.
9503|B2|Necesitamos el contrato. {Envíennoslo} hoy mismo, por favor.|Envíennoslo;Nos lo envíen;Envíennosla|We hebben het contract nodig. Stuurt u het ons vandaag nog, alstublieft.
9504|B2|Los documentos son importantes. No {los pierdas}.|los pierdas;piérdelos;pierdas los|De documenten zijn belangrijk. Raak ze niet kwijt.
# ifclause
9505|B1|Si mañana {llueve}, nos quedamos en casa.|llueve;llueva;lloverá|Als het morgen regent, blijven we thuis.
9506|B1|Si {tuviera} más dinero, viajaría más.|tuviera;tendría;tenga|Als ik meer geld had, zou ik meer reizen.
9507|B1|Si estudias mucho, {aprobarás} el examen.|aprobarás;aprobarías;apruebes|Als je hard studeert, zul je voor het examen slagen.
9508|B1|Si yo fuera tú, {hablaría} con ella.|hablaría;hablo;hable|Als ik jou was, zou ik met haar praten.
9509|B1|Si {pudiera}, te ayudaría.|pudiera;podría;pueda|Als ik kon, zou ik je helpen.
9510|B1|Si no {encuentras} el camino, llámame.|encuentras;encuentres;encontrarás|Als je de weg niet kunt vinden, bel me dan.
9511|B1|¿Qué harías si {ganaras} la lotería?|ganaras;ganarías;ganes|Wat zou je doen als je de loterij won?
9512|B1|Si viviéramos más cerca, nos {veríamos} más.|veríamos;veremos;veamos|Als we dichter bij elkaar woonden, zouden we elkaar vaker zien.
9513|B2|Si {ves} a Pedro, dale este paquete.|ves;veas;verás|Als je Pedro ziet, geef hem dan dit pakje.
9514|B2|Si no {fuera} tan tarde, me quedaría un rato más.|fuera;sería;sea|Als het niet zo laat was, zou ik nog even blijven.
9515|B2|No sé si mi hermano {vendrá} a la boda.|vendrá;viniera;venga|Ik weet niet of mijn broer naar de bruiloft komt.
9516|B2|Si {hubiera} un tren directo, no iríamos en coche.|hubiera;habría;haya|Als er een directe trein was, zouden we niet met de auto gaan.
# reported
9517|B1|Ana dice que {está} enferma.|está;esté;estar|Ana zegt dat ze ziek is.
9518|B1|Luis me dijo ayer que {tenía} hambre.|tenía;tenga;tener|Luis zei gisteren tegen me dat hij honger had.
9519|B1|Mi hermana prometió que me {llamaría} al día siguiente.|llamaría;llamará;llame|Mijn zus beloofde dat ze me de volgende dag zou bellen.
9520|B1|El profesor preguntó {si} teníamos dudas.|si;que;sí|De docent vroeg of we vragen hadden.
9521|B1|Me preguntaron {dónde} vivía.|dónde;que;si dónde|Ze vroegen me waar ik woonde.
9522|B1|Mi madre me dice siempre que {lleve} un paraguas.|lleve;llevar;llevaría|Mijn moeder zegt altijd dat ik een paraplu moet meenemen.
9523|B1|Pedro contó que ya {había visto} la película.|había visto;haya visto;habrá visto|Pedro vertelde dat hij de film al had gezien.
9524|B1|Ayer mi jefe me pidió que {terminara} el informe.|terminara;termino;terminaría|Mijn baas vroeg me gisteren om het verslag af te maken.
9525|B2|El cliente quiere saber {cuánto} cuesta el viaje.|cuánto;que;si cuánto|De klant wil weten hoeveel de reis kost.
9526|B2|La semana pasada el médico me dijo que {dejara} de fumar.|dejara;dejé;dejaría|De dokter zei vorige week tegen me dat ik moest stoppen met roken.
9527|B2|Me contó que al día siguiente {iba} a firmar el contrato.|iba;vaya;fuera|Hij vertelde me dat hij de volgende dag het contract ging tekenen.
9528|B2|Le pregunté a la vecina {qué} había pasado.|qué;que;lo cual|Ik vroeg de buurvrouw wat er was gebeurd.
# impersonal
9529|B1|En este hotel {se habla} español.|se habla;se hablan;es hablado|In dit hotel wordt Spaans gesproken.
9530|B1|{Se venden} pisos en este edificio.|Se venden;Se vende;Es vendido|In dit gebouw zijn appartementen te koop.
9531|B1|Aquí {se come} muy bien.|se come;se comen;es comido|Je eet hier heel goed.
9532|B1|En España {se cena} tarde.|se cena;se cenan;es cenado|In Spanje eet men 's avonds laat.
9533|B1|¿Cómo {se escribe} tu apellido?|se escribe;se escriben;es escribido|Hoe schrijf je je achternaam?
9534|B1|En esta tienda {se reparan} bicicletas.|se reparan;se repara;son reparado|In deze winkel worden fietsen gerepareerd.
9535|B1|Aquí no {se puede} fumar.|se puede;se pueden;puede ser|Hier mag je niet roken.
9536|B1|En esta región {se producen} muchos vinos.|se producen;se produce;son producido|In deze streek worden veel wijnen gemaakt.
9537|B2|{Se dice} que va a subir el precio de la luz.|Se dice;Se dicen;Es dicho|Ze zeggen dat de stroomprijs gaat stijgen.
9538|B2|En esta oficina {se trabaja} hasta muy tarde.|se trabaja;se trabajan;es trabajado|Op dit kantoor wordt tot heel laat gewerkt.
9539|B2|Los billetes {se compran} en la taquilla.|se compran;se compra;es comprado|Kaartjes koop je aan het loket.
9540|B2|{Llaman} a la puerta. ¿Puedes abrir?|Llaman;Se llaman;Es llamado|Er wordt aangebeld. Kun jij opendoen?
# relprep
9541|B1|La chica con {la que} trabajo es muy simpática.|la que;cual;el que|Het meisje met wie ik werk, is heel aardig.
9542|B1|Es un tema {del que} no quiero hablar.|del que;que;de lo que|Het is een onderwerp waarover ik niet wil praten.
9543|B1|El hotel en {el que} nos alojamos tiene piscina.|el que;lo que;quien|Het hotel waarin we verblijven, heeft een zwembad.
9544|B1|Los amigos {a los que} invité no vinieron.|a los que;los que;a que|De vrienden die ik had uitgenodigd, kwamen niet.
9545|B1|Este es el motivo {por el que} dejé el trabajo.|por el que;por lo que;el que|Dit is de reden waarom ik met mijn werk ben gestopt.
9546|B1|La empresa {para la que} trabajo está en Bilbao.|para la que;la que;para que|Het bedrijf waarvoor ik werk, zit in Bilbao.
9547|B1|¿Cómo se llama la película {de la que} me hablaste?|de la que;que;de lo que|Hoe heet de film waarover je me vertelde?
9548|B1|Mi jefe, {quien} siempre llega puntual, hoy ha llegado tarde.|quien;cual;el quien|Mijn baas, die altijd op tijd is, is vandaag te laat.
9549|B2|Las herramientas con {las que} arreglé el coche son de mi padre.|las que;que ellas;quienes|Het gereedschap waarmee ik de auto heb gemaakt, is van mijn vader.
9550|B2|La ciudad {a la que} nos mudamos es más tranquila.|a la que;la que;a lo que|De stad waar we naartoe verhuizen, is rustiger.
9551|B2|No encuentro a nadie {con quien} ir al concierto.|con quien;con que;que con|Ik kan niemand vinden om mee naar het concert te gaan.
9552|B2|Suspendió el examen, {lo que} no me sorprendió.|lo que;que;el que|Hij zakte voor het examen, wat me niet verbaasde.
# meaningchange
9553|B1|¿{Estás} listo? El taxi ya ha llegado.|Estás;Eres;Tienes|Ben je klaar? De taxi is er al.
9554|B1|Mi hija {es} muy lista. Siempre saca buenas notas.|es;está;tiene|Mijn dochter is heel slim. Ze haalt altijd goede cijfers.
9555|B1|Este libro {es} aburrido. En cien páginas no pasa nada.|es;está;hay|Dit boek is saai. Honderd bladzijden lang gebeurt er niets.
9556|B1|Los niños {están} aburridos porque no pueden salir.|están;son;tienen|De kinderen vervelen zich omdat ze niet naar buiten kunnen.
9557|B1|Estas manzanas todavía {están} verdes. No las comas.|están;son;tienen|Deze appels zijn nog niet rijp. Eet ze niet.
9558|B1|El pescado {está} malo. Huele fatal.|está;es;tiene|De vis is bedorven. Hij stinkt.
9559|B1|Mi abuela {es} una mujer muy buena. Ayuda a todo el mundo.|es;está;hay|Mijn oma is een heel goede vrouw. Ze helpt iedereen.
9560|B1|Hoy no trabajo. {Estoy} malo y tengo fiebre.|Estoy;Soy;Tengo|Ik werk vandaag niet. Ik ben ziek en ik heb koorts.
9561|B2|La puerta {está} abierta. Entra, por favor.|está;es;tiene|De deur is open. Kom binnen, alsjeblieft.
9562|B2|Mi tío {es} muy abierto y habla con todo el mundo.|es;está;tiene|Mijn oom is heel open en praat met iedereen.
9563|B2|¡Qué guapa {estás} hoy con ese vestido!|estás;eres;tienes|Wat zie je er vandaag mooi uit in die jurk!
9564|B2|Fumar {es} malo para la salud.|es;está;hay|Roken is slecht voor je gezondheid.
# verbprep
9565|B1|Siempre pienso {en} mis hijos cuando viajo.|en;a;con|Ik denk altijd aan mijn kinderen als ik op reis ben.
9566|B1|Anoche soñé {con} mi abuela.|con;en;a|Ik heb vannacht van mijn oma gedroomd.
9567|B1|Mi hermana se casó {con} un italiano.|con;a;en|Mijn zus is met een Italiaan getrouwd.
9568|B1|No me acuerdo {de} su nombre.|de;en;a|Ik weet zijn naam niet meer.
9569|B1|Este trabajo consiste {en} atender a los clientes.|en;de;con|Dit werk bestaat uit het helpen van klanten.
9570|B1|Mi hijo quiere aprender {a} nadar.|a;de;en|Mijn zoon wil leren zwemmen.
9571|B1|Todo depende {del} tiempo.|del;al;en el|Alles hangt van het weer af.
9572|B1|Me olvidé {de} comprar la leche.|de;a;en|Ik ben vergeten melk te kopen.
9573|B2|Mi marido se queja {de} todo.|de;en;a|Mijn man klaagt over alles.
9574|B2|Mis padres insisten {en} pagar la cena.|en;a;de|Mijn ouders staan erop het eten te betalen.
9575|B2|Tardé dos horas {en} llegar al aeropuerto.|en;a;para|Ik deed er twee uur over om op het vliegveld te komen.
9576|B2|No me atrevo {a} hablar en público.|a;de;en|Ik durf niet in het openbaar te spreken.
# linking
9577|B1|El piso es pequeño; {sin embargo}, es muy cómodo.|sin embargo;por eso;además de|Het appartement is klein; toch is het heel comfortabel.
9578|B1|Perdí el tren y {por eso} llegué tarde.|por eso;sin embargo;en cambio|Ik miste de trein en daarom kwam ik te laat.
9579|B1|El hotel es barato y, {además}, está en el centro.|además;por eso;por ejemplo|Het hotel is goedkoop en bovendien ligt het in het centrum.
9580|B1|{A pesar de} la lluvia, salimos a pasear.|A pesar de;Aunque;Sin embargo|Ondanks de regen gingen we wandelen.
9581|B1|Mi hermano es muy tranquilo; yo, {en cambio}, soy muy nerviosa.|en cambio;por eso;además|Mijn broer is heel rustig; ik daarentegen ben heel zenuwachtig.
9582|B1|{En primer lugar}, quiero dar las gracias a todos.|En primer lugar;En primera lugar;Al primer lugar|Ten eerste wil ik iedereen bedanken.
9583|B1|Hablo varios idiomas, {por ejemplo}, español e inglés.|por ejemplo;en cambio;por lo tanto|Ik spreek verschillende talen, bijvoorbeeld Spaans en Engels.
9584|B1|{Gracias a} tu ayuda, aprobé el examen.|Gracias a;Por culpa de;En vez de|Dankzij jouw hulp ben ik voor het examen geslaagd.
9585|B2|No tengo coche; {por lo tanto}, voy en autobús.|por lo tanto;sin embargo;en cambio|Ik heb geen auto; dus ga ik met de bus.
9586|B2|{Por un lado}, me gusta la ciudad; por otro, echo de menos el campo.|Por un lado;Por ejemplo;Por supuesto|Aan de ene kant vind ik de stad leuk; aan de andere kant mis ik het platteland.
9587|B2|Había tanto tráfico {que} llegamos una hora tarde.|que;como;porque|Er was zo veel verkeer dat we een uur te laat kwamen.
9588|B2|Es vegetariano, {es decir}, no come carne ni pescado.|es decir;en cambio;sin embargo|Hij is vegetariër, dat wil zeggen dat hij geen vlees en geen vis eet.
# imperfectsubj
9589|B2|Mi padre quería que yo {fuera} abogado.|v:ser;yo|Mijn vader wilde dat ik advocaat werd.
9590|B2|Me gustaría que ustedes {vinieran} a cenar mañana.|v:venir;ustedes|Ik zou graag willen dat u morgen komt eten.
9591|B2|Era importante que todos {estuvieran} de acuerdo.|v:estar;ellos|Het was belangrijk dat iedereen het eens was.
9592|B2|Se fue sin que nadie lo {viera}.|v:ver;él|Hij ging weg zonder dat iemand hem zag.
9593|B2|Nos pidieron que {esperáramos} fuera.|esperáramos;esperábamos;esperaríamos|Ze vroegen ons om buiten te wachten.
9594|B2|Ojalá mi hermana {viviera} más cerca. Vive muy lejos.|viviera;vive;viviría|Woonde mijn zus maar dichterbij. Ze woont heel ver weg.
9595|B2|No creía que el examen {fuera} tan difícil.|fuera;era;es|Ik had niet gedacht dat het examen zo moeilijk was.
9596|B2|Me extrañó que mis vecinos no {dijeran} nada.|v:decir;ellos|Het verbaasde me dat mijn buren niets zeiden.
9597|C1|Habla como si lo {supiera} todo.|supiera;sabe;sabría|Hij praat alsof hij alles weet.
9598|C1|El director exigió que nosotros {entregáramos} el proyecto en marzo.|v:entregar;nosotros|De directeur eiste dat we het project in maart inleverden.
9599|C1|Buscaban un piso que {tuviera} terraza, pero no encontraron ninguno.|tuviera;tendría;tendrá|Ze zochten een appartement met een terras, maar ze vonden er geen.
9600|C1|Mis abuelos ahorraron para que mis padres {pudieran} estudiar.|v:poder;ellos|Mijn opa en oma spaarden zodat mijn ouders konden studeren.
# perfectsubj
9601|B2|Espero que tú {hayas descansado} bien este fin de semana.|v:descansar;tú|Ik hoop dat je dit weekend goed bent uitgerust.
9602|B2|Me alegro de que ustedes {hayan venido} hoy.|v:venir;ustedes|Ik ben blij dat u vandaag gekomen bent.
9603|B2|No creo que Luis {haya terminado} todavía.|haya terminado;ha terminado;había terminado|Ik denk niet dat Luis al klaar is.
9604|B2|Es una pena que mi hermana no {haya podido} venir hoy.|v:poder;ella|Het is jammer dat mijn zus vandaag niet heeft kunnen komen.
9605|B2|Cuando {hayas leído} el contrato, llámame.|hayas leído;has leído;habrás leído|Als je het contract gelezen hebt, bel me dan.
9606|B2|Dudo que ellos {hayan recibido} mi mensaje esta mañana.|v:recibir;ellos|Ik betwijfel of ze mijn bericht vanmorgen hebben ontvangen.
9607|B2|¿Hay alguien aquí que {haya estado} en Islandia?|v:estar;él|Is er hier iemand die in IJsland is geweest?
9608|B2|Es raro que todavía no {hayan llamado}.|hayan llamado;han llamado;habrán llamado|Het is vreemd dat ze nog niet hebben gebeld.
9609|C1|Sé que Luis ya {ha terminado}, porque me lo ha dicho.|ha terminado;haya terminado;hubiera terminado|Ik weet dat Luis al klaar is, want hij heeft het me verteld.
9610|C1|No me iré hasta que me {hayan devuelto} el dinero.|hayan devuelto;han devuelto;habrán devuelto|Ik ga niet weg voordat ze me het geld hebben teruggegeven.
9611|C1|Puede que el paquete {se haya perdido}.|se haya perdido;se ha perdido;se había perdido|Misschien is het pakket kwijtgeraakt.
9612|C1|Niego que mis empleados {hayan cometido} un error.|hayan cometido;han cometido;cometieron|Ik ontken dat mijn medewerkers een fout hebben gemaakt.
# thirdcond
9613|B2|Si yo {hubiera sabido} la verdad, no habría venido.|v:saber;yo|Als ik de waarheid had geweten, was ik niet gekomen.
9614|B2|Si me lo hubieras dicho antes, te {habría ayudado}.|habría ayudado;habré ayudado;haya ayudado|Als je het me eerder had verteld, had ik je geholpen.
9615|B2|Si no {hubiera llovido}, habríamos ido a la playa.|hubiera llovido;habría llovido;había llovido|Als het niet had geregend, waren we naar het strand gegaan.
9616|B2|¿Qué {habrías hecho} tú en mi lugar?|habrías hecho;hayas hecho;habías hecho|Wat zou jij in mijn plaats hebben gedaan?
9617|B2|Si nosotros {hubiéramos salido} antes, no habríamos perdido el avión.|v:salir;nosotros|Als we eerder waren vertrokken, hadden we het vliegtuig niet gemist.
9618|B2|Con más tiempo, el equipo {habría ganado}.|habría ganado;haya ganado;ha ganado|Met meer tijd had het team gewonnen.
9619|B2|Ojalá {hubiera estudiado} más cuando era joven.|hubiera estudiado;habría estudiado;haya estudiado|Had ik maar meer gestudeerd toen ik jong was.
9620|B2|Si ellos {hubieran leído} el contrato, no lo habrían firmado.|v:leer;ellos|Als ze het contract hadden gelezen, hadden ze het niet getekend.
9621|C1|Si hubieras aceptado aquel trabajo, ahora {vivirías} en Londres.|vivirías;vivieras;vivirás|Als je die baan had aangenomen, zou je nu in Londen wonen.
9622|C1|{De haberlo sabido}, no te habría molestado.|De haberlo sabido;De lo haber sabido;Haberlo sabiendo|Als ik het had geweten, had ik je niet lastiggevallen.
9623|C1|Si no {tuviera} hijos, habría aceptado el puesto en Tokio.|tuviera;tendría;tenga|Als ik geen kinderen had, had ik de baan in Tokio aangenomen.
9624|C1|Actúa como si no {hubiera pasado} nada ayer.|hubiera pasado;ha pasado;habría pasado|Hij doet alsof er gisteren niets is gebeurd.
# condconn
9625|B2|Te dejo el coche {con tal de que} lo devuelvas mañana.|con tal de que;a no ser que;por mucho que|Je mag mijn auto lenen als je hem morgen maar terugbrengt.
9626|B2|Iremos a la playa {a menos que} llueva.|a menos que;puesto que;por si|We gaan naar het strand, tenzij het regent.
9627|B2|{Aunque} no tengo hambre, voy a comer algo.|Aunque;A menos que;A pesar de|Hoewel ik geen honger heb, ga ik iets eten.
9628|B2|Llévate un abrigo {por si} hace frío.|por si;en caso;a menos que|Neem een jas mee voor het geval het koud is.
9629|B2|{En caso de que} haya un incendio, no use el ascensor.|En caso de que;Por si;A pesar de|Gebruik de lift niet als er brand is.
9630|B2|Puedes salir {siempre y cuando} vuelvas antes de las doce.|siempre y cuando;a no ser que;por mucho que|Je mag uitgaan, zolang je maar voor twaalf uur terug bent.
9631|B2|{Por mucho que} estudie, no consigue aprobar.|Por mucho que;Para que;Con tal de que|Hoe hard hij ook studeert, het lukt hem niet om te slagen.
9632|B2|Aunque mañana {llueva}, saldremos a correr.|llueva;llover;lloviendo|Ook al regent het morgen, we gaan hardlopen.
9633|C1|No firmaré {a no ser que} cambien esta cláusula.|a no ser que;con tal de que;puesto que|Ik teken niet, tenzij ze deze bepaling veranderen.
9634|C1|{A pesar de que} estaba enferma, fue a trabajar.|A pesar de que;A pesar de;Con tal de que|Hoewel ze ziek was, ging ze werken.
9635|C1|{Por muy} caro que sea, lo voy a comprar.|Por muy;Por mucho;Por más de|Hoe duur het ook is, ik ga het kopen.
9636|C1|{Digan} lo que digan, no voy a cambiar de opinión.|Digan;Dicen;Dirán|Wat ze ook zeggen, ik verander niet van mening.
# relsubj
9637|B2|Busco a alguien que {sepa} hablar chino.|sepa;sabrá;supo|Ik zoek iemand die Chinees kan spreken.
9638|B2|Conozco a una chica que {habla} cinco idiomas.|habla;hable;hablara|Ik ken een meisje dat vijf talen spreekt.
9639|B2|No hay nadie que me {entienda}.|entienda;entiende;entenderá|Er is niemand die me begrijpt.
9640|B2|¿Hay algún autobús que {vaya} al aeropuerto?|vaya;fuera;iría|Is er een bus die naar het vliegveld gaat?
9641|B2|Necesitamos un piso que {tenga} tres habitaciones, pero aún no lo hemos encontrado.|tenga;tendrá;tuvo|We hebben een appartement met drie kamers nodig, maar we hebben het nog niet gevonden.
9642|B2|Vivo en un piso que {tiene} mucha luz.|tiene;tenga;tuviera|Ik woon in een appartement met veel licht.
9643|B2|No conozco a nadie que {quiera} trabajar los domingos.|quiera;quiere;querrá|Ik ken niemand die op zondag wil werken.
9644|B2|Haz lo que {quieras}. A mí me da igual.|quieras;querrás;quisiste|Doe wat je wilt. Het maakt mij niet uit.
9645|C1|Ayer hablé con el vecino que {vive} en el tercero.|vive;viva;viviera|Ik heb gisteren gesproken met de buurman die op de derde verdieping woont.
9646|C1|El primero que {llegue} mañana, que abra la oficina.|llegue;llegó;llegaba|Wie er morgen als eerste is, moet het kantoor openen.
9647|C1|No había nada que me {gustara} en esa tienda.|gustara;gustaba;gustaría|Er was niets wat ik mooi vond in die winkel.
9648|C1|Dondequiera que {vayas}, te encontraré.|vayas;vas;irás|Waar je ook heen gaat, ik zal je vinden.
# passive
9649|B2|Este puente fue {construido} en 1920.|construido;construida;construir|Deze brug is in 1920 gebouwd.
9650|B2|La novela fue escrita {por} una autora chilena.|por;de;para|De roman is door een Chileense schrijfster geschreven.
9651|B2|Las cartas {fueron enviadas} ayer por la mañana.|fueron enviadas;fueron enviados;fue enviadas|De brieven zijn gisterochtend verstuurd.
9652|B2|El museo {fue inaugurado} por el rey en 1985.|fue inaugurado;estuvo inaugurado;fue inaugurando|Het museum werd in 1985 door de koning geopend.
9653|B2|La mesa ya {está puesta}. Podemos cenar.|está puesta;es puesta;está ponida|De tafel is al gedekt. We kunnen eten.
9654|B2|El ladrón {fue detenido} por la policía anoche.|fue detenido;fue detenida;fue deteniendo|De dief is gisteravond door de politie aangehouden.
9655|B2|Los resultados {serán publicados} el próximo lunes.|serán publicados;serán publicado;estarán publicando|De resultaten worden aanstaande maandag gepubliceerd.
9656|B2|La exposición ha {sido} visitada por miles de personas.|sido;estado;siendo|De tentoonstelling is door duizenden mensen bezocht.
9657|C1|El problema ya {está resuelto}. Lo arreglaron ayer.|está resuelto;es resuelto;está resolvido|Het probleem is al opgelost. Ze hebben het gisteren verholpen.
9658|C1|Las obras tienen que {ser} terminadas antes del verano por la misma empresa.|ser;estar siendo;haber|De werkzaamheden moeten voor de zomer door hetzelfde bedrijf worden afgerond.
9659|C1|La propuesta {fue rechazada} por la mayoría de los socios.|fue rechazada;estuvo rechazada;fue rechazado|Het voorstel werd door de meerderheid van de leden afgewezen.
9660|C1|En la reunión de ayer {se aprobaron} las nuevas normas.|se aprobaron;se aprobó;aprobaron ser|In de vergadering van gisteren werden de nieuwe regels goedgekeurd.
# sevalues
9661|B2|Se me {olvidó} la cartera en casa.|olvidó;olvidé;olvidaron|Ik ben mijn portemonnee thuis vergeten.
9662|B2|A Marta se le {cayeron} los platos.|cayeron;cayó;cayeran|Marta liet de borden per ongeluk vallen.
9663|B2|Se {nos} ha acabado la leche.|nos;nosotros;los|Onze melk is op.
9664|B2|A mi padre {se le} rompieron las gafas.|se le;se lo;le se|De bril van mijn vader ging stuk.
9665|B2|Mis hermanos no se hablan {el uno al otro}.|el uno al otro;el uno el otro;uno a otra|Mijn broers praten niet met elkaar.
9666|B2|De repente {se} me ocurrió una idea.|se;le;él|Opeens kreeg ik een idee.
9667|B2|¿{Se te} han perdido las llaves otra vez?|Se te;Te se;Se tú|Ben je je sleutels weer kwijt?
9668|B2|Con el calor se me {quitan} las ganas de correr.|quitan;quita;quito|Door de warmte heb ik geen zin meer om te hardlopen.
9669|C1|El niño {se comió} toda la pizza él solo.|se comió;le comió;comió se|Het kind at de hele pizza alleen op.
9670|C1|A los turistas {se les} averió el coche en la montaña.|se les;se le;les se|De toeristen kregen in de bergen pech met de auto.
9671|C1|A mi abuela ya {se le} olvidan los nombres.|se le;se la;le se|Mijn oma vergeet namen tegenwoordig.
9672|C1|Nos {dimos} cuenta del error demasiado tarde.|dimos;hicimos;tuvimos|We beseften de fout te laat.
# cuyo
9673|B2|Es un escritor {cuyos} libros se leen en todo el mundo.|cuyos;cuyo;que sus|Hij is een schrijver wiens boeken overal ter wereld worden gelezen.
9674|B2|La mujer {cuya} hija ganó el premio es mi vecina.|cuya;cuyo;que la|De vrouw van wie de dochter de prijs won, is mijn buurvrouw.
9675|B2|No me contestó, {lo cual} me preocupó mucho.|lo cual;el cual;cuyo|Hij antwoordde me niet, wat me veel zorgen baarde.
9676|B2|Es una empresa {cuyo} director solo tiene treinta años.|cuyo;cuya;que el|Het is een bedrijf waarvan de directeur pas dertig is.
9677|B2|{Lo que} más me gusta de esta ciudad es el clima.|Lo que;El que;Que|Wat ik het leukst vind aan deze stad, is het klimaat.
9678|B2|Hay varias razones por {las cuales} no acepto la oferta.|las cuales;los cuales;cuyas|Er zijn verschillende redenen waarom ik het aanbod niet aanneem.
9679|B2|Visitamos un pueblo {cuyas} calles son muy estrechas.|cuyas;cuyos;que sus|We bezochten een dorp met heel smalle straten.
9680|B2|El juez, ante {el cual} declaró el testigo, no hizo ninguna pregunta.|el cual;lo cual;cuyo|De rechter voor wie de getuige een verklaring aflegde, stelde geen enkele vraag.
9681|C1|Trabajo con dos chicas, una de {las cuales} es de Cuba.|las cuales;los cuales;cuyas|Ik werk met twee meisjes, van wie er een uit Cuba komt.
9682|C1|En {cuanto a} tu pregunta, te responderé mañana.|cuanto a;cuando a;cuyo a|Wat je vraag betreft: ik geef je morgen antwoord.
9683|C1|{Quienes} lleguen tarde no podrán entrar.|Quienes;Quien;Cuyos|Wie te laat komt, mag niet naar binnen.
9684|C1|El edificio, {cuya} fachada es del siglo XVII, será restaurado.|cuya;cuyo;la cual|Het gebouw, waarvan de gevel uit de zeventiende eeuw is, wordt gerestaureerd.
# aspect
9685|B2|Mi hermano {lleva} tres años viviendo en Berlín.|lleva;está;hace|Mijn broer woont al drie jaar in Berlijn.
9686|B2|No contesta. {Debe de} estar durmiendo.|Debe de;Debe a;Tiene de|Hij neemt niet op. Hij slaapt vast.
9687|B2|Llevo dos semanas {sin} fumar.|sin;no;de no|Ik rook al twee weken niet.
9688|B2|A Luis le dio {por} coleccionar sellos.|por;de;en|Luis kreeg het in zijn hoofd om postzegels te gaan verzamelen.
9689|B2|Después de años de trabajo, mi tío {llegó a} ser director.|llegó a;llegó de;llegó|Na jaren werken bracht mijn oom het tot directeur.
9690|B2|Ya {tengo} escritas veinte páginas de la novela.|tengo;soy;estoy|Ik heb al twintig pagina's van de roman geschreven.
9691|B2|De joven {solía} levantarme a las seis.|solía;solí;suelo|Toen ik jong was, stond ik meestal om zes uur op.
9692|B2|Todos se echaron {a} reír.|a;de;por|Iedereen barstte in lachen uit.
9693|C1|Con los años {se volvió} muy desconfiado.|se volvió;se hizo de;se puso a|Met de jaren werd hij heel wantrouwig.
9694|C1|Poco a poco {fui} aprendiendo a cocinar.|fui;fui a;hice|Langzamerhand leerde ik koken.
9695|C1|No {dejes de} llamarme cuando llegues.|dejes de;dejes a;dejes|Vergeet me niet te bellen als je aankomt.
9696|C1|{Quedan por} resolver dos problemas importantes.|Quedan por;Quedan a;Queda por de|Er moeten nog twee belangrijke problemen worden opgelost.
# neuterlo
9697|B2|{Lo} importante es que estás bien.|Lo;El;La|Het belangrijkste is dat je in orde bent.
9698|B2|No sabes {lo} difícil que es este trabajo.|lo;el;la|Je weet niet hoe moeilijk dit werk is.
9699|B2|{Lo} mejor de la fiesta fue la música.|Lo;El;La|Het beste van het feest was de muziek.
9700|B2|¿Te has enterado de {lo de} Pedro? Se ha casado.|lo de;el de;lo que|Heb je het gehoord van Pedro? Hij is getrouwd.
9701|B2|Me sorprendió {lo bien} que hablan español tus hijos.|lo bien;lo bueno;el bien|Het verbaasde me hoe goed je kinderen Spaans spreken.
9702|B2|{Lo que} necesito es un café.|Lo que;El que;La que|Wat ik nodig heb, is koffie.
9703|B2|Llegaremos {lo} antes posible.|lo;el;más|We komen zo snel mogelijk.
9704|B2|¿Estás enfermo? Pues no {lo} pareces.|lo;le;eso|Ben je ziek? Nou, zo zie je er niet uit.
9705|C1|{Lo bueno} de vivir aquí es el silencio.|Lo bueno;El bueno;Lo bien|Het fijne van hier wonen is de stilte.
9706|C1|{El} mejor de la clase ganó una beca.|El;Lo;Los|De beste van de klas won een beurs.
9707|C1|No te imaginas {lo cansados} que estábamos.|lo cansados;lo cansado;los cansados|Je kunt je niet voorstellen hoe moe we waren.
9708|C1|Lo {ocurrido} anoche no se puede repetir.|ocurrido;ocurrió;ocurrir|Wat er gisteravond gebeurd is, mag niet nog een keer gebeuren.
# wordform
9709|B2|Tomar esa {decisión} no fue fácil.|w:decidir|Die beslissing nemen was niet makkelijk.
9710|B2|Agradezco mucho su {amabilidad}.|w:amable|Ik waardeer uw vriendelijkheid zeer.
9711|B2|Es {imposible} terminar esto hoy.|w:posible|Het is onmogelijk om dit vandaag af te krijgen.
9712|B2|El {conocimiento} de idiomas es muy útil.|w:conocer|Kennis van talen is heel nuttig.
9713|B2|La {belleza} de este paisaje me impresionó.|w:bello|De schoonheid van dit landschap maakte indruk op me.
9714|B2|Mi hijo es muy {responsable} con sus deberes.|responsable;responsabilidad;responder|Mijn zoon is heel verantwoordelijk met zijn huiswerk.
9715|B2|La {llegada} del tren está prevista para las nueve.|w:llegar|De aankomst van de trein is gepland om negen uur.
9716|B2|Hay que {simplificar} el proceso. Es demasiado complicado.|w:simple|We moeten het proces vereenvoudigen. Het is te ingewikkeld.
9717|C1|La {pobreza} ha aumentado en los últimos años.|w:pobre|De armoede is de laatste jaren toegenomen.
9718|C1|El fuerte {crecimiento} de la ciudad preocupa a los vecinos.|w:crecer|De sterke groei van de stad baart de bewoners zorgen.
9719|C1|Su comportamiento fue totalmente {inaceptable}.|w:aceptar|Zijn gedrag was totaal onacceptabel.
9720|C1|La falta de lluvia provocó una larga {sequía}.|w:seco|Het gebrek aan regen veroorzaakte een lange droogte.
# mood
9721|C1|El hecho de que no {conteste} me preocupa.|conteste;contestará;contestar|Het feit dat hij niet antwoordt, baart me zorgen.
9722|C1|No es que no {quiera} ir, es que no puedo.|quiera;quiero;querré|Het is niet dat ik niet wil gaan, ik kan niet.
9723|C1|Quizás {sea} mejor esperar, aunque no lo tengo claro.|sea;ser;siendo|Misschien is het beter om te wachten, al weet ik het niet zeker.
9724|C1|Que yo {sepa}, la reunión no se ha cancelado.|sepa;sé;sabría|Voor zover ik weet, is de vergadering niet afgelast.
9725|C1|Dijo que me avisaría en cuanto {supiera} algo.|supiera;sabía;sabría|Hij zei dat hij het me zou laten weten zodra hij iets wist.
9726|C1|Nada indica que los datos {hayan sido} manipulados.|hayan sido;habrán sido;serían|Niets wijst erop dat de gegevens zijn gemanipuleerd.
9727|C1|Sentí que alguien me {observaba} desde la ventana.|observaba;observe;observará|Ik voelde dat iemand me vanuit het raam in de gaten hield.
9728|C1|Me fui a casa sin que nadie se {diera} cuenta.|diera;dio;daría|Ik ging naar huis zonder dat iemand het merkte.
9729|C1|De ahí que muchos expertos {rechacen} la medida.|rechacen;rechazan;rechazarán|Vandaar dat veel deskundigen de maatregel afwijzen.
9730|C1|{Fuera} como fuera, tenían que encontrar una solución.|Fuera;Sería;Era|Hoe dan ook, ze moesten een oplossing vinden.
9731|C1|Más vale que {lleguemos} pronto, si queremos sentarnos.|lleguemos;llegamos;llegaremos|We kunnen maar beter vroeg komen als we willen zitten.
9732|C1|¡Quién {pudiera} volver a tener veinte años!|pudiera;puede;podría|Kon ik maar weer twintig zijn!
# nonfinite
9733|C1|{Al salir} de casa, me di cuenta de que llovía.|Al salir;Al saliendo;En salir|Toen ik van huis ging, merkte ik dat het regende.
9734|C1|{Terminada} la reunión, todos fueron a comer.|Terminada;Terminado;Terminando de|Na afloop van de vergadering ging iedereen eten.
9735|C1|{De} seguir así, la empresa tendrá que cerrar.|De;Al que;En|Als het zo doorgaat, zal het bedrijf moeten sluiten.
9736|C1|{Siendo} tan tarde, decidimos quedarnos en un hotel.|Siendo;Estando;Ser|Omdat het zo laat was, besloten we in een hotel te blijven.
9737|C1|Una vez {firmados} los contratos, empezaron las obras.|firmados;firmado;firmando|Toen de contracten eenmaal getekend waren, begonnen de werkzaamheden.
9738|C1|Encontré una caja {que contenía} cartas antiguas.|que contenía;conteniendo;contenida|Ik vond een doos met oude brieven erin.
9739|C1|Se marchó sin {haberse despedido} de nadie.|haberse despedido;habiéndose despedido;se haber despedido|Hij vertrok zonder van iemand afscheid te hebben genomen.
9740|C1|{Habiendo vivido} diez años en París, habla francés perfectamente.|Habiendo vivido;Haber vivido;Habiendo viviendo|Omdat hij tien jaar in Parijs heeft gewoond, spreekt hij perfect Frans.
9741|C1|{Con} gritar no vas a solucionar nada.|Con;Sin que;Por que|Met schreeuwen los je niets op.
9742|C1|{Hechas} las maletas, llamamos a un taxi.|Hechas;Hecho;Haciendo de|Toen de koffers gepakt waren, belden we een taxi.
9743|C1|Lo despidieron por {haber mentido} en su currículum.|haber mentido;habiendo mentido;mintiendo|Hij werd ontslagen omdat hij in zijn cv had gelogen.
9744|C1|{Aun sabiendo} que era peligroso, siguió adelante.|Aun sabiendo;Aun saber;Aunque sabiendo de|Hoewel hij wist dat het gevaarlijk was, ging hij door.
# focus
9745|C1|Fue mi hermana {quien} encontró las llaves.|quien;cual;cuya|Het was mijn zus die de sleutels vond.
9746|C1|Es en Sevilla {donde} quiero vivir.|donde;cual;cuando|In Sevilla wil ik wonen.
9747|C1|Fue entonces {cuando} entendí el problema.|cuando;donde;como|Pas toen begreep ik het probleem.
9748|C1|Lo que me preocupa {es} la falta de tiempo.|es;son;está|Wat me zorgen baart, is het gebrek aan tijd.
9749|C1|Eso {sí que} es una buena noticia.|sí que;que sí;si que|Dat is nog eens goed nieuws.
9750|C1|{A} Marta la vi ayer en el mercado.|A;–;De|Marta heb ik gisteren op de markt gezien.
9751|C1|Así es {como} se prepara una buena paella.|como;cual;donde|Zo maak je een goede paella klaar.
9752|C1|De dinero {ni hablar}. No pienso prestarte nada.|ni hablar;sin hablar;no hablar|Over geld wil ik het niet hebben. Ik ben niet van plan je iets te lenen.
9753|C1|Apenas {había entrado} cuando sonó el teléfono.|había entrado;haya entrado;habrá entrado|Hij was nog maar net binnen toen de telefoon ging.
9754|C1|{Ni siquiera} mis padres lo sabían.|Ni siquiera;Ni aunque;No siquiera|Zelfs mijn ouders wisten het niet.
9755|C1|¡{Qué} de gente hay hoy en la playa!|Qué;Cuánta;Cómo|Wat zijn er vandaag veel mensen op het strand!
9756|C1|No es a ti {a quien} buscan, sino a tu hermano.|a quien;quien;a que|Ze zoeken niet jou, maar je broer.
# connadv
9757|C1|{Dado que} no hay presupuesto, el proyecto se aplaza.|Dado que;A pesar de;Por más que|Omdat er geen budget is, wordt het project uitgesteld.
9758|C1|La medida es cara; {no obstante}, parece necesaria.|no obstante;por ende;es decir|De maatregel is duur; niettemin lijkt hij noodzakelijk.
9759|C1|{Con respecto a} su solicitud, le informamos de que ha sido aceptada.|Con respecto a;Con motivo que;A respecto|Met betrekking tot uw aanvraag laten we u weten dat die is goedgekeurd.
9760|C1|Aprobaron la ley {pese a} las protestas.|pese a;pese;a pesar|Ze namen de wet aan ondanks de protesten.
9761|C1|El vuelo fue cancelado {debido a} la niebla.|debido a;a pesar de;en vez de|De vlucht werd geannuleerd vanwege de mist.
9762|C1|Los precios suben, {mientras que} los sueldos siguen igual.|mientras que;para que;sin que|De prijzen stijgen, terwijl de lonen gelijk blijven.
9763|C1|Todos votaron a favor, {salvo} el presidente.|salvo;aparte;sino|Iedereen stemde voor, behalve de voorzitter.
9764|C1|El plan tiene ventajas; {ahora bien}, también tiene riesgos.|ahora bien;por consiguiente;o sea|Het plan heeft voordelen; maar het heeft ook risico's.
9765|C1|No solo perdió el trabajo, {sino que} además tuvo que vender la casa.|sino que;sino;pero que|Hij verloor niet alleen zijn baan, maar moest ook nog zijn huis verkopen.
9766|C1|La empresa perdió dinero y, {por consiguiente}, despidió a cien empleados.|por consiguiente;no obstante;en cambio|Het bedrijf leed verlies en ontsloeg daarom honderd medewerkers.
9767|C1|{En definitiva}, los tres estudios llegan a la misma conclusión.|En definitiva;En absoluto;En vano|Kortom, de drie onderzoeken komen tot dezelfde conclusie.
9768|C1|No está enfadado; {al contrario}, está encantado.|al contrario;por lo tanto;así pues|Hij is niet boos; integendeel, hij is dolblij.
# collocation
9769|C1|Quiero {hacer} una pregunta.|hacer;dar;poner|Ik wil een vraag stellen.
9770|C1|El ministro va a {dar} un discurso esta noche.|dar;tener;poner|De minister houdt vanavond een toespraak.
9771|C1|Tienes que {tomar} una decisión hoy.|tomar;hacer;poner|Je moet vandaag een beslissing nemen.
9772|C1|Te {echo} mucho de menos.|echo;hago;doy|Ik mis je erg.
9773|C1|Los precios varían en función {de} la temporada.|de;a;con|De prijzen verschillen per seizoen.
9774|C1|Hay que {tener} en cuenta el precio.|tener;dar;hacer|Je moet rekening houden met de prijs.
9775|C1|El acuerdo entrará {en} vigor en enero.|en;a;con|De overeenkomst wordt in januari van kracht.
9776|C1|Mi vecino siempre {mete} la pata cuando habla con desconocidos.|mete;pone;da|Mijn buurman begaat altijd een blunder als hij met onbekenden praat.
9777|C1|Esta película no {vale} la pena.|vale;cuesta;tiene|Deze film is niet de moeite waard.
9778|C1|El director {puso} en marcha un nuevo proyecto.|puso;dio;hizo|De directeur zette een nieuw project op.
9779|C1|La noticia {corrió} como la pólvora.|corrió;anduvo;pasó|Het nieuws ging als een lopend vuurtje rond.
9780|C1|Es un error que no se puede {pasar} por alto.|pasar;ir;dar|Het is een fout die je niet over het hoofd mag zien.`;
// nr | level | sentence with {word} | Dutch | meaning in Dutch (for the owner) | * = another word starts with the same letter, so the meaning stays
const WORDS = `9801|A1|Estoy muy cansado. Me voy a la {cama}.|Ik ben erg moe. Ik ga naar bed.|bed|
9802|A1|Vivimos en una {casa} con jardín.|We wonen in een huis met een tuin.|huis|
9803|A1|La cena está lista. Los platos ya están en la {mesa}.|Het eten is klaar. De borden staan al op tafel.|tafel|
9804|A1|Alguien llama. ¿Puedes abrir la {puerta}?|Er belt iemand aan. Kun je de deur opendoen?|deur|
9805|A1|Hace frío aquí. Cierra la {ventana}, por favor.|Het is hier koud. Doe het raam dicht, alsjeblieft.|raam|
9806|A1|No puedo comprarlo. No tengo {dinero}.|Ik kan het niet kopen. Ik heb geen geld.|geld|
9807|A1|Estoy enfermo. Esta tarde voy al {médico}.|Ik ben ziek. Ik ga vanmiddag naar de dokter.|dokter|
9808|A1|No puedo llamarte. No tengo tu número de {teléfono}.|Ik kan je niet bellen. Ik heb je telefoonnummer niet.|telefoon|
9809|A1|Ponte las gafas oscuras. Hoy hace mucho {sol}.|Zet je zonnebril op. De zon schijnt vandaag fel.|zon|
9810|A1|Toma el paraguas. Ha empezado la {lluvia}.|Neem de paraplu mee. Het is gaan regenen.|regen|
9811|A1|Mi padre está en la {cocina} y prepara la cena.|Mijn vader is in de keuken en maakt het eten klaar.|keuken|
9812|A1|Mis hijos aprenden a leer en la {escuela}.|Mijn kinderen leren lezen op school.|school|
9813|A1|Estoy leyendo un {libro} de trescientas páginas.|Ik lees een boek van driehonderd bladzijden.|boek|
9814|A1|Nuestra {profesora} de español nos da deberes todos los días.|Onze docente Spaans geeft ons elke dag huiswerk.|docente|
9815|A1|Tengo sed. ¿Me das un vaso de {agua}?|Ik heb dorst. Geef je me een glas water?|water|
9816|A1|El bebé bebe {leche} antes de dormir.|De baby drinkt melk voor het slapen.|melk|
9817|A1|Todas las mañanas compro {pan} en la panadería.|Elke ochtend koop ik brood bij de bakker.|brood|*
9818|A1|El {tren} para Sevilla sale del andén dos.|De trein naar Sevilla vertrekt van perron twee.|trein|
9819|A1|No me gusta el autobús. Voy al trabajo en {coche}.|Ik hou niet van de bus. Ik ga met de auto naar mijn werk.|auto|
9820|A1|Hoy es mi {cumpleaños}. Cumplo treinta años.|Vandaag ben ik jarig. Ik word dertig.|verjaardag|
9821|A1|Mi {madre} tiene sesenta años y mi padre tiene sesenta y dos.|Mijn moeder is zestig en mijn vader is tweeënzestig.|moeder|*
9822|A1|Tenemos un hijo de seis años y una {hija} de cuatro.|We hebben een zoon van zes en een dochter van vier.|dochter|
9823|A1|Una {semana} tiene siete días.|Een week heeft zeven dagen.|week|
9824|A1|Diciembre es el último {mes} del año.|December is de laatste maand van het jaar.|maand|
9825|A1|El {desayuno} del hotel es de siete a diez de la mañana.|Het ontbijt in het hotel is van zeven tot tien uur 's morgens.|ontbijt|
9826|A1|Hace mucho frío. Ponte el {abrigo}.|Het is erg koud. Trek je jas aan.|jas|*
9827|A1|Estos {zapatos} son pequeños y me duelen los pies.|Deze schoenen zijn te klein en mijn voeten doen pijn.|schoenen|
9828|A1|Nuestro {perro} ladra cuando ve un gato.|Onze hond blaft als hij een kat ziet.|hond|
9829|A1|En verano nadamos en el {mar}.|In de zomer zwemmen we in zee.|zee|
9830|A1|No puedo abrir la puerta. He perdido la {llave}.|Ik kan de deur niet openen. Ik ben de sleutel kwijt.|sleutel|
9831|A1|El rojo es mi {color} favorito.|Rood is mijn lievelingskleur.|kleur|
9832|A1|Los domingos me gusta {dormir} hasta las diez.|Op zondag slaap ik graag tot tien uur.|slapen|*
9833|A1|Tengo hambre. ¿Quieres {comer} algo conmigo?|Ik heb honger. Wil je iets met me eten?|eten|*
9834|A1|Tengo mucha sed. ¿Hay algo para {beber}?|Ik heb erge dorst. Is er iets te drinken?|drinken|
9835|A1|Mi {hermano} y yo tenemos los mismos padres.|Mijn broer en ik hebben dezelfde ouders.|broer|*
9836|A1|Me gusta el té, pero por la mañana bebo {café} con leche.|Ik hou van thee, maar 's morgens drink ik koffie met melk.|koffie|
9837|A1|En el desayuno como pan con {queso}.|Bij het ontbijt eet ik brood met kaas.|kaas|
9838|A1|En la frutería compro plátanos y {manzanas} verdes.|Bij de groenteboer koop ik bananen en groene appels.|appels|*
9839|A1|El {gato} duerme en el sofá y no le gustan los perros.|De kat slaapt op de bank en houdt niet van honden.|kat|
9840|A1|No hay taxis, así que vamos en {autobús}.|Er zijn geen taxi's, dus gaan we met de bus.|bus|*
9841|A1|Mi {amigo} Pablo y yo jugamos juntos al tenis.|Mijn vriend Pablo en ik tennissen samen.|vriend|
9842|A1|En la {calle} de mi hotel hay muchas tiendas.|In de straat van mijn hotel zijn veel winkels.|straat|
9843|A1|Hoy hace mucho {frío}. Hay nieve en la calle.|Het is vandaag erg koud. Er ligt sneeuw op straat.|kou|
9844|A1|De postre quiero un {helado} de chocolate.|Als toetje wil ik chocolade-ijs.|ijs|
9845|A1|Los niños nadan en la {piscina} del hotel.|De kinderen zwemmen in het zwembad van het hotel.|zwembad|*
9846|A1|El {camarero} nos trae la carta y la cuenta.|De ober brengt ons de kaart en de rekening.|ober|
9847|A1|Mi {familia} es grande: tengo cinco hermanos.|Mijn familie is groot: ik heb vijf broers en zussen.|familie|
9848|A1|Después del trabajo vuelvo a casa y preparo la {cena}.|Na mijn werk ga ik naar huis en maak ik het avondeten klaar.|avondeten|*
9849|A1|Por la {noche} se ven las estrellas.|'s Nachts zie je de sterren.|nacht|
9850|A1|Pago con {tarjeta}, porque no llevo monedas.|Ik betaal met de kaart, want ik heb geen munten bij me.|pinpas|
9851|A1|La {tienda} de ropa cierra a las ocho.|De kledingwinkel gaat om acht uur dicht.|winkel|
9852|A1|Me gusta este sofá porque es muy {cómodo}.|Ik vind deze bank fijn omdat hij heel lekker zit.|comfortabel|*
9853|A1|El {avión} a Lima sale del aeropuerto a las seis.|Het vliegtuig naar Lima vertrekt om zes uur van het vliegveld.|vliegtuig|
9854|A1|Quiero {viajar} por todo el mundo.|Ik wil over de hele wereld reizen.|reizen|
9855|A1|Necesito gafas para {leer} el periódico.|Ik heb een bril nodig om de krant te lezen.|lezen|
9856|A1|En la {playa} hay mucha arena.|Op het strand is veel zand.|strand|
9857|A1|La {camisa} blanca va bien con la corbata azul.|Het witte overhemd past goed bij de blauwe stropdas.|overhemd|
9858|A1|Me duele la {cabeza}. ¿Tienes una aspirina?|Ik heb hoofdpijn. Heb je een aspirientje?|hoofd|*
9859|A1|Este restaurante es muy {caro}: una sopa cuesta treinta euros.|Dit restaurant is erg duur: een soep kost dertig euro.|duur|
9860|A1|En esta tienda todo es {barato}: una camiseta cuesta cinco euros.|In deze winkel is alles goedkoop: een T-shirt kost vijf euro.|goedkoop|
9861|A2|Llego tarde. El autobús tiene media hora de {retraso}.|Ik kom te laat. De bus heeft een half uur vertraging.|vertraging|
9862|A2|En el {aeropuerto} hay que enseñar el pasaporte.|Op het vliegveld moet je je paspoort laten zien.|vliegveld|
9863|A2|He preparado la {maleta} para el viaje.|Ik heb mijn koffer gepakt voor de reis.|koffer|*
9864|A2|No conozco la ciudad. Necesito un {mapa}.|Ik ken de stad niet. Ik heb een kaart nodig.|kaart (van een stad)|
9865|A2|El piso cuesta ochocientos euros de {alquiler} al mes.|De huur van het appartement is achthonderd euro per maand.|huur|
9866|A2|Mi {vecino} vive en el piso de al lado.|Mijn buurman woont in het appartement hiernaast.|buurman|
9867|A2|El {jefe} de la empresa decide las vacaciones.|De baas van het bedrijf beslist over de vakantie.|baas|
9868|A2|Tengo una {entrevista} de trabajo el lunes. Estoy nerviosa.|Ik heb maandag een sollicitatiegesprek. Ik ben zenuwachtig.|gesprek (sollicitatie)|
9869|A2|Se me ha roto un {diente} al morder una nuez.|Er is een tand afgebroken toen ik op een noot beet.|tand|
9870|A2|Tengo {fiebre}: treinta y nueve grados.|Ik heb koorts: negenendertig graden.|koorts|
9871|A2|Compré las medicinas en la {farmacia}.|Ik heb de medicijnen bij de apotheek gekocht.|apotheek|
9872|A2|En {invierno} nieva y los días son cortos.|In de winter sneeuwt het en zijn de dagen kort.|winter|
9873|A2|¿Nos trae la {cuenta}, por favor? Queremos pagar.|Mogen we de rekening? We willen betalen.|rekening|
9874|A2|Para hacer una tortilla necesitas tres {huevos}.|Voor een omelet heb je drie eieren nodig.|eieren|
9875|A2|La sopa está sosa. Necesita {sal}.|De soep is flauw. Er moet zout bij.|zout|
9876|A2|Me gusta el té sin {azúcar}. No me gustan las cosas dulces.|Ik drink thee graag zonder suiker. Ik hou niet van zoete dingen.|suiker|
9877|A2|Los niños están de {vacaciones} y no tienen clase hasta septiembre.|De kinderen hebben vakantie en hebben tot september geen les.|vakantie|
9878|A2|No oigo bien la radio. ¿Puedes subir el {volumen}?|Ik hoor de radio niet goed. Kun je het geluid harder zetten?|volume|
9879|A2|Mi abuela me hizo un {regalo} por Navidad.|Mijn oma gaf me een cadeau met Kerstmis.|cadeau|*
9880|A2|El {suelo} está mojado. Cuidado, no te caigas.|De vloer is nat. Pas op dat je niet valt.|vloer|
9881|A2|Vivo en el quinto piso y el {ascensor} no funciona.|Ik woon op de vijfde verdieping en de lift doet het niet.|lift|
9882|A2|En el bosque hay {árboles} muy altos.|In het bos staan heel hoge bomen.|bomen|
9883|A2|Tienes las manos sucias. Lávatelas con {jabón}.|Je handen zijn vies. Was ze met zeep.|zeep|
9884|A2|Me gusta {cocinar} para mis amigos. Hoy preparo paella.|Ik kook graag voor mijn vrienden. Vandaag maak ik paella.|koken|
9885|A2|Quiero {alquilar} un coche para el fin de semana.|Ik wil een auto huren voor het weekend.|huren|
9886|A2|Es una sorpresa. ¿Puedes guardar un {secreto}?|Het is een verrassing. Kun je een geheim bewaren?|geheim|
9887|A2|Se fue la {luz} y nos quedamos a oscuras.|Het licht viel uit en we zaten in het donker.|licht|
9888|A2|El {puente} cruza el río.|De brug gaat over de rivier.|brug|
9889|A2|El {río} pasa por el centro de la ciudad, debajo de tres puentes.|De rivier stroomt door het centrum van de stad, onder drie bruggen door.|rivier|
9890|A2|Te he mandado un {mensaje} al móvil. ¿Lo has leído?|Ik heb je een bericht op je mobiel gestuurd. Heb je het gelezen?|bericht|
9891|A2|Tengo que {devolver} el libro a la biblioteca.|Ik moet het boek terugbrengen naar de bibliotheek.|terugbrengen|
9892|A2|Hablas muy bajo. ¿Puedes {repetir} la pregunta?|Je praat heel zacht. Kun je de vraag herhalen?|herhalen|
9893|A2|He perdido las gafas. ¿Me ayudas a {buscar}?|Ik ben mijn bril kwijt. Help je me zoeken?|zoeken|
9894|A2|El semáforo está en {rojo}. Tenemos que parar.|Het stoplicht staat op rood. We moeten stoppen.|rood|
9895|A2|La {cocinera} de este restaurante hace unos postres increíbles.|De kokkin van dit restaurant maakt ongelooflijk lekkere toetjes.|kokkin|
9896|A2|Mi barrio es muy {tranquilo}. No se oye nada.|Mijn buurt is heel rustig. Je hoort niets.|rustig|
9897|A2|No he desayunado. Tengo mucha {hambre}.|Ik heb niet ontbeten. Ik heb veel honger.|honger|
9898|A2|No quiero salir sola de noche. Me da {miedo}.|Ik wil 's nachts niet alleen naar buiten. Ik vind het eng.|angst|
9899|A2|El examen fue muy {fácil}. Terminé en diez minutos.|Het examen was heel makkelijk. Ik was in tien minuten klaar.|makkelijk|
9900|A2|Mi abuelo tiene noventa años. Es muy {viejo}.|Mijn opa is negentig. Hij is heel oud.|oud|
9901|A2|Este vestido me queda {grande}. Necesito una talla menos.|Deze jurk is me te groot. Ik heb een maat kleiner nodig.|groot|
9902|A2|Escribe tu nombre aquí. Toma mi {bolígrafo}.|Schrijf hier je naam op. Hier is mijn pen.|pen|
9903|A2|Ayer me llegó un {paquete} por correo.|Gisteren kreeg ik een pakje met de post.|pakje|
9904|A2|Mira al {cielo}. Hoy no hay ni una nube.|Kijk eens naar de lucht. Er is vandaag geen wolkje.|lucht|
9905|A2|El {partido} terminó dos a uno y ganó mi equipo.|De wedstrijd eindigde in twee-één en mijn team won.|wedstrijd|
9906|A2|El tren no para en este pueblo porque ya no hay {estación}.|De trein stopt niet in dit dorp, want er is geen station meer.|station|
9907|A2|¿Tienes un {pañuelo}? Estoy resfriado.|Heb je een zakdoek? Ik ben verkouden.|zakdoek|
9908|A2|En la {biblioteca} hay que hablar en voz baja y puedes llevarte tres libros.|In de bibliotheek moet je zacht praten en je mag drie boeken meenemen.|bibliotheek|
9909|B1|Se fue la electricidad y encendimos una {vela}.|De stroom viel uit en we staken een kaars aan.|kaars|
9910|B1|Firmé el {contrato} de trabajo ayer.|Ik heb gisteren het arbeidscontract getekend.|contract|
9911|B1|Si el aparato no funciona, le devolvemos el dinero con el {recibo} de compra.|Als het apparaat het niet doet, krijgt u met de aankoopbon uw geld terug.|bon|
9912|B1|Cobro el {sueldo} a final de mes.|Ik krijg mijn salaris aan het eind van de maand.|salaris|
9913|B1|Hubo un {accidente} en la autopista, pero nadie resultó herido.|Er was een ongeluk op de snelweg, maar er raakte niemand gewond.|ongeluk|
9914|B1|Estuvimos dos horas parados en un {atasco} en la autopista.|We stonden twee uur stil in een file op de snelweg.|file|
9915|B1|Me da {vergüenza} hablar delante de mucha gente. Me pongo rojo.|Ik schaam me als ik voor veel mensen moet praten. Ik word rood.|schaamte|
9916|B1|Mi abuelo tiene buena {salud}: nunca va al médico.|Mijn opa heeft een goede gezondheid: hij gaat nooit naar de dokter.|gezondheid|
9917|B1|No me gusta mentir. Prefiero decir la {verdad}.|Ik hou niet van liegen. Ik zeg liever de waarheid.|waarheid|
9918|B1|Hay que {ahorrar} dinero para comprar una casa.|Je moet geld sparen om een huis te kopen.|sparen|
9919|B1|Mi hija quiere {mejorar} su inglés y va a Londres un mes.|Mijn dochter wil haar Engels verbeteren en gaat een maand naar Londen.|verbeteren|
9920|B1|El {ruido} de las obras no me deja dormir.|Door het lawaai van de bouw kan ik niet slapen.|lawaai|
9921|B1|Estoy muy {orgulloso} de mi hija. Ha ganado el primer premio.|Ik ben heel trots op mijn dochter. Ze heeft de eerste prijs gewonnen.|trots|
9922|B1|Es un niño muy {tímido}. Le cuesta hablar con otros niños.|Het is een heel verlegen kind. Hij vindt het moeilijk om met andere kinderen te praten.|verlegen|
9923|B1|No te comas ese plátano verde. Todavía no está {maduro}.|Eet die groene banaan niet op. Hij is nog niet rijp.|rijp|
9924|B1|Tenemos que separar la {basura} para reciclar.|We moeten het afval scheiden voor recycling.|afval|
9925|B1|El {medio ambiente} sufre por la contaminación.|Het milieu lijdt onder de vervuiling.|milieu|
9926|B1|Perdí el pasaporte y tuve que ir a la {embajada} de mi país.|Ik was mijn paspoort kwijt en moest naar de ambassade van mijn land.|ambassade|
9927|B1|Los bomberos apagaron el {incendio} en una hora.|De brandweer bluste de brand in een uur.|brand|
9928|B1|En la {huelga} de ayer nadie fue a trabajar.|Bij de staking van gisteren ging niemand werken.|staking|
9929|B1|Escribió una carta de {queja} porque el hotel estaba sucio.|Hij schreef een klachtenbrief omdat het hotel vies was.|klacht|
9930|B1|No hagas caso de los {rumores}: no son verdad.|Let niet op de geruchten: ze zijn niet waar.|geruchten|
9931|B1|Me dieron un buen {consejo}: descansar más.|Ze gaven me een goed advies: meer rusten.|advies|
9932|B1|Llevamos dos meses de {obras} en casa: hay polvo por todas partes.|We zijn thuis al twee maanden aan het verbouwen: er ligt overal stof.|verbouwing|
9933|B1|Mi compañero siempre llega a tiempo. Es muy {puntual}.|Mijn collega komt altijd op tijd. Hij is heel stipt.|stipt|
9934|B1|La policía detuvo al {ladrón} que robó el bolso.|De politie hield de dief aan die de tas had gestolen.|dief|
9935|B1|Para entrar en la casa, los ladrones rompieron la {cerradura}.|Om het huis binnen te komen, braken de dieven het slot open.|slot|
9936|B2|La {inflación} hace que todo sea cada vez más caro.|Door de inflatie wordt alles steeds duurder.|inflatie|
9937|B2|El gobierno quiere bajar los {impuestos} sobre la renta.|De regering wil de inkomstenbelasting verlagen.|belastingen|
9938|B2|El juez declaró {culpable} al acusado.|De rechter verklaarde de verdachte schuldig.|schuldig|
9939|B2|Con esta {beca} puedo estudiar gratis en el extranjero.|Met deze beurs kan ik gratis in het buitenland studeren.|beurs|
9940|B2|La {brecha} entre ricos y pobres es cada vez mayor.|De kloof tussen arm en rijk wordt steeds groter.|kloof|
9941|B2|Hay que {fomentar} la lectura entre los jóvenes.|We moeten het lezen onder jongeren stimuleren.|stimuleren|
9942|B2|El ministro intentó {eludir} las preguntas incómodas.|De minister probeerde de lastige vragen te ontwijken.|ontwijken|*
9943|B2|El acuerdo fracasó por la {desconfianza} entre los dos socios.|De overeenkomst mislukte door het wantrouwen tussen de twee partners.|wantrouwen|
9944|B2|El nuevo {reglamento} prohíbe usar el móvil en clase.|Het nieuwe reglement verbiedt mobiele telefoons in de les.|reglement|
9945|B2|El científico no pudo demostrar su {hipótesis}.|De wetenschapper kon zijn hypothese niet bewijzen.|hypothese|
9946|B2|Los dos países firmaron una {tregua} y dejaron de luchar.|De twee landen sloten een wapenstilstand en stopten met vechten.|wapenstilstand|
9947|B2|Me quedé dormido porque no sonó el {despertador}.|Ik heb me verslapen omdat de wekker niet ging.|wekker|
9948|B2|Este estudio es muy {fiable}: los datos vienen de tres fuentes distintas.|Dit onderzoek is heel betrouwbaar: de gegevens komen uit drie verschillende bronnen.|betrouwbaar|
9949|A2|El {verano} es la estación más calurosa del año.|De zomer is het warmste seizoen van het jaar.|zomer|
9950|B1|Tuve que hacer {cola} dos horas para comprar las entradas.|Ik moest twee uur in de rij staan om de kaartjes te kopen.|rij|`;
const rows = parseRows('es', ROWS), words = parseWords(WORDS), plain = (w: string) => w.normalize('NFD').replace(/[\u0300\u0301]/g, '').normalize('NFC');
export const ES: FixedLang = {
  lang: 'es', rules: RULES, rows, words, approved: ES_ON ? [...rows, ...words].map(b => b.nr) : [],
  verb: v => buildEs(v.inf, v.tense as EsTense, v.subject),
  names: {pres: ['presente'], pret: ['pretérito indefinido'], imp: ['imperfecto'], perf: ['pretérito perfecto'], plup: ['pluscuamperfecto'], fut: ['futuro simple'], goingto: ['ir a + infinitivo'], prog: ['estar + gerundio'], cond: ['condicional'], cmd: ['imperativo'],
    subj: ['presente de subjuntivo'], impsubj: ['imperfecto de subjuntivo'], perfsubj: ['pretérito perfecto de subjuntivo'], plupsubj: ['pluscuamperfecto de subjuntivo']},
  // a past tense is no good sentence next to now or tomorrow; a present or future one none next to yesterday
  allows: (text, tense) => !(/^(pret|imp|perf|plup)$/.test(tense) ? /(^|[^\p{L}])(ahora|mañana|en este momento|que viene|próxim[oa]|en diez minutos|siempre voy)(?!\p{L})/iu : /(^|[^\p{L}])(ayer|anoche|pasad[oa]|antes|de niño|en 19\d\d|aquella época)(?!\p{L})/iu).test(text),
  same: sameEs, forms: allFormsEs,
  slips: w => { const b = w.replace(/[oae]$/, ''), z = w.replace(/z$/, ''); return [...new Set([w, ...['', 'o', 'a', 'os', 'as', 'e', 'es', 's'].flatMap(x => [w + x, b + x, plain(w) + x, plain(b) + x]), z + 'zes', z + 'zs', ...['ción', 'miento', 'dad', 'idad', 'eza', 'ada', 'ida', 'ado', 'ido', 'oso'].flatMap(x => [w + x, b + x, w.replace(/[aei]r$/, '') + x])])]; },
  small: /^(el|la|los|las|una?) /, common: new Set('el la los las un una de del al en a con por para y o que no se me te le lo mi tu su es son está muy más hay ha he ya'.split(' ')),
};
