// v206: more Brazilian Portuguese (the owner, 28 December 2026: "niet alle niveaus staan erbij"): the grammar of the learning line
// that was still missing in A1 to B1, a full B2, and C1. Same format and same rules as bankPt.ts, which reads these lists.
// Never change a number: it is stored as "vast-<nr>".
import type {TopicCode} from './topics.ts';

/** Why the right option is right; {0} = the whole sentence. The sentences of pt-futuresimple have a rule of their own in bankPt.ts. */
export const CHOICE_MORE: Partial<Record<TopicCode, string>> = {
  'pt-ter': 'Ter is hebben: eu tenho, ele tem, nós temos, eles têm. Tem en há betekenen ook er is of er zijn, en blijven dan altijd enkelvoud.',
  'pt-pronoun': 'A gente betekent wij, maar krijgt de vorm van ele: a gente mora. Nós krijgt -mos: nós moramos. Você en o senhor krijgen ook de vorm van ele.',
  'pt-modal': 'Poder: kunnen of mogen. Querer: willen. Moeten is ter que, precisar of dever. Alleen ter heeft que nodig. Bij een ding: precisar de.',
  'pt-time': 'É uma hora, maar são duas horas. Om een tijd: às sete, ao meio-dia. Op een dag: no domingo, na sexta. In een maand of jaar: em julho, em 1995. De eerste dag: primeiro.',
  'pt-preposition': 'De: van of uit, en met een vervoermiddel (de ônibus). Em: in of op een plaats. Com: met. Sem: zonder. Para: voor of naar. Lopend is a pé.',
  'pt-much': 'Voor een ding of persoon past het woord erbij: muitos amigos, muita gente, poucas cadeiras. Betekent muito erg, dan verandert het niet: muito bonitas.',
  'pt-timeword': 'Há en faz: hoelang al of hoelang geleden. Desde: vanaf een moment. Até: tot. Daqui a: over een tijd. Já: al. Ainda: nog. Não … mais: niet meer.',
  'pt-prepphrase': 'Na deze plaats- en tijdwoorden komt meestal de: perto de, antes de, atrás de, ao lado de. Met een lidwoord wordt het do of da. Maar: em frente a. Entre en sobre staan alleen.',
  'pt-superlative': 'Het meest is o mais of a mais, en daarna de: o mais alto da turma. Eigen vormen: maior, menor, melhor, pior. Met -íssimo zeg je heel erg, en het past bij het woord waar het over gaat.',
  'pt-diminutive': 'Maak het klein of vriendelijk met -inho of -inha. Na een klank als é, ão of r komt er een z bij: cafezinho, pãozinho, florzinha. De k-klank en g-klank blijven: pouquinho, amiguinho.',
  'pt-adverb': 'Bom en mau zeggen iets over een ding of persoon, bem en mal over hoe iets gaat. Een woord op -mente maak je van de vrouwelijke vorm: claro, clara, claramente.',
  'pt-know': 'Saber: een feit weten of iets geleerd hebben (sei nadar). Conhecer: een persoon of plaats kennen. Eu conheci: ik leerde kennen. Eu soube: ik hoorde.',
  'pt-ifclause': 'Het kan echt gebeuren: se eu tiver, daarna vou of passo. Het is niet zo of onwaarschijnlijk: se eu tivesse, daarna faria.',
  'pt-sepassive': 'Met se zeg je niet wie het doet. Het werkwoord past bij het ding: vendem-se apartamentos. Met een voorzetsel erachter blijft het enkelvoud: precisa-se de vendedores.',
  'pt-reported': 'Na disse of perguntou gaat de tijd een stap terug: estou wordt estava, vou wordt ia of iria, perdi wordt tinha perdido. Na pediu que: terminasse. Na pediu para of mandou: het hele werkwoord.',
  'pt-linking': 'Tegenstelling: porém, mesmo assim, apesar de. Gevolg: portanto. Reden: como, pois, por causa de. Erbij: além disso. Uitleg: ou seja. Senão = anders. Em vez de = in plaats van. Já = daarentegen.',
  'pt-aspect': 'Acabar de: net gedaan. Deixar de en parar de: stoppen. Voltar a: weer doen. Começar a: beginnen. Estar prestes a: op het punt staan. Continuar, viver, vir en acabar met -ndo.',
  'pt-perfcomp': 'Tenho trabalhado: de laatste tijd, steeds weer, tot nu toe. Het deelwoord verandert niet. Eén keer gebeurd en klaar, of hoe vaak tot nu toe: gewoon falei, fui.',
  'pt-compsubj': 'Het is al gebeurd, na een wens, twijfel of gevoel. Nu gezegd: tenha feito. In het verleden of na como se: tivesse feito. Later klaar, na quando of assim que: tiver feito.',
  'pt-thirdcond': 'Het is anders gelopen. Na se: tivesse sabido. In het andere deel: teria ido, of iria en moraria voor nu. Na caso komt het presente do subjuntivo: caso haja.',
  'pt-clitic': 'Na não, nunca, ninguém, já, que en quando staat het vóór het werkwoord: não me diga. Na een heel werkwoord wordt o of a lo of la en valt de r weg: fazê-lo. Na -am, -em en -ão: levaram-no.',
  'pt-concession': 'Met subjuntivo: embora en ainda que = hoewel, mesmo que = zelfs als, desde que = mits, a não ser que = tenzij, caso = voor het geval, para que = zodat, sem que = zonder dat, até que = totdat. Já que = nu, omdat: gewone vorm.',
  'pt-regency': 'In verzorgde taal hoort dit voorzetsel vast bij dit woord: {0}',
  'pt-agreement': 'Haver (er is) en faz bij tijd blijven enkelvoud: houve acidentes, faz dez anos. Existir past bij het ding: existem soluções. Na fui eu que: paguei. Meio = een beetje verandert niet.',
  'pt-wordform': 'Van een werkwoord of bijvoeglijk naamwoord maak je een ding met -ção, -são, -mento, -eza, -ança of -ência, of met een korte vorm zoals escolha. Leer het woord als geheel: {0}',
  'pt-relprep': 'Het voorzetsel van het werkwoord komt vooraan: com quem, de que, em que. O qual en a qual passen bij het woord ervoor. Cujo past bij het woord erachter en krijgt geen lidwoord.',
  'pt-doublepart': 'Met ter: de lange vorm, die niet verandert (tinha prendido). Met ser of estar: de korte vorm, die past bij het woord waar het over gaat (foi preso, estão acesas). Sommige werkwoorden hebben er maar één: escrito.',
  'pt-idiom': 'Dit is een vaste uitdrukking. Leer haar als geheel: {0}',
  'pt-connadv': 'Formeel: conquanto = hoewel, porquanto = aangezien, todavia = toch, não obstante en a despeito de = ondanks, por conseguinte = bijgevolg, ao passo que = terwijl, tampouco = evenmin, a fim de = om te.',
  'pt-academic': 'Let op wat er achter het woord komt: abordar en acarretar zonder voorzetsel, visar a, carecer de, ao encontro de, partir do pressuposto. De hele zin: {0}',
  'pt-regadv': 'Deze combinatie ligt vast in formele taal. Haja vista verandert niet, en Vossa Excelência krijgt de vorm van ele. De hele zin: {0}',
  'pt-concadv': 'Hoe dan ook, wat er ook gebeurt: hier staat altijd een subjuntivo. Na por mais que, onde quer que en quer … quer: seja, esteja. In aconteça o que acontecer staat eerst het presente en dan het futuro.',
  'pt-subtle': 'Terá chegado: vermoedelijk al, of klaar voor een moment later. Teria pedido: naar men zegt. Estará en seriam: een gok. Fizera is een geschreven vorm van tinha feito. Quisera eu: had ik maar.',
  'pt-reduced': 'Een korte zin zonder que of quando. Het deelwoord past bij het woord erachter: concluída a reunião. Ao sair: toen ik wegging. Tendo perdido: omdat we hadden gemist. Por ter chegado: omdat ze kwam.',
};
// nr | topic | level | sentence with {answer} | help: options (the right one first), or the word;person | Dutch
export const ROWS_MORE = `5385|ter|A1|Eu {tenho} uma bicicleta vermelha.|tenho;tem;sou|Ik heb een rode fiets.
5386|ter|A1|{Tem} leite na geladeira?|Tem;É;Está|Is er melk in de koelkast?
5387|ter|A1|Nós {temos} aula na segunda.|temos;têm;estamos|Wij hebben maandag les.
5388|ter|A1|Ela {tem} vinte anos.|tem;é;está|Zij is twintig jaar.
5389|ter|A1|{Tem} muitos turistas na praia hoje.|Tem;É;São|Er zijn vandaag veel toeristen op het strand.
5390|ter|A1|Meus pais {têm} um carro velho.|têm;tem;temos|Mijn ouders hebben een oude auto.
5391|ter|A1|Você {tem} tempo agora?|tem;está;é|Heb je nu tijd?
5392|ter|A2|Não {há} ônibus aos domingos.|há;é;está|Er rijden op zondag geen bussen.
5393|ter|A2|Eu e minha irmã {temos} o mesmo quarto.|temos;tenho;têm|Mijn zus en ik hebben dezelfde kamer.
5394|ter|A2|Quantos quartos {tem} na sua casa?|tem;são;estão|Hoeveel kamers zijn er in jouw huis?
5395|ter|A1|Os alunos não {têm} dever hoje.|têm;tem;há|De leerlingen hebben vandaag geen huiswerk.
5396|ter|A2|{Há} uma farmácia naquela rua.|Há;Está;São|Er is een apotheek in die straat.
5397|pronoun|A1|A gente {mora} no mesmo prédio.|mora;moramos;moro|Wij wonen in hetzelfde gebouw.
5398|pronoun|A1|{Nós} gostamos de música.|Nós;A gente;Eles|Wij houden van muziek.
5399|pronoun|A1|{Eu} trabalho em casa.|Eu;Ele;Você|Ik werk thuis.
5400|pronoun|A1|{Elas} são minhas amigas.|Elas;Eles;Ela|Zij zijn mijn vriendinnen.
5401|pronoun|A1|João e Maria chegaram. {Eles} estão na sala.|Eles;Elas;Ele|João en Maria zijn er. Ze zijn in de woonkamer.
5402|pronoun|A1|A Ana não vem. {Ela} está doente.|Ela;Ele;Elas|Ana komt niet. Ze is ziek.
5403|pronoun|A1|{Você} fala inglês?|Você;Eu;Vocês|Spreek je Engels?
5404|pronoun|A1|{Vocês} querem café?|Vocês;Você;Nós|Willen jullie koffie?
5405|pronoun|A2|Eu e o Pedro estudamos juntos. {Nós} temos prova amanhã.|Nós;Eles;A gente|Pedro en ik leren samen. We hebben morgen een toets.
5406|pronoun|A2|Hoje a gente {vai} ao cinema.|vai;vamos;vão|Vandaag gaan we naar de bioscoop.
5407|pronoun|A2|Minhas irmãs não estão aqui. {Elas} foram ao mercado.|Elas;Eles;Nós|Mijn zussen zijn niet hier. Ze zijn naar de markt gegaan.
5408|pronoun|A2|O senhor {quer} um copo de água?|quer;quero;querem|Wilt u een glas water?
5409|modal|A1|Nós precisamos {de} uma mesa maior.|de;a;que|Wij hebben een grotere tafel nodig.
5410|modal|A1|Eu {tenho} que trabalhar amanhã.|tenho;preciso;devo|Ik moet morgen werken.
5411|modal|A1|Você {pode} abrir a janela, por favor?|pode;tem;quero|Kun je het raam opendoen, alsjeblieft?
5412|modal|A1|Nós {queremos} dois cafés, por favor.|queremos;podemos;devemos|Wij willen graag twee koffie.
5413|modal|A1|Eu {preciso} de um casaco novo.|preciso;quero;tenho|Ik heb een nieuwe jas nodig.
5414|modal|A1|Você {quer} dançar comigo?|quer;quero;tem|Wil je met me dansen?
5415|modal|A1|Vocês não {podem} fumar aqui.|podem;pode;têm|Jullie mogen hier niet roken.
5416|modal|A2|Você está doente e {deve} beber mais água.|deve;devo;tem|Je bent ziek en moet meer water drinken.
5417|modal|A1|Estou com sede. {Posso} beber água?|Posso;Tenho;Pode|Ik heb dorst. Mag ik water drinken?
5418|modal|A2|Os alunos {têm} que chegar às oito.|têm;devem;precisam|De leerlingen moeten er om acht uur zijn.
5419|modal|A2|A gente {precisa} comprar pão.|precisa;precisamos;tem|We moeten brood kopen.
5420|modal|A2|Meu filho não {quer} comer legumes.|quer;quero;querem|Mijn zoon wil geen groente eten.
5421|time|A1|A aula começa {às} sete horas.|às;em;na|De les begint om zeven uur.
5422|time|A1|{É} uma hora da tarde.|É;São;Está|Het is één uur 's middags.
5423|time|A1|{São} três e meia.|São;É;Estão|Het is half vier.
5424|time|A1|Eu trabalho {de} segunda a sexta.|de;em;a|Ik werk van maandag tot en met vrijdag.
5425|time|A1|Meu aniversário é {em} julho.|em;no;a|Ik ben in juli jarig.
5426|time|A1|Ela nasceu {em} 1995.|em;no;às|Zij is in 1995 geboren.
5427|time|A2|O almoço é {ao} meio-dia.|ao;à;no|De lunch is om twaalf uur 's middags.
5428|time|A1|{No} domingo eu durmo até tarde.|No;Na;Em|Zondag slaap ik uit.
5429|time|A1|A festa é {na} sexta-feira.|na;no;em|Het feest is vrijdag.
5430|time|A1|Eu tomo café {de} manhã.|de;em;no|Ik drink 's ochtends koffie.
5431|time|A2|Hoje é {primeiro} de maio.|primeiro;primeira;primeiros|Vandaag is het 1 mei.
5432|time|A2|A loja abre das nove {às} seis.|às;a;em|De winkel is open van negen tot zes.
5433|preposition|A1|Eu vou ao trabalho {de} ônibus.|de;com;a|Ik ga met de bus naar mijn werk.
5434|preposition|A1|Eu moro {com} meus pais.|com;de;para|Ik woon bij mijn ouders.
5435|preposition|A1|Esta mesa é {para} quatro pessoas.|para;em;a|Deze tafel is voor vier personen.
5436|preposition|A1|Minha professora é {de} Portugal.|de;em;com|Mijn lerares komt uit Portugal.
5437|preposition|A1|Eu moro {em} Salvador.|em;de;a|Ik woon in Salvador.
5438|preposition|A1|Não gosto de café doce. Quero um café {sem} açúcar.|sem;com;de|Ik hou niet van zoete koffie. Ik wil een koffie zonder suiker.
5439|preposition|A1|Estou cansado e vou {para} casa agora.|para;de;com|Ik ben moe en ga nu naar huis.
5440|preposition|A2|As crianças vão à escola {a} pé.|a;de;em|De kinderen gaan lopend naar school.
5441|preposition|A1|Nós viajamos {de} avião.|de;com;a|Wij reizen met het vliegtuig.
5442|preposition|A1|Ela mora {em} uma casa grande.|em;a;para|Zij woont in een groot huis.
5443|preposition|A2|Hoje eu estudo {para} a prova de amanhã.|para;em;de|Vandaag leer ik voor de toets van morgen.
5444|preposition|A1|O bolo é {de} chocolate.|de;em;a|Het is een chocoladetaart.
5445|much|A1|Ela tem {muitos} amigos.|muitos;muitas;muito|Zij heeft veel vrienden.
5446|much|A1|Eu estou {muito} cansada.|muito;muita;muitas|Ik ben erg moe.
5447|much|A1|Tem {muita} gente na rua.|muita;muito;muitas|Er zijn veel mensen op straat.
5448|much|A1|Nós bebemos {muito} café.|muito;muita;muitos|Wij drinken veel koffie.
5449|much|A1|Hoje temos {pouco} tempo.|pouco;pouca;poucos|Vandaag hebben we weinig tijd.
5450|much|A1|Há {poucas} cadeiras na sala.|poucas;poucos;pouca|Er zijn weinig stoelen in de kamer.
5451|much|A2|As ruas são {muito} bonitas.|muito;muitas;muita|De straten zijn erg mooi.
5452|much|A1|Comprei {muitas} frutas na feira.|muitas;muitos;muito|Ik heb veel fruit gekocht op de markt.
5453|much|A2|Você trabalha {demais}. Precisa descansar.|demais;muita;muitos|Je werkt te veel. Je moet uitrusten.
5454|much|A2|Eu tenho {pouca} paciência de manhã.|pouca;pouco;poucas|Ik heb 's ochtends weinig geduld.
5455|much|A2|Quero um {pouco} de arroz.|pouco;pouca;muito|Ik wil een beetje rijst.
5456|much|A1|{Muitas} pessoas falam português.|Muitas;Muitos;Muita|Veel mensen spreken Portugees.
5457|futuresimple|A2|Amanhã {choverá} em todo o estado.|chover;1|Morgen zal het in de hele deelstaat regenen.
5458|futuresimple|A2|No ano que vem, eu {farei} um curso novo.|fazer;0|Volgend jaar zal ik een nieuwe cursus doen.
5459|futuresimple|A2|O presidente {visitará} três países em maio.|visitar;1|De president zal in mei drie landen bezoeken.
5460|futuresimple|A2|Nós {teremos} uma resposta até sexta.|ter;2|We zullen uiterlijk vrijdag een antwoord hebben.
5461|futuresimple|B1|Os resultados {sairão} na próxima semana.|sair;3|De uitslagen zullen volgende week bekend worden.
5462|futuresimple|A2|A loja {abrirá} às dez no feriado.|abrir;1|De winkel zal op de feestdag om tien uur opengaan.
5463|futuresimple|B1|Eu nunca {esquecerei} esta viagem.|esquecer;0|Ik zal deze reis nooit vergeten.
5464|futuresimple|A2|O trem {chegará} com uma hora de atraso.|chegar;1|De trein zal met een uur vertraging aankomen.
5465|futuresimple|A2|Vocês {receberão} o convite por e-mail.|receber;3|Jullie zullen de uitnodiging per e-mail krijgen.
5466|futuresimple|B1|A empresa não {dirá} o motivo da mudança.|dizer;1|Het bedrijf zal de reden van de verandering niet noemen.
5467|futuresimple|B1|Nós {traremos} a sobremesa no domingo.|trazer;2|Wij zullen zondag het toetje meenemen.
5468|futuresimple|B1|Um dia, você {entenderá} por que eu fiz isso.|entender;1|Op een dag zul je begrijpen waarom ik dat heb gedaan.
5469|timeword|A2|Moro aqui {há} cinco anos.|há;desde;a|Ik woon hier al vijf jaar.
5470|timeword|A2|Trabalho nesta empresa {desde} 2019.|desde;há;faz|Ik werk sinds 2019 bij dit bedrijf.
5471|timeword|A2|{Faz} dois meses que não vejo meu irmão.|Faz;Fazem;Desde|Ik heb mijn broer al twee maanden niet gezien.
5472|timeword|A2|Ela saiu {há} dez minutos.|há;desde;até|Zij is tien minuten geleden weggegaan.
5473|timeword|A2|Você {já} almoçou?|já;ainda;desde|Heb je al geluncht?
5474|timeword|A2|São dez da noite e ele {ainda} não chegou do trabalho.|ainda;já;mais|Het is tien uur 's avonds en hij is nog niet terug van zijn werk.
5475|timeword|A2|Fico no Brasil {até} o fim do mês, depois volto para casa.|até;desde;há|Ik blijf tot het eind van de maand in Brazilië, daarna ga ik terug naar huis.
5476|timeword|B1|Daqui {a} dois dias começam as férias.|a;há;em|Over twee dagen begint de vakantie.
5477|timeword|A2|Ele se mudou. Não mora {mais} aqui.|mais;já;ainda|Hij is verhuisd. Hij woont hier niet meer.
5478|timeword|A2|Estudo português {desde} janeiro.|desde;há;faz|Ik leer sinds januari Portugees.
5479|timeword|B1|O ônibus passou {há} pouco.|há;a;desde|De bus is net voorbijgekomen.
5480|timeword|A2|Tenho trinta anos e {ainda} moro com meus pais.|ainda;já;desde|Ik ben dertig en woon nog steeds bij mijn ouders.
5481|prepphrase|A2|A farmácia fica {ao} lado do banco.|ao;a;em|De apotheek is naast de bank.
5482|prepphrase|A2|O gato está embaixo {da} mesa.|da;a;na|De kat zit onder de tafel.
5483|prepphrase|A2|Os livros estão em cima {da} estante.|da;à;pela|De boeken liggen boven op de boekenkast.
5484|prepphrase|A2|Moro perto {do} metrô.|do;ao;no|Ik woon dicht bij de metro.
5485|prepphrase|A2|Lavo as mãos antes {de} comer.|de;a;que|Ik was mijn handen voor het eten.
5486|prepphrase|A2|Depois {do} jantar, vemos um filme.|do;o;no|Na het avondeten kijken we een film.
5487|prepphrase|A2|Estacionei em frente {ao} hotel.|ao;no;o|Ik heb voor het hotel geparkeerd.
5488|prepphrase|A2|As chaves estão {dentro} da gaveta.|dentro;entre;em|De sleutels liggen in de la.
5489|prepphrase|A2|O banco fica {entre} a padaria e o correio.|entre;perto;atrás|De bank ligt tussen de bakker en het postkantoor.
5490|prepphrase|A2|A escola fica longe {de} casa.|de;a;em|De school is ver van huis.
5491|prepphrase|A2|Tem um jardim {atrás} da casa.|atrás;trás;entre|Er is een tuin achter het huis.
5492|prepphrase|B1|Falamos {sobre} o trabalho.|sobre;sob;entre|We hebben over het werk gepraat.
5493|superlative|A2|Este bolo está {gostosíssimo}.|gostosíssimo;gostosíssima;gostosíssimos|Deze taart is superlekker.
5494|superlative|A2|São Paulo é a {maior} cidade do Brasil.|maior;mais grande;maiores|São Paulo is de grootste stad van Brazilië.
5495|superlative|A2|Ela é a aluna mais alta {da} turma.|da;à;que|Zij is de langste leerling van de klas.
5496|superlative|A2|Foi o {pior} filme que já vi.|pior;mais ruim;mais mal|Het was de slechtste film die ik ooit heb gezien.
5497|superlative|A2|Esse restaurante é {caríssimo}.|caríssimo;caríssima;caríssimos|Dat restaurant is heel erg duur.
5498|superlative|A2|É o dia {mais} quente do ano.|mais;muito;maior|Het is de warmste dag van het jaar.
5499|superlative|B1|A prova foi {facílima}.|facílima;facílimo;facílimas|De toets was heel erg makkelijk.
5500|superlative|A2|Estas são as {melhores} praias do Nordeste.|melhores;mais boas;melhor|Dit zijn de beste stranden van het noordoosten.
5501|superlative|A2|Ele é o jogador mais famoso {do} mundo.|do;ao;que|Hij is de beroemdste speler ter wereld.
5502|superlative|A2|Meu irmão {mais} novo mora em Recife.|mais;menor;tão|Mijn jongste broer woont in Recife.
5503|superlative|B1|As malas estão {pesadíssimas}.|pesadíssimas;pesadíssima;pesadíssimos|De koffers zijn loodzwaar.
5504|superlative|B1|De todos os quartos, este é o {menos} caro.|menos;menor;pior|Van alle kamers is deze het minst duur.
5505|diminutive|A2|Vamos tomar um {cafezinho}?|cafezinho;cafeinho;cafezinha|Zullen we een kopje koffie drinken?
5506|diminutive|A2|Minha avó mora em uma {casinha} azul.|casinha;casazinha;casinho|Mijn oma woont in een blauw huisje.
5507|diminutive|A2|Espere só um {minutinho}, por favor.|minutinho;minutozinho;minutinha|Wacht even een minuutje, alstublieft.
5508|diminutive|B1|O bebê tem umas {mãozinhas} lindas.|mãozinhas;mãosinhas;mãozinhos|De baby heeft prachtige handjes.
5509|diminutive|A2|Comprei um {pãozinho} na padaria.|pãozinho;pãoinho;pãozinha|Ik heb een broodje gekocht bij de bakker.
5510|diminutive|B1|Ela colheu umas {florzinhas} no jardim.|florzinhas;florzinhos;florzinha|Zij heeft wat bloemetjes geplukt in de tuin.
5511|diminutive|A2|Meu {irmãozinho} tem quatro anos.|irmãozinho;irmãoinho;irmãozinha|Mijn broertje is vier jaar.
5512|diminutive|A2|A escola fica {pertinho} daqui.|pertinho;pertozinho;pertinha|De school is hier heel dichtbij.
5513|diminutive|A2|Quero só um {pouquinho} de leite.|pouquinho;poucinho;pouquinha|Ik wil maar een klein beetje melk.
5514|diminutive|B1|O menino fez um {barquinho} de papel.|barquinho;barcinho;barquinha|De jongen heeft een papieren bootje gemaakt.
5515|diminutive|A2|Meu avô acorda {cedinho} todos os dias.|cedinho;cedozinho;cedinha|Mijn opa wordt elke dag lekker vroeg wakker.
5516|diminutive|B1|O {amiguinho} do meu filho vem brincar hoje.|amiguinho;amiginho;amiguinha|Het vriendje van mijn zoon komt vandaag spelen.
5517|adverb|A2|Ela canta muito {bem}.|bem;bom;boa|Zij zingt heel goed.
5518|adverb|A2|Esse filme é {bom}.|bom;bem;boa|Die film is goed.
5519|adverb|A2|Dormi {mal} esta noite.|mal;mau;má|Ik heb vannacht slecht geslapen.
5520|adverb|A2|Ele está de {mau} humor.|mau;mal;má|Hij heeft een slecht humeur.
5521|adverb|B1|Meu pai dirige {cuidadosamente}.|cuidadosamente;cuidadosomente;cuidadosa|Mijn vader rijdt voorzichtig.
5522|adverb|B1|A reunião terminou {rapidamente}.|rapidamente;rápidamente;rapidomente|De vergadering was snel afgelopen.
5523|adverb|A2|A professora explicou tudo {claramente}.|claramente;claromente;claros|De lerares legde alles duidelijk uit.
5524|adverb|A2|Minha avó não está {bem} hoje.|bem;bom;mau|Het gaat vandaag niet goed met mijn oma.
5525|adverb|B1|Foi uma {má} ideia.|má;mal;mau|Het was een slecht idee.
5526|adverb|A2|{Infelizmente}, não posso ir.|Infelizmente;Infeliz;Infelizes|Helaas kan ik niet gaan.
5527|adverb|A2|Os atores trabalharam muito {bem}.|bem;bons;bom|De acteurs speelden heel goed.
5528|adverb|B1|Ela respondeu {educadamente} à pergunta.|educadamente;educadomente;educado|Zij beantwoordde de vraag beleefd.
5529|know|A2|Você {conhece} a minha irmã?|conhece;sabe;pode|Ken je mijn zus?
5530|know|A2|Eu não {sei} que horas são.|sei;conheço;posso|Ik weet niet hoe laat het is.
5531|know|A2|Ela {sabe} cozinhar muito bem.|sabe;conhece;tem|Zij kan heel goed koken.
5532|know|A2|Eles {conhecem} bem o centro da cidade.|conhecem;sabem;podem|Zij kennen het centrum van de stad goed.
5533|know|A2|Nós não {sabemos} onde ele mora.|sabemos;conhecemos;podemos|Wij weten niet waar hij woont.
5534|know|B1|Eu {conheci} meu marido na faculdade.|conheci;soube;pude|Ik heb mijn man op de universiteit leren kennen.
5535|know|B1|Ontem eu {soube} que vocês vão se casar.|soube;conheci;pude|Gisteren hoorde ik dat jullie gaan trouwen.
5536|know|A2|Você {sabe} se o banco está aberto?|sabe;conhece;pode|Weet je of de bank open is?
5537|know|A2|Quero {conhecer} o Japão um dia.|conhecer;saber;poder|Ik wil ooit Japan leren kennen.
5538|know|A2|Meu filho ainda não {sabe} ler.|sabe;conhece;tem|Mijn zoon kan nog niet lezen.
5539|know|A2|Não {conheço} ninguém nesta festa.|conheço;sei;posso|Ik ken niemand op dit feest.
5540|know|A2|Vocês {sabem} por que a loja fechou?|sabem;conhecem;podem|Weten jullie waarom de winkel gesloten is?
5541|ifclause|B1|Se eu {tiver} tempo amanhã, passo na sua casa.|tiver;tivesse;tenha|Als ik morgen tijd heb, kom ik bij je langs.
5542|ifclause|B1|Se eu {tivesse} mais tempo, faria um curso de fotografia.|tivesse;tiver;tenha|Als ik meer tijd had, zou ik een cursus fotografie doen.
5543|ifclause|B1|Se chover no sábado, nós {vamos ficar} em casa.|vamos ficar;ficaríamos;ficávamos|Als het zaterdag regent, blijven we thuis.
5544|ifclause|B1|Se ele soubesse a verdade, {ficaria} furioso.|ficaria;fica;vai ficar|Als hij de waarheid wist, zou hij woedend zijn.
5545|ifclause|B1|Se vocês {quiserem}, podemos sair mais cedo.|quiserem;quisessem;queiram|Als jullie willen, kunnen we eerder weggaan.
5546|ifclause|B1|Se eu fosse você, não {aceitaria} essa proposta.|aceitaria;aceito;aceitei|Als ik jou was, zou ik dat voorstel niet aannemen.
5547|ifclause|B1|Se você {vier} de carro, pode me dar uma carona?|vier;viesse;venha|Als je met de auto komt, kun je me dan een lift geven?
5548|ifclause|B1|Se nós {morássemos} perto da praia, nadaríamos todo dia.|morássemos;morarmos;moremos|Als we dicht bij het strand woonden, zouden we elke dag zwemmen.
5549|ifclause|B1|Eu ajudaria se {pudesse}, mas estou sem tempo.|pudesse;puder;possa|Ik zou helpen als ik kon, maar ik heb geen tijd.
5550|ifclause|B1|Me ligue se {houver} algum problema.|houver;houvesse;haja|Bel me als er een probleem is.
5551|ifclause|B1|Se o voo {atrasar}, vamos perder a conexão.|atrasar;atrasasse;atrase|Als de vlucht vertraagd is, missen we de aansluiting.
5552|ifclause|B1|Se não {fosse} tão caro, eu compraria.|fosse;for;seja|Als het niet zo duur was, zou ik het kopen.
5553|sepassive|B1|{Vendem-se} apartamentos neste prédio.|Vendem-se;Vende-se;Vender-se|In dit gebouw worden appartementen verkocht.
5554|sepassive|B1|{Aluga-se} um quarto para estudante.|Aluga-se;Alugam-se;Alugar-se|Kamer te huur voor een student.
5555|sepassive|B1|{Precisa-se} de vendedores com experiência.|Precisa-se;Precisam-se;Precisar-se|Verkopers met ervaring gezocht.
5556|sepassive|B1|Aqui se {fala} português.|fala;falam;falamos|Hier wordt Portugees gesproken.
5557|sepassive|B1|Neste restaurante se {come} muito bem.|come;comem;comemos|In dit restaurant eet je heel goed.
5558|sepassive|B1|{Consertam-se} bicicletas nesta loja.|Consertam-se;Conserta-se;Consertar-se|In deze winkel worden fietsen gerepareerd.
5559|sepassive|B1|Não se {pode} estacionar nesta rua.|pode;podem;podemos|In deze straat mag je niet parkeren.
5560|sepassive|B1|{Trata-se} de problemas antigos.|Trata-se;Tratam-se;Tratar-se|Het gaat om oude problemen.
5561|sepassive|B1|Ainda não se {sabe} a causa do acidente.|sabe;sabem;sabemos|De oorzaak van het ongeluk is nog niet bekend.
5562|sepassive|B1|Nesta região se {produzem} vinhos excelentes.|produzem;produz;produzimos|In deze streek worden uitstekende wijnen gemaakt.
5563|sepassive|B1|Como se {escreve} o seu sobrenome?|escreve;escrevem;escrevemos|Hoe schrijf je je achternaam?
5564|sepassive|B1|Nas férias se {dorme} até mais tarde.|dorme;dormem;dormimos|In de vakantie slaap je langer uit.
5565|reported|B1|Ele disse que {estava} cansado e foi dormir.|estava;esteja;estivesse|Hij zei dat hij moe was en ging slapen.
5566|reported|B1|Ela me perguntou se eu {queria} jantar com eles.|queria;queira;quisesse|Zij vroeg me of ik met hen wilde eten.
5567|reported|B1|O médico disse que eu {precisava} descansar.|precisava;precisasse;precise|De dokter zei dat ik moest uitrusten.
5568|reported|B1|Ana contou que {tinha perdido} as chaves no dia anterior.|tinha perdido;perde;vai perder|Ana vertelde dat ze de dag ervoor haar sleutels was kwijtgeraakt.
5569|reported|B1|Eles prometeram que {chegariam} antes das oito.|chegariam;chegassem;cheguem|Zij beloofden dat ze voor acht uur zouden komen.
5570|reported|B1|Meu chefe pediu que eu {terminasse} o relatório.|terminasse;terminava;terminaria|Mijn baas vroeg of ik het rapport wilde afmaken.
5571|reported|B1|Ela perguntou onde eu {morava}.|morava;morasse;more|Zij vroeg waar ik woonde.
5572|reported|B1|O professor explicou que a prova {seria} na semana seguinte.|seria;fosse;seja|De leraar legde uit dat de toets de week erna zou zijn.
5573|reported|B1|Ele me pediu para {ligar} mais tarde.|ligar;ligasse;ligava|Hij vroeg me om later te bellen.
5574|reported|B1|Perguntei ao porteiro se alguém {tinha deixado} uma encomenda.|tinha deixado;tenha deixado;deixe|Ik vroeg de portier of iemand een pakje had achtergelaten.
5575|reported|B1|Ele avisou na segunda: "Viajo amanhã." Ele avisou que viajaria no dia {seguinte}.|seguinte;anterior;passado|Hij zei maandag: "Ik ga morgen op reis." Hij zei dat hij de volgende dag op reis zou gaan.
5576|reported|B1|O guarda mandou a gente {esperar} lá fora.|esperar;esperasse;esperava|De bewaker zei dat we buiten moesten wachten.
5577|linking|B1|O hotel era caro; {porém}, valeu a pena.|porém;portanto;além disso|Het hotel was duur, maar het was het waard.
5578|linking|B1|Não estudei nada; {portanto}, fui mal na prova.|portanto;porém;mesmo assim|Ik had niets geleerd, dus ging de toets slecht.
5579|linking|B1|O apartamento é pequeno. {Além disso}, fica longe do centro.|Além disso;No entanto;Portanto|Het appartement is klein. Bovendien ligt het ver van het centrum.
5580|linking|B1|Estava chovendo muito. {Mesmo assim}, fomos caminhar.|Mesmo assim;Por isso;Além disso|Het regende hard. Toch gingen we wandelen.
5581|linking|B1|Cheguei atrasado {por causa do} trânsito.|por causa do;porque;apesar do|Ik kwam te laat door het verkeer.
5582|linking|B1|{Apesar da} chuva, o jogo continuou.|Apesar da;Por causa da;Embora a|Ondanks de regen ging de wedstrijd door.
5583|linking|B1|Ele é vegetariano, {ou seja}, não come carne.|ou seja;porém;mesmo assim|Hij is vegetariër, dat wil zeggen: hij eet geen vlees.
5584|linking|B1|{Em vez de} pegar o carro, fomos de bicicleta.|Em vez de;Apesar de;Por causa de|In plaats van de auto te nemen, gingen we met de fiets.
5585|linking|B1|Leve um casaco, {senão} você vai passar frio.|senão;portanto;embora|Neem een jas mee, anders krijg je het koud.
5586|linking|B1|Ele gosta de praia; {já} a irmã prefere a montanha.|já;portanto;pois|Hij houdt van het strand; zijn zus houdt juist meer van de bergen.
5587|linking|B1|{Como} não havia ônibus, voltamos a pé.|Como;Embora;Por isso|Omdat er geen bus was, gingen we lopend terug.
5588|linking|B1|Fale baixo, {pois} o bebê está dormindo.|pois;portanto;porém|Praat zacht, want de baby slaapt.
5589|aspect|B1|Acabamos {de} jantar, mas ainda tem comida.|de;a;em|We hebben net gegeten, maar er is nog eten.
5590|aspect|B1|Ele deixou {de} fumar no ano passado.|de;a;em|Hij is vorig jaar gestopt met roken.
5591|aspect|B1|Depois das férias, ela voltou {a} estudar.|a;de;em|Na de vakantie is ze weer gaan studeren.
5592|aspect|B1|Continuo {procurando} um emprego melhor.|procurando;procurar;procurado|Ik blijf een betere baan zoeken.
5593|aspect|B1|O bebê começou {a} chorar no avião.|a;de;em|De baby begon te huilen in het vliegtuig.
5594|aspect|B1|Os preços não param {de} subir.|de;a;em|De prijzen blijven maar stijgen.
5595|aspect|B1|{Acabo} de falar com o gerente; ele já vem.|Acabo;Deixo;Volto|Ik heb net met de manager gesproken; hij komt eraan.
5596|aspect|B1|Meu vizinho {vive} reclamando do barulho.|vive;deixa;volta|Mijn buurman klaagt de hele tijd over het lawaai.
5597|aspect|B1|Há anos ela {vem} trabalhando neste livro.|vem;deixa;volta|Zij werkt al jaren aan dit boek.
5598|aspect|B1|Fomos jantar fora e {acabamos} gastando demais.|acabamos;deixamos;paramos|We gingen uit eten en gaven uiteindelijk te veel uit.
5599|aspect|B1|Estamos prestes {a} assinar o contrato.|a;de;em|We staan op het punt het contract te tekenen.
5600|aspect|B1|Quase caí, mas {consegui} me segurar.|consegui;acabei;voltei|Ik viel bijna, maar ik kon me nog vasthouden.
5601|perfcomp|B1|Ultimamente, tenho {dormido} mal.|dormido;dormindo;dormir|De laatste tijd slaap ik slecht.
5602|perfcomp|B1|Nos últimos meses, ela {tem viajado} muito a trabalho.|tem viajado;tem viajada;tem viajando|De laatste maanden reist ze veel voor haar werk.
5603|perfcomp|B1|{Tem chovido} quase todos os dias ultimamente.|Tem chovido;Têm chovido;Tem chovendo|Het regent de laatste tijd bijna elke dag.
5604|perfcomp|B1|Ontem eu {falei} com o diretor.|falei;tenho falado;tenho falando|Gisteren heb ik met de directeur gesproken.
5605|perfcomp|B1|Vocês {têm visto} o Paulo ultimamente?|têm visto;têm vendo;têm vistos|Hebben jullie Paulo de laatste tijd gezien?
5606|perfcomp|B1|No ano passado, nós {compramos} uma casa.|compramos;temos comprado;temos comprada|Vorig jaar hebben we een huis gekocht.
5607|perfcomp|B1|Eu {tenho ido} à academia três vezes por semana desde março.|tenho ido;tenho indo;tenho ir|Sinds maart ga ik drie keer per week naar de sportschool.
5608|perfcomp|B1|Os alunos têm {feito} muitos progressos.|feito;feitos;fazendo|De leerlingen gaan de laatste tijd goed vooruit.
5609|perfcomp|B1|Hoje de manhã ela {perdeu} o ônibus.|perdeu;tem perdido;tem perdendo|Vanochtend heeft ze de bus gemist.
5610|perfcomp|B1|Nos últimos tempos, a gente {tem saído} pouco.|tem saído;temos saído;tem saindo|De laatste tijd gaan we weinig uit.
5611|perfcomp|B1|Meu pai não tem se {sentido} bem nestes dias.|sentido;sentindo;sentir|Mijn vader voelt zich de laatste dagen niet goed.
5612|perfcomp|B1|Quantas vezes você já {foi} ao Brasil?|foi;tem ido;tem indo|Hoe vaak ben je al in Brazilië geweest?
5613|compsubj|B2|Espero que ele já {tenha chegado} em casa.|tenha chegado;tinha chegado;tiver chegado|Ik hoop dat hij al is thuisgekomen.
5614|compsubj|B2|Duvido que eles {tenham entendido} a explicação de ontem.|tenham entendido;têm entendido;tiverem entendido|Ik betwijfel of ze de uitleg van gisteren hebben begrepen.
5615|compsubj|B2|Quando você {tiver terminado} o relatório, me avise.|tiver terminado;tenha terminado;tivesse terminado|Laat het me weten als je het rapport af hebt.
5616|compsubj|B2|Ela agiu como se nada {tivesse acontecido}.|tivesse acontecido;tenha acontecido;tinha acontecido|Zij deed alsof er niets was gebeurd.
5617|compsubj|B2|Achei estranho que ninguém {tivesse reclamado} até aquele dia.|tivesse reclamado;tinha reclamado;tiver reclamado|Ik vond het vreemd dat tot die dag niemand had geklaagd.
5618|compsubj|B2|É uma pena que vocês não {tenham vindo} à festa.|tenham vindo;têm vindo;tiverem vindo|Het is jammer dat jullie niet naar het feest zijn gekomen.
5619|compsubj|B2|Assim que o banco {tiver aprovado} o crédito, compraremos a casa.|tiver aprovado;tenha aprovado;tivesse aprovado|Zodra de bank de lening heeft goedgekeurd, kopen we het huis.
5620|compsubj|B2|Não conheço ninguém que {tenha lido} esse livro até o fim.|tenha lido;tem lido;tiver lido|Ik ken niemand die dat boek helemaal heeft uitgelezen.
5621|compsubj|B2|Era impossível que ela já {tivesse recebido} a carta.|tivesse recebido;tenha recebido;tinha recebido|Het was onmogelijk dat ze de brief al had gekregen.
5622|compsubj|B2|Embora {tenhamos treinado} muito, perdemos o jogo.|tenhamos treinado;temos treinado;tivermos treinado|Hoewel we veel hebben getraind, hebben we de wedstrijd verloren.
5623|compsubj|B2|Eu preferia que você me {tivesse avisado} antes.|tivesse avisado;tenha avisado;tinha avisado|Ik had liever gehad dat je me eerder had gewaarschuwd.
5624|compsubj|B2|Talvez ela já {tenha saído}, porque ninguém atende o telefone.|tenha saído;tem saído;tiver saído|Misschien is ze al weg, want niemand neemt de telefoon op.
5625|thirdcond|B2|Se eu tivesse estudado mais, {teria passado} na prova.|teria passado;terei passado;tenha passado|Als ik meer had geleerd, was ik voor de toets geslaagd.
5626|thirdcond|B2|Se você {tivesse me avisado}, eu teria ido buscá-lo.|tivesse me avisado;teria me avisado;tiver me avisado|Als je het me had laten weten, had ik je opgehaald.
5627|thirdcond|B2|Nós não {teríamos perdido} o voo se tivéssemos saído mais cedo.|teríamos perdido;teremos perdido;tivermos perdido|We hadden de vlucht niet gemist als we eerder waren vertrokken.
5628|thirdcond|B2|O que você {teria feito} no meu lugar naquele dia?|teria feito;tenha feito;tivesse feito|Wat zou jij die dag in mijn plaats hebben gedaan?
5629|thirdcond|B2|Se eles não {tivessem vendido} a casa, hoje estariam ricos.|tivessem vendido;teriam vendido;tiverem vendido|Als ze het huis niet hadden verkocht, waren ze nu rijk.
5630|thirdcond|B2|Se ela tivesse aceitado o emprego, hoje {moraria} em Lisboa.|moraria;morará;morasse|Als ze de baan had aangenomen, woonde ze nu in Lissabon.
5631|thirdcond|B2|Caso {haja} algum imprevisto, eu ligo para vocês.|haja;houver;há|Mocht er iets onverwachts gebeuren, dan bel ik jullie.
5632|thirdcond|B2|Sem a sua ajuda, eu não {teria conseguido} terminar a tempo.|teria conseguido;terei conseguido;tivesse conseguido|Zonder jouw hulp was het me niet gelukt om op tijd klaar te zijn.
5633|thirdcond|B2|Se não {tivesse chovido} tanto, a estrada não teria sido fechada.|tivesse chovido;teria chovido;tiver chovido|Als het niet zo veel had geregend, was de weg niet afgesloten.
5634|thirdcond|B2|Teria sido melhor se nós {tivéssemos ficado} em casa.|tivéssemos ficado;teríamos ficado;tenhamos ficado|Het was beter geweest als we thuis waren gebleven.
5635|thirdcond|B2|Se eu fosse mais paciente, não {teria gritado} com ele ontem.|teria gritado;terei gritado;tenha gritado|Als ik geduldiger was, had ik gisteren niet tegen hem geschreeuwd.
5636|thirdcond|B2|Se alguém tivesse fechado a janela, a chuva não {teria molhado} os livros.|teria molhado;terá molhado;tivesse molhado|Als iemand het raam had dichtgedaan, waren de boeken niet nat geworden van de regen.
5637|clitic|B2|Não {me diga} que você esqueceu de novo.|me diga;diga-me;diga me|Zeg me niet dat je het weer bent vergeten.
5638|clitic|B2|Quero {convidá-lo} para a inauguração.|convidá-lo;convidar-lo;convidá-no|Ik wil u uitnodigen voor de opening.
5639|clitic|B2|Nunca {se sabe} o que vai acontecer.|se sabe;sabe-se;sabe se|Je weet nooit wat er gaat gebeuren.
5640|clitic|B2|As caixas estão prontas; pode {levá-las}.|levá-las;levar-las;leva-las|De dozen zijn klaar; je kunt ze meenemen.
5641|clitic|B2|Os documentos? Já {os enviei} ontem.|os enviei;enviei-os;enviei os|De documenten? Die heb ik gisteren al verstuurd.
5642|clitic|B2|A pessoa que {me atendeu} foi muito simpática.|me atendeu;atendeu-me;atendeu me|De persoon die me hielp was heel aardig.
5643|clitic|B2|É um trabalho delicado; é preciso {fazê-lo} com cuidado.|fazê-lo;fazer-lo;faze-lo|Het is precies werk; je moet het voorzichtig doen.
5644|clitic|B2|Ninguém {lhe contou} a verdade.|lhe contou;contou-lhe;contou lhe|Niemand heeft hem de waarheid verteld.
5645|clitic|B2|São muitos alunos; precisamos {dividi-los} em dois grupos.|dividi-los;dividir-los;dividí-los|Het zijn veel leerlingen; we moeten ze in twee groepen verdelen.
5646|clitic|B2|Quando {se trata} de dinheiro, ele é cuidadoso.|se trata;trata-se;trata se|Als het om geld gaat, is hij voorzichtig.
5647|clitic|B2|Encontraram o cachorro e {levaram-no} ao veterinário.|levaram-no;levaram-o;levaram-lo|Ze vonden de hond en brachten hem naar de dierenarts.
5648|clitic|B2|Gostaria de {conhecê-la} pessoalmente.|conhecê-la;conhecer-la;conhece-la|Ik zou haar graag persoonlijk ontmoeten.
5649|concession|B2|{Embora} seja rico, ele vive de forma simples.|Embora;Apesar de;Já que|Hoewel hij rijk is, leeft hij eenvoudig.
5650|concession|B2|{Mesmo que} chova, a corrida vai acontecer.|Mesmo que;Mesmo se;Apesar de|Zelfs als het regent, gaat de hardloopwedstrijd door.
5651|concession|B2|Você pode sair, {desde que} volte antes da meia-noite.|desde que;já que;ainda que|Je mag uitgaan, mits je voor middernacht terug bent.
5652|concession|B2|{A não ser que} haja greve, chegaremos na terça.|A não ser que;Contanto que;Já que|Tenzij er gestaakt wordt, komen we dinsdag aan.
5653|concession|B2|{Já que} você está aqui, me ajude com a mudança.|Já que;Embora;Para que|Nu je toch hier bent, help me dan met de verhuizing.
5654|concession|B2|Escreva com letra grande {para que} a vovó consiga ler.|para que;já que;visto que|Schrijf met grote letters, zodat oma het kan lezen.
5655|concession|B2|Ele saiu {sem que} ninguém percebesse.|sem que;já que;visto que|Hij ging weg zonder dat iemand het merkte.
5656|concession|B2|{Apesar de} ser caro, o produto vende bem.|Apesar de;Embora;Mesmo que|Hoewel het duur is, verkoopt het product goed.
5657|concession|B2|Leve um guarda-chuva, {caso} chova.|caso;se;quando|Neem een paraplu mee, voor het geval het regent.
5658|concession|B2|{À medida que} o tempo passa, ficamos mais calmos.|À medida que;A não ser que;Ainda que|Naarmate de tijd verstrijkt, worden we rustiger.
5659|concession|B2|{Ainda que} você insista, não vou mudar de ideia.|Ainda que;Já que;Apesar de|Ook al dring je aan, ik verander niet van gedachten.
5660|concession|B2|Não saia daqui {até que} tudo esteja pronto.|até que;enquanto;já que|Ga hier niet weg tot alles klaar is.
5661|regency|B2|Ontem assistimos {ao} jogo na casa do Pedro.|ao;no;pelo|Gisteren keken we naar de wedstrijd bij Pedro thuis.
5662|regency|B2|Prefiro café {a} chá.|a;do que;que|Ik heb liever koffie dan thee.
5663|regency|B2|É preciso obedecer {às} regras do condomínio.|às;as;nas|Je moet je aan de regels van het gebouw houden.
5664|regency|B2|Ele se esqueceu {do} compromisso.|do;o;ao|Hij is de afspraak vergeten.
5665|regency|B2|Eu me lembro {dessa} viagem com carinho.|dessa;essa;a essa|Ik denk met plezier terug aan die reis.
5666|regency|B2|O resultado não agradou {ao} público.|ao;do;no|Het resultaat beviel het publiek niet.
5667|regency|B2|Os funcionários têm direito {a} trinta dias de férias.|a;de;em|De medewerkers hebben recht op dertig dagen vakantie.
5668|regency|B2|Ele não respondeu {à} minha mensagem.|à;na;da|Hij heeft niet op mijn bericht gereageerd.
5669|regency|B2|Estou acostumado {com} o barulho da rua.|com;de;por|Ik ben gewend aan het lawaai van de straat.
5670|regency|B2|Ela é formada {em} direito.|em;de;por|Zij is afgestudeerd in de rechten.
5671|regency|B2|Tenho muito orgulho {de} vocês.|de;em;com|Ik ben heel trots op jullie.
5672|regency|B2|Esse comportamento é incompatível {com} o cargo.|com;a;de|Dat gedrag past niet bij de functie.
5673|agreement|B2|{Houve} muitos acidentes neste trecho em 2020.|Houve;Houveram;Haviam|Er waren in 2020 veel ongelukken op dit stuk weg.
5674|agreement|B2|{Faz} dez anos que nos conhecemos.|Faz;Fazem;Fazemos|We kennen elkaar al tien jaar.
5675|agreement|B2|{Existem} várias soluções para esse problema.|Existem;Existe;Hão|Er bestaan verschillende oplossingen voor dat probleem.
5676|agreement|B2|Fui eu que {paguei} a conta.|paguei;pagou;pagamos|Ik was degene die de rekening betaalde.
5677|agreement|B2|Mais de uma pessoa {reclamou} do serviço.|reclamou;reclamaram;reclamamos|Meer dan één persoon klaagde over de service.
5678|agreement|B2|Devia {haver} umas cem pessoas na praça.|haver;haverem;houver|Er waren vast zo'n honderd mensen op het plein.
5679|agreement|B2|Cada um dos candidatos {recebeu} uma carta.|recebeu;receberam;recebemos|Elk van de kandidaten kreeg een brief.
5680|agreement|B2|{Haverá} duas reuniões na semana que vem.|Haverá;Haverão;Houveram|Er zijn volgende week twee vergaderingen.
5681|agreement|B2|Nem todos os moradores {concordam} com a obra.|concordam;concorda;concordamos|Niet alle bewoners zijn het eens met de bouw.
5682|agreement|B2|É {proibida} a entrada de animais.|proibida;proibido;proibidos|Verboden toegang voor dieren.
5683|agreement|B2|Ela ficou {meio} confusa com a resposta.|meio;meia;meios|Zij raakte een beetje in de war van het antwoord.
5684|agreement|B2|Seguem {anexas} as fotos da obra.|anexas;anexos;anexo|De foto's van de bouw zijn bijgevoegd.
5685|wordform|B2|A {decisão} do juiz surpreendeu a todos.|decisão;decidição;decidida|De beslissing van de rechter verraste iedereen.
5686|wordform|B2|O {aumento} dos preços preocupa as famílias.|aumento;aumentação;aumentamento|De stijging van de prijzen baart de gezinnen zorgen.
5687|wordform|B2|A {chegada} do trem está prevista para as dez.|chegada;chegamento;chegação|De aankomst van de trein wordt om tien uur verwacht.
5688|wordform|B2|Agradecemos o seu {interesse} pela vaga.|interesse;interessamento;interessante|Bedankt voor uw interesse in de vacature.
5689|wordform|B2|A {beleza} da paisagem impressiona os visitantes.|beleza;belidade;beldade|De schoonheid van het landschap maakt indruk op de bezoekers.
5690|wordform|B2|O {crescimento} da cidade foi muito rápido.|crescimento;crescência;crescida|De groei van de stad ging heel snel.
5691|wordform|B2|Falta {clareza} no texto do contrato.|clareza;claridade;clarão|De tekst van het contract is niet duidelijk genoeg.
5692|wordform|B2|Ela pediu {demissão} depois de dez anos na empresa.|demissão;demitição;demitida|Zij nam ontslag na tien jaar bij het bedrijf.
5693|wordform|B2|O {desenvolvimento} do projeto levou três anos.|desenvolvimento;desenvolvição;desenvolvido|De ontwikkeling van het project duurde drie jaar.
5694|wordform|B2|A {escolha} do nome foi difícil.|escolha;escolhida;escolhimento|De keuze van de naam was moeilijk.
5695|wordform|B2|É uma questão de {confiança}.|confiança;confiação;confiável|Het is een kwestie van vertrouwen.
5696|wordform|B2|A sua {ausência} foi notada na reunião.|ausência;ausentação;ausente|Uw afwezigheid viel op bij de vergadering.
5697|relprep|B2|O filme {de que} te falei passa hoje.|de que;com que;a quem|De film waarover ik je vertelde, draait vandaag.
5698|relprep|B2|A empresa para {a qual} trabalho fica em Curitiba.|a qual;o qual;cuja|Het bedrijf waarvoor ik werk, zit in Curitiba.
5699|relprep|B2|O escritor {cujos} livros foram premiados mora aqui.|cujos;cujo;cujos os|De schrijver van wie de boeken een prijs wonnen, woont hier.
5700|relprep|B2|A amiga {com quem} viajei mora em Natal.|com quem;quem;cuja|De vriendin met wie ik op reis was, woont in Natal.
5701|relprep|B2|Esta é a razão {pela qual} pedi demissão.|pela qual;pelo qual;a qual|Dit is de reden waarom ik ontslag heb genomen.
5702|relprep|B2|As condições em {que} eles vivem são difíceis.|que;quem;cujas|De omstandigheden waarin zij leven zijn moeilijk.
5703|relprep|B2|O cliente {a quem} enviei a proposta ainda não respondeu.|a quem;de quem;quem|De klant aan wie ik het voorstel stuurde, heeft nog niet gereageerd.
5704|relprep|B2|É um problema {cuja} solução ninguém conhece.|cuja;cujo;cuja a|Het is een probleem waarvan niemand de oplossing kent.
5705|relprep|B2|O projeto {em que} trabalhamos termina em maio.|em que;a que;cujo|Het project waaraan we werken is in mei klaar.
5706|relprep|B2|A ponte sob {a qual} passamos é muito antiga.|a qual;o qual;cuja|De brug waar we onderdoor gingen is heel oud.
5707|relprep|B2|As regras {às quais} me refiro são estas.|às quais;as quais;das quais|De regels die ik bedoel zijn deze.
5708|relprep|B2|{O que} me preocupa é a falta de tempo.|O que;Que;O qual|Wat me zorgen baart, is het gebrek aan tijd.
5709|doublepart|B2|A proposta foi {aceita} por todos.|aceita;aceitada;aceito|Het voorstel werd door iedereen aangenomen.
5710|doublepart|B2|O ladrão foi {preso} ontem à noite.|preso;prendido;prendida|De dief is gisteravond opgepakt.
5711|doublepart|B2|A polícia já tinha {prendido} o suspeito.|prendido;preso;presa|De politie had de verdachte al opgepakt.
5712|doublepart|B2|As luzes ainda estão {acesas}.|acesas;acendidas;acesos|De lampen zijn nog aan.
5713|doublepart|B2|Alguém tinha {acendido} uma vela.|acendido;aceso;acesa|Iemand had een kaars aangestoken.
5714|doublepart|B2|O contrato já está {impresso}.|impresso;imprimido;impressa|Het contract is al geprint.
5715|doublepart|B2|O jogo foi {suspenso} por causa da chuva.|suspenso;suspendido;suspensa|De wedstrijd werd onderbroken vanwege de regen.
5716|doublepart|B2|A escola tinha {suspendido} as aulas.|suspendido;suspenso;suspensas|De school had de lessen stilgelegd.
5717|doublepart|B2|Os peixes já tinham {morrido} quando voltamos.|morrido;morto;mortos|De vissen waren al dood toen we terugkwamen.
5718|doublepart|B2|Todas as plantas do jardim estão {mortas}.|mortas;morridas;mortos|Alle planten in de tuin zijn dood.
5719|doublepart|B2|O cachorro estava {solto} na rua.|solto;soltado;solta|De hond liep los op straat.
5720|doublepart|B2|Ela nunca tinha {escrito} uma carta de amor.|escrito;escrevido;escrita|Zij had nog nooit een liefdesbrief geschreven.
5721|idiom|B2|Ela {deu} à luz uma menina ontem.|deu;fez;teve|Zij is gisteren bevallen van een meisje.
5722|idiom|B2|Preciso {tomar} uma decisão até amanhã.|tomar;fazer;pegar|Ik moet uiterlijk morgen een beslissing nemen.
5723|idiom|B2|Ele {faz} de conta que está tudo bem.|faz;dá;toma|Hij doet alsof alles goed gaat.
5724|idiom|B2|Vale a {pena} visitar o museu.|pena;valor;conta|Het museum is een bezoek waard.
5725|idiom|B2|Não me {dei} conta do erro.|dei;fiz;tomei|Ik had de fout niet in de gaten.
5726|idiom|B2|Vou viajar para {matar} a saudade da minha família.|matar;fazer;perder|Ik ga op reis om mijn familie weer te zien, want ik mis ze.
5727|idiom|B2|Ela leva os estudos a {sério}.|sério;séria;seriedade|Zij neemt haar studie serieus.
5728|idiom|B2|Você pode me quebrar um {galho}? Preciso de ajuda.|galho;braço;copo|Kun je me uit de brand helpen? Ik heb hulp nodig.
5729|idiom|B2|Fique de {olho} nas crianças, por favor.|olho;olhar;vista|Hou de kinderen in de gaten, alsjeblieft.
5730|idiom|B2|Vamos {dar} uma volta no parque?|dar;ter;tomar|Zullen we een rondje lopen in het park?
5731|idiom|B2|Isso não tem nada a {ver} com você.|ver;haver;vir|Dat heeft niets met jou te maken.
5732|idiom|B2|Perdi a {hora} e cheguei atrasado.|hora;tempo;dia|Ik versliep me en kwam te laat.
5733|connadv|C1|O setor industrial encolheu, {ao passo que} o de serviços cresceu.|ao passo que;a fim de que;conquanto|De industrie kromp, terwijl de dienstensector groeide.
5734|connadv|C1|{Não obstante} as críticas, o projeto foi aprovado.|Não obstante;Conquanto;Porquanto|Ondanks de kritiek werd het project goedgekeurd.
5735|connadv|C1|A verba foi cortada; {por conseguinte}, as obras pararam.|por conseguinte;não obstante;outrossim|Er werd op het budget gekort; bijgevolg lag de bouw stil.
5736|connadv|C1|A sessão foi adiada, {porquanto} não havia quórum.|porquanto;conquanto;contudo|De zitting werd uitgesteld, aangezien er te weinig leden waren.
5737|connadv|C1|{Conquanto} reconheça o erro, ele não pediu desculpas.|Conquanto;Porquanto;Contudo|Hoewel hij de fout erkent, heeft hij geen excuses gemaakt.
5738|connadv|C1|O texto é longo; {todavia}, a leitura é agradável.|todavia;por conseguinte;porquanto|De tekst is lang; toch leest hij prettig.
5739|connadv|C1|{Em que pese} a sua experiência, ele cometeu um erro básico.|Em que pese;Haja vista;Graças a|Ondanks zijn ervaring maakte hij een basale fout.
5740|connadv|C1|Convém agir logo, {sob pena de} perdermos o prazo.|sob pena de;a despeito de;em prol de|We kunnen beter snel handelen, anders missen we de termijn.
5741|connadv|C1|{A despeito do} mau tempo, o evento atraiu milhares de pessoas.|A despeito do;Em virtude do;Em prol do|Ondanks het slechte weer trok het evenement duizenden mensen.
5742|connadv|C1|O réu não compareceu, {tampouco} justificou a ausência.|tampouco;também;tão pouco|De verdachte kwam niet opdagen en gaf evenmin een reden voor zijn afwezigheid.
5743|connadv|C1|Revise o texto {a fim de} evitar mal-entendidos.|a fim de;afim de;a despeito de|Lees de tekst na om misverstanden te voorkomen.
5744|connadv|C1|O acordo é vantajoso, {na medida em que} reduz custos.|na medida em que;à medida em que;ainda que|De overeenkomst is gunstig, omdat ze de kosten verlaagt.
5745|academic|C1|{Cabe} ressaltar que os dados são preliminares.|Cabe;Trata;Consta|Er moet worden benadrukt dat de gegevens voorlopig zijn.
5746|academic|C1|Os dados confirmam o previsto e vão ao encontro {da} hipótese inicial.|da;à;na|De gegevens bevestigen de verwachting en sluiten aan bij de eerste hypothese.
5747|academic|C1|O estudo {visa} a identificar as causas do problema.|visa;objetiva;pretende|Het onderzoek is erop gericht de oorzaken van het probleem te vinden.
5748|academic|C1|O artigo {aborda} os efeitos da poluição.|aborda;trata;refere-se|Het artikel behandelt de gevolgen van vervuiling.
5749|academic|C1|Os resultados {corroboram} a tese do autor.|corroboram;concordam;condizem|De resultaten ondersteunen de stelling van de auteur.
5750|academic|C1|Com {base} nos depoimentos, concluiu-se o inquérito.|base;baseado;baseada|Op basis van de verklaringen werd het onderzoek afgesloten.
5751|academic|C1|{Conforme} demonstrado no capítulo anterior, a taxa caiu.|Conforme;De acordo;Em relação|Zoals in het vorige hoofdstuk is aangetoond, is het percentage gedaald.
5752|academic|C1|O autor parte {do} pressuposto de que todos têm acesso à internet.|do;no;ao|De auteur gaat ervan uit dat iedereen toegang tot internet heeft.
5753|academic|C1|É {imprescindível} que se respeitem os prazos.|imprescindível;imprescindivelmente;prescindindo|Het is noodzakelijk dat de termijnen worden nageleefd.
5754|academic|C1|No que {tange} à segurança, houve avanços.|tange;trata;aborda|Wat de veiligheid betreft is er vooruitgang geboekt.
5755|academic|C1|As conclusões carecem {de} comprovação.|de;em;a|De conclusies zijn nog niet bewezen.
5756|academic|C1|A mudança {acarretou} prejuízos ao setor.|acarretou;resultou;decorreu|De verandering bracht de sector schade toe.
5757|regadv|C1|Ele aspira {ao} cargo de diretor.|ao;no;do|Hij streeft naar de functie van directeur.
5758|regadv|C1|{Haja} vista os últimos acontecimentos, a reunião foi cancelada.|Haja;Havia;Houve|Gezien de laatste gebeurtenissen is de vergadering afgezegd.
5759|regadv|C1|A medida visa {ao} bem-estar dos moradores.|ao;no;do|De maatregel is gericht op het welzijn van de bewoners.
5760|regadv|C1|Os sócios abriram mão {dos} lucros.|dos;aos;nos|De vennoten zagen af van de winst.
5761|regadv|C1|O juiz procedeu {à} leitura da sentença.|à;a;na|De rechter ging over tot het voorlezen van het vonnis.
5762|regadv|C1|Ela é avessa {a} mudanças.|a;de;por|Zij heeft een hekel aan veranderingen.
5763|regadv|C1|O contrato é passível {de} revisão.|de;a;em|Het contract kan worden herzien.
5764|regadv|C1|Não se pode prescindir {de} provas.|de;a;em|Je kunt niet zonder bewijs.
5765|regadv|C1|Vossa Excelência {deve} assinar o documento.|deve;deveis;devem|Uwe Excellentie moet het document ondertekenen.
5766|regadv|C1|Sua conduta é condizente {com} o cargo.|com;ao;do|Zijn gedrag past bij de functie.
5767|regadv|C1|O advogado incumbiu o assistente {de} redigir a carta.|de;a;com|De advocaat gaf de assistent opdracht de brief op te stellen.
5768|regadv|C1|O jovem artista anseia {por} reconhecimento.|por;de;a|De jonge kunstenaar verlangt naar erkenning.
5769|concadv|C1|Por mais que {tentasse}, ela não conseguia dormir.|tentasse;tentava;tentar|Hoe ze het ook probeerde, ze kon niet slapen.
5770|concadv|C1|Por mais difícil que {seja}, vamos terminar.|seja;é;será|Hoe moeilijk het ook is, we maken het af.
5771|concadv|C1|Quem quer que {tenha feito} isso vai ter de se explicar.|tenha feito;fez;tem feito|Wie dit ook heeft gedaan, zal uitleg moeten geven.
5772|concadv|C1|{Aconteça} o que acontecer, conte comigo.|Aconteça;Acontece;Acontecer|Wat er ook gebeurt, je kunt op me rekenen.
5773|concadv|C1|Seja como {for}, precisamos de uma resposta hoje.|for;é;foi|Hoe dan ook, we hebben vandaag een antwoord nodig.
5774|concadv|C1|Por pouco que {pareça}, dez minutos por dia fazem diferença.|pareça;parece;parecer|Hoe weinig het ook lijkt, tien minuten per dag maken verschil.
5775|concadv|C1|Custe o que {custar}, vamos terminar a obra.|custar;custa;custará|Koste wat het kost, we maken de bouw af.
5776|concadv|C1|Onde quer que {esteja}, ele sempre liga para a mãe.|esteja;está;estar|Waar hij ook is, hij belt altijd zijn moeder.
5777|concadv|C1|Nem que me {pagassem}, eu voltaria àquele hotel.|pagassem;pagariam;pagavam|Al kreeg ik geld toe, ik zou niet teruggaan naar dat hotel.
5778|concadv|C1|Quer você {queira}, quer não, a decisão já foi tomada.|queira;quer;quiser|Of je het nu wilt of niet, de beslissing is al genomen.
5779|concadv|C1|Por muito que me {custe} admitir, você tinha razão.|custe;custa;custar|Hoe moeilijk ik het ook vind om toe te geven, je had gelijk.
5780|concadv|C1|Digam o que {disserem}, eu confio nela.|disserem;dizem;dirão|Wat ze ook zeggen, ik vertrouw haar.
5781|subtle|C1|A esta hora, ele já {terá chegado} em casa.|terá chegado;tiver chegado;tivesse chegado|Op dit uur zal hij wel al thuis zijn.
5782|subtle|C1|Segundo a imprensa, o ministro {teria pedido} demissão; nada foi confirmado.|teria pedido;tivesse pedido;tiver pedido|Volgens de pers zou de minister ontslag hebben genomen; er is niets bevestigd.
5783|subtle|C1|Até dezembro, nós {teremos concluído} a obra.|teremos concluído;tivermos concluído;tenhamos concluído|Voor eind december zullen we de bouw hebben afgerond.
5784|subtle|C1|O avô contou que já {estivera} em Paris quando jovem.|estivera;estiver;estivesse|Opa vertelde dat hij in zijn jeugd al in Parijs was geweest.
5785|subtle|C1|Quando o navio partiu, o sol ainda não {nascera}.|nascera;nascer;nascesse|Toen het schip vertrok, was de zon nog niet opgekomen.
5786|subtle|C1|Quem {teria imaginado} que tudo terminaria assim?|teria imaginado;tivesse imaginado;tiver imaginado|Wie had kunnen denken dat alles zo zou aflopen?
5787|subtle|C1|Onde {estará} o meu passaporte? Já procurei em toda parte.|estará;estivesse;estiver|Waar zou mijn paspoort zijn? Ik heb al overal gezocht.
5788|subtle|C1|Quando voltarmos, as crianças já {terão jantado}.|terão jantado;tiverem jantado;tenham jantado|Als we terugkomen, hebben de kinderen al gegeten.
5789|subtle|C1|{Seriam} umas três horas quando o telefone tocou.|Seriam;Fossem;Forem|Het zal een uur of drie zijn geweest toen de telefoon ging.
5790|subtle|C1|{Quisera} eu ter a sua paciência.|Quisera;Quiser;Queira|Had ik maar jouw geduld.
5791|subtle|C1|Ela agradeceu o que o amigo {fizera} por ela anos antes.|fizera;fizer;fizesse|Zij was dankbaar voor wat haar vriend jaren eerder voor haar had gedaan.
5792|subtle|C1|{Não fosse} o seu apoio, eu teria desistido.|Não fosse;Não for;Não seja|Zonder jouw steun had ik het opgegeven.
5793|reduced|C1|{Concluída} a reunião, todos foram almoçar.|Concluída;Concluído;Concluídos|Toen de vergadering was afgelopen, ging iedereen lunchen.
5794|reduced|C1|{Terminadas} as obras, a ponte foi reaberta.|Terminadas;Terminada;Terminados|Toen de werkzaamheden klaar waren, ging de brug weer open.
5795|reduced|C1|{Ao} sair de casa, percebi que chovia.|Ao;No;Em|Toen ik de deur uitging, merkte ik dat het regende.
5796|reduced|C1|{Não sabendo} o que dizer, ele ficou calado.|Não sabendo;Não sabido;Não souber|Omdat hij niet wist wat hij moest zeggen, zweeg hij.
5797|reduced|C1|{Dada} a gravidade do caso, chamaram um especialista.|Dada;Dado;Dando|Gezien de ernst van de zaak riepen ze een specialist.
5798|reduced|C1|{Tendo perdido} o último trem, dormimos na estação.|Tendo perdido;Tendo perdidos;Ter perdido|Omdat we de laatste trein hadden gemist, sliepen we op het station.
5799|reduced|C1|{Feitas} as contas, sobrou pouco dinheiro.|Feitas;Feita;Feitos|Toen alles was uitgerekend, bleef er weinig geld over.
5800|reduced|C1|A {julgar} pelas nuvens, vai chover.|julgar;julgando;julgado|Aan de wolken te zien gaat het regenen.
5801|reduced|C1|{Vistas} de longe, as casas parecem brinquedos.|Vistas;Vista;Vistos|Van ver gezien lijken de huizen speelgoed.
5802|reduced|C1|{Por} ter chegado tarde, ela não achou lugar.|Por;Para;Com|Omdat ze te laat kwam, vond ze geen plaats.
5803|reduced|C1|{Uma vez} assinado o contrato, não se pode voltar atrás.|Uma vez;De uma vez;Já que|Als het contract eenmaal is getekend, kun je niet meer terug.
5804|reduced|C1|Fomos os últimos {a} sair do teatro.|a;de;em|Wij waren de laatsten die het theater verlieten.`;
