// v217: fixed sentences for French (the owner, 28 and 29 December 2026: the daily exercises for French, the same way as English).
// Grammar that belongs to French (the fr learning line), not translated. How a row works: fixed.ts. Written without the AI of the
// site. A learner only gets approved numbers. Never change a number: it is stored as "vast-<nr>". Grammar from 11001, vocabulary from 11801.
import {allFormsFr, buildFr, partFr, sameFr, type FrTense} from './frverb.ts';
import {parseRows, parseWords, type FixedLang} from './fixed.ts';
import {FR_ON} from './topics.ts';

const RULES: FixedLang['rules'] = {
  'fr-etreavoir': {tense: 'pres', near: ['impf', 'fut'], why: 'Être is zijn, avoir is hebben. Leeftijd, honger, dorst en gelijk krijgen in het Frans avoir: j’ai vingt ans, j’ai faim.'},
  'fr-present': {tense: 'pres', near: ['impf', 'fut'], why: 'Haal -er weg en zet erachter: je -e, tu -es, il of elle -e, nous -ons, vous -ez, ils of elles -ent.'},
  'fr-irregular': {tense: 'pres', near: ['impf', 'fut'], why: 'Deze vormen leer je uit je hoofd: je vais, tu fais, il vient, nous prenons, vous dites, ils font.'},
  'fr-article': {why: 'Le en un bij mannelijke woorden, la en une bij vrouwelijke, les en des bij meer. Voor een klinker wordt le of la: l’. Bij een beroep na être staat geen lidwoord.'},
  'fr-plural': {why: 'Meestal komt er -s achter, die je niet hoort. Woorden op -eau en -eu krijgen -x, -al wordt -aux. Een woord op -s, -x of -z verandert niet.'},
  'fr-adjective': {why: 'Vrouwelijk krijgt meestal -e, meervoud -s. Onregelmatig zijn blanche, bonne, belle, vieille. De meeste staan achter het woord, maar petit, grand, bon, beau en vieux ervoor.'},
  'fr-possessive': {why: 'Het hangt af van het woord erachter, niet van de persoon: sa mère, son père, ses enfants. Voor een vrouwelijk woord met een klinker: mon amie. Leur krijgt -s bij meer dingen.'},
  'fr-demonstrative': {why: 'Ce bij een mannelijk woord, cet bij een mannelijk woord met een klinker of stomme h, cette bij een vrouwelijk woord, ces bij meer.'},
  'fr-question': {why: 'Où: waar. Quand: wanneer. Comment: hoe. Pourquoi: waarom. Combien de: hoeveel. Qui: wie. Quel past zich aan het woord erachter aan: quelle heure, quels films.'},
  'fr-ask': {tense: 'pres', near: ['fut'], why: 'Est-ce que komt voor de gewone volgorde: est-ce que tu as faim ? Bij omkering staat een streepje: parlez-vous ? Tussen twee klinkers komt -t-: a-t-il ?'},
  'fr-negation': {tense: 'pres', near: ['impf', 'fut'], why: 'Ne en pas staan om het werkwoord heen: je ne travaille pas. Een, un, du en des worden na pas: de. Maar na être blijft het: ce n’est pas un problème. Voor een heel werkwoord staan ze samen: ne pas partir.'},
  'fr-cest': {why: 'C’est met een lidwoord, een naam of mon en ma. Il est met een eigenschap, een beroep zonder lidwoord of de tijd. Il y a betekent: er is of er zijn.'},
  'fr-contraction': {why: 'À met le wordt au, à met les wordt aux, de met le wordt du, de met les wordt des. À la, à l’ en de la blijven staan. Bij een persoon: chez.'},
  'fr-partitive': {why: 'Een onbepaalde hoeveelheid: du pain, de la viande, de l’eau, des légumes. Na pas, plus, beaucoup, assez en een kilo: alleen de. Na aimer staat le, la of les.'},
  'fr-modal': {tense: 'pres', near: ['impf', 'cond'], why: 'Na vouloir, pouvoir en devoir komt het hele werkwoord. Pouvoir: het is mogelijk of het mag. Savoir: je hebt het geleerd. Il faut: het is nodig.'},
  'fr-nearfuture': {tense: 'near', near: ['fut', 'pres'], why: 'Iets gaat straks gebeuren: aller met het hele werkwoord. Iets is net gebeurd: venir de met het hele werkwoord, je viens de manger.'},
  'fr-preposition': {why: 'À bij een stad en een uur, en bij een vrouwelijk land en een maand, au bij een mannelijk land, aux bij een land in het meervoud. Dans: erin. Sur: erop. En voiture, maar à pied.'},
  'fr-reflexive': {tense: 'pres', near: ['impf', 'fut'], why: 'Me, te, se, nous, vous, se hoort bij de persoon: je me lève, ils se lèvent. In de passé composé altijd met être: elle s’est trompée. In een bevel staat het achteraan: dépêche-toi.'},
  'fr-perfect': {tense: 'pc', near: ['pqp'], why: 'Avoir met het voltooid deelwoord: -er wordt -é, -ir meestal -i, -re meestal -u. Onregelmatig zijn vu, pris, fait, ouvert, reçu. Ne en pas staan om avoir heen.'},
  'fr-perfectetre': {tense: 'pc', near: ['pqp'], why: 'Aller, venir, arriver, partir, rester, naître, mourir, tomber en alle wederkerende werkwoorden krijgen être. Het deelwoord past bij de persoon: elle est partie, ils sont arrivés.'},
  'fr-imperfect': {tense: 'impf', near: ['pc'], why: 'Hoe het was of wat vaak gebeurde. Neem de vorm van nous zonder -ons en zet erachter: -ais, -ais, -ait, -ions, -iez, -aient. Alleen être is anders: j’étais.'},
  'fr-pastchoice': {why: 'Eén keer gebeurd en klaar: passé composé. Hoe het was, een gewoonte of iets wat al bezig was: imparfait. Je dormais quand le téléphone a sonné.'},
  'fr-future': {tense: 'fut', near: ['near', 'pres'], why: 'Het hele werkwoord met -ai, -as, -a, -ons, -ez, -ont. Onregelmatig zijn serai, aurai, irai, ferai, verrai, pourrai, enverrai. Na quand over later staat ook de futur.'},
  'fr-imperative': {tense: 'imp', why: 'De vorm van tu, nous of vous, zonder dat woord. Bij -er valt de -s van tu weg: écoute. Me wordt moi achter het werkwoord: donne-moi. Onregelmatig: sois, soyez, aie, ayez.'},
  'fr-object': {why: 'Le, la, les: wie of wat, zonder à. Lui en leur: aan een persoon, bij werkwoorden met à zoals parler en téléphoner. Ze staan voor het werkwoord. Na een voorzetsel: moi, toi, eux.'},
  'fr-yen': {why: 'Y staat voor à, dans of chez met een plaats of ding: j’y vais. En staat voor de, du of des, en bij een aantal: j’en veux trois.'},
  'fr-comparison': {why: 'Plus, moins of aussi … que. Bon wordt meilleur, bien wordt mieux. De of het meest: le, la of les plus. Bij een naamwoord: autant de, bij een getal: plus de vingt.'},
  'fr-morenegation': {why: 'Jamais: nooit. Rien: niets. Personne: niemand. Plus: niet meer. Pas encore: nog niet. Aucun: geen enkele. Ne … que: alleen maar. Rien staat voor het deelwoord, personne erachter.'},
  'fr-relative': {why: 'Qui doet zelf iets: la femme qui parle. Na que komt een ander onderwerp: le film que j’ai vu. Où: een plaats of een moment. Que wordt qu’ voor een klinker, qui nooit.'},
  'fr-adverb': {why: 'Hoe iets is: bon, mauvais, lent. Hoe iemand iets doet: bien, mal, lentement. Meestal de vrouwelijke vorm met -ment: heureuse wordt heureusement. Prudent wordt prudemment. Vite is al een bijwoord.'},
  'fr-forsince': {why: 'Depuis: het duurt nog, met de tegenwoordige tijd. Pendant: hoelang het duurde. Il y a: geleden. Dans: over een tijd. En: binnen die tijd klaar. Pour: voor een geplande tijd.'},
  'fr-connector': {why: 'Parce que: de reden, met een zin erachter. À cause de en grâce à: met een naamwoord. Donc: het gevolg. Mais: een tegenstelling. Pour en avant de: met het hele werkwoord. Pendant que: terwijl.'},
  'fr-polite': {tense: 'cond', near: ['pres'], why: 'Met de conditionnel klink je beleefd: je voudrais, j’aimerais, pourriez-vous, auriez-vous. Tu devrais geeft een advies.'},
  'fr-pluperfect': {tense: 'pqp', near: ['pc'], why: 'Het was al gebeurd vóór iets anders in het verleden: avais of étais met het voltooid deelwoord.'},
  'fr-conditional': {tense: 'cond', near: ['pres', 'fut'], why: 'De stam van de futur met de uitgangen van de imparfait: je serais, tu ferais. Voor zou of zouden, een advies, of nieuws dat niet zeker is.'},
  'fr-ifclause': {why: 'Na si staat nooit futur of conditionnel. Mogelijk: si met présent, dan futur of een bevel. Niet echt zo: si met imparfait, dan conditionnel. Betekent si of, zoals na je ne sais pas, dan mag de futur wel.'},
  'fr-subjunctive': {tense: 'subj', why: 'Na il faut que, vouloir que, avoir peur que, être content que en douter que. Neem de vorm van ils zonder -ent met -e, -es, -e, -ions, -iez, -ent. Onregelmatig: sois, aie, aille, fasse, puisse, sache.'},
  'fr-subjchoice': {why: 'Een feit of wat je denkt, weet, vindt of hoopt: de gewone vorm. Een wens, gevoel, twijfel of iets wat nodig is: subjonctif. Il est probable que krijgt de gewone vorm.'},
  'fr-dont': {why: 'Dont vervangt de met iets: parler de, avoir besoin de, le père de. Na een ander voorzetsel: qui voor een persoon, lequel of laquelle voor een ding.'},
  'fr-twopronouns': {why: 'Eerst me, te, nous, vous, dan le, la, les, dan lui, leur, dan y en en. In een bevel achter het werkwoord: donnez-le-moi, donnez-m’en.'},
  'fr-partagreement': {why: 'Met être past het deelwoord bij de persoon. Met avoir alleen als wie of wat ervoor staat: les pommes que j’ai achetées, maar j’ai acheté des pommes. Na en en bij se parler verandert het niet.'},
  'fr-passive': {why: 'Être met het voltooid deelwoord, dat zich aanpast. Être laat de tijd zien: est, a été, sera. Door wie: par, bij een gevoel de. Vaak zegt men liever on of s’écrire.'},
  'fr-reported': {why: 'Je vertelt wat iemand zei. Na a dit gaat de tijd een stap terug: est wordt était, viendrai wordt viendrait. Ja of nee: si. Wat: ce que of ce qui. Een bevel: de met het hele werkwoord.'},
  'fr-gerund': {tense: 'gerpart', why: 'Twee dingen tegelijk of hoe iets gebeurt: en met een vorm op -ant. Neem de vorm van nous zonder -ons. Onregelmatig: étant, ayant, sachant. Na sans komt het hele werkwoord.'},
  'fr-celui': {why: 'Celui, celle, ceux en celles vervangen een woord en krijgen de, qui, que, -ci of -là erachter. Le mien, la tienne, les leurs staan alleen en passen bij het woord.'},
  'fr-indefinite': {why: 'Chaque heeft een woord achter zich, chacun staat alleen. Tout, toute, tous en toutes passen bij het woord. Quelqu’un: iemand. Quelque chose: iets, met de: quelque chose de beau.'},
  'fr-verbprep': {why: 'Je leert het werkwoord samen met à, de of niets: {0}'},
  'fr-concession': {why: 'Bien que, pour que, sans que en à condition que krijgen subjonctif. Même si krijgt de gewone vorm. Malgré: met een naamwoord. Pourtant: toch, in een nieuwe zin. Is de persoon dezelfde, dan pour met het hele werkwoord.'},
  'fr-futureperf': {tense: 'futant', near: ['fut'], why: 'Het is klaar vóór een moment later: aurai of serai met het voltooid deelwoord. Het kan ook een vermoeden zijn: il aura oublié.'},
  'fr-thirdcond': {why: 'Het is anders gegaan: na si de plus-que-parfait, in het andere deel aurais of serais met een deelwoord. Gaat het gevolg over nu, dan de gewone conditionnel.'},
  'fr-subjpast': {tense: 'subjp', near: ['subj'], why: 'Het is al gebeurd en ervoor staat iets wat subjonctif vraagt: aie of sois met het voltooid deelwoord.'},
  'fr-subjconj': {tense: 'subj', why: 'Na avant que, pour que, bien que, à condition que, jusqu’à ce que, de peur que, pourvu que, quoi que en à moins que komt subjonctif.'},
  'fr-lequel': {why: 'Na een voorzetsel, passend bij het woord: pour laquelle, sous lequel. À met lequel wordt auquel, de met lequel wordt duquel. Dont kan niet na près de of au cours de.'},
  'fr-cequi': {why: 'Ce qui: het onderwerp. Ce que: er komt nog een persoon. Ce dont: bij de, zoals avoir besoin de. Nadruk: c’est … qui voor het onderwerp, c’est … que voor de rest.'},
  'fr-causative': {why: 'Iemand anders doet het: faire met het hele werkwoord, je fais réparer ma voiture. Het blijft fait, ook na la robe que. Laisser: toelaten. Met een bijvoeglijk naamwoord: rendre.'},
  'fr-wordform': {why: 'Van een woord maak je een ander woord met een vast einde, zoals -tion, -té, -ance of -ée. Sommige zijn kort, zoals le départ.'},
  'fr-linking': {why: 'Gevolg: par conséquent, c’est pourquoi, d’où. Tegenstelling: en revanche, toutefois, néanmoins. Reden: en raison de, étant donné que. Uitleg: en effet. Anders: sinon.'},
  'fr-participle': {tense: 'partpres', why: 'Een vorm op -ant vervangt omdat of die: étant malade, une personne parlant allemand. Die verandert niet. Eerder gebeurd: ayant met een deelwoord. Als eigenschap past het zich aan: une histoire passionnante.'},
  'fr-literary': {tense: 'ps', near: ['pc'], why: 'De geschreven verleden tijd in boeken: il entra, ils finirent. Onregelmatig: fut, eut, fit, vit, prit, vint, mourut, naquit. Zodra iets klaar was: eut met een deelwoord.'},
  'fr-inversion': {why: 'Na peut-être, sans doute, ainsi, aussi, à peine, encore en toujours aan het begin wisselen persoon en werkwoord in geschreven Frans. Ook na een citaat: répondit-il.'},
  'fr-nesubtle': {why: 'Na avant que, craindre que en plus … que kan ne staan zonder dat het niet betekent. Ni … ni: noch het een noch het ander. Guère: nauwelijks. Ne … que: alleen maar. Rien en nul krijgen ook ne.'},
  'fr-collocation': {why: 'Deze woorden horen vast bij elkaar: {0}'},
  'fr-hypothesis': {why: 'Au cas où en quand bien même krijgen conditionnel. À supposer que, pour peu que en à moins que krijgen subjonctif, sauf si de gewone vorm. Faute de en à force de staan zonder lidwoord.'},
  'fr-register': {why: 'Een brief vraagt vaste, formele woorden: veuillez agréer, je vous prie. Met vrienden zegt men boulot, fric en bagnole.'},
};

const ROWS = `# etreavoir
11001|A1|Je {suis} néerlandais.|v:être;je|Ik ben Nederlander.
11002|A1|Nous {avons} deux enfants.|v:avoir;nous|We hebben twee kinderen.
11003|A1|Ma sœur {a} trente ans.|a;est;ont|Mijn zus is dertig jaar.
11004|A1|Vous {êtes} le nouveau voisin ?|v:être;vous|Bent u de nieuwe buurman?
11005|A1|Mes parents {sont} à la maison.|sont;ont;est|Mijn ouders zijn thuis.
11006|A1|Tu {as} un stylo ?|v:avoir;tu|Heb je een pen?
11007|A1|J'{ai} faim. On mange ?|ai;as;a|Ik heb honger. Zullen we eten?
11008|A1|Il {est} très fatigué ce soir.|est;a;es|Hij is vanavond erg moe.
11009|A2|Les enfants {ont} soif.|ont;sont;avons|De kinderen hebben dorst.
11010|A2|On {est} en retard. Vite !|est;sont;a|We zijn te laat. Snel!
11011|A2|Quel âge {a} ton fils ?|a;est;as|Hoe oud is je zoon?
11012|A2|Tu {as} raison, c'est trop cher.|as;es;a|Je hebt gelijk, het is te duur.
# present
11013|A1|Ma sœur {travaille} dans un hôpital.|v:travailler;elle|Mijn zus werkt in een ziekenhuis.
11014|A1|Nous {parlons} français à la maison.|v:parler;nous|We spreken thuis Frans.
11015|A1|Vous {habitez} à Paris ?|v:habiter;vous|Woont u in Parijs?
11016|A1|Tu {aimes} le chocolat ?|v:aimer;tu|Hou je van chocola?
11017|A1|Les enfants {jouent} dans le jardin.|v:jouer;ils|De kinderen spelen in de tuin.
11018|A1|J'{écoute} la radio le matin.|v:écouter;je|Ik luister 's morgens naar de radio.
11019|A1|Mon père {regarde} la télé tous les soirs.|v:regarder;il|Mijn vader kijkt elke avond tv.
11020|A1|Nous {mangeons} à midi.|v:manger;nous|We eten om twaalf uur.
11021|A2|J'{achète} mon pain ici.|v:acheter;je|Ik koop mijn brood hier.
11022|A2|Nous {commençons} à neuf heures.|v:commencer;nous|We beginnen om negen uur.
11023|A2|Mes voisins s'{appellent} Marc et Julie.|v:appeler;ils|Mijn buren heten Marc en Julie.
11024|A2|Elle {préfère} le thé.|v:préférer;elle|Ze drinkt liever thee.
# irregular
11025|A1|Je {vais} au travail en bus.|v:aller;je|Ik ga met de bus naar mijn werk.
11026|A1|Qu'est-ce que tu {fais} ce soir ?|v:faire;tu|Wat doe je vanavond?
11027|A1|Il {vient} de Belgique.|v:venir;il|Hij komt uit België.
11028|A1|Nous {prenons} le train de huit heures.|v:prendre;nous|We nemen de trein van acht uur.
11029|A1|Mes parents {vont} au marché le samedi.|v:aller;ils|Mijn ouders gaan op zaterdag naar de markt.
11030|A1|Je {bois} un café le matin.|v:boire;je|Ik drink 's morgens een kop koffie.
11031|A1|Elle {lit} le journal.|v:lire;elle|Ze leest de krant.
11032|A1|Vous {faites} du sport ?|v:faire;vous|Doet u aan sport?
11033|A2|Les enfants {dorment} encore.|v:dormir;ils|De kinderen slapen nog.
11034|A2|Vous {dites} toujours la vérité ?|v:dire;vous|Zegt u altijd de waarheid?
11035|A2|Le magasin {ouvre} à neuf heures.|v:ouvrir;il|De winkel gaat om negen uur open.
11036|A2|Ils {finissent} leur travail à cinq heures.|v:finir;ils|Ze zijn om vijf uur klaar met hun werk.
# article
11037|A1|J'ai {un} frère et une sœur.|un;une;la|Ik heb een broer en een zus.
11038|A1|{la} maison de mes parents est grande.|la;le;les|Het huis van mijn ouders is groot.
11039|A1|{les} enfants sont à l'école.|les;le;la|De kinderen zijn op school.
11040|A1|Il y a {une} banque dans cette rue.|une;un;des|Er is een bank in deze straat.
11041|A1|Où est {le} beurre ?|le;la;les|Waar is de boter?
11042|A1|J'aime {la} musique.|la;le;de|Ik hou van muziek.
11043|A1|{l'eau} est froide.|l'eau;la eau;le eau|Het water is koud.
11044|A1|Nous avons {des} amis à Lyon.|des;un;de|We hebben vrienden in Lyon.
11045|A2|Ma mère est {médecin}.|médecin;le médecin;un médecin|Mijn moeder is arts.
11046|A2|Je travaille {le} lundi et le mardi, toute l'année.|le;au;en|Ik werk het hele jaar door op maandag en dinsdag.
11047|A2|Elle a {les} yeux bleus.|les;le;ses|Ze heeft blauwe ogen.
11048|A2|Je me lave {les} mains.|les;la;mes|Ik was mijn handen.
# plural
11049|A1|J'ai deux {chats}.|w:chat|Ik heb twee katten.
11050|A1|Il y a trois {gâteaux} sur la table.|w:gâteau|Er staan drie taarten op tafel.
11051|A1|Les {animaux} dorment.|w:animal|De dieren slapen.
11052|A1|Ces {journaux} sont vieux.|w:journal|Deze kranten zijn oud.
11053|A1|Elle a les {cheveux} longs.|w:cheveu|Ze heeft lang haar.
11054|A1|J'achète des {pommes}.|w:pomme|Ik koop appels.
11055|A1|Les {bus} sont en retard ce matin.|bus;buses;bux|De bussen zijn vanmorgen te laat.
11056|A1|Mes {yeux} sont fatigués.|w:œil|Mijn ogen zijn moe.
11057|A2|Il a perdu ses {clés}.|w:clé|Hij is zijn sleutels kwijt.
11058|A2|Les {prix} augmentent chaque année.|prix;prixs;pris|De prijzen stijgen elk jaar.
11059|A2|J'ai mal aux {genoux}.|w:genou|Ik heb pijn in mijn knieën.
11060|A2|Les {hôpitaux} de la région sont pleins.|w:hôpital|De ziekenhuizen in de regio zijn vol.
# adjective
11061|A1|Ma voiture est {petite}.|w:petit|Mijn auto is klein.
11062|A1|Elle porte une robe {blanche}.|w:blanc|Ze draagt een witte jurk.
11063|A1|Mes sœurs sont {grandes}.|w:grand|Mijn zussen zijn lang.
11064|A1|C'est une {bonne} idée.|w:bon|Dat is een goed idee.
11065|A1|J'ai deux chats {noirs}.|w:noir|Ik heb twee zwarte katten.
11066|A1|Cette maison est très {vieille}.|w:vieux|Dit huis is heel oud.
11067|A1|Ma valise est trop {lourde}.|w:lourd|Mijn koffer is te zwaar.
11068|A1|Rome est une {belle} ville.|w:beau|Rome is een mooie stad.
11069|A2|Ils habitent dans un {vieil} immeuble.|vieil;vieux;vieille|Ze wonen in een oud flatgebouw.
11070|A2|J'ai acheté {une voiture rouge}.|o:une/voiture/rouge|Ik heb een rode auto gekocht.
11071|A2|Ma fille est très {sportive}.|w:sportif|Mijn dochter is erg sportief.
11072|A2|Derrière la maison, il y a {un petit jardin}.|o:un/petit/jardin|Achter het huis is een kleine tuin.
# possessive
11073|A1|Je cherche {mon} téléphone.|mon;ma;mes|Ik zoek mijn telefoon.
11074|A1|Elle habite avec {sa} mère.|sa;son;ses|Ze woont bij haar moeder.
11075|A1|Nous aimons {notre} quartier.|notre;nos;nous|We vinden onze buurt fijn.
11076|A1|Tu as fini {tes} devoirs ?|tes;ton;ta|Heb je je huiswerk af?
11077|A1|Les voisins vendent {leur} maison.|leur;leurs;son|De buren verkopen hun huis.
11078|A1|Paul est ici avec {ses} enfants.|ses;son;sa|Paul is hier met zijn kinderen.
11079|A1|Quel est {votre} nom, madame ?|votre;vos;vous|Wat is uw naam, mevrouw?
11080|A1|{ma} sœur s'appelle Julie.|ma;mon;mes|Mijn zus heet Julie.
11081|A2|C'est {mon} amie Claire.|mon;ma;mes|Dit is mijn vriendin Claire.
11082|A2|Il a oublié {son} adresse.|son;sa;ses|Hij is zijn adres vergeten.
11083|A2|Mes parents ont perdu {leurs} clés.|leurs;leur;son|Mijn ouders zijn hun sleutels kwijt.
11084|A2|Cette voiture est {à moi}.|à moi;de moi;mon|Deze auto is van mij.
# demonstrative
11085|A1|{ce} livre est intéressant.|ce;cet;cette|Dit boek is interessant.
11086|A1|{cette} robe est trop chère.|cette;ce;ces|Deze jurk is te duur.
11087|A1|{ces} chaussures sont à moi.|ces;cette;cet|Deze schoenen zijn van mij.
11088|A1|J'aime bien {cet} hôtel.|cet;ce;cette|Ik vind dit hotel leuk.
11089|A1|Tu connais {cette} femme ?|cette;cet;ces|Ken je die vrouw?
11090|A1|Combien coûte {ce} pull ?|ce;cet;ces|Hoeveel kost deze trui?
11091|A1|{cet} homme travaille avec moi.|cet;ce;cette|Die man werkt met mij samen.
11092|A1|Qui sont {ces} gens ?|ces;ce;cette|Wie zijn die mensen?
11093|A2|Tu es libre {ce} soir ?|ce;cet;cette|Ben je vanavond vrij?
11094|A2|{cet} été, nous restons à la maison.|cet;ce;cette|Deze zomer blijven we thuis.
11095|A2|{cette} année, j'apprends à nager.|cette;cet;ce|Dit jaar leer ik zwemmen.
11096|A2|Je ne prends pas ce manteau-ci, je préfère {celui-là}.|celui-là;celle-là;ceux-là|Ik neem deze jas niet, ik heb liever die daar.
# question
11097|A1|{où} est-ce que tu habites ? – À Lyon.|où;quand;qui|Waar woon je? – In Lyon.
11098|A1|{qui} est cette femme ? – C'est ma tante.|qui;que;quoi|Wie is die vrouw? – Dat is mijn tante.
11099|A1|{quand} est ton anniversaire ? – En mai.|quand;où;comment|Wanneer ben je jarig? – In mei.
11100|A1|{comment} allez-vous ? – Très bien, merci.|comment;combien;quand|Hoe gaat het met u? – Heel goed, dank u.
11101|A1|{pourquoi} es-tu fatigué ? – Parce que j'ai mal dormi.|pourquoi;comment;quand|Waarom ben je moe? – Omdat ik slecht heb geslapen.
11102|A1|{combien} ça coûte ? – Dix euros.|combien;comment;quel|Hoeveel kost dat? – Tien euro.
11103|A1|Tu fais {quoi} ce soir ?|quoi;que;quel|Wat doe je vanavond?
11104|A1|{combien de} frères as-tu ? – Deux.|combien de;combien;combien des|Hoeveel broers heb je? – Twee.
11105|A2|{quelle} heure est-il ?|quelle;quel;quelles|Hoe laat is het?
11106|A2|{quels} films est-ce que tu aimes ?|quels;quel;quelles|Van welke films hou je?
11107|A2|{qu'est-ce qui} se passe ?|qu'est-ce qui;qu'est-ce que;est-ce que|Wat is er aan de hand?
11108|A2|À {qui} est ce manteau ? – À moi.|qui;quoi;quel|Van wie is deze jas? – Van mij.
# ask
11109|A1|{est-ce que tu as} faim ?|o:est-ce que/tu/as|Heb je honger?
11110|A1|{qu'est-ce que} tu fais ?|qu'est-ce que;qu'est-ce qui;quel|Wat doe je?
11111|A1|Où {est-ce que vous habitez} ?|o:est-ce que/vous/habitez|Waar woont u?
11112|A1|{parlez-vous} anglais ?|v:parler;vous;?|Spreekt u Engels?
11113|A1|{est-ce que} vous avez une table pour deux ?|est-ce que;qu'est-ce que;quel|Hebt u een tafel voor twee?
11114|A1|Comment {vas-tu} ?|v:aller;tu;?|Hoe gaat het met je?
11115|A1|Quand {est-ce que le train part} ?|o:est-ce que/le train/part|Wanneer vertrekt de trein?
11116|A1|{avez-vous} un stylo ?|v:avoir;vous;?|Hebt u een pen?
11117|A2|Quel âge {a-t-il} ?|v:avoir;il;?|Hoe oud is hij?
11118|A2|Où {travaille-t-elle} ?|v:travailler;elle;?|Waar werkt ze?
11119|A2|Pourquoi {es-tu} en retard ?|v:être;tu;?|Waarom ben je te laat?
11120|A2|{peux-tu} m'aider ?|v:pouvoir;tu;?|Kun je me helpen?
# negation
11121|A1|Je {ne travaille pas} le dimanche.|v:travailler;je;not|Ik werk niet op zondag.
11122|A1|Il {n'aime pas} le poisson.|v:aimer;il;not|Hij houdt niet van vis.
11123|A1|Nous {n'avons pas} de voiture.|v:avoir;nous;not|We hebben geen auto.
11124|A1|Elle n'est {pas} française.|pas;ne;non|Ze is geen Française.
11125|A1|Je n'ai pas {de} frères.|de;des;les|Ik heb geen broers.
11126|A1|Vous {ne mangez pas} de viande ?|v:manger;vous;not|Eet u geen vlees?
11127|A1|Il n'y a pas {de} lait dans le frigo.|de;du;le|Er is geen melk in de koelkast.
11128|A1|Les magasins {ne sont pas} ouverts aujourd'hui.|v:être;ils;not|De winkels zijn vandaag niet open.
11129|A2|Je {n'ai pas compris} la question.|o:n'ai/pas/compris|Ik heb de vraag niet begrepen.
11130|A2|Tu peux rester, ce n'est pas {un} problème.|un;de;des|Je kunt blijven, dat is geen probleem.
11131|A2|Elle est malade, alors elle {ne veut pas venir}.|o:ne/veut/pas/venir|Ze is ziek, dus ze wil niet komen.
11132|A2|Nous avons décidé de {ne pas partir}.|o:ne/pas/partir|We hebben besloten niet te vertrekken.
# cest
11133|A1|Le garçon sur la photo ? {c'est} mon frère.|c'est;ce sont;il y a|De jongen op de foto? Dat is mijn broer.
11134|A1|{il y a} une pharmacie près d'ici.|il y a;il est;ils sont|Er is hier een apotheek in de buurt.
11135|A1|{ce sont} mes enfants, Léa et Tom.|ce sont;ils ont;il est|Dit zijn mijn kinderen, Léa en Tom.
11136|A1|Regarde ce film, {il est} très drôle.|il est;il y a;ce sont|Kijk deze film, hij is erg grappig.
11137|A1|Combien d'élèves {y a-t-il} dans la classe ?|y a-t-il;est-il;sont-ils|Hoeveel leerlingen zitten er in de klas?
11138|A1|Qui est cette dame ? – {c'est} ma professeure.|c'est;elle a;il y a|Wie is die mevrouw? – Dat is mijn docente.
11139|A1|{c'est} délicieux, merci !|c'est;il y a;ce sont|Het is heerlijk, dank je!
11140|A1|Quelle heure est-il ? – {il est} huit heures.|il est;ils sont;il a|Hoe laat is het? – Het is acht uur.
11141|A2|Mon oncle gagne bien sa vie : {il est} avocat.|il est;c'est;il a|Mijn oom verdient goed: hij is advocaat.
11142|A2|{il y avait} beaucoup de monde hier au marché.|il y avait;c'était;il était|Het was gisteren erg druk op de markt.
11143|A2|Allez dans ce restaurant, {c'est} un très bon restaurant.|c'est;il est;ce sont|Ga naar dat restaurant, het is een heel goed restaurant.
11144|A2|Tu as vu ce film ? – Oui, {c'était} super.|c'était;il y avait;il avait|Heb je die film gezien? – Ja, hij was geweldig.
# contraction
11145|A1|Je vais {au} marché.|au;à la;à le|Ik ga naar de markt.
11146|A1|Mon fils est {à l'école}.|à l'école;au école;à la école|Mijn zoon is op school.
11147|A1|Nous allons {à la} plage.|à la;au;à le|We gaan naar het strand.
11148|A1|Il rentre {du} travail à six heures.|du;de la;de le|Hij komt om zes uur thuis van zijn werk.
11149|A1|J'ai mal {à la} tête.|à la;au;de la|Ik heb hoofdpijn.
11150|A1|J'ai rendez-vous {chez} le dentiste.|chez;à;au|Ik heb een afspraak bij de tandarts.
11151|A1|C'est la voiture {du} voisin.|du;de la;de le|Dat is de auto van de buurman.
11152|A1|Mon père joue {aux} cartes le vendredi.|aux;au;à la|Mijn vader kaart op vrijdag.
11153|A2|Elle joue {du} piano.|du;au;le|Ze speelt piano.
11154|A2|Les enfants jouent {au} football.|au;du;le|De kinderen voetballen.
11155|A2|Nous revenons {des} États-Unis.|des;du;de|We komen terug uit de Verenigde Staten.
11156|A2|Le chat dort à côté {de la} porte.|de la;du;à la|De kat slaapt naast de deur.
# partitive
11157|A1|Je voudrais {du} pain, s'il vous plaît.|du;de la;de|Ik wil graag brood, alstublieft.
11158|A1|Il boit {de l'eau}.|de l'eau;du eau;de la eau|Hij drinkt water.
11159|A1|Nous mangeons {de la} viande le dimanche.|de la;du;des|We eten op zondag vlees.
11160|A1|Je mange {des} légumes tous les jours.|des;du;de|Ik eet elke dag groente.
11161|A1|Elle met beaucoup {de} sucre dans son café.|de;du;des|Ze doet veel suiker in haar koffie.
11162|A1|J'achète un kilo {de} pommes.|de;des;du|Ik koop een kilo appels.
11163|A1|Tu veux {du} café ?|du;de la;des|Wil je koffie?
11164|A1|Merci, je ne bois pas {de} vin.|de;du;des|Nee, dank je, ik drink geen wijn.
11165|A2|Il n'y a plus {de} beurre.|de;du;de la|Er is geen boter meer.
11166|A2|J'aime {le} fromage, mais je n'en mange pas souvent.|le;du;de|Ik hou van kaas, maar ik eet het niet vaak.
11167|A2|Il faut {du} courage pour faire ça.|du;de la;de|Je hebt moed nodig om dat te doen.
11168|A2|Tu as assez {d'argent} ?|d'argent;du argent;de l'argent|Heb je genoeg geld?
# modal
11169|A1|Je {veux} apprendre le français.|v:vouloir;je|Ik wil Frans leren.
11170|A1|Tu {peux} m'aider ?|v:pouvoir;tu|Kun je me helpen?
11171|A1|Nous {devons} partir maintenant.|v:devoir;nous|We moeten nu weg.
11172|A1|Elle {peut} venir demain.|v:pouvoir;elle|Ze kan morgen komen.
11173|A1|Vous {voulez} un café ?|v:vouloir;vous|Wilt u koffie?
11174|A1|Il est tard, les enfants {doivent} dormir.|v:devoir;ils|Het is laat, de kinderen moeten slapen.
11175|A1|Je ne peux pas {sortir} ce soir.|sortir;sors;sorti|Ik kan vanavond niet uitgaan.
11176|A1|Ils {veulent} acheter une maison.|v:vouloir;ils|Ze willen een huis kopen.
11177|A2|Mon fils {sait} nager.|sait;connaît;sais|Mijn zoon kan zwemmen.
11178|A2|Il {faut} manger pour vivre.|faut;faux;fait|Je moet eten om te leven.
11179|A2|Vous {pouvez} payer par carte.|v:pouvoir;vous|U kunt met de kaart betalen.
11180|A2|On {doit} porter un casque ici.|v:devoir;on|Je moet hier een helm dragen.
# nearfuture
11181|A1|Je {vais manger} au restaurant ce soir.|v:manger;je|Ik ga vanavond in een restaurant eten.
11182|A1|Nous {allons partir} demain matin.|v:partir;nous|We gaan morgenochtend weg.
11183|A1|Regarde le ciel ! Il {va pleuvoir}.|v:pleuvoir;il|Kijk naar de lucht! Het gaat regenen.
11184|A1|Tu {vas acheter} une voiture ?|v:acheter;tu|Ga je een auto kopen?
11185|A1|Ils {vont arriver} dans dix minutes.|v:arriver;ils|Ze komen over tien minuten aan.
11186|A1|Vous {allez aimer} ce film.|v:aimer;vous|U zult deze film mooi vinden.
11187|A1|Dépêche-toi ! Le bus {va partir}.|v:partir;il|Schiet op! De bus gaat vertrekken.
11188|A1|Je {ne vais pas sortir} ce soir.|v:sortir;je;not|Ik ga vanavond niet uit.
11189|A2|Elle n'est plus là. Elle vient de {partir}.|partir;partie;part|Ze is er niet meer. Ze is net weg.
11190|A2|Merci, je n'ai plus faim. Je {viens de manger}.|viens de manger;vais manger;viens manger|Dank je, ik heb geen honger meer. Ik heb net gegeten.
11191|A2|Nous {venons d'acheter} une maison. Voici les clés !|venons d'acheter;venons acheter;venons à acheter|We hebben net een huis gekocht. Hier zijn de sleutels!
11192|A2|Attention ! Tu {vas tomber} !|v:tomber;tu|Kijk uit! Je gaat vallen!
# preposition
11193|A1|J'habite {en} France.|en;au;à|Ik woon in Frankrijk.
11194|A1|Elle travaille {à} Paris.|à;en;au|Ze werkt in Parijs.
11195|A1|Il est né {au} Brésil.|au;en;à|Hij is in Brazilië geboren.
11196|A1|Je mets le lait {dans} le frigo.|dans;en;à|Ik zet de melk in de koelkast.
11197|A1|Le livre est {sur} la table.|sur;en;chez|Het boek ligt op tafel.
11198|A1|Je vais au travail {en} voiture.|en;sur;à|Ik ga met de auto naar mijn werk.
11199|A1|Elle va à l'école {à} pied.|à;en;sur|Ze gaat te voet naar school.
11200|A1|Nous partons {en} juillet.|en;au;à|We vertrekken in juli.
11201|A2|Nous allons {aux} États-Unis cet été.|aux;en;au|We gaan deze zomer naar de Verenigde Staten.
11202|A2|Elle revient {du} Portugal.|du;de;de la|Ze komt terug uit Portugal.
11203|A2|Le cours commence {à} neuf heures.|à;en;au|De les begint om negen uur.
11204|A2|La poste est {entre} la banque et l'école.|entre;parmi;pendant|Het postkantoor staat tussen de bank en de school.
# reflexive
11205|A2|Je {me lève} à sept heures.|v:se lever;je|Ik sta om zeven uur op.
11206|A2|Elle {se couche} tard.|v:se coucher;elle|Ze gaat laat naar bed.
11207|A2|Nous {nous promenons} dans le parc.|v:se promener;nous|We wandelen in het park.
11208|A2|Les enfants {se lavent} les mains.|v:se laver;ils|De kinderen wassen hun handen.
11209|A2|Tu {t'habilles} toujours en noir ?|v:s'habiller;tu|Draag je altijd zwarte kleren?
11210|A2|Vous {vous reposez} le week-end ?|v:se reposer;vous|Rust u in het weekend uit?
11211|A2|Je {ne me souviens pas} de son nom.|v:se souvenir;je;not|Ik weet zijn naam niet meer.
11212|A2|{dépêche-toi} ! Le bus arrive.|dépêche-toi;te dépêche;dépêche-tu|Schiet op! De bus komt eraan.
11213|B1|Ils {se connaissent} depuis dix ans.|v:se connaître;ils|Ze kennen elkaar al tien jaar.
11214|B1|Elle {s'est trompée} de numéro.|s'est trompée;a trompé;s'est trompé|Ze heeft het verkeerde nummer gebeld.
11215|B1|Nous {nous sommes rencontrés} à Lille.|nous sommes rencontrés;avons rencontrés;sommes rencontrés|We hebben elkaar in Lille ontmoet.
11216|B1|Avant de {me coucher}, je lis un peu.|me coucher;se coucher;coucher|Voordat ik naar bed ga, lees ik even.
# perfect
11217|A2|J'{ai mangé} une pizza hier soir.|v:manger;je|Ik heb gisteravond een pizza gegeten.
11218|A2|Nous {avons visité} le musée samedi dernier.|v:visiter;nous|We hebben afgelopen zaterdag het museum bezocht.
11219|A2|Elle {a fini} son travail.|v:finir;elle|Ze is klaar met haar werk.
11220|A2|Tu {as vu} mes clés ?|v:voir;tu|Heb je mijn sleutels gezien?
11221|A2|Ils {ont pris} le train de nuit.|v:prendre;ils|Ze hebben de nachttrein genomen.
11222|A2|Vous {avez fait} bon voyage ?|v:faire;vous|Hebt u een goede reis gehad?
11223|A2|J'{ai perdu} mon portefeuille.|v:perdre;je|Ik ben mijn portemonnee kwijt.
11224|A2|Il {n'a pas répondu} à mon message.|v:répondre;il;not|Hij heeft niet op mijn bericht geantwoord.
11225|B1|Elle {a ouvert} la fenêtre parce qu'elle avait chaud.|v:ouvrir;elle|Ze heeft het raam opengedaan omdat ze het warm had.
11226|B1|Non merci, nous {avons déjà mangé}.|o:avons/déjà/mangé|Nee, dank je, we hebben al gegeten.
11227|B1|Il {a plu} toute la nuit.|v:pleuvoir;il|Het heeft de hele nacht geregend.
11228|B1|J'{ai reçu} une lettre ce matin.|v:recevoir;je|Ik heb vanmorgen een brief gekregen.
# perfectetre
11229|A2|Elle {est partie} ce matin.|v:partir;elle|Ze is vanmorgen vertrokken.
11230|A2|Mon père {est né} à Bruxelles.|v:naître;il|Mijn vader is in Brussel geboren.
11231|A2|Mes parents {sont arrivés} hier.|v:arriver;ils|Mijn ouders zijn gisteren aangekomen.
11232|A2|Je {suis resté} à la maison tout le week-end.|v:rester;je|Ik ben het hele weekend thuisgebleven.
11233|A2|Ma grand-mère {est morte} en 2010.|v:mourir;elle|Mijn oma is in 2010 overleden.
11234|A2|Nous {sommes allés} au cinéma hier soir.|v:aller;nous|We zijn gisteravond naar de bioscoop gegaan.
11235|A2|Julie et Emma {sont venues} en voiture.|v:venir;elles|Julie en Emma zijn met de auto gekomen.
11236|A2|Le verre {est tombé} de la table.|v:tomber;il|Het glas is van de tafel gevallen.
11237|B1|Mes filles {se sont levées} tôt ce matin.|v:se lever;elles|Mijn dochters zijn vanmorgen vroeg opgestaan.
11238|B1|Elle {a} monté les valises dans la chambre.|a;est;s'est|Ze heeft de koffers naar de kamer gebracht.
11239|B1|Quand {êtes-vous arrivés} en France ?|êtes-vous arrivés;avez-vous arrivé;êtes-vous arriver|Wanneer zijn jullie in Frankrijk aangekomen?
11240|B1|Elle {est sortie} sans dire un mot.|v:sortir;elle|Ze ging zonder een woord te zeggen naar buiten.
# imperfect
11241|A2|Quand j'étais petit, nous {habitions} à la campagne.|v:habiter;nous|Toen ik klein was, woonden we op het platteland.
11242|A2|Avant, il {fumait} beaucoup.|v:fumer;il|Vroeger rookte hij veel.
11243|A2|Le soleil {brillait} et les oiseaux chantaient.|v:briller;il|De zon scheen en de vogels zongen.
11244|A2|À dix ans, je {jouais} au foot tous les jours.|v:jouer;je|Toen ik tien was, voetbalde ik elke dag.
11245|A2|Vous {aviez} un chien à l'époque ?|v:avoir;vous|Had u toen een hond?
11246|A2|Mes grands-parents {avaient} une ferme.|v:avoir;ils|Mijn grootouders hadden een boerderij.
11247|A2|Il {faisait} froid ce jour-là.|v:faire;il|Het was koud die dag.
11248|A2|Tu {étais} où hier soir ?|v:être;tu|Waar was je gisteravond?
11249|B1|Autrefois, les gens {écrivaient} des lettres.|v:écrire;ils|Vroeger schreven mensen brieven.
11250|B1|Nous {mangions} souvent chez ma tante quand j'étais enfant.|v:manger;nous|Toen ik kind was, aten we vaak bij mijn tante.
11251|B1|Enfant, elle {passait} tous ses étés en Bretagne.|v:passer;elle|Als kind bracht ze al haar zomers in Bretagne door.
11252|B1|Et si on {allait} au cinéma ce soir ?|v:aller;on|Zullen we vanavond naar de bioscoop gaan?
# pastchoice
11253|A2|Je {dormais} quand le téléphone a sonné.|dormais;ai dormi;dors|Ik sliep toen de telefoon ging.
11254|A2|Hier soir, nous {avons mangé} dans un restaurant italien.|avons mangé;mangions;mangeons|Gisteravond hebben we in een Italiaans restaurant gegeten.
11255|A2|Quand elle était petite, elle {avait} peur du noir.|avait;a eu;a|Toen ze klein was, was ze bang in het donker.
11256|A2|Il pleuvait quand nous {sommes enfin arrivés}.|sommes enfin arrivés;arrivions enfin;arrivons enfin|Het regende toen we eindelijk aankwamen.
11257|A2|Soudain, la porte {s'est ouverte}.|s'est ouverte;s'ouvrait;s'ouvrira|Opeens ging de deur open.
11258|A2|Avant, je {prenais} le bus tous les jours.|prenais;ai pris;prends|Vroeger nam ik elke dag de bus.
11259|A2|La semaine dernière, il {a acheté} une voiture.|a acheté;achetait;achète|Vorige week heeft hij een auto gekocht.
11260|A2|Elle {regardait} la télé quand je suis rentré.|regardait;a regardé;regarde|Ze zat tv te kijken toen ik thuiskwam.
11261|B1|Nous {attendions} le bus quand l'accident s'est produit.|attendions;avons attendu;attendons|We stonden op de bus te wachten toen het ongeluk gebeurde.
11262|B1|Il est entré, il a pris ses clés et il {est reparti}.|est reparti;repartait;repart|Hij kwam binnen, pakte zijn sleutels en ging weer weg.
11263|B1|Comme je n'{avais} pas d'argent, je suis rentré à pied.|avais;ai eu;ai|Omdat ik geen geld had, ben ik naar huis gelopen.
11264|B1|J'{ai vécu} cinq ans à Rome, puis je suis rentré en France.|ai vécu;vivais;vis|Ik heb vijf jaar in Rome gewoond en ben daarna teruggegaan naar Frankrijk.
# future
11265|A2|Demain, il {fera} beau dans toute la France.|v:faire;il|Morgen is het in heel Frankrijk mooi weer.
11266|A2|Je t'{appellerai} ce soir.|v:appeler;je|Ik bel je vanavond.
11267|A2|Nous {partirons} en vacances en août.|v:partir;nous|We gaan in augustus op vakantie.
11268|A2|Un jour, j'{aurai} une maison au bord de la mer.|v:avoir;je|Op een dag heb ik een huis aan zee.
11269|A2|Vous {pourrez} entrer après dix heures.|v:pouvoir;vous|U kunt na tien uur naar binnen.
11270|A2|Elle {sera} médecin dans deux ans.|v:être;elle|Over twee jaar is ze arts.
11271|A2|Tu {verras}, c'est facile !|v:voir;tu|Je zult zien dat het makkelijk is!
11272|A2|Les travaux {finiront} en juin.|v:finir;ils|De werkzaamheden zijn in juni klaar.
11273|B1|Quand tu {seras} grand, tu comprendras.|seras;es;étais|Als je groot bent, zul je het begrijpen.
11274|B1|Je {n'oublierai jamais ce voyage}.|o:n'oublierai/jamais/ce voyage|Ik zal deze reis nooit vergeten.
11275|B1|Ils {enverront} les documents la semaine prochaine.|v:envoyer;ils|Ze sturen de documenten volgende week.
11276|B1|Il {faudra} attendre une heure.|v:falloir;il|We zullen een uur moeten wachten.
# imperative
11277|A2|{écoute} ta mère !|v:écouter;tu|Luister naar je moeder!
11278|A2|{fermez} la porte, s'il vous plaît.|v:fermer;vous|Doe de deur dicht, alstublieft.
11279|A2|Il fait beau. {allons} tous ensemble à la plage !|v:aller;nous|Het is mooi weer. Laten we met z'n allen naar het strand gaan!|allez
11280|A2|Ne {mange} pas avec tes doigts !|v:manger;tu|Eet niet met je vingers!
11281|A2|{prenez} votre temps, monsieur.|v:prendre;vous|Neem de tijd, meneer.
11282|A2|{fais} tes devoirs !|v:faire;tu|Maak je huiswerk!
11283|A2|{soyez} prudents sur la route, les enfants !|v:être;vous|Wees voorzichtig onderweg, kinderen!
11284|A2|{donne-moi} ton numéro.|donne-moi;me donne;donnes-moi|Geef me je nummer.
11285|B1|{assieds-toi} à côté de moi.|assieds-toi;t'assieds;assieds-tu|Kom naast me zitten.
11286|B1|Ne {t'inquiète} pas, tout va bien.|t'inquiète;inquiète-toi;s'inquiète|Maak je geen zorgen, alles gaat goed.
11287|B1|N'{ayez} pas peur, madame, il est gentil.|v:avoir;vous|Wees niet bang, mevrouw, hij is lief.
11288|B1|Ce livre est super. {lis-le} !|lis-le;le lis;lis-lui|Dit boek is geweldig. Lees het!
# object
11289|A2|Tu connais Paul ? – Oui, je {le} connais bien.|le;lui;la|Ken je Paul? – Ja, ik ken hem goed.
11290|A2|J'adore cette chanson. Je {l'écoute} tous les jours.|l'écoute;lui écoute;la écoute|Ik ben dol op dit liedje. Ik luister er elke dag naar.
11291|A2|C'est l'anniversaire de ma mère. Je {lui} téléphone ce soir.|lui;la;elle|Mijn moeder is jarig. Ik bel haar vanavond.
11292|A2|Où sont les clés ? – Je ne {les} trouve pas.|les;leur;la|Waar zijn de sleutels? – Ik kan ze niet vinden.
11293|A2|Mes parents habitent loin, mais je {leur} écris souvent.|leur;les;lui|Mijn ouders wonen ver weg, maar ik schrijf hun vaak.
11294|A2|Dis-moi, tu {m'aimes} ?|m'aimes;me aimes;aimes moi|Zeg eens, hou je van me?
11295|A2|Viens avec {moi} !|moi;me;je|Ga met me mee!
11296|A2|Nous avons un problème. Vous pouvez {nous} aider ?|nous;nos;leur|We hebben een probleem. Kunt u ons helpen?
11297|B1|Cette robe est belle. Je vais {l'acheter}.|l'acheter;la acheter;lui acheter|Deze jurk is mooi. Ik ga hem kopen.
11298|B1|J'ai vu ton frère hier et je {lui ai parlé}.|o:lui/ai/parlé|Ik heb je broer gisteren gezien en met hem gepraat.
11299|B1|Mes amis sont en retard. On commence sans {eux} ?|eux;ils;les|Mijn vrienden zijn te laat. Beginnen we zonder hen?
11300|B1|Le dernier film de Dany Boon ? Je {ne l'ai pas vu}.|o:ne/l'ai/pas/vu|De laatste film van Dany Boon? Die heb ik niet gezien.
# yen
11301|A2|Tu vas à la piscine ? – Oui, j'{y} vais ce soir.|y;en;lui|Ga je naar het zwembad? – Ja, ik ga er vanavond heen.
11302|A2|Tu veux du café ? – Oui, j'{en} veux bien.|en;y;lui|Wil je koffie? – Ja, graag.
11303|A2|Vous avez des enfants ? – Oui, nous {en} avons trois.|en;y;les|Hebt u kinderen? – Ja, we hebben er drie.
11304|A2|Elle est au bureau ? – Non, elle n'{y} est pas.|y;en;lui|Is ze op kantoor? – Nee, ze is er niet.
11305|A2|Il reste du gâteau. Tu {en} veux un morceau ?|en;y;le|Er is nog taart. Wil je er een stuk van?
11306|A2|J'aime Paris. J'{y} habite depuis dix ans.|y;en;lui|Ik hou van Parijs. Ik woon er al tien jaar.
11307|A2|Des pommes ? Je n'{en} ai pas acheté.|en;y;leur|Appels? Die heb ik niet gekocht.
11308|A2|Le film commence bientôt. Allons-{y} !|y;en;lui|De film begint zo. Laten we gaan!
11309|B1|Tu penses à ton avenir ? – Oui, j'{y} pense souvent.|y;en;lui|Denk je aan je toekomst? – Ja, daar denk ik vaak aan.
11310|B1|Ce projet est important pour lui. Il {en} parle tout le temps.|en;y;le|Dit project is belangrijk voor hem. Hij praat er de hele tijd over.
11311|B1|J'ai trop de livres. Je vais {en donner} quelques-uns.|en donner;y donner;les donner|Ik heb te veel boeken. Ik ga er een paar weggeven.
11312|B1|Tu te souviens de ce jour ? – Oui, je {m'en souviens} très bien.|m'en souviens;me le souviens;m'y souviens|Herinner je je die dag? – Ja, die herinner ik me heel goed.
# comparison
11313|A2|Paris est plus grand {que} Lyon.|que;de;comme|Parijs is groter dan Lyon.
11314|A2|Ma sœur est {aussi} grande que moi.|aussi;autant;comme|Mijn zus is even lang als ik.
11315|A2|Ce restaurant est {meilleur} que l'autre.|meilleur;mieux;plus bon|Dit restaurant is beter dan het andere.
11316|A2|Elle chante {mieux} que moi.|mieux;meilleure;plus bien|Ze zingt beter dan ik.
11317|A2|C'est {la plus belle} ville du monde.|la plus belle;plus belle;la plus beau|Het is de mooiste stad van de wereld.
11318|A2|Le bus coûte deux euros et le train dix euros. Le bus est {moins} cher.|moins;plus;aussi|De bus kost twee euro en de trein tien euro. De bus is goedkoper.
11319|A2|C'est le plus vieux bâtiment {de} la ville.|de;à;en|Het is het oudste gebouw van de stad.
11320|A2|J'ai {autant} de travail que toi.|autant;aussi;même|Ik heb evenveel werk als jij.
11321|B1|C'est {le meilleur} film de l'année.|le meilleur;le mieux;le plus bon|Het is de beste film van het jaar.
11322|B1|Il y a {plus de} vingt élèves dans la classe.|plus de;plus que;plus des|Er zitten meer dan twintig leerlingen in de klas.
11323|B1|Plus tu pratiques, {plus c'est} facile.|plus c'est;c'est plus;le plus c'est|Hoe meer je oefent, hoe makkelijker het wordt.
11324|B1|De toute l'équipe, c'est elle qui travaille {le plus}.|le plus;la plus;les plus|Van het hele team werkt zij het meest.
# morenegation
11325|A2|Elle est végétarienne : elle ne mange {jamais} de viande.|jamais;rien;personne|Ze is vegetariër: ze eet nooit vlees.
11326|A2|Tout le monde dort. Il n'y a {personne} dans la rue.|personne;aucun;jamais|Iedereen slaapt. Er is niemand op straat.
11327|A2|J'ai tout mangé. Il ne reste {rien}.|rien;personne;jamais|Ik heb alles opgegeten. Er is niets over.
11328|A2|Elle ne fume {plus} : elle a arrêté l'an dernier.|plus;encore;rien|Ze rookt niet meer: ze is vorig jaar gestopt.
11329|A2|{personne} n'est venu à la réunion.|personne;rien;jamais|Er is niemand naar de vergadering gekomen.
11330|A2|Il faisait noir. Je n'ai {rien vu}.|rien vu;vu rien;pas rien vu|Het was donker. Ik heb niets gezien.
11331|A2|Il n'est {pas encore} arrivé, mais il sera là dans cinq minutes.|pas encore;plus;encore pas|Hij is er nog niet, maar hij is er over vijf minuten.
11332|A2|Je {n'ai jamais mangé} d'escargots.|o:n'ai/jamais/mangé|Ik heb nog nooit slakken gegeten.
11333|B1|Où est-il ? Je n'ai {aucune} idée.|aucune;aucun;rien|Waar is hij? Ik heb geen idee.
11334|B1|{rien} ne va aujourd'hui ! J'ai raté mon bus et perdu mes clés.|rien;personne;aucun|Niets gaat goed vandaag! Ik heb mijn bus gemist en mijn sleutels verloren.
11335|B1|Le bureau était vide. Je {n'ai vu personne}.|o:n'ai/vu/personne|Het kantoor was leeg. Ik heb niemand gezien.
11336|B1|Elle n'a {que} dix euros : c'est tout ce qui lui reste.|que;seulement;rien|Ze heeft maar tien euro: dat is alles wat ze nog heeft.
# relative
11337|A2|La femme {qui} parle est ma professeure.|qui;que;où|De vrouw die praat, is mijn docente.
11338|A2|Le film {que} j'ai vu était super.|que;qui;où|De film die ik heb gezien, was geweldig.
11339|A2|C'est la ville {où} je suis né.|où;que;qui|Dit is de stad waar ik geboren ben.
11340|A2|J'ai un ami {qui} habite à Londres.|qui;que;où|Ik heb een vriend die in Londen woont.
11341|A2|Le gâteau {que} tu as fait est délicieux.|que;qui;dont|De taart die je hebt gemaakt, is heerlijk.
11342|A2|C'est un livre {qui} explique tout.|qui;que;où|Het is een boek dat alles uitlegt.
11343|A2|Le restaurant {où} nous mangeons ce soir est tout près.|où;que;qui|Het restaurant waar we vanavond eten, is vlakbij.
11344|A2|Les gens {que} je connais ici sont gentils.|que;qui;où|De mensen die ik hier ken, zijn aardig.
11345|B1|Le jour {où} il est parti, il pleuvait.|où;qui;dont|De dag waarop hij vertrok, regende het.
11346|B1|La personne {qu'il} cherche n'est pas là.|qu'il;qui;que il|De persoon die hij zoekt, is er niet.
11347|B1|C'est toi {qui as} raison.|qui as;qui a;que as|Jij hebt gelijk.
11348|B1|Voilà la maison {dont} je rêve.|dont;que;où|Dat is het huis waar ik van droom.
# adverb
11349|A2|Elle parle {bien} français.|bien;bon;bonne|Ze spreekt goed Frans.
11350|A2|Ce fromage a un {bon} goût.|bon;bien;bonne|Deze kaas smaakt goed.
11351|A2|Parlez plus {lentement}, s'il vous plaît.|w:lent|Praat wat langzamer, alstublieft.
11352|A2|Mon père conduit {prudemment}.|w:prudent|Mijn vader rijdt voorzichtig.
11353|A2|J'ai {mal} dormi cette nuit.|mal;mauvais;mauvaise|Ik heb vannacht slecht geslapen.
11354|A2|{heureusement}, tout le monde va bien.|w:heureux|Gelukkig is iedereen in orde.
11355|A2|Tu marches trop {vite} ! Attends-moi.|vite;rapide;vitement|Je loopt te snel! Wacht op me.
11356|A2|Je mange {rarement} au restaurant.|w:rare|Ik eet zelden in een restaurant.
11357|B1|Il est {vraiment} gentil.|w:vrai|Hij is echt aardig.
11358|B1|Merci pour le repas, nous avons {bien mangé}.|bien mangé;bon mangé;mangé bon|Bedankt voor het eten, we hebben lekker gegeten.
11359|B1|Elle a répondu {gentiment} à toutes mes questions.|w:gentil|Ze heeft vriendelijk op al mijn vragen geantwoord.
11360|B1|Il est {absolument} nécessaire de réserver.|w:absolu|Het is absoluut nodig om te reserveren.
# forsince
11361|A2|J'habite ici {depuis} trois ans.|depuis;il y a;dans|Ik woon hier al drie jaar.
11362|A2|Il est arrivé {il y a} une heure.|il y a;dans;pendant|Hij is een uur geleden aangekomen.
11363|A2|Vite ! Le train part {dans} dix minutes.|dans;il y a;depuis|Snel! De trein vertrekt over tien minuten.
11364|A2|Nous avons attendu {pendant} deux heures.|pendant;depuis;il y a|We hebben twee uur gewacht.
11365|A2|Elle travaille ici {depuis} 2019.|depuis;pendant;il y a|Ze werkt hier sinds 2019.
11366|A2|C'est un petit livre : je l'ai lu {en} deux heures.|en;depuis;il y a|Het is een dun boek: ik heb het in twee uur uitgelezen.
11367|A2|Je l'ai vu {il y a} deux jours.|il y a;dans;depuis|Ik heb hem twee dagen geleden gezien.
11368|A2|Quoi ? Elle est {déjà} partie ? Il est seulement huit heures !|déjà;hier;depuis|Wat? Is ze al weg? Het is pas acht uur!
11369|B1|Il pleut {depuis} ce matin.|depuis;pendant;il y a|Het regent al sinds vanmorgen.
11370|B1|Demain, nous partons {pour} deux semaines au Canada.|pour;depuis;il y a|Morgen vertrekken we voor twee weken naar Canada.
11371|B1|{ça fait} deux ans que je ne l'ai pas vue.|ça fait;depuis;pendant|Ik heb haar al twee jaar niet gezien.
11372|B1|Depuis {quand} apprenez-vous le français ? – Depuis janvier.|quand;où;combien|Sinds wanneer leert u Frans? – Sinds januari.
# connector
11373|A2|Je reste à la maison {parce que} je suis malade.|parce que;donc;mais|Ik blijf thuis omdat ik ziek ben.
11374|A2|Il pleut, {donc} je prends mon parapluie.|donc;parce que;mais|Het regent, dus ik neem mijn paraplu mee.
11375|A2|J'aime cette robe, {mais} elle est trop chère.|mais;donc;car|Ik vind deze jurk mooi, maar hij is te duur.
11376|A2|Tu veux du thé {ou} du café ?|ou;où;mais|Wil je thee of koffie?
11377|A2|J'économise {pour} acheter une voiture.|pour;parce que;de|Ik spaar om een auto te kopen.
11378|A2|Lave-toi les mains {avant de} manger.|avant de;avant;avant que|Was je handen voordat je gaat eten.
11379|A2|{quand} je suis arrivé, il dormait.|quand;pendant;pour|Toen ik aankwam, sliep hij.
11380|A2|Le vol est annulé {à cause de} la neige.|à cause de;parce que;grâce à|De vlucht is geannuleerd vanwege de sneeuw.
11381|B1|{grâce à} ton aide, j'ai réussi l'examen.|grâce à;à cause de;parce que|Dankzij jouw hulp ben ik geslaagd voor het examen.
11382|B1|{après avoir} mangé, il fait la sieste.|après avoir;après;après être|Nadat hij heeft gegeten, doet hij een dutje.
11383|B1|Il écoute de la musique {pendant que} je travaille.|pendant que;pendant;depuis|Hij luistert naar muziek terwijl ik werk.
11384|B1|{puisque} tu es là, aide-moi !|puisque;donc;pour|Nu je er toch bent, help me even!
# polite
11385|A2|Je {voudrais} un café, s'il vous plaît.|v:vouloir;je|Ik wil graag een kop koffie, alstublieft.
11386|A2|{pourriez-vous} m'aider, s'il vous plaît ?|v:pouvoir;vous;?|Zou u me kunnen helpen, alstublieft?
11387|A2|Bonjour, j'{aimerais} réserver une table.|v:aimer;je|Goedendag, ik zou graag een tafel reserveren.
11388|A2|Nous {voudrions} payer, s'il vous plaît.|v:vouloir;nous|We willen graag betalen, alstublieft.
11389|A2|{auriez-vous} une chambre libre ?|v:avoir;vous;?|Hebt u misschien een kamer vrij?
11390|A2|Tu {pourrais} fermer la fenêtre ?|v:pouvoir;tu|Zou je het raam dicht kunnen doen?
11391|A2|Tu as de la fièvre. Tu {devrais} voir un médecin.|v:devoir;tu|Je hebt koorts. Je zou naar een dokter moeten gaan.
11392|A2|Est-ce que vous {pourriez} répéter ?|v:pouvoir;vous|Zou u dat kunnen herhalen?
11393|B1|Il {faudrait} partir plus tôt demain.|v:falloir;il|We zouden morgen eerder moeten vertrekken.
11394|B1|{serait-il} possible de changer de chambre ?|v:être;il;?|Zou het mogelijk zijn om van kamer te wisselen?
11395|B1|Ça te {dirait} d'aller au cinéma ?|v:dire;il|Zou je zin hebben om naar de bioscoop te gaan?
11396|B1|Vous {feriez} mieux d'attendre un peu.|v:faire;vous|U kunt beter even wachten.
# pluperfect
11397|B1|Quand je suis arrivé à la gare, le train {était déjà parti}.|o:était/déjà/parti|Toen ik op het station aankwam, was de trein al vertrokken.
11398|B1|Il a retrouvé les clés qu'il {avait perdues}.|avait perdues;a perdues;perdait|Hij heeft de sleutels teruggevonden die hij kwijt was geraakt.
11399|B1|Elle était contente parce qu'elle {avait réussi} son examen la veille.|v:réussir;elle|Ze was blij omdat ze de dag ervoor voor haar examen was geslaagd.
11400|B1|Nous n'avions pas faim : nous {avions mangé} une heure plus tôt.|v:manger;nous|We hadden geen honger: we hadden een uur eerder gegeten.
11401|B1|J'ai compris trop tard que j'{avais oublié} mon passeport.|v:oublier;je|Ik begreep te laat dat ik mijn paspoort was vergeten.
11402|B1|Les enfants étaient fatigués, car ils {avaient joué} dehors toute la journée.|v:jouer;ils|De kinderen waren moe, want ze hadden de hele dag buiten gespeeld.
11403|B1|Quand nous sommes sortis, la neige {avait fondu}.|v:fondre;elle|Toen we naar buiten gingen, was de sneeuw gesmolten.
11404|B1|Tu m'as rendu le livre que je t'{avais prêté} l'année d'avant.|v:prêter;je|Je gaf me het boek terug dat ik je het jaar ervoor had geleend.
11405|B2|Elle ne savait pas que ses parents {s'étaient connus} à Vienne.|v:se connaître;ils|Ze wist niet dat haar ouders elkaar in Wenen hadden leren kennen.
11406|B2|Il {n'avait jamais vu} la mer avant ce voyage.|o:n'avait/jamais/vu|Hij had vóór die reis nog nooit de zee gezien.
11407|B2|À huit heures, les derniers invités {n'étaient pas encore arrivés}.|o:n'étaient/pas/encore/arrivés|Om acht uur waren de laatste gasten nog niet aangekomen.
11408|B2|Dès qu'il {avait fini} de manger, il sortait fumer.|v:finir;il|Zodra hij klaar was met eten, ging hij altijd buiten roken.
# conditional
11409|B1|À ta place, je {parlerais} au directeur.|v:parler;je|Als ik jou was, zou ik met de directeur praten.
11410|B1|Dans un monde idéal, tout le monde {aurait} assez à manger.|v:avoir;il|In een ideale wereld zou iedereen genoeg te eten hebben.
11411|B1|Sans toi, nous {serions} perdus.|v:être;nous|Zonder jou zouden we verloren zijn.
11412|B1|Il m'a promis qu'il {viendrait}.|v:venir;il|Hij heeft me beloofd dat hij zou komen.
11413|B1|Avec plus d'argent, ils {achèteraient} une maison.|v:acheter;ils|Met meer geld zouden ze een huis kopen.
11414|B1|Vous {devriez} faire plus de sport.|v:devoir;vous|U zou meer moeten sporten.
11415|B1|Moi, à ta place, je {ne dirais rien}.|o:ne/dirais/rien|Als ik jou was, zou ik niets zeggen.
11416|B1|Qu'est-ce que tu {ferais} avec un million d'euros ?|v:faire;tu|Wat zou je doen met een miljoen euro?
11417|B2|Selon la presse, le ministre {serait} malade.|v:être;il|Volgens de pers zou de minister ziek zijn.
11418|B2|Je savais que vous {comprendriez} un jour.|v:comprendre;vous|Ik wist dat u het ooit zou begrijpen.
11419|B2|Même avec une carte, on {se perdrait} dans cette forêt.|v:se perdre;on|Zelfs met een kaart zouden we in dit bos verdwalen.
11420|B2|Le président {aurait} l'intention de démissionner, d'après une source anonyme.|v:avoir;il|Volgens een anonieme bron zou de president van plan zijn af te treden.
# ifclause
11421|B1|Si j'{avais} le temps, je lirais davantage.|avais;aurais;aurai|Als ik tijd had, zou ik meer lezen.
11422|B1|S'il fait beau demain, nous {irons} à la plage.|irons;irions;allions|Als het morgen mooi weer is, gaan we naar het strand.
11423|B1|Si tu {viens} ce soir, apporte du vin.|viens;viendras;viendrais|Als je vanavond komt, neem dan wijn mee.
11424|B1|Si nous étions riches, nous {voyagerions} toute l'année.|voyagerions;voyagions;voyagerons|Als we rijk waren, zouden we het hele jaar reizen.
11425|B1|Si vous {avez} des questions, appelez-moi.|avez;aurez;auriez|Als u vragen hebt, bel me dan.
11426|B1|Je {changerais} de travail si je pouvais.|changerais;changeais;changerai|Ik zou van baan veranderen als ik kon.
11427|B1|Que ferais-tu si tu {gagnais} au loto ?|gagnais;gagnerais;gagneras|Wat zou je doen als je de loterij won?
11428|B1|Si le bus n'{arrive} pas bientôt, je prendrai un taxi.|arrive;arrivera;arriverait|Als de bus niet snel komt, neem ik een taxi.
11429|B2|Elle m'aiderait si elle {savait} comment faire.|savait;saurait;saura|Ze zou me helpen als ze wist hoe het moest.
11430|B2|S'il {neigeait} en juillet, tout le monde serait surpris.|neigeait;neigerait;neigera|Als het in juli sneeuwde, zou iedereen verbaasd zijn.
11431|B2|Il fait comme s'il ne me {connaissait} pas.|connaissait;connaîtrait;connaîtra|Hij doet alsof hij me niet kent.
11432|B2|Je ne sais pas encore s'il {viendra} demain.|viendra;vienne;venait|Ik weet nog niet of hij morgen komt.
# subjunctive
11433|B1|Il faut que tu {fasses} attention.|v:faire;tu|Je moet opletten.
11434|B1|Je veux que vous {soyez} heureux.|v:être;vous|Ik wil dat jullie gelukkig zijn.
11435|B1|Il faut que nous {partions} avant midi.|v:partir;nous|We moeten voor twaalf uur weg.
11436|B1|Mes parents veulent que j'{aille} à l'université.|v:aller;je|Mijn ouders willen dat ik naar de universiteit ga.
11437|B1|Il est important qu'elle {prenne} ses médicaments.|v:prendre;elle|Het is belangrijk dat ze haar medicijnen neemt.
11438|B1|Je suis content que tu {viennes} demain.|v:venir;tu|Ik ben blij dat je morgen komt.
11439|B1|Il vaut mieux qu'ils {finissent} aujourd'hui.|v:finir;ils|Ze kunnen het beter vandaag afmaken.
11440|B1|J'ai peur qu'il {soit} malade.|v:être;il|Ik ben bang dat hij ziek is.
11441|B2|Je doute qu'ils {aient} assez d'argent.|v:avoir;ils|Ik betwijfel of ze genoeg geld hebben.
11442|B2|Le professeur exige que nous {sachions} ces verbes par cœur.|v:savoir;nous|De docent eist dat we deze werkwoorden uit ons hoofd kennen.
11443|B2|Il est possible qu'il {pleuve} ce soir.|v:pleuvoir;il|Het kan zijn dat het vanavond regent.
11444|B2|Ça m'étonnerait qu'elle {puisse} venir.|v:pouvoir;elle|Het zou me verbazen als ze kan komen.
# subjchoice
11445|B1|Je pense que tu {as} raison.|as;aies;ayez|Ik denk dat je gelijk hebt.
11446|B1|Il faut que je {sois} là à huit heures.|sois;suis;serai|Ik moet er om acht uur zijn.
11447|B1|J'espère que vous {allez} bien.|allez;alliez;ailliez|Ik hoop dat het goed met u gaat.
11448|B1|Elle veut que je lui {dise} la vérité.|dise;dis;dirai|Ze wil dat ik haar de waarheid vertel.
11449|B1|Je sais que Paul {est} malade.|est;soit;ait|Ik weet dat Paul ziek is.
11450|B1|Je suis triste que tu {partes} déjà.|partes;pars;partiras|Ik ben verdrietig dat je al weggaat.
11451|B1|Il est évident qu'il {ment}.|ment;mente;mentir|Het is duidelijk dat hij liegt.
11452|B1|Il est dommage que vous ne {puissiez} pas rester.|puissiez;pouvez;pourrez|Het is jammer dat u niet kunt blijven.
11453|B2|Il est probable qu'il {viendra} demain.|viendra;vienne;soit venu|Waarschijnlijk komt hij morgen.
11454|B2|Je trouve qu'il {fait} trop chaud ici.|fait;fasse;faire|Ik vind het hier te warm.
11455|B2|Nous attendons qu'il {fasse} jour pour partir.|fasse;fait;fera|We wachten tot het licht is om te vertrekken.
11456|B2|Je cherche quelqu'un qui {sache} réparer les vélos. Tu connais peut-être quelqu'un ?|sache;saches;savait|Ik zoek iemand die fietsen kan repareren. Ken jij misschien iemand?
# dont
11457|B1|C'est le livre {dont} tout le monde parle.|dont;que;où|Dit is het boek waar iedereen het over heeft.
11458|B1|L'ami {avec qui} je voyage s'appelle Marc.|avec qui;avec que;avec quoi|De vriend met wie ik reis, heet Marc.
11459|B1|J'ai trouvé l'outil {dont} j'ai besoin.|dont;que;où|Ik heb het gereedschap gevonden dat ik nodig heb.
11460|B1|Le film {dont} je me souviens le mieux est un vieux film italien.|dont;que;qui|De film die ik me het best herinner, is een oude Italiaanse film.
11461|B1|La collègue {à qui} j'ai écrit ne répond pas.|à qui;que;dont|De collega aan wie ik heb geschreven, antwoordt niet.
11462|B1|Voici la chaise {sur laquelle} il était assis.|sur laquelle;sur lequel;sur que|Dit is de stoel waarop hij zat.
11463|B1|Je connais une fille {dont} le père est pilote.|dont;que;qui|Ik ken een meisje van wie de vader piloot is.
11464|B1|Les gens {chez qui} nous habitons sont très gentils.|chez qui;chez que;dont|De mensen bij wie we wonen, zijn erg aardig.
11465|B2|Il a trois enfants, {dont} deux filles.|dont;que;desquels|Hij heeft drie kinderen, onder wie twee dochters.
11466|B2|La façon {dont} il parle m'énerve.|dont;que;où|De manier waarop hij praat, ergert me.
11467|B2|C'est une décision {dont} elle est fière.|dont;que;à laquelle|Het is een beslissing waar ze trots op is.
11468|B2|Le stylo {avec lequel} j'écris ne marche plus.|avec lequel;avec laquelle;avec que|De pen waarmee ik schrijf, doet het niet meer.
# twopronouns
11469|B1|Tu lui as donné le livre ? – Oui, je {le lui} ai donné.|le lui;lui le;le leur|Heb je haar het boek gegeven? – Ja, ik heb het haar gegeven.
11470|B1|J'aime cette photo. Tu {me la} donnes ?|me la;la me;me le|Ik vind deze foto mooi. Geef je hem aan mij?
11471|B1|Il y a du gâteau. Je {t'en} donne un morceau ?|t'en;en te;te le|Er is taart. Zal ik je een stuk geven?
11472|B1|Mes parents veulent voir les photos. Je {les leur} montre demain.|les leur;leur les;les lui|Mijn ouders willen de foto's zien. Ik laat ze hun morgen zien.
11473|B1|C'est mon secret. Ne {le lui} dis pas !|le lui;lui le;leur le|Het is mijn geheim. Vertel het haar niet!
11474|B1|J'ai besoin de ce dossier. Donnez-{le-moi} !|le-moi;moi-le;le-me|Ik heb dit dossier nodig. Geef het me!
11475|B1|Il cherche ses clés. Je {les lui} ai données hier.|les lui;lui les;les leur|Hij zoekt zijn sleutels. Ik heb ze hem gisteren gegeven.
11476|B1|Vos billets ? Je {vous les} envoie ce soir.|vous les;les vous;vous leur|Uw kaartjes? Ik stuur ze u vanavond.
11477|B2|Elle voulait des conseils et je {lui en ai donné}.|o:lui/en/ai/donné|Ze wilde advies en dat heb ik haar gegeven.
11478|B2|Si tu ne comprends pas la règle, je peux {te l'expliquer}.|te l'expliquer;l'expliquer te;te lui expliquer|Als je de regel niet begrijpt, kan ik hem je uitleggen.
11479|B2|Emmène les enfants au zoo ! – Je {les y} emmène dimanche.|les y;y les;leur y|Neem de kinderen mee naar de dierentuin! – Ik neem ze er zondag mee naartoe.
11480|B2|S'il reste du pain, donnez-{m'en} un peu.|m'en;moi-en;en-moi|Als er nog brood is, geef me er dan een beetje van.
# partagreement
11481|B1|Les pommes que j'ai {achetées} sont très bonnes.|achetées;acheté;achetés|De appels die ik heb gekocht, zijn erg lekker.
11482|B1|J'ai {acheté} des pommes.|acheté;achetées;achetés|Ik heb appels gekocht.
11483|B1|Ma sœur est {allée} à Rome.|allée;allé;allés|Mijn zus is naar Rome gegaan.
11484|B1|Ta lettre ? Je l'ai {reçue} hier.|reçue;reçu;reçus|Je brief? Die heb ik gisteren gekregen.
11485|B1|Elles se sont {levées} tard.|levées;levé;levés|Ze zijn laat opgestaan.
11486|B1|Ces photos, je les ai {prises} en Italie.|prises;pris;prise|Deze foto's heb ik in Italië gemaakt.
11487|B1|Nous avons {vu} deux amies de Julie.|vu;vues;vus|We hebben twee vriendinnen van Julie gezien.
11488|B1|La chanson qu'il a {écrite} passe à la radio.|écrite;écrit;écrits|Het liedje dat hij heeft geschreven, is op de radio.
11489|B2|Elle s'est {lavé} les mains.|lavé;lavée;lavées|Ze heeft haar handen gewassen.
11490|B2|Quelles villes avez-vous {visitées} ?|visitées;visité;visités|Welke steden hebt u bezocht?
11491|B2|Ils se sont {parlé} pendant des heures.|parlé;parlés;parlées|Ze hebben urenlang met elkaar gepraat.
11492|B2|Des cerises ? J'en ai {mangé} beaucoup.|mangé;mangées;mangés|Kersen? Daar heb ik er veel van gegeten.
# passive
11493|B1|Ce pont {a été construit} en 1890.|a été construit;est été construit;a construit|Deze brug is in 1890 gebouwd.
11494|B1|La souris {est mangée} par le chat.|est mangée;est mangé;a mangé|De muis wordt door de kat opgegeten.
11495|B1|Cette tour est {visitée} chaque année par des milliers de touristes.|visitée;visité;visitées|Deze toren wordt elk jaar door duizenden toeristen bezocht.
11496|B1|Le tableau a été volé {par} deux hommes.|par;pour;avec|Het schilderij is door twee mannen gestolen.
11497|B1|Les résultats {seront publiés} lundi prochain.|seront publiés;seront publié;auront publié|De resultaten worden volgende week maandag bekendgemaakt.
11498|B1|Ici, {on parle} anglais.|on parle;on parlent;est parlé|Hier wordt Engels gesproken.
11499|B1|La lettre {a été écrite} par ma grand-mère.|a été écrite;a été écrit;a écrite|De brief is door mijn oma geschreven.
11500|B1|Ce mot {s'écrit} avec deux « l ».|s'écrit;écrit;est écrire|Dit woord schrijf je met twee l'en.
11501|B2|Pendant la visite, les enfants {étaient surveillés} par un gardien.|étaient surveillés;étaient surveillé;avaient surveillé|Tijdens het bezoek werden de kinderen door een bewaker in de gaten gehouden.
11502|B2|Cette maison {va être vendue} le mois prochain.|o:va/être/vendue|Dit huis wordt volgende maand verkocht.
11503|B2|Le professeur est aimé {de} tous ses élèves.|de;à;avec|De docent is geliefd bij al zijn leerlingen.
11504|B2|Le projet doit {être terminé} avant vendredi.|être terminé;terminer;avoir terminé|Het project moet voor vrijdag klaar zijn.
# reported
11505|B1|Il dit {qu'il est} fatigué.|qu'il est;que il est;s'il est|Hij zegt dat hij moe is.
11506|B1|Elle me demande {si} je suis marié.|si;que;est-ce que|Ze vraagt me of ik getrouwd ben.
11507|B1|Je ne sais pas {où il habite}.|o:où/il/habite|Ik weet niet waar hij woont.
11508|B1|Il m'a demandé {ce que} je faisais.|ce que;qu'est-ce que;que|Hij vroeg me wat ik aan het doen was.
11509|B1|Dis-lui {de} venir à cinq heures.|de;à;si|Zeg tegen hem dat hij om vijf uur moet komen.
11510|B1|« Je suis malade. » → Hier, elle a dit qu'elle {était} malade.|était;soit;serait été|"Ik ben ziek." → Gisteren zei ze dat ze ziek was.
11511|B1|« Je viendrai demain. » → Il avait dit qu'il {viendrait} le lendemain.|viendrait;viendra;vienne|"Ik kom morgen." → Hij had gezegd dat hij de volgende dag zou komen.
11512|B1|Le médecin lui a dit {de ne pas fumer}.|o:de/ne/pas/fumer|De dokter heeft hem gezegd dat hij niet mag roken.
11513|B2|« J'ai perdu mes clés. » → Il a expliqué qu'il {avait perdu} ses clés.|avait perdu;perdrait;ait perdu|"Ik ben mijn sleutels kwijt." → Hij legde uit dat hij zijn sleutels kwijt was.
11514|B2|« Que se passe-t-il ? » → Elle voulait savoir {ce qui} se passait.|ce qui;ce que;qu'est-ce qui|"Wat is er aan de hand?" → Ze wilde weten wat er aan de hand was.
11515|B2|« Tu pars demain ? » → Elle m'a demandé si je partais {le lendemain}.|le lendemain;la veille;hier|"Ga je morgen weg?" → Ze vroeg me of ik de volgende dag wegging.
11516|B2|« Je l'ai vu hier. » → Il a dit qu'il l'avait vu {la veille}.|la veille;le lendemain;demain|"Ik heb hem gisteren gezien." → Hij zei dat hij hem de dag ervoor had gezien.
# gerund
11517|B1|Il écoute la radio en {travaillant}.|v:travailler;il|Hij luistert naar de radio terwijl hij werkt.
11518|B1|Elle s'est cassé la jambe {en faisant} du ski.|en faisant;en faire;à faire|Ze heeft haar been gebroken bij het skiën.
11519|B1|En {lisant} beaucoup, on apprend du vocabulaire.|v:lire;on|Door veel te lezen leer je woorden.
11520|B1|Ne parle pas en {mangeant} !|v:manger;tu|Praat niet terwijl je eet!
11521|B1|Il est entré {en chantant}.|en chantant;à chanter;en chanter|Hij kwam zingend binnen.
11522|B1|En {prenant} le métro, vous arriverez plus vite.|v:prendre;vous|Als u de metro neemt, bent u er sneller.
11523|B1|Elle a maigri en {faisant} du sport.|v:faire;elle|Ze is afgevallen door te sporten.
11524|B1|J'ai trouvé cette photo en {rangeant} ma chambre.|v:ranger;je|Ik vond deze foto toen ik mijn kamer opruimde.
11525|B2|Tout en {étant} riche, il vit très simplement.|v:être;il|Hoewel hij rijk is, leeft hij heel eenvoudig.
11526|B2|C'est en {forgeant} qu'on devient forgeron.|v:forger;on|Oefening baart kunst.
11527|B2|En {sachant} cela, tu aurais dû m'appeler.|v:savoir;tu|Omdat je dat wist, had je me moeten bellen.
11528|B2|Il a réussi {sans travailler}.|sans travailler;sans travaillant;sans travaillé|Hij is geslaagd zonder te werken.
# celui
11529|B1|Cette voiture est à Paul ? – Non, c'est {celle} de Marie.|celle;celui;cette|Is deze auto van Paul? – Nee, het is die van Marie.
11530|B1|Quel livre veux-tu ? – {celui} qui est sur la table.|celui;celle;ce|Welk boek wil je? – Dat wat op tafel ligt.
11531|B1|Mes chaussures sont noires, {celles} de ma sœur sont rouges.|celles;ceux;ces|Mijn schoenen zijn zwart, die van mijn zus zijn rood.
11532|B1|Ton téléphone est plus récent que {le mien}.|le mien;la mienne;mon|Jouw telefoon is nieuwer dan die van mij.
11533|B1|Ma maison est petite, mais {la leur} est immense.|la leur;le leur;leur|Mijn huis is klein, maar dat van hen is enorm.
11534|B1|J'ai oublié mon stylo. Tu me prêtes {le tien} ?|le tien;la tienne;ton|Ik ben mijn pen vergeten. Leen je me die van jou?
11535|B1|{ceux} qui sont en retard doivent attendre dehors.|ceux;celui;ces|Wie te laat is, moet buiten wachten.
11536|B1|Nos enfants sont petits. {les vôtres} sont déjà adultes, non ?|les vôtres;les votres;vos|Onze kinderen zijn klein. Die van u zijn al volwassen, toch?
11537|B2|Votre proposition est plus claire que {celle que} nous avons reçue hier.|celle que;celle qui;la que|Uw voorstel is duidelijker dan het voorstel dat we gisteren kregen.
11538|B2|Ces deux robes sont belles, mais je préfère {celle-ci}.|celle-ci;celui-ci;cette-ci|Deze twee jurken zijn mooi, maar ik heb liever deze.
11539|B2|Il s'occupe bien de ses affaires, mais pas {des nôtres}.|des nôtres;de nôtres;de nos|Hij zorgt goed voor zijn eigen zaken, maar niet voor die van ons.
11540|B2|Parmi tous ces films, {ceux dont} on parle le plus sont français.|ceux dont;ceux que;lesquels|Van al deze films zijn die waar het meest over gesproken wordt Frans.
# indefinite
11541|B1|{chaque} élève a son livre.|chaque;chacun;tous|Elke leerling heeft zijn eigen boek.
11542|B1|{tous} les enfants jouent dehors.|tous;tout;toutes|Alle kinderen spelen buiten.
11543|B1|J'ai travaillé {toute} la journée.|toute;tout;tous|Ik heb de hele dag gewerkt.
11544|B1|{quelqu'un} a frappé à la porte.|quelqu'un;quelque chose;quelque|Er heeft iemand op de deur geklopt.
11545|B1|Il y a {quelques} fautes dans ton texte.|quelques;quelqu'un;quelque chose|Er staan een paar fouten in je tekst.
11546|B1|Tu veux boire {quelque chose} ?|quelque chose;quelqu'un;quelques|Wil je iets drinken?
11547|B1|{chacun} a payé sa part.|chacun;chaque;tous|Iedereen heeft zijn deel betaald.
11548|B1|{certains} aiment la ville, d'autres préfèrent la campagne.|certains;chaque;quelqu'un|Sommigen houden van de stad, anderen wonen liever op het platteland.
11549|B2|J'ai vu quelque chose {d'étrange}.|d'étrange;étrange;d'étranges|Ik heb iets vreemds gezien.
11550|B2|Tu peux venir à {n'importe quelle} heure.|n'importe quelle;n'importe quel;n'importe quoi|Je kunt op elk moment komen.
11551|B2|Ses amies sont {toutes} venues à la fête.|toutes;tous;tout|Haar vriendinnen zijn allemaal naar het feest gekomen.
11552|B2|J'ai lu {plusieurs} livres de cet auteur.|plusieurs;plusieurs de;plusieures|Ik heb meerdere boeken van deze schrijver gelezen.
# verbprep
11553|B1|J'ai oublié {de} fermer la porte.|de;à;pour|Ik ben vergeten de deur dicht te doen.
11554|B1|Elle commence {à} comprendre.|à;pour;en|Ze begint het te begrijpen.
11555|B1|Il a décidé {de} partir.|de;à;pour|Hij heeft besloten weg te gaan.
11556|B1|Je t'aide {à} porter tes valises.|à;de;par|Ik help je je koffers te dragen.
11557|B1|Nous avons réussi {à} trouver un appartement.|à;de;pour|Het is ons gelukt een appartement te vinden.
11558|B1|Tu as besoin {d'un} dictionnaire ?|d'un;à un;avec un|Heb je een woordenboek nodig?
11559|B1|Mon frère s'intéresse {à} l'histoire.|à;de;en|Mijn broer interesseert zich voor geschiedenis.
11560|B1|J'espère {vous revoir} bientôt.|vous revoir;de vous revoir;à vous revoir|Ik hoop u snel weer te zien.
11561|B2|Elle a renoncé {à} ce voyage.|à;de;sur|Ze heeft van die reis afgezien.
11562|B2|Il s'est excusé {d'être} en retard.|d'être;à être;pour être|Hij verontschuldigde zich dat hij te laat was.
11563|B2|Tout dépend {de} toi.|de;à;sur|Alles hangt van jou af.
11564|B2|Mon chef m'a empêché {de} parler.|de;à;pour|Mijn baas heeft me belet te praten.
# concession
11565|B1|{bien qu'il} soit malade, il travaille.|bien qu'il;même s'il;parce qu'il|Hoewel hij ziek is, werkt hij.
11566|B1|{même s'il} pleut, nous sortirons.|même s'il;bien qu'il;pour qu'il|Ook als het regent, gaan we naar buiten.
11567|B1|{malgré} le froid, elle se baigne dans la mer.|malgré;bien que;même si|Ondanks de kou zwemt ze in de zee.
11568|B1|Il est riche, {pourtant} il n'est pas heureux.|pourtant;donc;malgré|Hij is rijk, en toch is hij niet gelukkig.
11569|B1|Je parle lentement {pour que} tout le monde comprenne.|pour que;pour;parce que|Ik praat langzaam, zodat iedereen het begrijpt.
11570|B1|Au lieu {de} travailler, il joue.|de;que;à|In plaats van te werken zit hij te spelen.
11571|B1|Mon frère est très grand, {alors que} moi, je suis petit.|alors que;afin que;pour que|Mijn broer is heel lang, terwijl ik klein ben.
11572|B1|Il a menti {pour} ne pas être puni.|pour;pour que;parce que|Hij heeft gelogen om geen straf te krijgen.
11573|B2|Je viendrai {à condition que} tu m'invites.|à condition que;à condition de;même si|Ik kom op voorwaarde dat je me uitnodigt.
11574|B2|Elle est partie {sans que} personne ne la voie.|sans que;sans;avant de|Ze is vertrokken zonder dat iemand haar zag.
11575|B2|Il a {beau} travailler, il ne gagne pas assez.|beau;bien;bon|Hoe hard hij ook werkt, hij verdient niet genoeg.
11576|B2|Prends un parapluie {au cas où} il pleuvrait.|au cas où;pour que;à condition que|Neem een paraplu mee voor het geval dat het regent.
# futureperf
11577|B2|Quand tu {auras fini} tes devoirs, tu pourras sortir.|v:finir;tu|Als je je huiswerk af hebt, mag je naar buiten.
11578|B2|Demain à cette heure-ci, nous {serons arrivés} à Tokyo.|v:arriver;nous|Morgen om deze tijd zijn we in Tokio aangekomen.
11579|B2|Dans un an, elle {aura terminé} ses études.|v:terminer;elle|Over een jaar heeft ze haar studie afgerond.
11580|B2|Dès que j'{aurai reçu} votre réponse, je vous appellerai.|v:recevoir;je|Zodra ik uw antwoord heb gekregen, bel ik u.
11581|B2|D'ici à vendredi, ils {auront vendu} tous les billets.|v:vendre;ils|Voor vrijdag hebben ze alle kaartjes verkocht.
11582|B2|Il n'est pas là ? Il {aura oublié} notre rendez-vous.|v:oublier;il|Is hij er niet? Hij zal onze afspraak wel vergeten zijn.
11583|B2|Quand vous {aurez lu} ce livre, vous comprendrez.|v:lire;vous|Als u dit boek hebt gelezen, zult u het begrijpen.
11584|B2|Une fois que les invités {seront partis}, nous rangerons.|v:partir;ils|Als de gasten weg zijn, ruimen we op.
11585|C1|Tant que tu {n'auras pas goûté} ce plat, tu ne pourras pas le juger.|v:goûter;tu;not|Zolang je dit gerecht niet hebt geproefd, kun je er niet over oordelen.
11586|C1|Aussitôt que la loi {aura été votée}, elle entrera en vigueur.|o:aura/été/votée|Zodra de wet is aangenomen, treedt hij in werking.
11587|C1|Elle {se sera trompée} de route, elle ne connaît pas la région.|v:se tromper;elle|Ze zal wel verkeerd gereden zijn, ze kent de streek niet.
11588|C1|Lorsque nous {aurons réglé} ce problème, nous passerons au suivant.|v:régler;nous|Wanneer we dit probleem hebben opgelost, gaan we door naar het volgende.
# thirdcond
11589|B2|Si j'avais su, je {serais venu} plus tôt.|serais venu;étais venu;serai venu|Als ik het had geweten, was ik eerder gekomen.
11590|B2|Si tu m'{avais appelé}, je t'aurais aidé.|avais appelé;aurais appelé;as appelé|Als je me had gebeld, had ik je geholpen.
11591|B2|Nous {aurions raté} l'avion si nous avions pris le bus.|aurions raté;avions raté;aurons raté|We zouden het vliegtuig hebben gemist als we de bus hadden genomen.
11592|B2|S'il {avait travaillé} plus, il aurait réussi.|avait travaillé;aurait travaillé;ait travaillé|Als hij harder had gewerkt, was hij geslaagd.
11593|B2|Sans la ceinture, il {serait mort}.|serait mort;était mort;sera mort|Zonder de veiligheidsgordel was hij dood geweest.
11594|B2|Tu {aurais dû} me le dire avant ! Maintenant, c'est trop tard.|aurais dû;avais dû;auras dû|Je had het me eerder moeten zeggen! Nu is het te laat.
11595|B2|Si vous étiez partis à l'heure, vous {seriez arrivés} avant nous.|seriez arrivés;étiez arrivés;serez arrivés|Als jullie op tijd waren vertrokken, waren jullie vóór ons aangekomen.
11596|B2|J'{aurais aimé} te voir hier, dommage que tu n'aies pas pu venir.|aurais aimé;avais aimé;aurai aimé|Ik had je gisteren graag gezien, jammer dat je niet kon komen.
11597|C1|S'il avait économisé dans sa jeunesse, il {serait} riche aujourd'hui.|serait;était;sera|Als hij in zijn jeugd had gespaard, was hij nu rijk.
11598|C1|Si elle n'{était} pas si têtue, elle aurait accepté notre aide.|était;serait;sera|Als ze niet zo koppig was, had ze onze hulp aangenomen.
11599|C1|On {aurait pu} éviter cet accident : personne n'a rien fait.|aurait pu;avait pu;aura pu|Dit ongeluk had voorkomen kunnen worden: niemand heeft iets gedaan.
11600|C1|{aurais-je su} la vérité que je n'aurais rien changé.|aurais-je su;avais-je su;aurai-je su|Zelfs als ik de waarheid had geweten, had ik niets veranderd.
# subjpast
11601|B2|Je suis content que tu {aies réussi} ton examen hier.|v:réussir;tu|Ik ben blij dat je gisteren voor je examen bent geslaagd.
11602|B2|C'est dommage qu'elle {soit partie} si tôt hier soir.|v:partir;elle|Het is jammer dat ze gisteravond zo vroeg is weggegaan.
11603|B2|Je doute qu'il {ait compris} ce que tu as dit hier.|v:comprendre;il|Ik betwijfel of hij heeft begrepen wat je gisteren zei.
11604|B2|Bien que nous {ayons perdu} le match, nous sommes fiers.|v:perdre;nous|Hoewel we de wedstrijd hebben verloren, zijn we trots.
11605|B2|Il est possible qu'ils {se soient trompés} de date.|v:se tromper;ils|Het kan zijn dat ze zich in de datum hebben vergist.
11606|B2|Je regrette que vous {n'ayez pas pu} venir samedi dernier.|v:pouvoir;vous;not|Ik vind het jammer dat u afgelopen zaterdag niet kon komen.
11607|B2|Nous avons peur qu'il {ait eu} un accident hier soir.|v:avoir;il|We zijn bang dat hij gisteravond een ongeluk heeft gehad.
11608|B2|Je ne crois pas qu'elle {ait menti} pendant l'enquête.|v:mentir;elle|Ik geloof niet dat ze tijdens het onderzoek heeft gelogen.
11609|C1|C'est le plus beau film que j'{aie jamais vu}.|o:aie/jamais/vu|Het is de mooiste film die ik ooit heb gezien.
11610|C1|Il faut que vous {ayez terminé} le rapport avant demain midi.|v:terminer;vous|U moet het rapport vóór morgenmiddag twaalf uur af hebben.
11611|C1|Que cette loi {ait été adoptée} sans débat est inquiétant.|o:ait/été/adoptée|Dat deze wet zonder debat is aangenomen, is zorgwekkend.
11612|C1|Elle est rentrée sans que ses parents {aient entendu} la porte.|v:entendre;ils|Ze kwam thuis zonder dat haar ouders de deur hadden gehoord.
# subjconj
11613|B2|Il faut rentrer avant qu'il {fasse} nuit.|v:faire;il|We moeten naar huis voordat het donker wordt.
11614|B2|Je t'explique pour que tu {comprennes}.|v:comprendre;tu|Ik leg het je uit, zodat je het begrijpt.
11615|B2|Bien qu'elle {soit} jeune, elle a beaucoup d'expérience.|v:être;elle|Hoewel ze jong is, heeft ze veel ervaring.
11616|B2|Tu peux sortir à condition que tu {finisses} tes devoirs.|v:finir;tu|Je mag naar buiten op voorwaarde dat je je huiswerk afmaakt.
11617|B2|Reste ici jusqu'à ce que je {revienne}.|v:revenir;je|Blijf hier tot ik terugkom.
11618|B2|Ferme la porte de peur que le chat ne {sorte}.|v:sortir;il|Doe de deur dicht, anders gaat de kat misschien naar buiten.
11619|B2|Quoi que tu {dises}, je ne changerai pas d'avis.|v:dire;tu|Wat je ook zegt, ik verander niet van mening.
11620|B2|Pourvu qu'il ne {pleuve} pas demain !|v:pleuvoir;il|Als het morgen maar niet regent!
11621|C1|Où que vous {alliez}, gardez ce numéro sur vous.|v:aller;vous|Waar u ook heen gaat, houd dit nummer bij u.
11622|C1|À moins que nous {n'obtenions} une aide rapide, l'usine fermera.|n'obtenions;n'obtenons;n'obtiendrons|Tenzij we snel hulp krijgen, sluit de fabriek.
11623|C1|Il a accepté, non qu'il {ait} envie de le faire, mais parce qu'il le doit.|v:avoir;il|Hij heeft toegezegd, niet omdat hij er zin in heeft, maar omdat hij het verplicht is.
11624|C1|Soit qu'il {craigne} de parler, soit qu'il préfère attendre, il se tait.|v:craindre;il|Hij zwijgt, of hij nu bang is om te praten of liever wacht.
# lequel
11625|B2|C'est une question {à laquelle} je ne peux pas répondre.|à laquelle;auquel;dont|Dat is een vraag waarop ik geen antwoord kan geven.
11626|B2|Le projet {auquel} je participe est passionnant.|auquel;à lequel;dont|Het project waaraan ik meedoe, is boeiend.
11627|B2|Les raisons {pour lesquelles} il est parti restent floues.|pour lesquelles;pour lesquels;pour que|De redenen waarom hij is vertrokken, blijven vaag.
11628|B2|Voici deux modèles. {lequel} préférez-vous ?|lequel;quel;laquelle|Hier zijn twee modellen. Welk hebt u liever?
11629|B2|L'entreprise {pour laquelle} elle travaille est japonaise.|pour laquelle;pour lequel;dont|Het bedrijf waarvoor ze werkt, is Japans.
11630|B2|Le parc près {duquel} j'habite est fermé.|duquel;dont;de lequel|Het park waar ik vlakbij woon, is gesloten.
11631|B2|Les problèmes {auxquels} nous faisons face sont graves.|auxquels;auxquelles;que|De problemen waar we voor staan, zijn ernstig.
11632|B2|La table sous {laquelle} le chat dort est ancienne.|laquelle;lequel;que|De tafel waaronder de kat slaapt, is antiek.
11633|C1|Il y avait là une dizaine de témoins, parmi {lesquels} figurait le maire.|lesquels;lesquelles;desquels|Er was een tiental getuigen, onder wie de burgemeester.
11634|C1|La réunion au cours {de laquelle} il a démissionné fut brève.|de laquelle;duquel;dont|De vergadering waarin hij aftrad, was kort.
11635|C1|C'est un homme sur l'honnêteté {duquel} on peut compter.|duquel;dont;de laquelle|Het is een man op wiens eerlijkheid je kunt rekenen.
11636|C1|Il a tout perdu, ce {à quoi} personne ne s'attendait.|à quoi;dont;auquel|Hij is alles kwijtgeraakt, iets wat niemand had verwacht.
# cequi
11637|B2|Je ne comprends pas {ce que} tu veux.|ce que;ce qui;ce dont|Ik begrijp niet wat je wilt.
11638|B2|{ce qui} m'énerve, c'est le bruit.|ce qui;ce que;ce dont|Wat me ergert, is het lawaai.
11639|B2|{ce dont} j'ai besoin, c'est de repos.|ce dont;ce que;ce qui|Wat ik nodig heb, is rust.
11640|B2|Dis-moi {ce qui} s'est passé.|ce qui;ce que;qu'est-ce qui|Vertel me wat er is gebeurd.
11641|B2|{c'est} mon frère qui a cassé le vase.|c'est;il est;ce qui|Mijn broer heeft de vaas gebroken.
11642|B2|{ce que} j'aime chez lui, c'est son humour.|ce que;ce qui;ce dont|Wat ik leuk aan hem vind, is zijn humor.
11643|B2|C'est demain {que} je pars, pas ce soir.|que;quand;où|Ik ga morgen weg, niet vanavond.
11644|B2|Il a tout mangé, {ce qui} m'a surpris.|ce qui;ce que;qui|Hij heeft alles opgegeten, wat me verbaasde.
11645|C1|C'est de votre sécurité {qu'il} s'agit.|qu'il;dont il;qui|Het gaat om uw veiligheid.
11646|C1|Fais {ce à quoi} tu as pensé hier : c'était une bonne idée.|ce à quoi;ce dont;ce qui|Doe waar je gisteren aan dacht: het was een goed idee.
11647|C1|C'est moi qui {ai} raison, pas lui.|ai;a;est|Ík heb gelijk, niet hij.
11648|C1|C'est là {ce que} je reproche à ce système.|ce que;ce qui;ce dont|Dat is wat ik dit systeem verwijt.
# causative
11649|B2|Je {fais réparer} ma voiture au garage.|fais réparer;fais réparé;fais à réparer|Ik laat mijn auto bij de garage repareren.
11650|B2|Elle s'est fait {couper} les cheveux chez un nouveau coiffeur.|couper;coupé;coupés|Ze heeft haar haar laten knippen bij een nieuwe kapper.
11651|B2|Ce film m'a {fait pleurer}.|fait pleurer;fait pleuré;laissé pleuré|Deze film heeft me aan het huilen gemaakt.
11652|B2|Nous allons {faire construire} une maison par un architecte connu.|faire construire;construire faire;faire construit|We gaan door een bekende architect een huis laten bouwen.
11653|B2|Laisse-{le parler}, s'il te plaît !|le parler;parler le;lui parlé|Laat hem praten, alsjeblieft!
11654|B2|Cette nouvelle va {rendre} ta mère heureuse.|rendre;faire;devenir|Dit nieuws zal je moeder blij maken.
11655|B2|La soupe est froide. Je {la fais réchauffer}.|la fais réchauffer;fais la réchauffer;fais réchauffer elle|De soep is koud. Ik warm hem op.
11656|B2|Il s'est {fait voler} son portefeuille dans le métro.|fait voler;fait volé;laissé volé|Zijn portemonnee is in de metro gestolen.
11657|C1|La robe qu'elle a {fait faire} lui va très bien.|fait faire;faite faire;fait faite|De jurk die ze heeft laten maken, staat haar heel goed.
11658|C1|Ils se sont {vu refuser} l'entrée du club.|vu refuser;vus refusés;vu refusé|Hun werd de toegang tot de club geweigerd.
11659|C1|Le professeur {leur a fait lire} un roman entier.|o:leur/a/fait/lire|De docent heeft hen een hele roman laten lezen.
11660|C1|Ne te laisse pas {influencer} par les autres.|influencer;influencé;influençant|Laat je niet door anderen beïnvloeden.
# wordform
11661|B2|La {décision} du juge a surpris tout le monde.|w:décider|De beslissing van de rechter verraste iedereen.
11662|B2|L'{arrivée} du train est prévue à midi.|w:arriver|De aankomst van de trein is gepland om twaalf uur.
11663|B2|Son {départ} nous a rendus tristes.|w:partir|Zijn vertrek maakte ons verdrietig.
11664|B2|La {beauté} de ce paysage est célèbre.|w:beau|De schoonheid van dit landschap is beroemd.
11665|B2|La {construction} de l'école a duré deux ans.|w:construire|De bouw van de school duurde twee jaar.
11666|B2|Il parle de son {enfance} à la campagne.|w:enfant|Hij vertelt over zijn kindertijd op het platteland.
11667|B2|Son histoire est {incroyable}, mais tout est vrai.|w:croire|Zijn verhaal is ongelooflijk, maar alles is waar.
11668|B2|La {pauvreté} augmente dans cette région.|w:pauvre|De armoede neemt in deze streek toe.
11669|C1|La {croissance} économique ralentit depuis deux ans.|w:croître|De economische groei neemt al twee jaar af.
11670|C1|Le témoin a confirmé la {véracité} de ces propos.|w:vrai|De getuige heeft de waarheid van die uitspraken bevestigd.|vérité
11671|C1|La {parution} de son roman est prévue pour mai.|w:paraître|Het verschijnen van zijn roman staat gepland voor mei.
11672|C1|Sa {franchise} lui a valu beaucoup d'ennemis.|w:franc|Zijn openhartigheid heeft hem veel vijanden opgeleverd.
# linking
11673|B2|Il a beaucoup plu ; {par conséquent}, le match est annulé.|par conséquent;cependant;en revanche|Het heeft veel geregend; daarom gaat de wedstrijd niet door.
11674|B2|Ce téléphone est très cher. {en revanche}, il est solide.|en revanche;donc;c'est pourquoi|Deze telefoon is erg duur. Daar staat tegenover dat hij stevig is.
11675|B2|{d'une part}, c'est cher ; d'autre part, c'est loin.|d'une part;d'un part;au début|Enerzijds is het duur, anderzijds is het ver weg.
11676|B2|Il n'a pas étudié ; {c'est pourquoi} il a échoué.|c'est pourquoi;pourtant;parce que|Hij heeft niet gestudeerd; daarom is hij gezakt.
11677|B2|La salle était pleine ; nous avons {toutefois} trouvé deux places.|toutefois;donc;par conséquent|De zaal was vol; toch hebben we twee plaatsen gevonden.
11678|B2|{en raison d'une} grève, les trains ne circulent pas.|en raison d'une;malgré une;au lieu d'une|Vanwege een staking rijden er geen treinen.
11679|B2|Elle est bilingue ; {de plus}, elle connaît bien ce métier.|de plus;pourtant;sinon|Ze is tweetalig; bovendien kent ze dit vak goed.
11680|B2|Dépêche-toi, {sinon} nous raterons le début.|sinon;donc;car|Schiet op, anders missen we het begin.
11681|C1|Il est compétent ; {néanmoins}, il manque d'expérience.|néanmoins;par conséquent;en effet|Hij is bekwaam; niettemin mist hij ervaring.
11682|C1|{étant donné que} le quorum n'est pas atteint, le vote est reporté.|étant donné que;à moins que;quoique|Aangezien het quorum niet is gehaald, wordt de stemming uitgesteld.
11683|C1|Les prix ont baissé ; {en effet}, un kilo de tomates coûte deux fois moins qu'en mars.|en effet;en revanche;néanmoins|De prijzen zijn gedaald; een kilo tomaten kost inderdaad half zoveel als in maart.
11684|C1|Il ne parle pas la langue, {d'où} ses difficultés d'intégration.|d'où;puisque;or|Hij spreekt de taal niet, vandaar zijn moeite met inburgeren.
# participle
11685|B2|{ne connaissant} personne, il restait seul dans son coin.|ne connaissant;ne connaissait;ne connaître|Omdat hij niemand kende, bleef hij alleen in zijn hoekje.
11686|B2|Nous cherchons une personne {parlant} couramment l'allemand.|v:parler;elle|We zoeken iemand die vloeiend Duits spreekt.
11687|B2|{ayant perdu} sa clé, elle a dû appeler un serrurier.|ayant perdu;étant perdu;ayant perdue|Omdat ze haar sleutel kwijt was, moest ze een slotenmaker bellen.
11688|B2|C'est une histoire {passionnante}.|passionnante;passionnant;passionnants|Het is een boeiend verhaal.
11689|B2|{étant} malade, il n'est pas venu travailler.|v:être;il|Omdat hij ziek was, kwam hij niet werken.
11690|B2|Les personnes {souhaitant} participer doivent s'inscrire.|souhaitant;souhaitantes;souhaitants|Wie wil meedoen, moet zich inschrijven.
11691|B2|{arrivée} trop tard, elle a manqué le train.|arrivée;arrivé;arrivant été|Omdat ze te laat aankwam, miste ze de trein.
11692|B2|Une fois le repas {terminé}, nous avons fait une promenade.|terminé;terminer;terminant|Toen het eten voorbij was, maakten we een wandeling.
11693|C1|{n'ayant pas reçu} de réponse, elle a écrit une seconde lettre.|o:n'ayant/pas/reçu|Omdat ze geen antwoord had gekregen, schreef ze een tweede brief.
11694|C1|Le directeur {étant} absent, la réunion est annulée.|v:être;il|Omdat de directeur afwezig is, gaat de vergadering niet door.
11695|C1|Il a passé une nuit {fatigante}.|fatigante;fatiguante;fatigant|Hij heeft een vermoeiende nacht gehad.
11696|C1|{vu de} loin, le village ressemble à un tableau.|vu de;voyant de;vue de|Van een afstand gezien lijkt het dorp op een schilderij.
# literary
11697|C1|Le roi {mourut} en 1715.|v:mourir;il|De koning stierf in 1715.
11698|C1|Il {fut} élu président à trente ans.|v:être;il|Hij werd op zijn dertigste tot president gekozen.
11699|C1|Les soldats {prirent} la ville en trois jours.|v:prendre;ils|De soldaten namen de stad in drie dagen in.
11700|C1|Soudain, elle {vit} une ombre derrière la porte.|v:voir;elle|Plotseling zag ze een schaduw achter de deur.
11701|C1|Ils {vécurent} heureux et eurent beaucoup d'enfants.|v:vivre;ils|Ze leefden nog lang en gelukkig en kregen veel kinderen.
11702|C1|Le comte {entra} sans frapper.|v:entrer;il|De graaf kwam binnen zonder te kloppen.
11703|C1|Napoléon {naquit} en Corse en 1769.|v:naître;il|Napoleon werd in 1769 op Corsica geboren.
11704|C1|Les invités {vinrent} de tout le royaume.|v:venir;ils|De gasten kwamen uit het hele koninkrijk.
11705|C1|Elle {fit} un pas en avant et se tut.|v:faire;elle|Ze deed een stap naar voren en zweeg.
11706|C1|Le vieil homme {eut} un sourire étrange.|v:avoir;il|De oude man glimlachte vreemd.
11707|C1|Ils {finirent} leur repas en silence.|v:finir;ils|Ze aten zwijgend hun maaltijd op.
11708|C1|Dès qu'il {eut parlé}, un long silence s'installa.|eut parlé;a parlé;fut parlé|Zodra hij had gesproken, viel er een lange stilte.
# inversion
11709|C1|Peut-être {viendra-t-il} demain.|v:venir;il;?;=fut|Misschien komt hij morgen.
11710|C1|Sans doute {avez-vous} raison.|v:avoir;vous;?;=pres|U hebt waarschijnlijk gelijk.
11711|C1|« Je n'en sais rien », {répondit-il} après un silence.|répondit-il;il répondit;répondit il|"Ik weet het niet", antwoordde hij na een stilte.
11712|C1|Le travail était mal payé ; aussi {a-t-elle refusé} l'offre.|a-t-elle refusé;elle refusait;elle a refusée|Het werk werd slecht betaald; daarom heeft ze het aanbod afgewezen.
11713|C1|À peine {était-il} sorti que le téléphone sonna.|était-il;avait-il;est-il|Hij was nog maar net weg toen de telefoon ging.
11714|C1|Ainsi {s'achève} notre histoire.|s'achève;s'achève-t-elle;achève|Zo eindigt ons verhaal.
11715|C1|Encore {faut-il} que tout le monde soit d'accord.|v:falloir;il;?;=pres|Dan moet wel iedereen het ermee eens zijn.
11716|C1|{puisse-t-il} réussir !|puisse-t-il;puisse-il;peut-il|Moge hij slagen!
11717|C1|Toujours {est-il} que nous avons perdu.|v:être;il;?;=pres|Hoe dan ook, we hebben verloren.
11718|C1|Votre frère {a-t-il} répondu à l'invitation ?|a-t-il;a-il;a-t|Heeft uw broer op de uitnodiging geantwoord?
11719|C1|Rares {sont} ceux qui l'ont compris.|sont;sont-ils;est|Er zijn maar weinig mensen die het hebben begrepen.
11720|C1|{dussé-je} y passer la nuit, je finirai ce travail.|dussé-je;dois-je;devais-je|Al moet ik er de hele nacht aan zitten, ik maak dit werk af.
# nesubtle
11721|C1|Elle est plus intelligente qu'elle {ne} le paraît.|ne;n'y;pas|Ze is slimmer dan ze lijkt.
11722|C1|Il ne boit {ni} vin ni bière.|ni;pas;non|Hij drinkt geen wijn en geen bier.
11723|C1|Je crains {qu'il ne soit} trop tard.|o:qu'il/ne/soit|Ik vrees dat het te laat is.
11724|C1|Il n'y a {guère} d'espoir : la situation est presque perdue.|guère;aucun;rien|Er is nauwelijks hoop: de situatie is bijna verloren.
11725|C1|Ni l'un ni l'autre {n'est} coupable.|n'est;est;est pas|Geen van beiden is schuldig.
11726|C1|Rien {n'a jamais été} prouvé.|o:n'a/jamais/été|Er is nooit iets bewezen.
11727|C1|Partez avant qu'il {ne} soit trop tard.|ne;n'est;non|Vertrek voordat het te laat is.
11728|C1|{nul} n'est censé ignorer la loi.|nul;aucuns;quelqu'un|Iedereen wordt geacht de wet te kennen.
11729|C1|Je ne vois {que} toi pour réussir cette mission.|que;rien;seul|Ik zie alleen jou deze opdracht tot een goed einde brengen.
11730|C1|Il n'a cessé {de} pleuvoir depuis lundi.|de;pas de;à|Het is sinds maandag niet opgehouden met regenen.
11731|C1|Elle n'aime pas le bruit, et moi {non plus}.|non plus;aussi;ni plus|Zij houdt niet van lawaai, en ik ook niet.
11732|C1|Si je {ne} m'abuse, nous nous sommes déjà rencontrés.|ne;pas;ni|Als ik me niet vergis, hebben we elkaar al eens ontmoet.
# collocation
11733|C1|Il a {commis} une grave erreur.|commis;produit;réalisé|Hij heeft een ernstige fout begaan.
11734|C1|Elle a {prêté} attention à chaque détail.|prêté;donné;payé|Ze besteedde aandacht aan elk detail.
11735|C1|Le gouvernement a {pris} des mesures strictes.|pris;fait;donné|De regering heeft strenge maatregelen genomen.
11736|C1|Ce candidat ne {remplit} pas les conditions exigées.|remplit;complète;accomplit|Deze kandidaat voldoet niet aan de gestelde voorwaarden.
11737|C1|Il faut {tirer} les leçons de cet échec.|tirer;prendre;sortir|We moeten lering trekken uit deze mislukking.
11738|C1|Cette loi {entrera} en vigueur en janvier.|entrera;viendra;ira|Deze wet treedt in januari in werking.
11739|C1|Je tiens à vous {faire} part de mon inquiétude.|faire;donner;prendre|Ik wil u graag mijn bezorgdheid laten weten.
11740|C1|Il a {perdu} connaissance pendant quelques secondes.|perdu;quitté;manqué|Hij verloor een paar seconden het bewustzijn.
11741|C1|Cette remarque a {mis} le feu aux poudres.|mis;fait;donné|Die opmerking was de vonk in het kruitvat.
11742|C1|Je ne suis pas en {mesure} de vous répondre.|mesure;moyen;possibilité|Ik ben niet in staat u antwoord te geven.
11743|C1|Son discours laisse à {désirer}.|désirer;vouloir;souhaiter|Zijn toespraak laat te wensen over.
11744|C1|Nous devons faire {face} à nos responsabilités.|face;tête;front|We moeten onze verantwoordelijkheid onder ogen zien.
# hypothesis
11745|C1|{au cas où} vous changeriez d'avis, appelez-moi.|au cas où;à condition que;pourvu que|Mocht u van gedachten veranderen, bel me dan.
11746|C1|En supposant qu'il {dise} la vérité, que ferons-nous ?|dise;dit;dira|Stel dat hij de waarheid zegt, wat doen we dan?
11747|C1|{à supposer que} ce soit vrai, cela ne change rien.|à supposer que;au cas où;même si|Zelfs aangenomen dat het waar is, verandert dat niets.
11748|C1|{n'eût été} son courage, nous serions morts.|n'eût été;n'était pas;ne serait|Zonder zijn moed waren we dood geweest.
11749|C1|Vous seriez venus plus tôt {que} vous l'auriez rencontré.|que;si;quand|Als jullie eerder waren gekomen, hadden jullie hem ontmoet.
11750|C1|Si vous venez et que vous {ayez} faim, servez-vous.|ayez;auriez;aurez|Als u komt en u hebt honger, tast dan toe.
11751|C1|À {en croire} les journaux, la crise est finie.|en croire;croire à;en croyant|Als we de kranten mogen geloven, is de crisis voorbij.
11752|C1|{faute de} preuves, il a été relâché.|faute de;à force de;grâce à|Bij gebrek aan bewijs werd hij vrijgelaten.
11753|C1|{à force de} travailler jour et nuit, il est tombé malade.|à force de;faute de;au lieu de|Door dag en nacht te werken is hij ziek geworden.
11754|C1|Quand bien même il s'excuserait, je ne lui {pardonnerais} pas.|pardonnerais;pardonnais;pardonne|Zelfs als hij zich zou verontschuldigen, zou ik hem niet vergeven.
11755|C1|{pour peu qu'}on lui parle gentiment, il accepte tout.|pour peu qu';de peur qu';sans qu'|Je hoeft maar vriendelijk tegen hem te praten en hij vindt alles goed.
11756|C1|{sauf si} vous vous y opposez, nous signerons demain.|sauf si;à moins que;pourvu que|Tenzij u bezwaar maakt, tekenen we morgen.
# register
11757|C1|Lettre à une entreprise : « Je vous {saurais} gré de me répondre rapidement. »|saurais;serais;ferais|Brief aan een bedrijf: "Ik zou het op prijs stellen als u mij snel antwoordt."
11758|C1|Fin d'une lettre officielle : « {veuillez} agréer, Madame, mes salutations distinguées. »|veuillez;voulez;voudrez|Einde van een officiële brief: "Hoogachtend."
11759|C1|Dans une lettre officielle : « Suite à notre entretien, je vous {prie} de trouver ci-joint mon dossier. »|prie;demande;veux|In een officiële brief: "Naar aanleiding van ons gesprek stuur ik u hierbij mijn dossier."
11760|C1|Mot familier pour « travail » : « J'ai trouvé un {boulot}. »|boulot;poste;métier|Informeel woord voor werk: "Ik heb een baantje gevonden."
11761|C1|Mot soutenu pour « livre » : « Cet {ouvrage} fait autorité. »|ouvrage;bouquin;cahier|Formeel woord voor boek: "Dit werk is toonaangevend."
11762|C1|Texte administratif : « Le dossier doit être {remis} avant le 3 mai. »|remis;filé;refilé|Ambtelijke tekst: "Het dossier moet vóór 3 mei worden ingeleverd."
11763|C1|Message officiel : « Nous avons le {regret} de vous informer que votre demande est refusée. »|regret;dommage;malheur|Officieel bericht: "Tot onze spijt delen wij u mee dat uw aanvraag is afgewezen."
11764|C1|Mot familier pour « argent » : « Je n'ai plus de {fric}. »|fric;fonds;capital|Informeel woord voor geld: "Ik heb geen poen meer."
11765|C1|Réponse polie à un client : « Je vous en {prie}, monsieur. »|prie;demande;fais|Beleefd antwoord aan een klant: "Graag gedaan, meneer."
11766|C1|Formule soutenue : « {auriez-vous} l'amabilité de patienter ? »|auriez-vous;seriez-vous;feriez-vous|Formele zin: "Zou u zo vriendelijk willen zijn even te wachten?"
11767|C1|Mot familier pour « voiture » : « Il a acheté une nouvelle {bagnole}. »|bagnole;automobile;berline|Informeel woord voor auto: "Hij heeft een nieuwe bak gekocht."
11768|C1|Demande dans un courriel officiel : « Je me {permets} de vous écrire au sujet de votre annonce. »|permets;laisse;donne|Verzoek in een officiële e-mail: "Ik ben zo vrij u te schrijven over uw advertentie."`;

// nr | level | sentence with {word} | Dutch | meaning in Dutch (for the owner) | * = another word starts with the same letter, so the meaning stays | the word with its article, for the list
const WORDS = `11801|A1|Tu veux du {pain} avec ton fromage ?|Wil je brood bij je kaas?|brood||le pain
11802|A1|J'ai très soif. Je voudrais un verre d'{eau}.|Ik heb erge dorst. Ik wil graag een glas water.|water||l'eau
11803|A1|Le bébé boit du {lait} avant de dormir.|De baby drinkt melk voor het slapengaan.|melk||le lait
11804|A1|Nous habitons dans une grande {maison} avec un jardin.|We wonen in een groot huis met een tuin.|huis||la maison
11805|A1|Quelqu'un frappe. Tu peux ouvrir la {porte} ?|Er klopt iemand. Kun je de deur opendoen?|deur||la porte
11806|A1|Il fait froid ici. Ferme la {fenêtre}, s'il te plaît.|Het is hier koud. Doe het raam dicht, alsjeblieft.|raam||la fenêtre
11807|A1|Le dîner est prêt. Venez à {table} !|Het eten is klaar. Kom aan tafel!|tafel||la table
11808|A1|Je suis fatigué, je vais au {lit}.|Ik ben moe, ik ga naar bed.|bed||le lit
11809|A1|Mon père prépare le dîner dans la {cuisine}.|Mijn vader maakt het eten klaar in de keuken.|keuken||la cuisine
11810|A1|Mes enfants vont à l'{école} à vélo.|Mijn kinderen gaan op de fiets naar school.|school||l'école
11811|A1|Je lis un très bon {livre}.|Ik lees een heel goed boek.|boek||le livre
11812|A1|Je ne peux pas l'acheter, je n'ai pas d'{argent}.|Ik kan het niet kopen, ik heb geen geld.|geld||l'argent
11813|A1|Je suis malade, je vais chez le {médecin}.|Ik ben ziek, ik ga naar de dokter.|dokter||le médecin
11814|A1|Le {train} pour Paris part du quai numéro deux.|De trein naar Parijs vertrekt van perron twee.|trein||le train
11815|A1|Il va au travail en {voiture}, mais il n'y a jamais de place pour se garer.|Hij gaat met de auto naar zijn werk, maar er is nooit parkeerplaats.|auto||la voiture
11816|A1|C'est mon {anniversaire} aujourd'hui : j'ai trente ans !|Ik ben vandaag jarig: ik word dertig!|verjaardag||l'anniversaire
11817|A1|Il fait beau et le {soleil} brille.|Het is mooi weer en de zon schijnt.|zon||le soleil
11818|A1|Prends ton parapluie à cause de la {pluie}.|Neem je paraplu mee vanwege de regen.|regen||la pluie
11819|A1|Le {chien} de mes voisins aboie toute la nuit.|De hond van mijn buren blaft de hele nacht.|hond||le chien
11820|A1|Notre {chat} dort toute la journée et attrape des souris la nuit.|Onze kat slaapt de hele dag en vangt 's nachts muizen.|kat||le chat
11821|A1|J'ai deux enfants : un fils et une {fille}.|Ik heb twee kinderen: een zoon en een dochter.|dochter||la fille
11822|A1|Mon {frère} et ma sœur habitent à Lyon.|Mijn broer en mijn zus wonen in Lyon.|broer||le frère
11823|A1|Ma {mère} et mon père sont mariés depuis vingt ans.|Mijn moeder en mijn vader zijn twintig jaar getrouwd.|moeder||la mère
11824|A1|Nous avons un {enfant}, une petite fille de trois ans.|We hebben één kind, een meisje van drie jaar.|kind||l'enfant
11825|A1|Paul est mon meilleur {ami}. Nous nous connaissons depuis l'école.|Paul is mijn beste vriend. We kennen elkaar van school.|vriend||l'ami
11826|A1|Je bois un {café} sans sucre le matin.|Ik drink 's morgens een kop koffie zonder suiker.|koffie|*|le café
11827|A1|Quel {jour} sommes-nous ? – Mardi.|Welke dag is het? – Dinsdag.|dag||le jour
11828|A1|Il y a sept jours dans une {semaine}.|Er zitten zeven dagen in een week.|week||la semaine
11829|A1|Il y a douze mois dans une {année}.|Er zitten twaalf maanden in een jaar.|jaar||l'année
11830|A1|Dans ma {ville}, il y a deux gares et un grand musée.|In mijn stad zijn twee stations en een groot museum.|stad||la ville
11831|A1|Notre maison est au numéro dix de cette {rue}.|Ons huis is op nummer tien in deze straat.|straat||la rue
11832|A1|Je cherche du {travail} parce que je veux gagner de l'argent.|Ik zoek werk omdat ik geld wil verdienen.|werk||le travail
11833|A1|J'attends le train à la {gare}.|Ik wacht op de trein op het station.|station||la gare
11834|A1|Le lait est froid, il est dans le {frigo}.|De melk is koud, die staat in de koelkast.|koelkast||le frigo
11835|A1|Une banane est un {fruit}.|Een banaan is een stuk fruit.|fruit||le fruit
11836|A1|Je peux payer par {carte} ? Je n'ai pas de pièces.|Kan ik met de kaart betalen? Ik heb geen muntgeld.|kaart, pas||la carte
11837|A1|J'ai faim, je veux {manger}.|Ik heb honger, ik wil eten.|eten||
11838|A1|J'ai soif, je veux {boire} quelque chose.|Ik heb dorst, ik wil iets drinken.|drinken||
11839|A1|Je suis très fatigué, je veux {dormir}.|Ik ben heel moe, ik wil slapen.|slapen||
11840|A1|Il ne sait pas encore {lire}, il regarde seulement les images du livre.|Hij kan nog niet lezen, hij kijkt alleen naar de plaatjes in het boek.|lezen||
11841|A1|Prends un stylo, tu dois {écrire} ton nom ici.|Pak een pen, je moet hier je naam opschrijven.|schrijven||
11842|A1|Je vais au magasin pour {acheter} du pain.|Ik ga naar de winkel om brood te kopen.|kopen||
11843|A1|Mon jardin est très {petit}, il n'y a qu'un arbre.|Mijn tuin is erg klein, er staat maar één boom.|klein||
11844|A1|L'éléphant est un très {grand} animal.|De olifant is een heel groot dier.|groot||
11845|A1|En hiver, il fait {froid}.|In de winter is het koud.|koud||
11846|A1|En été, il fait très {chaud} : trente-cinq degrés !|In de zomer is het erg warm: vijfendertig graden!|warm||
11847|A1|Je n'ai pas mangé ce matin, j'ai {faim}.|Ik heb vanmorgen niet gegeten, ik heb honger.|honger||la faim
11848|A1|Je voudrais de l'eau, j'ai {soif}.|Ik wil graag water, ik heb dorst.|dorst||la soif
11849|A1|Aujourd'hui, c'est samedi. {demain}, c'est dimanche.|Vandaag is het zaterdag. Morgen is het zondag.|morgen||
11850|A1|{hier}, nous avons mangé une pizza ; aujourd'hui, nous mangeons du poisson.|Gisteren hebben we pizza gegeten; vandaag eten we vis.|gisteren||
11851|A2|J'ai perdu ma {clé}, je ne peux pas entrer chez moi.|Ik ben mijn sleutel kwijt, ik kan mijn huis niet in.|sleutel||la clé
11852|A2|Cette {chaussure} est trop petite pour mon pied.|Deze schoen is te klein voor mijn voet.|schoen||la chaussure
11853|A2|Il fait froid dehors, mets ton {manteau}.|Het is koud buiten, doe je jas aan.|jas||le manteau
11854|A2|Nous partons en {vacances} en août : deux semaines à la mer.|We gaan in augustus op vakantie: twee weken naar zee.|vakantie||les vacances
11855|A2|Nous prenons l'{avion} pour New York à l'aéroport de Bruxelles.|We nemen op de luchthaven van Brussel het vliegtuig naar New York.|vliegtuig||l'avion
11856|A2|Tu as ton {billet} ? Le contrôleur arrive.|Heb je je kaartje? De controleur komt eraan.|kaartje||le billet
11857|A2|Ma {valise} est trop lourde pour l'avion.|Mijn koffer is te zwaar voor het vliegtuig.|koffer||la valise
11858|A2|Ils se baignent dans la {mer}. L'eau est salée.|Ze zwemmen in de zee. Het water is zout.|zee||la mer
11859|A2|L'{été} est la saison la plus chaude.|De zomer is het warmste seizoen.|zomer||l'été
11860|A2|En {hiver}, la neige couvre les montagnes.|In de winter bedekt de sneeuw de bergen.|winter||l'hiver
11861|A2|Le bus s'arrête devant la {mairie}, où nous nous sommes mariés.|De bus stopt voor het gemeentehuis, waar we getrouwd zijn.|gemeentehuis||la mairie
11862|A2|Elle est à l'{hôpital} parce qu'elle doit être opérée.|Ze ligt in het ziekenhuis omdat ze geopereerd moet worden.|ziekenhuis||l'hôpital
11863|A2|Prenez ce {médicament} trois fois par jour, après le repas.|Neem dit medicijn drie keer per dag, na het eten.|medicijn||le médicament
11864|A2|J'ai mal à la {tête}, je vais prendre une aspirine.|Ik heb hoofdpijn, ik ga een aspirine nemen.|hoofd||la tête
11865|A2|Il porte un sac sur le {dos}.|Hij draagt een tas op zijn rug.|rug||le dos
11866|A2|L'{ordinateur} ne marche plus, je ne peux pas lire mes mails.|De computer doet het niet meer, ik kan mijn mails niet lezen.|computer||l'ordinateur
11867|A2|Je dois faire les {courses} : le frigo est vide.|Ik moet boodschappen doen: de koelkast is leeg.|boodschappen||les courses
11868|A2|Garçon, l'{addition}, s'il vous plaît ! Nous voulons payer.|Ober, de rekening alstublieft! We willen betalen.|rekening (in een restaurant)||l'addition
11869|A2|Le {marché} a lieu chaque samedi sur la place ; on y achète des légumes frais.|De markt is elke zaterdag op het plein; je koopt er verse groente.|markt||le marché
11870|A2|Tu as fait tes {devoirs} pour l'école ?|Heb je je huiswerk voor school gemaakt?|huiswerk||les devoirs
11871|A2|Je voudrais {réserver} une table pour quatre personnes.|Ik wil graag een tafel voor vier personen reserveren.|reserveren||
11872|A2|Je ne trouve pas mes lunettes. Tu peux m'aider à les {chercher} ?|Ik kan mijn bril niet vinden. Kun je me helpen zoeken?|zoeken||
11873|A2|N'oublie pas de {fermer} la porte à clé.|Vergeet niet de deur op slot te doen.|sluiten||
11874|A2|Nous devons {attendre} le bus : il arrive dans dix minutes.|We moeten op de bus wachten: hij komt over tien minuten.|wachten||
11875|A2|Je voudrais {apprendre} à jouer de la guitare.|Ik zou graag gitaar leren spelen.|leren||
11876|A2|Il parle trop vite, je n'arrive pas à le {comprendre}.|Hij praat te snel, ik kan hem niet begrijpen.|begrijpen||
11877|A2|J'ai trouvé ton sac et je veux te le {rendre}.|Ik heb je tas gevonden en ik wil hem je teruggeven.|teruggeven||
11878|A2|Tu peux me {prêter} ton vélo ? Je te le rends demain.|Kun je me je fiets lenen? Morgen krijg je hem terug.|lenen (aan iemand)||
11879|A2|Ce sac est trop {lourd}, je ne peux pas le porter.|Deze tas is te zwaar, ik kan hem niet dragen.|zwaar||
11880|A2|Mon sac est presque vide, il est donc très {léger}.|Mijn tas is bijna leeg, dus hij is heel licht.|licht (niet zwaar)||
11881|A2|Le magasin est {fermé} le dimanche.|De winkel is op zondag gesloten.|gesloten||
11882|A2|Le magasin est {ouvert} jusqu'à vingt heures.|De winkel is open tot acht uur 's avonds.|open||
11883|A2|Cette robe coûte cinq cents euros ! C'est trop {cher}.|Deze jurk kost vijfhonderd euro! Dat is te duur.|duur||
11884|A2|L'exercice est très {facile}, j'ai tout compris.|De oefening is heel makkelijk, ik heb alles begrepen.|makkelijk||
11885|A2|Ce problème est {difficile}, personne ne trouve la solution.|Dit probleem is moeilijk, niemand vindt de oplossing.|moeilijk||
11886|A2|Mon verre est {vide}. Tu me donnes encore de l'eau ?|Mijn glas is leeg. Geef je me nog wat water?|leeg||
11887|A2|Le théâtre est {plein}, il n'y a plus de place.|Het theater is vol, er is geen plaats meer.|vol||
11888|A2|Ton pantalon est {sale}. Tu es tombé dans la boue ?|Je broek is vies. Ben je in de modder gevallen?|vies||
11889|A2|J'ai lavé la voiture, elle est {propre} maintenant.|Ik heb de auto gewassen, hij is nu schoon.|schoon||
11890|A2|Tourne à {gauche}, pas à droite.|Sla links af, niet rechts.|links||
11891|A2|Le restaurant est loin d'ici ? – Non, il est tout {près}.|Is het restaurant ver hiervandaan? – Nee, het is vlakbij.|dichtbij||
11892|A2|Il ne mange pas de viande : il est {végétarien}.|Hij eet geen vlees: hij is vegetariër.|vegetarisch||
11893|A2|Ma {voisine} habite au-dessus de chez moi.|Mijn buurvrouw woont boven me.|buurvrouw||la voisine
11894|A2|Mon {patron} m'a donné un jour de congé.|Mijn baas heeft me een vrije dag gegeven.|baas||le patron
11895|A2|J'habite au troisième {étage} et il n'y a pas d'ascenseur.|Ik woon op de derde verdieping en er is geen lift.|verdieping||l'étage
11896|A2|Ils louent un petit {appartement} au centre-ville.|Ze huren een klein appartement in het centrum.|appartement||l'appartement
11897|A2|La {météo} annonce de la pluie pour demain.|Het weerbericht voorspelt regen voor morgen.|weerbericht||la météo
11898|A2|Je t'envoie un {cadeau} pour ton anniversaire.|Ik stuur je een cadeau voor je verjaardag.|cadeau||le cadeau
11899|A2|Il mange toujours un {gâteau} au chocolat avec des bougies le jour de son anniversaire.|Op zijn verjaardag eet hij altijd een chocoladetaart met kaarsjes.|taart||le gâteau
11900|A2|J'ai besoin d'un {couteau} pour couper la viande.|Ik heb een mes nodig om het vlees te snijden.|mes||le couteau
11901|B1|Il est au {chômage} depuis que l'usine a fermé.|Hij is werkloos sinds de fabriek dicht is.|werkloosheid||le chômage
11902|B1|Elle gagne un bon {salaire} dans son nouveau travail.|Ze verdient een goed salaris in haar nieuwe baan.|salaris||le salaire
11903|B1|J'ai un {entretien} d'embauche demain, j'espère avoir le poste.|Ik heb morgen een sollicitatiegesprek, ik hoop dat ik de baan krijg.|gesprek||l'entretien
11904|B1|À mon {avis}, ce film est trop long.|Naar mijn mening is deze film te lang.|mening||l'avis
11905|B1|Nous avons été bloqués pendant deux heures dans un {embouteillage} sur l'autoroute.|We stonden op de snelweg twee uur vast in een file.|file (verkeer)||l'embouteillage
11906|B1|Il y a eu un {accident} grave : deux voitures se sont heurtées.|Er was een ernstig ongeluk: twee auto's botsten op elkaar.|ongeluk||l'accident
11907|B1|Les {impôts} ont augmenté : je paie plus à l'État.|De belastingen zijn verhoogd: ik betaal meer aan de staat.|belastingen||les impôts
11908|B1|Le {loyer} de cet appartement est de huit cents euros par mois.|De huur van dit appartement is achthonderd euro per maand.|huur||le loyer
11909|B1|Nous allons {déménager} : notre nouvelle maison est à Nantes.|We gaan verhuizen: ons nieuwe huis is in Nantes.|verhuizen||
11910|B1|Je veux {améliorer} mon français en regardant des films.|Ik wil mijn Frans verbeteren door films te kijken.|verbeteren||
11911|B1|Elle veut {arrêter} de fumer.|Ze wil stoppen met roken.|stoppen||
11912|B1|J'ai oublié mon {mot de passe}, je ne peux pas ouvrir ma boîte mail.|Ik ben mijn wachtwoord vergeten, ik kan mijn mailbox niet openen.|wachtwoord||le mot de passe
11913|B1|Il est très {timide} : il n'ose pas parler aux inconnus.|Hij is erg verlegen: hij durft niet met onbekenden te praten.|verlegen||
11914|B1|Son père est {fier} de sa médaille.|Zijn vader is trots op zijn medaille.|trots||
11915|B1|Le concert est annulé et je suis très {déçu}.|Het concert gaat niet door en ik ben erg teleurgesteld.|teleurgesteld||
11916|B1|Elle est {enceinte} : le bébé naîtra en juin.|Ze is zwanger: de baby wordt in juni geboren.|zwanger||
11917|B1|Attention, ne touche pas le plat, il est {brûlant} !|Pas op, raak de schaal niet aan, hij is gloeiend heet!|gloeiend heet||
11918|B1|Le {bruit} des voitures m'empêche de dormir.|Het lawaai van de auto's houdt me uit mijn slaap.|lawaai||le bruit
11919|B1|Il a beaucoup d'{expérience} : il est professeur depuis trente ans.|Hij heeft veel ervaring: hij is al dertig jaar docent.|ervaring||l'expérience
11920|B1|J'ai fait une {erreur} dans mon calcul, il faut recommencer.|Ik heb een fout gemaakt in mijn berekening, het moet opnieuw.|fout||l'erreur
11921|B1|Son {comportement} est inacceptable : il insulte tout le monde.|Zijn gedrag is onaanvaardbaar: hij scheldt iedereen uit.|gedrag||le comportement
11922|B1|La {santé} est plus importante que l'argent : il faut bien manger et faire du sport.|Gezondheid is belangrijker dan geld: je moet goed eten en sporten.|gezondheid||la santé
11923|B1|Il faut trier les {déchets} : le verre ici, le papier là.|Je moet het afval scheiden: het glas hier, het papier daar.|afval||les déchets
11924|B1|Le vol a deux heures de {retard} à cause de l'orage.|De vlucht heeft door het onweer twee uur vertraging.|vertraging||le retard
11925|B1|Il a obtenu son {permis de conduire} à dix-huit ans.|Hij heeft op zijn achttiende zijn rijbewijs gehaald.|rijbewijs||le permis de conduire
11926|B2|Le {témoin} a raconté à la police ce qu'il avait vu.|De getuige heeft de politie verteld wat hij had gezien.|getuige||le témoin
11927|B2|Son avocat a trouvé une {preuve} de son innocence.|Zijn advocaat heeft een bewijs van zijn onschuld gevonden.|bewijs||la preuve
11928|B2|L'{enquête} de la police a duré six mois.|Het onderzoek van de politie duurde zes maanden.|onderzoek||l'enquête
11929|B2|Le {développement} de cette application a coûté deux ans de travail aux informaticiens.|De ontwikkeling van deze app kostte de informatici twee jaar werk.|ontwikkeling||le développement
11930|B2|Il a fini par {avouer} son crime devant le juge.|Uiteindelijk heeft hij zijn misdaad voor de rechter bekend.|bekennen||
11931|B2|On ne peut pas lui faire {confiance} : il ment souvent.|Je kunt hem niet vertrouwen: hij liegt vaak.|vertrouwen||la confiance
11932|B2|Elle a pris un {congé} sans solde pour voyager pendant un an.|Ze heeft onbetaald verlof genomen om een jaar te reizen.|verlof||le congé
11933|B2|Cette entreprise va {embaucher} cinquante nouveaux employés.|Dit bedrijf gaat vijftig nieuwe werknemers aannemen.|aannemen (personeel)||
11934|B2|Son patron veut le {licencier} parce qu'il arrive toujours en retard.|Zijn baas wil hem ontslaan omdat hij altijd te laat komt.|ontslaan||
11935|B2|Ce tableau est faux : c'est une {copie}, pas l'original.|Dit schilderij is nep: het is een kopie, niet het origineel.|kopie||la copie
11936|B2|L'{inondation} a détruit plusieurs maisons près du fleuve.|De overstroming heeft meerdere huizen bij de rivier verwoest.|overstroming||l'inondation
11937|B2|Il est {têtu} : il ne change jamais d'avis.|Hij is koppig: hij verandert nooit van mening.|koppig||
11938|B2|Elle a besoin d'un {prêt} de la banque pour acheter sa maison.|Ze heeft een lening van de bank nodig om haar huis te kopen.|lening||le prêt
11939|B2|Il est {malentendant} : il porte un appareil auditif.|Hij is slechthorend: hij draagt een gehoorapparaat.|slechthorend||
11940|B2|La {concurrence} entre ces deux supermarchés fait baisser les prix.|De concurrentie tussen deze twee supermarkten drukt de prijzen.|concurrentie||la concurrence
11941|C1|Il s'agit d'un {malentendu} : je voulais dire exactement le contraire.|Het gaat om een misverstand: ik bedoelde precies het tegenovergestelde.|misverstand||le malentendu
11942|C1|Le {bilan} de l'accident est lourd : douze morts et trente blessés.|De balans van het ongeluk is zwaar: twaalf doden en dertig gewonden.|balans, eindstand||le bilan
11943|C1|Le {pouvoir} d'achat des ménages a baissé avec l'inflation.|De koopkracht van de huishoudens is door de inflatie gedaald.|macht, kracht||le pouvoir
11944|C1|Il a fait preuve d'une grande {bienveillance} envers les plus faibles.|Hij toonde grote welwillendheid tegenover de zwaksten.|welwillendheid||la bienveillance
11945|C1|Cette mesure ne fera qu'{aggraver} la crise au lieu de la résoudre.|Deze maatregel zal de crisis alleen maar verergeren in plaats van oplossen.|verergeren||
11946|C1|Le ministre a dû {démentir} la rumeur : tout était faux.|De minister moest het gerucht ontkennen: alles was onwaar.|ontkennen||
11947|C1|Les deux pays ont signé un {traité} de paix.|De twee landen hebben een vredesverdrag getekend.|verdrag||le traité
11948|C1|Son argument est {pertinent} : il touche au cœur du problème.|Zijn argument is relevant: het raakt de kern van het probleem.|relevant||
11949|C1|Il a tout fait pour {entraver} l'enquête, mais les policiers ont continué.|Hij heeft er alles aan gedaan om het onderzoek te hinderen, maar de politie ging door.|hinderen||
11950|C1|La grève va {paralyser} tout le pays : plus aucun train ne circulera.|De staking gaat het hele land platleggen: er rijdt geen trein meer.|platleggen||`;
/** In French a space that never breaks stands before ? ! ; : and inside « ». */
const nb = <T extends {text: string}>(b: T): T => ({...b, text: b.text.replace(/ ([?!;:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')});
const rows = parseRows('fr', ROWS).map(nb), words = parseWords(WORDS).map(nb);
/** The nouns with their article: a learner sees "la maison" on a card and in the games. */
const LISTED = new Map(words.map(w => [w.word, w.term || w.word]));
const PAST = /\b(hier|derni(?:er|ère)|m'a promis|savais|à ta place|n'est pas là|ce jour-là|avant|autrefois|il y a (une?|deux|trois|dix)|en \d{4})\b/i, LATER = /\b(demain|ce soir|prochaine?|bientôt|dans (dix|deux|cinq|une?) )|dépêche/i, NOW = /\b(maintenant|depuis|aujourd'hui|encore)\b|regarde/i;
export const FR: FixedLang = {
  lang: 'fr', rules: RULES, rows, words, approved: FR_ON ? [...rows, ...words].map(b => b.nr) : [], no: 'ne pas ',
  // en stands in the sentence already, so the learner only writes travaillant
  verb: v => (v.tense === 'gerpart' || v.tense === 'partpres' ? partFr(v.inf) : buildFr(v.inf, v.tense as FrTense, v.subject, {not: v.not, ask: v.ask})),
  names: {pres: ['présent'], impf: ['imparfait'], fut: ['futur simple'], near: ['futur proche'], pc: ['passé composé'], pqp: ['plus-que-parfait'], futant: ['futur antérieur'], cond: ['conditionnel présent'], subj: ['subjonctif présent'], subjp: ['subjonctif passé'], imp: ['impératif'], gerpart: ['gérondif'], partpres: ['participe présent'], ps: ['passé simple']},
  // a past tense is no good sentence next to demain or maintenant, a present tense or a future none next to hier
  allows: (text, tense) => !(/^(impf|pc|pqp|subjp)$/.test(tense) ? LATER.test(text) || NOW.test(text) : PAST.test(text) || /^(fut|near)$/.test(tense) && /\b(maintenant|depuis|aujourd'hui|encore)\b|regarde|^comment/i.test(text) || tense === 'pres' && /\bun jour\b|dans deux ans/i.test(text)),
  listed: w => LISTED.get(w) || w, same: sameFr, forms: allFormsFr,
  slips: w => [...new Set([w, ...['s', 'x', 'e', 'es', 'ment', 'ement', 'té', 'tion', 'ance', 'té'].flatMap(x => [w + x, w.slice(0, -1) + x]), w.replace(/al$/, 'als'), w.replace(/al$/, 'aux')])].filter(x => x.length > 1),
  small: /^(les? |la |l'|une? |des |du |se |s')/, common: new Set('les des une dans sur pour par avec est sont ont avez avons suis vous nous elle elles ils mon mes ton tes son ses que qui pas plus très trop mais cette ces aux tout tous quand comme leur leurs c\'est n\'est j\'ai'.split(' ')),
};
