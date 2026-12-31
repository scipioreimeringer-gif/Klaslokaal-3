// v197: fixed sentences for Brazilian Portuguese (the owner, 28 December 2026: "precies hetzelfde, maar dan voor Portugees").
// The same set-up as Dutch, with grammar that belongs to this language (the ptbr learning line). Written without the AI of the
// site. A learner only gets approved numbers. The last column is the Dutch translation, for the owner who reads the sentences.
// Never change a number: it is stored as "vast-<nr>". Grammar from 5001, vocabulary from 6001.
import type {Exercise} from './check.ts';
import {CHOICE_MORE, ROWS_MORE} from './bankPtMore.ts';
import {agree, allForms, formsOf, gerund, participle, type Tense} from './ptverb.ts';
import {hash} from './plan.ts';
import type {TopicCode} from './topics.ts';

/** The numbers a learner may get. The owner asked for them on the site to test (28 December 2026); no native speaker has read them yet, and a learner only sees them when the teacher switches the exercises on. */
export const APPROVED_PT: number[] = [...Array.from({length: 804}, (_, i) => 5001 + i), ...Array.from({length: 100}, (_, i) => 6001 + i)];

type Kind = {/** a verb in this tense */ tense?: Tense; hint?: string; /** good sentences in another tense */ near?: Tense[]; /** another shape of the word */ shape?: 'gerund' | 'passive' | 'participle' | 'plural' | 'adjective'; why: string};
const NOW = 'tegenwoordige tijd', PAST = 'pretérito perfeito', BEFORE = 'pretérito imperfeito';
const KIND: Partial<Record<TopicCode, Kind>> = {
  'pt-present': {tense: 'pres', hint: NOW, near: ['perf', 'impf'], why: 'De uitgang hoort bij de persoon: eu, você, nós, vocês. {0} wordt hier {1}.'},
  'pt-irregular': {tense: 'pres', hint: NOW, near: ['perf', 'impf'], why: '{0} is onregelmatig. Hier is het {1}.'},
  'pt-future': {tense: 'pres', hint: NOW, why: 'Iets gaat gebeuren: een vorm van ir met een heel werkwoord. Hier is het {1}.'},
  'pt-futuresimple': {tense: 'fut', hint: 'futuro do presente', near: ['pres'], why: 'Zo schrijf je over later: het hele werkwoord met -ei, -á, -emos of -ão. Fazer, dizer en trazer worden kort: farei, direi, trarei. {0} wordt hier {1}.'},
  'pt-perfect': {tense: 'perf', hint: PAST, near: ['impf', 'pres'], why: 'Het gebeurde één keer en is klaar. {0} wordt hier {1}.'},
  'pt-imperfect': {tense: 'impf', hint: BEFORE, near: ['perf', 'pres'], why: 'Zo was het vroeger, vaak of een tijd lang. {0} wordt hier {1}.'},
  'pt-imperative': {tense: 'subj', hint: 'você', near: ['pres'], why: 'Zo vraag je beleefd iets aan iemand die je met você aanspreekt. {0} wordt hier {1}.'},
  'pt-subjunctive': {tense: 'subj', hint: 'presente do subjuntivo', why: 'Na een wens, twijfel of iets wat belangrijk is. {0} wordt hier {1}.'},
  'pt-futuresubj': {tense: 'fsub', hint: 'futuro do subjuntivo', near: ['pres'], why: 'Na se of quando, als het nog moet gebeuren. {0} wordt hier {1}.'},
  'pt-imperfectsubj': {tense: 'isub', hint: 'imperfeito do subjuntivo', why: 'Het is niet echt zo, of het hangt af van een wens in het verleden. {0} wordt hier {1}.'},
  'pt-conditional': {tense: 'cond', hint: 'futuro do pretérito', near: ['impf'], why: 'Zo vraag je iets beleefd of zeg je wat er zou gebeuren. {0} wordt hier {1}.'},
  'pt-personalinf': {tense: 'pinf', why: 'Het hele werkwoord krijgt een uitgang bij nós (-mos) en bij vocês of eles (-em). {0} wordt hier {1}.'},
  'pt-gerund': {shape: 'gerund', why: 'Het is nu bezig: estar met een vorm op -ndo. {0} wordt {1}.'},
  'pt-passive': {shape: 'passive', why: 'Het deelwoord past bij het woord waar het over gaat: mannelijk of vrouwelijk, één of meer. Hier is het {1}.'},
  'pt-pluperfect': {shape: 'participle', why: 'Het was al eerder gebeurd: tinha met een deelwoord dat niet verandert. {0} wordt {1}.'},
  'pt-plural': {shape: 'plural', why: 'Het meervoud van {0} is {1}.'},
  'pt-adjective': {shape: 'adjective', why: 'Het bijvoeglijk naamwoord past bij het woord waar het over gaat: mannelijk of vrouwelijk, één of meer. Hier is het {1}.'},
};
const CHOICE: Partial<Record<TopicCode, string>> = {
  ...CHOICE_MORE,
  'pt-serestar': 'Ser: wie of wat het is, waar het vandaan komt, wanneer of waar iets plaatsvindt. Estar: hoe of waar iemand of iets nu is.',
  'pt-article': 'O en os bij mannelijke woorden, a en as bij vrouwelijke. Let op: o problema, o dia, o mapa en o programa zijn mannelijk, a mão is vrouwelijk.',
  'pt-contraction': 'Het voorzetsel en het lidwoord worden één woord: em + o = no, de + a = da, a + o = ao, por + o = pelo.',
  'pt-possessive': 'Meu, seu en nosso passen bij het ding of de persoon erachter, niet bij de eigenaar. Dele is van hem, dela is van haar.',
  'pt-demonstrative': 'Esse en aquele bij mannelijke woorden, essa en aquela bij vrouwelijke. Aquele is verder weg. Isso staat alleen.',
  'pt-question': 'Quem: een persoon. O que: een ding. Onde: een plaats. Quando: een tijd. Quanto past bij het woord erachter: quantos, quantas.',
  'pt-negation': 'Alguém en ninguém: personen. Tudo en nada: dingen. Todo, algum en nenhum passen bij het woord erachter.',
  'pt-pastchoice': 'Eén keer gebeurd en klaar: fui, liguei. Een gewoonte, een beschrijving of iets wat bezig was: ia, ligava.',
  'pt-reflexive': 'Eu … me, você, ele en eles … se, nós … nos.',
  'pt-comparison': 'Mais … do que, menos … do que, tão of tanto … quanto. Bom wordt melhor, ruim wordt pior, grande wordt maior.',
  'pt-object': 'Bij een werkwoord: me, te, nos, o, a, lhe. Na een voorzetsel: mim. Samen met com: comigo, conosco. Met een heel werkwoord erachter: para eu.',
  'pt-porpara': 'Para: voor wie, waarheen, waarvoor of wanneer het klaar moet zijn. Por: waardoor, waarlangs, hoelang, in ruil voor.',
  'pt-conjunction': 'Let op wat het woord betekent: porque = omdat, mas = maar, se = als of of, quando = wanneer, enquanto = terwijl, embora = hoewel, por isso = daarom.',
  'pt-relative': 'Que: een persoon of een ding. Quem: een persoon, na een voorzetsel. Onde: een plaats. Cujo: van wie, en past bij het woord erachter.',
  'pt-verbprep': 'Dit voorzetsel hoort vast bij het werkwoord: {0}',
  'pt-crase': 'À = a + a: het voorzetsel en een vrouwelijk lidwoord. Zonder lidwoord blijft het a, bijvoorbeeld voor een werkwoord, você of a pé.',
};
// nr | topic | level | sentence with {answer} | help: options (the right one first), or the word;person | Dutch
const ROWS = `5001|present|A1|Eu {moro} em São Paulo.|morar;0|Ik woon in São Paulo.
5002|present|A1|Minha irmã {trabalha} em um hospital.|trabalhar;1|Mijn zus werkt in een ziekenhuis.
5003|present|A1|Nós {estudamos} português à noite.|estudar;2|Wij leren 's avonds Portugees.
5004|present|A1|Meus pais {falam} inglês.|falar;3|Mijn ouders spreken Engels.
5005|present|A1|Eu {bebo} café sem açúcar.|beber;0|Ik drink koffie zonder suiker.
5006|present|A1|Meu filho não {come} carne.|comer;1|Mijn zoon eet geen vlees.
5007|present|A1|A loja {abre} às nove horas.|abrir;1|De winkel gaat om negen uur open.
5008|present|A1|Eles {vendem} frutas na feira.|vender;3|Zij verkopen fruit op de markt.
5009|present|A2|A gente {janta} às oito horas.|jantar;1|We eten om acht uur.
5010|present|A2|O ônibus {chega} sempre atrasado.|chegar;1|De bus komt altijd te laat.
5011|present|A2|Eu não {entendo} essa palavra.|entender;0|Ik begrijp dit woord niet.
5012|present|A2|Nós {dividimos} o aluguel do apartamento.|dividir;2|Wij delen de huur van het appartement.
5013|irregular|A1|Eu {faço} o jantar hoje.|fazer;0|Ik maak vandaag het avondeten.
5014|irregular|A1|Eu {tenho} dois irmãos.|ter;0|Ik heb twee broers.
5015|irregular|A1|Minha filha {tem} sete anos.|ter;1|Mijn dochter is zeven jaar.
5016|irregular|A1|Nós {vamos} à praia no domingo.|ir;2|Wij gaan zondag naar het strand.
5017|irregular|A1|Eu não {posso} sair hoje.|poder;0|Ik kan vandaag niet weg.
5018|irregular|A1|Você {quer} um café?|querer;1|Wil je een koffie?
5019|irregular|A1|Eu não {sei} a resposta.|saber;0|Ik weet het antwoord niet.
5020|irregular|A1|Meus amigos {são} brasileiros.|ser;3|Mijn vrienden zijn Braziliaans.
5021|irregular|A2|Eu {venho} de ônibus todo dia.|vir;0|Ik kom elke dag met de bus.
5022|irregular|A2|Eu sempre {trago} comida de casa.|trazer;0|Ik neem altijd eten van huis mee.
5023|irregular|A2|Eles não {veem} muita televisão.|ver;3|Zij kijken niet veel televisie.
5024|irregular|A2|Eu {durmo} pouco durante a semana.|dormir;0|Ik slaap weinig door de week.
5025|serestar|A1|Meu pai {é} médico.|é;está|Mijn vader is arts.
5026|serestar|A1|Eu {estou} cansado hoje.|estou;sou|Ik ben moe vandaag.
5027|serestar|A1|Cuidado, a sopa {está} quente.|está;é|Pas op, de soep is heet.
5028|serestar|A1|Nós {somos} de Recife.|somos;estamos|Wij komen uit Recife.
5029|serestar|A1|As crianças {estão} no quarto.|estão;são|De kinderen zijn in de slaapkamer.
5030|serestar|A1|Hoje {é} segunda-feira.|é;está|Vandaag is het maandag.
5031|serestar|A1|Minha mãe {está} no trabalho agora.|está;é|Mijn moeder is nu op haar werk.
5032|serestar|A2|A festa {é} na casa da minha avó.|é;está|Het feest is bij mijn oma thuis.
5033|serestar|A2|A porta {está} aberta.|está;é|De deur is open.
5034|serestar|A2|Essa mesa {é} de madeira.|é;está|Deze tafel is van hout.
5035|serestar|A2|Meus vizinhos {são} portugueses.|são;estão|Mijn buren zijn Portugees.
5036|serestar|A2|Meu filho {está} com febre.|está;é|Mijn zoon heeft koorts.
5037|article|A1|Onde está {o} livro?|o;a;os|Waar is het boek?
5038|article|A1|Abre {a} janela, por favor.|a;o;as|Doe het raam open, alsjeblieft.
5039|article|A1|Eu não entendo {o} problema.|o;a;os|Ik begrijp het probleem niet.
5040|article|A1|Machuquei {a} mão.|a;o;as|Ik heb mijn hand bezeerd.
5041|article|A1|Você viu {as} chaves?|as;os;a|Heb je de sleutels gezien?
5042|article|A1|Eu compro {os} ovos na feira.|os;as;o|Ik koop de eieren op de markt.
5043|article|A1|Hoje {o} dia está bonito.|o;a;os|Het is mooi weer vandaag.
5044|article|A1|Coloca {o} leite na geladeira, por favor.|o;a;os|Zet de melk in de koelkast, alsjeblieft.
5045|article|A2|Qual é {a} cor do seu carro?|a;o;as|Wat is de kleur van je auto?
5046|article|A2|Vamos ver {o} mapa.|o;a;os|Laten we op de kaart kijken.
5047|article|A2|Como foi {a} viagem?|a;o;as|Hoe was de reis?
5048|article|A2|Você já viu {o} programa novo?|o;a;os|Heb je het nieuwe programma al gezien?
5049|plural|A1|Eu tenho dois {irmãos}.|irmão|Ik heb twee broers.
5050|plural|A1|Preciso de três {pães}.|pão|Ik heb drie broodjes nodig.
5051|plural|A1|Minhas {mãos} estão frias.|mão|Mijn handen zijn koud.
5052|plural|A1|Comprei duas {camisas}.|camisa|Ik heb twee overhemden gekocht.
5053|plural|A1|Na sala tem quatro {janelas}.|janela|In de woonkamer zijn vier ramen.
5054|plural|A1|Meu apartamento tem dois {quartos}.|quarto|Mijn appartement heeft twee slaapkamers.
5055|plural|A2|Os {hotéis} estão cheios.|hotel|De hotels zijn vol.
5056|plural|A2|Vou comprar umas {flores}.|flor|Ik ga bloemen kopen.
5057|plural|A2|Esses {animais} são perigosos.|animal|Deze dieren zijn gevaarlijk.
5058|plural|A2|Os {aviões} fazem muito barulho.|avião|De vliegtuigen maken veel lawaai.
5059|plural|A2|Quais são as {cores} da bandeira?|cor|Wat zijn de kleuren van de vlag?
5060|plural|A2|Fiquei dois {meses} no Brasil.|mês|Ik ben twee maanden in Brazilië gebleven.
5061|adjective|A1|Minha casa é {pequena}.|pequeno|Mijn huis is klein.
5062|adjective|A1|Eu tenho uma bicicleta {nova}.|novo|Ik heb een nieuwe fiets.
5063|adjective|A1|As ruas estão {vazias}.|vazio|De straten zijn leeg.
5064|adjective|A1|Os alunos estão {cansados}.|cansado|De leerlingen zijn moe.
5065|adjective|A1|A água está {fria}.|frio|Het water is koud.
5066|adjective|A1|Quero duas maçãs {vermelhas}.|vermelho|Ik wil twee rode appels.
5067|adjective|A2|Meus sapatos estão {sujos}.|sujo|Mijn schoenen zijn vies.
5068|adjective|A2|É uma notícia muito {boa}.|bom|Het is heel goed nieuws.
5069|adjective|A2|As praias daqui são {bonitas}.|bonito|De stranden hier zijn mooi.
5070|adjective|A2|Minha avó é {espanhola}.|espanhol|Mijn oma is Spaans.
5071|adjective|A2|Compramos cadeiras {confortáveis}.|confortável|We hebben comfortabele stoelen gekocht.
5072|adjective|A2|Essa mala é muito {pesada}.|pesado|Deze koffer is heel zwaar.
5073|contraction|A1|Eu moro {no} Rio de Janeiro.|no;em;na|Ik woon in Rio de Janeiro.
5074|contraction|A1|As crianças estão {na} escola.|na;no;da|De kinderen zijn op school.
5075|contraction|A1|Esse é o carro {do} meu pai.|do;da;no|Dit is de auto van mijn vader.
5076|contraction|A1|Eu gosto {da} música brasileira.|da;do;na|Ik hou van de Braziliaanse muziek.
5077|contraction|A1|A chave está {na} mesa.|na;no;da|De sleutel ligt op de tafel.
5078|contraction|A1|Vou {ao} médico amanhã.|ao;à;do|Ik ga morgen naar de dokter.
5079|contraction|A2|Ela mora perto {da} praia.|da;na;do|Zij woont dicht bij het strand.
5080|contraction|A2|Saímos {do} cinema às dez.|do;no;da|We kwamen om tien uur uit de bioscoop.
5081|contraction|A2|Passamos {pelo} parque todo dia.|pelo;pela;ao|We komen elke dag door het park.
5082|contraction|A2|O livro está {nessa} gaveta.|nessa;nesse;dessa|Het boek ligt in deze la.
5083|contraction|A2|Esse presente é {dela}.|dela;nela;da|Dit cadeau is van haar.
5084|contraction|A2|Vamos {à} feira no sábado.|à;ao;da|We gaan zaterdag naar de markt.
5085|possessive|A1|Essa é {minha} mãe.|minha;meu;minhas|Dit is mijn moeder.
5086|possessive|A1|Cadê {meu} celular?|meu;minha;meus|Waar is mijn mobiel?
5087|possessive|A1|Eu não acho {meus} óculos.|meus;minhas|Ik kan mijn bril niet vinden.
5088|possessive|A1|Você esqueceu {sua} bolsa.|sua;seu;suas|Je bent je tas vergeten.
5089|possessive|A1|Qual é {seu} nome?|seu;sua;seus|Wat is je naam?
5090|possessive|A1|Essa é {nossa} casa nova.|nossa;nosso;nossas|Dit is ons nieuwe huis.
5091|possessive|A2|Lavei {minhas} calças.|minhas;meus;minha|Ik heb mijn broeken gewassen.
5092|possessive|A2|Convidamos {nossos} vizinhos.|nossos;nossas;nosso|We hebben onze buren uitgenodigd.
5093|possessive|A2|Você já falou com {suas} irmãs?|suas;seus;sua|Heb je al met je zussen gesproken?
5094|possessive|A2|Minha amiga chegou, mas o marido {dela} ficou em casa.|dela;dele|Mijn vriendin is er, maar haar man is thuisgebleven.
5095|possessive|A2|Meu tio está bem, mas a mulher {dele} está doente.|dele;dela|Met mijn oom gaat het goed, maar zijn vrouw is ziek.
5096|possessive|A2|Perdemos {nosso} voo.|nosso;nossa;nossos|We hebben onze vlucht gemist.
5097|demonstrative|A1|Eu quero {esse} bolo.|esse;essa;esses|Ik wil deze taart.
5098|demonstrative|A1|Quanto custa {essa} camisa?|essa;esse;essas|Hoeveel kost dit overhemd?
5099|demonstrative|A1|O que é {isso}?|isso;esse;essa|Wat is dat?
5100|demonstrative|A1|De quem são {esses} sapatos?|esses;essas;esse|Van wie zijn deze schoenen?
5101|demonstrative|A1|Você conhece {essas} músicas?|essas;esses;essa|Ken je deze liedjes?
5102|demonstrative|A1|Quem é {aquele} homem ali?|aquele;aquela;aqueles|Wie is die man daar?
5103|demonstrative|A2|Está vendo {aquela} montanha lá longe?|aquela;aquele;aquelas|Zie je die berg daar in de verte?
5104|demonstrative|A2|Quem disse {isso}?|isso;esse;essa|Wie heeft dat gezegd?
5105|demonstrative|A2|Eu nunca vi {aqueles} meninos lá fora.|aqueles;aquelas;aquele|Ik heb die jongens daar buiten nog nooit gezien.
5106|demonstrative|A2|Quem mora {nesse} prédio?|nesse;nessa;esse|Wie woont er in dit gebouw?
5107|demonstrative|A2|Vamos resolver {esse} problema hoje.|esse;essa;esses|We gaan dit probleem vandaag oplossen.
5108|demonstrative|A2|Guarde {essas} chaves na gaveta.|essas;esses;essa|Bewaar deze sleutels in de la.
5109|question|A1|{onde} você mora?|onde;quem;quando|Waar woon je?
5110|question|A1|{quem} é aquela mulher?|quem;onde;quando|Wie is die vrouw?
5111|question|A1|{quando} é o seu aniversário?|quando;quem;quanto|Wanneer ben je jarig?
5112|question|A1|{quanto} custa esse sapato?|quanto;quando;quem|Hoeveel kost deze schoen?
5113|question|A1|{como} você se chama?|como;qual;quem|Hoe heet je?
5114|question|A1|{qual} é o seu telefone?|qual;quem;quando|Wat is je telefoonnummer?
5115|question|A1|{o que} aconteceu?|o que;qual;quem|Wat is er gebeurd?
5116|question|A2|{quantas} pessoas vêm à festa?|quantas;quantos;quanta|Hoeveel mensen komen er naar het feest?
5117|question|A2|{por que} você não veio ontem?|por que;porque;o que|Waarom ben je gisteren niet gekomen?
5118|question|A2|{quantos} anos você tem?|quantos;quantas;quanto|Hoe oud ben je?
5119|question|A2|{quais} são as suas cores favoritas?|quais;qual;quanto|Wat zijn je lievelingskleuren?
5120|question|A2|Com {quem} você mora?|quem;que;qual|Met wie woon je?
5121|negation|A1|Eu {não} falo espanhol.|não;nada;ninguém|Ik spreek geen Spaans.
5122|negation|A1|Eu não comi {nada} hoje.|nada;ninguém;nunca|Ik heb vandaag niets gegeten.
5123|negation|A1|Está {tudo} bem?|tudo;todo;toda|Is alles goed?
5124|negation|A2|Não vi {ninguém} na rua.|ninguém;alguém;algum|Ik heb niemand op straat gezien.
5125|negation|A2|{alguém} pode me ajudar?|alguém;algum;alguma|Kan iemand me helpen?
5126|negation|A2|Eu trabalho {todo} dia.|todo;tudo;toda|Ik werk elke dag.
5127|negation|A2|Não tenho {nenhum} problema com isso.|nenhum;nenhuma;ninguém|Ik heb daar geen enkel probleem mee.
5128|negation|A2|Tem {alguma} farmácia aqui perto?|alguma;algum;alguém|Is er hier in de buurt een apotheek?
5129|negation|A2|Eu {nunca} fui ao Japão.|nunca;nada;ninguém|Ik ben nog nooit in Japan geweest.
5130|negation|A2|Minha avó conhece {todos} os vizinhos.|todos;todo;tudo|Mijn oma kent alle buren.
5131|negation|A2|Você quer {alguma} coisa do mercado?|alguma;algum;algo|Wil je iets van de supermarkt?
5132|negation|A2|{ninguém} atendeu o telefone.|ninguém;nada;tudo|Niemand nam de telefoon op.
5133|future|A1|Amanhã eu {vou} trabalhar.|ir;0|Morgen ga ik werken.
5134|future|A1|Minha mãe {vai} viajar em julho.|ir;1|Mijn moeder gaat in juli op reis.
5135|future|A1|Nós {vamos} jantar fora hoje.|ir;2|Wij gaan vandaag uit eten.
5136|future|A1|Meus primos {vão} chegar às oito.|ir;3|Mijn neven komen om acht uur aan.
5137|future|A1|O que você {vai} fazer no sábado?|ir;1|Wat ga je zaterdag doen?
5138|future|A1|A gente {vai} comprar uma casa.|ir;1|We gaan een huis kopen.
5139|future|A2|Eu não {vou} esquecer isso.|ir;0|Ik zal dat niet vergeten.
5140|future|A2|Quando vocês {vão} se casar?|ir;3|Wanneer gaan jullie trouwen?
5141|future|A2|O filme {vai} começar.|ir;1|De film gaat beginnen.
5142|future|A2|As aulas {vão} começar em agosto.|ir;3|De lessen beginnen in augustus.
5143|future|A2|Amanhã {vai} chover muito.|ir;1|Morgen gaat het veel regenen.
5144|future|A2|Nós não {vamos} esperar mais.|ir;2|Wij gaan niet langer wachten.
5145|gerund|A1|Eu estou {estudando} agora.|estudar|Ik ben nu aan het leren.
5146|gerund|A1|As crianças estão {dormindo}.|dormir|De kinderen slapen.
5147|gerund|A1|O que você está {fazendo}?|fazer|Wat ben je aan het doen?
5148|gerund|A1|Meu pai está {cozinhando}.|cozinhar|Mijn vader is aan het koken.
5149|gerund|A1|Está {chovendo} muito.|chover|Het regent hard.
5150|gerund|A1|Nós estamos {comendo} pizza.|comer|Wij zijn pizza aan het eten.
5151|gerund|A2|Eu estou {lendo} um livro ótimo.|ler|Ik ben een geweldig boek aan het lezen.
5152|gerund|A2|Eles estão {abrindo} as janelas.|abrir|Zij zijn de ramen aan het openen.
5153|gerund|A2|Minha irmã está {procurando} emprego.|procurar|Mijn zus is werk aan het zoeken.
5154|gerund|A2|O ônibus está {vindo}.|vir|De bus komt eraan.
5155|gerund|A2|Quem está {falando}?|falar|Met wie spreek ik?
5156|gerund|A2|Nós estamos {saindo} de casa.|sair|Wij gaan net de deur uit.
5157|perfect|A2|Ontem eu {trabalhei} até tarde.|trabalhar;0|Gisteren heb ik tot laat gewerkt.
5158|perfect|A2|Minha irmã {comprou} um carro novo.|comprar;1|Mijn zus heeft een nieuwe auto gekocht.
5159|perfect|A2|Nós {comemos} pizza no sábado passado.|comer;2|Wij hebben afgelopen zaterdag pizza gegeten.
5160|perfect|A2|Eles {chegaram} ontem à noite.|chegar;3|Zij zijn gisteravond aangekomen.
5161|perfect|A2|Ontem eu {fui} ao dentista.|ir;0|Gisteren ben ik naar de tandarts gegaan.
5162|perfect|A2|Eu {fiz} um bolo para você.|fazer;0|Ik heb een taart voor je gemaakt.
5163|perfect|A2|O filme de ontem {foi} muito bom.|ser;1|De film van gisteren was heel goed.
5164|perfect|A2|Você {viu} meu celular?|ver;1|Heb je mijn mobiel gezien?
5165|perfect|B1|Eu não {pude} ir à festa ontem.|poder;0|Ik kon gisteren niet naar het feest gaan.
5166|perfect|B1|Meus avós {trouxeram} presentes para as crianças.|trazer;3|Mijn opa en oma hebben cadeaus voor de kinderen meegenomen.
5167|perfect|B1|Ela saiu e não {disse} nada.|dizer;1|Zij ging weg en zei niets.
5168|perfect|B1|Ontem nós {tivemos} um problema com o carro.|ter;2|Gisteren hadden we een probleem met de auto.
5169|imperfect|A2|Quando eu era criança, {morava} no interior.|morar;0|Toen ik kind was, woonde ik op het platteland.
5170|imperfect|A2|Antigamente minha avó {fazia} pão em casa.|fazer;1|Vroeger maakte mijn oma thuis brood.
5171|imperfect|A2|Quando éramos pequenos, nós {brincávamos} na rua.|brincar;2|Toen we klein waren, speelden we op straat.
5172|imperfect|A2|Naquela época meus pais {trabalhavam} muito.|trabalhar;3|In die tijd werkten mijn ouders veel.
5173|imperfect|A2|Quando eu era pequeno, {tinha} medo do escuro.|ter;0|Toen ik klein was, was ik bang in het donker.
5174|imperfect|A2|Antigamente {era} mais fácil achar emprego.|ser;1|Vroeger was het makkelijker om werk te vinden.
5175|imperfect|A2|Antigamente nós {íamos} à praia todo verão.|ir;2|Vroeger gingen we elke zomer naar het strand.
5176|imperfect|A2|Eu {estava} em casa quando você ligou.|estar;0|Ik was thuis toen je belde.
5177|imperfect|B1|Enquanto eu {cozinhava}, as crianças brincavam.|cozinhar;0|Terwijl ik kookte, speelden de kinderen.
5178|imperfect|B1|Meu avô sempre {contava} histórias antes de dormir.|contar;1|Mijn opa vertelde altijd verhalen voor het slapen.
5179|imperfect|B1|Eles {dormiam} quando o telefone tocou.|dormir;3|Zij sliepen toen de telefoon ging.
5180|imperfect|B1|Antigamente as pessoas {escreviam} mais cartas.|escrever;3|Vroeger schreven mensen meer brieven.
5181|pastchoice|A2|Ontem eu {fui} ao cinema.|fui;ia|Gisteren ben ik naar de bioscoop gegaan.
5182|pastchoice|A2|Quando eu era criança, {gostava} de desenhos.|gostava;gostei|Toen ik kind was, hield ik van tekenfilms.
5183|pastchoice|A2|Eu estava dormindo quando você {ligou}.|ligou;ligava|Ik sliep toen je belde.
5184|pastchoice|A2|Eu {nasci} em 1990.|nasci;nascia|Ik ben in 1990 geboren.
5185|pastchoice|A2|Meu avô {era} muito alto.|era;foi|Mijn opa was heel lang.
5186|pastchoice|B1|De repente {começou} a chover.|começou;começava|Plotseling begon het te regenen.
5187|pastchoice|B1|Naquele tempo, ele {pegava} o mesmo ônibus todo dia.|pegava;pegou|In die tijd nam hij elke dag dezelfde bus.
5188|pastchoice|B1|Quando era criança, ela sempre {tomava} banho antes do jantar.|tomava;tomou|Toen ze klein was, ging ze altijd voor het avondeten in bad.
5189|pastchoice|B1|Ontem nós {compramos} uma geladeira.|compramos;comprávamos|Gisteren hebben we een koelkast gekocht.
5190|pastchoice|B1|Ele abriu a porta e {saiu}.|saiu;saía|Hij deed de deur open en ging weg.
5191|pastchoice|B1|{eram} dez horas quando chegamos.|eram;foram|Het was tien uur toen we aankwamen.
5192|pastchoice|B1|Quando saímos de casa, {estava} chovendo.|estava;esteve|Toen we van huis gingen, regende het.
5193|reflexive|A2|Eu {me} levanto às seis horas.|me;se;nos|Ik sta om zes uur op.
5194|reflexive|A2|A que horas você {se} deita?|se;si|Hoe laat ga je naar bed?
5195|reflexive|A2|Nós {nos} conhecemos na faculdade.|nos;me;se|Wij hebben elkaar op de universiteit leren kennen.
5196|reflexive|A2|Ela {se} sente melhor hoje.|se;me;nos|Zij voelt zich vandaag beter.
5197|reflexive|A2|Eu não {me} lembro do nome dele.|me;se;nos|Ik herinner me zijn naam niet.
5198|reflexive|A2|Meus pais {se} casaram em 1980.|se;si|Mijn ouders zijn in 1980 getrouwd.
5199|reflexive|A2|Nós {nos} mudamos no mês passado.|nos;me;se|Wij zijn vorige maand verhuisd.
5200|reflexive|A2|O menino caiu e {se} machucou.|se;si|De jongen viel en deed zich pijn.
5201|reflexive|B1|Vocês {se} esqueceram da reunião.|se;me;nos|Jullie zijn de vergadering vergeten.
5202|reflexive|B1|Eu {me} preocupo com você.|me;se;nos|Ik maak me zorgen om je.
5203|reflexive|B1|Minha filha {se} veste sozinha.|se;si|Mijn dochter kleedt zichzelf aan.
5204|reflexive|B1|Nós {nos} divertimos muito na festa.|nos;me;se|Wij hebben ons erg vermaakt op het feest.
5205|comparison|A2|O avião é {mais} rápido do que o trem.|mais;muito;melhor|Het vliegtuig is sneller dan de trein.
5206|comparison|A2|Meu irmão é {maior} do que eu.|maior;mais grande;grande|Mijn broer is groter dan ik.
5207|comparison|A2|Esse restaurante é {melhor} do que o outro.|melhor;mais bom;bom|Dit restaurant is beter dan het andere.
5208|comparison|A2|Hoje está {menos} frio do que ontem.|menos;menor;pouco|Vandaag is het minder koud dan gisteren.
5209|comparison|A2|Ela é tão alta {quanto} a mãe.|quanto;do que;mais|Zij is net zo lang als haar moeder.
5210|comparison|A2|Meu trabalho é {pior} do que o seu.|pior;mais ruim;ruim|Mijn werk is slechter dan dat van jou.
5211|comparison|B1|Esse é o {melhor} hotel da cidade.|melhor;mais bom;bem|Dit is het beste hotel van de stad.
5212|comparison|B1|Minha irmã é a {mais} nova da família.|mais;muito;maior|Mijn zus is de jongste van de familie.
5213|comparison|B1|Eu tenho {mais} tempo do que antes.|mais;muito;maior|Ik heb meer tijd dan vroeger.
5214|comparison|B1|Esse é o {pior} filme do ano.|pior;mais ruim;mal|Dit is de slechtste film van het jaar.
5215|comparison|B1|Meu quarto é {menor} do que o seu.|menor;menos;pequeno|Mijn kamer is kleiner dan die van jou.
5216|comparison|B1|Ela trabalha tanto {quanto} o marido.|quanto;do que;mais|Zij werkt net zoveel als haar man.
5217|object|A2|Eu {te} ligo amanhã.|te;ti;você|Ik bel je morgen.
5218|object|A2|Você pode {me} ajudar?|me;mim;eu|Kun je me helpen?
5219|object|A2|Esse presente é para {mim}.|mim;eu;me|Dit cadeau is voor mij.
5220|object|A2|Eles vão {nos} visitar no Natal.|nos;nós;conosco|Zij komen ons met Kerst opzoeken.
5221|object|A2|Você quer ir {comigo}?|comigo;com mim;com eu|Wil je met mij mee?
5222|object|A2|Minha mãe {me} liga todo dia.|me;mim;eu|Mijn moeder belt me elke dag.
5223|object|B1|Ela vai jantar {conosco}.|conosco;nos;com nos|Zij komt bij ons eten.
5224|object|B1|É um livro ótimo, eu {o} li duas vezes.|o;a;lhe|Het is een geweldig boek, ik heb het twee keer gelezen.
5225|object|B1|Comprei flores e {as} coloquei na mesa.|as;os;lhes|Ik heb bloemen gekocht en ze op tafel gezet.
5226|object|B1|Falei com meu chefe e {lhe} expliquei o problema.|lhe;o;ele|Ik sprak met mijn baas en legde hem het probleem uit.
5227|object|B1|Entre {mim} e você não há segredos.|mim;eu;me|Tussen jou en mij zijn er geen geheimen.
5228|object|B1|O médico pediu para {eu} descansar.|eu;mim;me|De dokter vroeg mij om te rusten.
5229|imperative|A2|Por favor, {feche} a porta.|fechar;1|Doe de deur dicht, alstublieft.
5230|imperative|A2|Não {esqueça} a chave.|esquecer;1|Vergeet de sleutel niet.
5231|imperative|A2|Por favor, {fale} mais devagar.|falar;1|Spreek wat langzamer, alstublieft.
5232|imperative|A2|Na próxima rua, {vire} à direita.|virar;1|Sla bij de volgende straat rechtsaf.
5233|imperative|A2|Não {coma} isso.|comer;1|Eet dat niet.
5234|imperative|A2|Por favor, {abra} a janela.|abrir;1|Doe het raam open, alstublieft.
5235|imperative|B1|Por favor, não {faça} barulho.|fazer;1|Maak geen lawaai, alstublieft.
5236|imperative|B1|Por favor, {traga} a conta.|trazer;1|Mag ik de rekening, alstublieft?
5237|imperative|B1|Não {tenha} medo.|ter;1|Wees niet bang.
5238|imperative|B1|Por favor, {escreva} seu nome aqui.|escrever;1|Schrijf hier uw naam, alstublieft.
5239|imperative|B1|Por favor, {espere} um momento.|esperar;1|Wacht even, alstublieft.
5240|imperative|B1|Não {diga} isso a ninguém.|dizer;1|Zeg dat tegen niemand.
5241|porpara|A2|Esse presente é {para} você.|para;por|Dit cadeau is voor jou.
5242|porpara|A2|Obrigado {pela} ajuda.|pela;para a|Bedankt voor de hulp.
5243|porpara|A2|Estudo {para} passar na prova.|para;por|Ik leer om te slagen voor de toets.
5244|porpara|A2|Passamos {pelo} centro da cidade.|pelo;para o|We reden door het centrum van de stad.
5245|porpara|A2|Eu vou {para} casa.|para;por|Ik ga naar huis.
5246|porpara|A2|Paguei vinte reais {pelo} almoço.|pelo;para o|Ik heb twintig real betaald voor de lunch.
5247|porpara|A2|Fale mais alto, {por} favor.|por;para|Praat wat harder, alstublieft.
5248|porpara|B1|Ficamos na praia {por} três dias.|por;para|We zijn drie dagen aan het strand gebleven.
5249|porpara|B1|Preciso do relatório {para} amanhã.|para;por|Ik heb het verslag morgen nodig.
5250|porpara|B1|A rua foi fechada {por} causa da chuva.|por;para|De straat is afgesloten vanwege de regen.
5251|porpara|B1|Fui mordido {por} um cachorro.|por;para|Ik ben door een hond gebeten.
5252|porpara|B1|Troquei meu carro {por} uma moto.|por;para|Ik heb mijn auto geruild voor een motor.
5253|conjunction|A2|Não fui à aula {porque} estava doente.|porque;mas;se|Ik ging niet naar de les omdat ik ziek was.
5254|conjunction|A2|Eu queria ir, {mas} não tenho tempo.|mas;porque;se|Ik wilde gaan, maar ik heb geen tijd.
5255|conjunction|A2|{se} chover, ficamos em casa.|se;mas;porque|Als het regent, blijven we thuis.
5256|conjunction|A2|Eu te ligo {quando} chegar em casa.|quando;mas;porque|Ik bel je als ik thuiskom.
5257|conjunction|A2|Acho {que} ele está em casa.|que;se;quando|Ik denk dat hij thuis is.
5258|conjunction|A2|Você quer café {ou} chá?|ou;mas;se|Wil je koffie of thee?
5259|conjunction|B1|Ela trabalha {enquanto} o bebê dorme.|enquanto;embora;para que|Zij werkt terwijl de baby slaapt.
5260|conjunction|B1|{embora} esteja cansado, ele vai trabalhar.|embora;porque;enquanto|Hoewel hij moe is, gaat hij werken.
5261|conjunction|B1|Falei devagar {para que} todos entendessem.|para que;porque;enquanto|Ik sprak langzaam zodat iedereen het begreep.
5262|conjunction|B1|Não sei {se} ele vem hoje.|se;que;mas|Ik weet niet of hij vandaag komt.
5263|conjunction|B1|Estava frio, {por isso} vesti um casaco.|por isso;porque;embora|Het was koud, daarom trok ik een jas aan.
5264|conjunction|B1|{apesar de} ser caro, o hotel estava cheio.|apesar de;embora;porque|Ook al was het duur, het hotel was vol.
5265|subjunctive|B1|Espero que você {venha} amanhã.|vir;1|Ik hoop dat je morgen komt.
5266|subjunctive|B1|Quero que eles {façam} a lição.|fazer;3|Ik wil dat zij het huiswerk maken.
5267|subjunctive|B1|Talvez ela {esteja} em casa.|estar;1|Misschien is zij thuis.
5268|subjunctive|B1|É importante que nós {falemos} com o médico.|falar;2|Het is belangrijk dat wij met de dokter praten.
5269|subjunctive|B1|Tomara que não {chova} amanhã.|chover;1|Hopelijk regent het morgen niet.
5270|subjunctive|B1|Duvido que ele {saiba} a resposta.|saber;1|Ik betwijfel of hij het antwoord weet.
5271|subjunctive|B1|Minha mãe quer que eu {estude} mais.|estudar;0|Mijn moeder wil dat ik meer leer.
5272|subjunctive|B1|Espero que vocês {gostem} do presente.|gostar;3|Ik hoop dat jullie het cadeau leuk vinden.
5273|subjunctive|B2|É fundamental que a empresa {tenha} um plano para essa situação.|ter;1|Het is essentieel dat het bedrijf een plan heeft voor deze situatie.
5274|subjunctive|B2|Não acredito que os resultados {sejam} tão ruins quanto dizem.|ser;3|Ik geloof niet dat de resultaten zo slecht zijn als men zegt.
5275|subjunctive|B2|Precisamos resolver isso antes que a situação {piore}.|piorar;1|We moeten dit oplossen voordat de situatie erger wordt.
5276|subjunctive|B2|Procuramos um funcionário que {possa} começar imediatamente.|poder;1|We zoeken een medewerker die direct kan beginnen.
5277|futuresubj|B1|Quando eu {tiver} tempo, te ligo.|ter;0|Als ik tijd heb, bel ik je.
5278|futuresubj|B1|Se você {quiser}, vamos juntos.|querer;1|Als je wilt, gaan we samen.
5279|futuresubj|B1|Quando você {for} ao Brasil, me avise.|ir;1|Laat het me weten als je naar Brazilië gaat.
5280|futuresubj|B1|Se vocês {chegarem} cedo, podem me esperar.|chegar;3|Als jullie vroeg aankomen, kunnen jullie op me wachten.
5281|futuresubj|B1|Quando nós {terminarmos}, vamos comer.|terminar;2|Als we klaar zijn, gaan we eten.
5282|futuresubj|B1|Se eu {puder}, vou à festa.|poder;0|Als ik kan, ga ik naar het feest.
5283|futuresubj|B1|Quando ela {vier}, vamos conversar.|vir;1|Als zij komt, gaan we praten.
5284|futuresubj|B1|Se vocês {fizerem} barulho, o bebê vai acordar.|fazer;3|Als jullie lawaai maken, wordt de baby wakker.
5285|futuresubj|B2|Assim que eu {souber} o resultado, entro em contato com você.|saber;0|Zodra ik de uitslag weet, neem ik contact met je op.
5286|futuresubj|B2|Quando os clientes {virem} os novos preços, vão reclamar.|ver;3|Als de klanten de nieuwe prijzen zien, gaan ze klagen.
5287|futuresubj|B2|Se {houver} alguma mudança no horário, avisaremos por e-mail.|haver;1|Als er iets verandert in de tijden, laten we dat per e-mail weten.
5288|futuresubj|B2|Enquanto nós não {tivermos} uma resposta, não podemos assinar o contrato.|ter;2|Zolang we geen antwoord hebben, kunnen we het contract niet tekenen.
5289|imperfectsubj|B1|Se eu {tivesse} dinheiro, viajaria mais.|ter;0|Als ik geld had, zou ik meer reizen.
5290|imperfectsubj|B1|Se você {morasse} mais perto, nos veríamos sempre.|morar;1|Als je dichterbij woonde, zouden we elkaar steeds zien.
5291|imperfectsubj|B1|Se nós {soubéssemos}, contaríamos a você.|saber;2|Als wij het wisten, zouden we het je vertellen.
5292|imperfectsubj|B1|Ela queria que eu {fosse} com ela.|ir;0|Zij wilde dat ik met haar meeging.
5293|imperfectsubj|B1|Se eu {fosse} você, falaria com ele.|ser;0|Als ik jou was, zou ik met hem praten.
5294|imperfectsubj|B1|Se {fizesse} sol, iríamos à praia.|fazer;1|Als de zon scheen, zouden we naar het strand gaan.
5295|imperfectsubj|B2|Se os moradores {pudessem} escolher, a rua seria fechada para carros.|poder;3|Als de bewoners konden kiezen, zou de straat voor auto's worden afgesloten.
5296|imperfectsubj|B2|A diretora pediu que nós {chegássemos} meia hora antes da reunião.|chegar;2|De directeur vroeg ons een half uur voor de vergadering te komen.
5297|imperfectsubj|B2|Eu duvidava que a testemunha {dissesse} toda a verdade.|dizer;1|Ik betwijfelde of de getuige de hele waarheid zou vertellen.
5298|imperfectsubj|B2|Seria ótimo se vocês {viessem} à inauguração da loja.|vir;3|Het zou geweldig zijn als jullie naar de opening van de winkel kwamen.
5299|imperfectsubj|B2|Ele falou do projeto como se {conhecesse} todos os detalhes.|conhecer;1|Hij sprak over het project alsof hij alle details kende.
5300|imperfectsubj|B2|Não havia ninguém que {quisesse} assumir a responsabilidade.|querer;1|Er was niemand die de verantwoordelijkheid wilde nemen.
5301|conditional|B1|Eu {gostaria} de um café, por favor.|gostar;0|Ik zou graag een koffie willen, alstublieft.
5302|conditional|B1|Você {poderia} me ajudar?|poder;1|Zou je me kunnen helpen?
5303|conditional|B1|No seu lugar, eu {falaria} com ele.|falar;0|In jouw plaats zou ik met hem praten.
5304|conditional|B1|Se eu tivesse tempo, {viajaria} mais.|viajar;0|Als ik tijd had, zou ik meer reizen.
5305|conditional|B1|Nós {compraríamos} a casa se fosse mais barata.|comprar;2|Wij zouden het huis kopen als het goedkoper was.
5306|conditional|B1|O que você {faria} no meu lugar?|fazer;1|Wat zou jij doen in mijn plaats?
5307|conditional|B1|Eles {morariam} na praia se pudessem.|morar;3|Zij zouden aan het strand wonen als ze konden.
5308|conditional|B2|O técnico garantiu que {viria} consertar a máquina no dia seguinte.|vir;1|De monteur verzekerde dat hij de volgende dag de machine zou komen repareren.
5309|conditional|B2|No seu lugar, eu não {diria} nada antes de falar com um advogado.|dizer;0|In jouw plaats zou ik niets zeggen voordat ik met een advocaat had gesproken.
5310|conditional|B2|Se chovesse muito, o evento {seria} transferido para outro local.|ser;1|Als het hard zou regenen, zou het evenement naar een andere plek worden verplaatst.
5311|conditional|B2|Os senhores {teriam} um minuto para responder a uma pesquisa?|ter;3|Zou u een minuut hebben om een enquête in te vullen?
5312|conditional|B2|Com um pouco mais de investimento, o bairro {ficaria} muito mais seguro.|ficar;1|Met wat meer investeringen zou de buurt veel veiliger worden.
5313|relative|B1|A mulher {que} mora aqui é médica.|que;quem;onde|De vrouw die hier woont is arts.
5314|relative|B1|A cidade {onde} nasci é pequena.|onde;que;cuja|De stad waar ik geboren ben is klein.
5315|relative|B1|O amigo com {quem} viajei mora em Lisboa.|quem;onde;cujo|De vriend met wie ik reisde woont in Lissabon.
5316|relative|B1|O filme {que} vimos era longo.|que;quem;onde|De film die we zagen was lang.
5317|relative|B1|A pessoa para {quem} trabalho é muito justa.|quem;onde;cuja|De persoon voor wie ik werk is heel eerlijk.
5318|relative|B1|O restaurante {onde} jantamos fechou.|onde;que;cujo|Het restaurant waar we aten is gesloten.
5319|relative|B2|O escritor {cujo} romance ganhou o prêmio vai dar uma palestra.|cujo;cuja;que|De schrijver van wie de roman de prijs won, gaat een lezing geven.
5320|relative|B2|A empresa {cujos} produtos vendemos abriu uma filial aqui.|cujos;cujas;cuja|Het bedrijf waarvan we de producten verkopen, heeft hier een filiaal geopend.
5321|relative|B2|O assunto de {que} falamos ontem continua sem solução.|que;quem;onde|Het onderwerp waarover we gisteren spraken, is nog steeds niet opgelost.
5322|relative|B2|Tudo o {que} foi combinado na reunião está neste documento.|que;quem;qual|Alles wat in de vergadering is afgesproken, staat in dit document.
5323|relative|B2|O prédio em {que} moramos precisa de uma reforma urgente.|que;onde;cujo|Het gebouw waarin we wonen, moet dringend worden gerenoveerd.
5324|relative|B2|A candidata {cuja} experiência nos impressionou foi contratada.|cuja;cujo;que|De kandidate van wie de ervaring indruk op ons maakte, is aangenomen.
5325|passive|B1|A casa foi {construída} em 1950.|construir|Het huis is in 1950 gebouwd.
5326|passive|B1|O carro foi {vendido} ontem.|vender|De auto is gisteren verkocht.
5327|passive|B1|As cartas foram {enviadas} na segunda-feira.|enviar|De brieven zijn maandag verstuurd.
5328|passive|B1|Os documentos foram {assinados} pelo diretor.|assinar|De documenten zijn door de directeur ondertekend.
5329|passive|B1|O bolo foi {feito} pela minha avó.|fazer|De taart is door mijn oma gemaakt.
5330|passive|B1|A porta foi {aberta} com uma chave.|abrir|De deur is met een sleutel geopend.
5331|passive|B2|Os feridos foram {levados} ao hospital mais próximo.|levar|De gewonden werden naar het dichtstbijzijnde ziekenhuis gebracht.
5332|passive|B2|A lei foi {escrita} por um grupo de especialistas.|escrever|De wet is door een groep deskundigen geschreven.
5333|passive|B2|As multas foram {pagas} dentro do prazo.|pagar|De boetes zijn binnen de termijn betaald.
5334|passive|B2|A votação foi {adiada} por falta de participantes.|adiar|De stemming is uitgesteld door een gebrek aan deelnemers.
5335|passive|B2|Os contratos foram {traduzidos} por uma agência especializada.|traduzir|De contracten zijn vertaald door een gespecialiseerd bureau.
5336|passive|B2|Algumas verdades foram {ditas} durante o debate.|dizer|Tijdens het debat werden er enkele waarheden gezegd.
5337|pluperfect|B1|Quando cheguei, ele já tinha {saído}.|sair|Toen ik aankwam, was hij al weg.
5338|pluperfect|B1|Eu nunca tinha {visto} o mar.|ver|Ik had de zee nog nooit gezien.
5339|pluperfect|B1|Ela já tinha {feito} o jantar.|fazer|Zij had het avondeten al gemaakt.
5340|pluperfect|B1|Nós já tínhamos {comido} quando eles chegaram.|comer|Wij hadden al gegeten toen zij aankwamen.
5341|pluperfect|B1|O filme já tinha {começado}.|começar|De film was al begonnen.
5342|pluperfect|B1|Eu tinha {esquecido} a carteira em casa.|esquecer|Ik had mijn portemonnee thuis laten liggen.
5343|pluperfect|B1|Eles nunca tinham {viajado} de avião.|viajar|Zij hadden nog nooit gevlogen.
5344|pluperfect|B2|O réu admitiu que não tinha {dito} a verdade no início.|dizer|De verdachte gaf toe dat hij in het begin niet de waarheid had gezegd.
5345|pluperfect|B2|Quando a ajuda chegou, a maioria dos moradores já tinha {ido} embora.|ir|Toen de hulp kwam, waren de meeste bewoners al weg.
5346|pluperfect|B2|A jornalista já tinha {escrito} a reportagem quando surgiram novas informações.|escrever|De journaliste had het artikel al geschreven toen er nieuwe informatie kwam.
5347|pluperfect|B2|A polícia descobriu que alguém tinha {aberto} o cofre sem autorização.|abrir|De politie ontdekte dat iemand de kluis zonder toestemming had geopend.
5348|pluperfect|B2|Os preços já tinham {voltado} ao normal antes do fim do ano.|voltar|De prijzen waren voor het einde van het jaar al weer normaal geworden.
5349|personalinf|B1|É melhor nós {sairmos} agora.|sair;2|Het is beter dat we nu vertrekken.
5350|personalinf|B1|Antes de vocês {chegarem}, vou limpar a casa.|chegar;3|Voordat jullie komen, ga ik het huis schoonmaken.
5351|personalinf|B1|Comprei uns livros para as crianças {lerem}.|ler;3|Ik heb een paar boeken gekocht voor de kinderen om te lezen.
5352|personalinf|B1|Ele pediu para nós {esperarmos}.|esperar;2|Hij vroeg ons om te wachten.
5353|personalinf|B1|Trouxe comida para nós {comermos} no caminho.|comer;2|Ik heb eten meegenomen zodat we onderweg kunnen eten.
5354|personalinf|B1|Até eles {voltarem}, eu fico aqui.|voltar;3|Tot zij terugkomen, blijf ik hier.
5355|personalinf|B2|É importante os alunos {participarem} das decisões da escola.|participar;3|Het is belangrijk dat de leerlingen meedoen aan de beslissingen van de school.
5356|personalinf|B2|Depois de os convidados {saírem}, percebemos que faltava uma mala.|sair;3|Nadat de gasten waren vertrokken, merkten we dat er een koffer miste.
5357|personalinf|B2|É normal vocês {sentirem} dificuldade no começo do curso.|sentir;3|Het is normaal dat jullie het aan het begin van de cursus moeilijk vinden.
5358|personalinf|B2|O governo baixou os impostos para as empresas {contratarem} mais gente.|contratar;3|De regering verlaagde de belastingen, zodat bedrijven meer mensen aannemen.
5359|personalinf|B2|Sem os vizinhos {ajudarem}, a família não teria conseguido se mudar.|ajudar;3|Zonder de hulp van de buren had de familie niet kunnen verhuizen.
5360|personalinf|B2|Foi uma pena os organizadores não {virem} ao encerramento.|vir;3|Het was jammer dat de organisatoren niet bij de afsluiting kwamen.
5361|verbprep|A2|Eu gosto {de} chocolate.|de;a;em|Ik hou van chocola.
5362|verbprep|A2|Preciso {de} ajuda.|de;por;em|Ik heb hulp nodig.
5363|verbprep|B1|Penso muito {em} você.|em;a;por|Ik denk veel aan je.
5364|verbprep|B1|Tudo depende {do} tempo.|do;no;ao|Alles hangt af van het weer.
5365|verbprep|B1|Eu acredito {em} você.|em;de;a|Ik geloof in je.
5366|verbprep|B1|Ela se casou {com} um brasileiro.|com;de;em|Zij is met een Braziliaan getrouwd.
5367|verbprep|B1|Não se esqueça {da} reunião.|da;na;à|Vergeet de vergadering niet.
5368|verbprep|B1|Comecei {a} estudar português.|a;de;em|Ik ben begonnen met Portugees leren.
5369|verbprep|B1|Meu pai parou {de} fumar.|de;a;em|Mijn vader is gestopt met roken.
5370|verbprep|B1|Acabei {de} chegar.|de;em;a|Ik ben net aangekomen.
5371|verbprep|B1|Estou pensando {em} mudar de emprego.|em;de;a|Ik denk erover om van baan te veranderen.
5372|verbprep|B1|Vocês confiam {nele}?|nele;dele;a ele|Vertrouwen jullie hem?
5373|crase|B2|O paciente foi {à} farmácia buscar os remédios.|à;a;ao|De patiënt ging naar de apotheek om de medicijnen te halen.
5374|crase|B2|A cerimônia vai começar {às} oito horas em ponto.|às;as;à|De plechtigheid begint om precies acht uur.
5375|crase|B2|Muitos moradores preferem ir ao trabalho {a} pé.|a;à;ao|Veel bewoners gaan liever te voet naar hun werk.
5376|crase|B2|{às} vezes a solução mais simples é a melhor.|às;as;à|Soms is de eenvoudigste oplossing de beste.
5377|crase|B2|Os enfermeiros que trabalham {à} noite recebem um salário maior.|à;a;ao|De verpleegkundigen die 's nachts werken, krijgen een hoger salaris.
5378|crase|B2|Os preços voltaram {a} subir depois das eleições.|a;à;ao|De prijzen begonnen na de verkiezingen weer te stijgen.
5379|crase|B2|O presidente vai {a} Paris para uma conferência.|a;à;ao|De president gaat naar Parijs voor een conferentie.
5380|crase|B2|Depois da ponte, vire {à} esquerda e siga em frente.|à;a;ao|Sla na de brug linksaf en ga rechtdoor.
5381|crase|B2|A testemunha entregou uma carta {à} juíza.|à;a;ao|De getuige gaf een brief aan de rechter.
5382|crase|B2|O museu fica aberto de terça {a} domingo.|a;à;ao|Het museum is open van dinsdag tot en met zondag.
5383|crase|B2|Devido {à} chuva forte, o voo foi cancelado.|à;a;ao|Door de hevige regen is de vlucht geannuleerd.
5384|crase|B2|Já enviei todos os documentos {a} você por e-mail.|a;à;ao|Ik heb alle documenten al per e-mail naar je gestuurd.`;
export type Pt = {nr: number; topic: TopicCode; level: string; text: string; key: string; pt: string[]; nl: string};
export const PT_BANK: Pt[] = [...ROWS.split('\n'), ...ROWS_MORE.split('\n')].map(r => { const [nr, topic, level, text, help, nl] = r.split('|'), pt = help.split(';'), code = ('pt-' + topic) as TopicCode; return {nr: Number(nr), topic: code, level, text, pt, nl, key: KIND[code] ? pt[0] : ''}; });

/** The instructions, hints and explanations, for the test of the translations. */
export const PT_TEXTS = () => [...Object.values(KIND).map(k => k!.why), ...Object.values(CHOICE)] as string[];
/** The options, always in the same order for one sentence and not always the right one first. */
const shuffled = (l: string[], nr: number) => l.map(x => ({x, h: hash(nr + x)})).sort((a, b) => a.h - b.h).map(y => y.x);
const targetOf = (text: string) => text.replace(/^.*\{([^}]+)\}.*$/, '$1'), gapOf = (text: string) => text.replace(/\{[^}]+\}/, '___');
/** What the rule says the answer must be; null = the rule cannot know it (a choice, or the number and gender). */
export function expectedPt(b: Pt): string[] | null {
  const k = KIND[b.topic]; if (!k) return null; const [word, person] = b.pt;
  return k.tense ? [formsOf(word, k.tense)[Number(person)]] : k.shape === 'gerund' ? [gerund(word)] : k.shape === 'participle' ? [participle(word)] : k.shape === 'passive' ? agree(participle(word)) : null;
}
export function ptExercise(b: Pt): Exercise {
  const target = targetOf(b.text), whole = b.text.replace(/[{}]/g, ''), k = KIND[b.topic], [word, person] = b.pt;
  const out = (x: Partial<Exercise> & Pick<Exercise, 'form' | 'instruction' | 'notes'>): Exercise => ({vocab_id: null, term: word, topic: b.topic, variant: 'vast-' + b.nr, sentence: gapOf(b.text), cue: '', hints: [], options: [], forms: [], extra: {}, ...x, answers: [[target]]});
  if (!k) return out({form: 'choice', instruction: 'Kies het goede woord.', term: target, options: shuffled(b.pt, b.nr), notes: [{k: CHOICE[b.topic]!, a: [whole]}]});
  const notes = [{k: k.why, a: [word, target]}];
  if (k.shape === 'plural' || k.shape === 'adjective') return out({form: 'inflect', instruction: 'Vul de goede vorm van het woord in.', cue: word, hints: k.shape === 'plural' ? ['meervoud'] : [], forms: [...new Set([word, target, ...agree(word), word + 's', word + 'es', word + 'a', word + 'as'])], notes});
  const near = (k.near || []).map(t => formsOf(word, t)[Number(person)]).filter((f, i, l) => f !== target && l.indexOf(f) === i).map(f => ({k: 'tense' as const, a: [f]}));
  return out({form: 'conjugate', instruction: 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', cue: word, hints: k.hint ? [k.hint] : [], forms: allForms(word), extra: near.length ? {near} : {}, notes});
}

/* ---- vocabulary: one sentence for a word of the built-in list, used for the learner's own words. No AI. */
// nr | level | sentence with {word} | Dutch | * = another word starts with the same letter and fits too, so the meaning stays
const WORD_ROWS = `6001|A1|Eu durmo em uma {cama} grande.|Ik slaap in een groot bed.|*
6002|A1|Minha {casa} tem três quartos.|Mijn huis heeft drie slaapkamers.
6003|A1|O jantar está na {mesa}.|Het avondeten staat op tafel.
6004|A1|Fecha a {porta}, por favor.|Doe de deur dicht, alsjeblieft.
6005|A1|Está frio, fecha a {janela}.|Het is koud, doe het raam dicht.
6006|A1|Não tenho {dinheiro} para comprar isso.|Ik heb geen geld om dat te kopen.
6007|A1|Estou doente, vou ao {médico} hoje.|Ik ben ziek, ik ga vandaag naar de dokter.
6008|A1|Esqueci o {celular} em casa e não posso te ligar.|Ik ben mijn mobiel thuis vergeten en kan je niet bellen.|*
6009|A1|Hoje não tem nuvens e o {sol} está forte.|Vandaag zijn er geen wolken en de zon is fel.
6010|A1|Não vamos à praia hoje por causa da {chuva}.|We gaan vandaag niet naar het strand vanwege de regen.
6011|A1|Meu pai está na {cozinha} fazendo o jantar.|Mijn vader maakt in de keuken het avondeten.
6012|A1|Vou ao {mercado} comprar arroz e feijão.|Ik ga naar de supermarkt om rijst en bonen te kopen.
6013|A1|Quero lavar as mãos. Onde fica o {banheiro}?|Ik wil mijn handen wassen. Waar is het toilet?
6014|A1|Está frio, veste o {casaco}.|Het is koud, trek je jas aan.
6015|A1|As crianças estão brincando na {rua}.|De kinderen spelen op straat.
6016|A1|No {fim de semana} eu não trabalho.|In het weekend werk ik niet.
6017|A1|Eu tomo {café da manhã} às sete.|Ik ontbijt om zeven uur.
6018|A1|O {almoço} é ao meio-dia.|De lunch is om twaalf uur.
6019|A1|Compro {pão} na padaria.|Ik koop brood bij de bakker.
6020|A1|Você quer {queijo} no sanduíche?|Wil je kaas op je broodje?
6021|A1|Quero um {café} expresso, por favor.|Ik wil graag een espresso.
6022|A1|Quero um {suco} de laranja, por favor.|Ik wil graag een sinaasappelsap.|*
6023|A1|Estou com sede, quero um copo de {água}.|Ik heb dorst, ik wil een glas water.
6024|A1|O bebê toma {leite} antes de dormir.|De baby drinkt melk voor het slapen.
6025|A1|A criança quer um {sorvete} de chocolate.|Het kind wil een chocolade-ijsje.
6026|A1|Minha avó faz um {bolo} para o meu aniversário.|Mijn oma bakt een taart voor mijn verjaardag.
6027|A1|Para o bolo eu preciso de ovos, leite e {açúcar}.|Voor de taart heb ik eieren, melk en suiker nodig.
6028|A1|As crianças vão para a {escola} de manhã.|De kinderen gaan 's ochtends naar school.
6029|A1|Estou lendo um {livro} muito bom.|Ik lees een heel goed boek.
6030|A1|Minha {aula} de português é às dez.|Mijn Portugese les is om tien uur.
6031|A1|O {professor} explica a lição aos alunos.|De leraar legt de les uit aan de leerlingen.
6032|A1|Trabalho o dia todo no {computador}.|Ik werk de hele dag op de computer.|*
6033|A1|Meu {carro} está na garagem.|Mijn auto staat in de garage.|*
6034|A1|Espero o {ônibus} no ponto.|Ik wacht op de bus bij de halte.
6035|A1|O {trem} sai às oito e chega às dez.|De trein vertrekt om acht uur en komt om tien uur aan.
6036|A1|Vou ao trabalho de {bicicleta}.|Ik ga op de fiets naar mijn werk.
6037|A1|O {avião} sai do aeroporto às seis.|Het vliegtuig vertrekt om zes uur van het vliegveld.
6038|A1|No verão a gente vai à {praia} e entra no mar.|In de zomer gaan we naar het strand en de zee in.
6039|A1|Meu irmão joga {futebol} no sábado.|Mijn broer voetbalt op zaterdag.|*
6040|A1|Vamos ver um {filme} no cinema.|We gaan een film kijken in de bioscoop.
6041|A1|Eu gosto de ouvir {música} no carro.|Ik luister graag naar muziek in de auto.
6042|A1|Minha {mãe} tem dois filhos.|Mijn moeder heeft twee kinderen.|*
6043|A1|Meu {irmão} e eu temos os mesmos pais.|Mijn broer en ik hebben dezelfde ouders.
6044|A1|O {bebê} está chorando.|De baby huilt.
6045|A1|Eu passeio com o {cachorro} todo dia.|Ik ga elke dag wandelen met de hond.
6046|A1|O {gato} dorme no sofá.|De kat slaapt op de bank.|*
6047|A1|O {céu} está azul hoje.|De lucht is vandaag blauw.
6048|A1|Não quero {comer} agora, estou sem fome.|Ik wil nu niet eten, ik heb geen honger.
6049|A1|Você quer {beber} um suco?|Wil je een sapje drinken?
6050|A1|Estou com sono, vou {dormir}.|Ik heb slaap, ik ga slapen.|*
6051|A1|Amanhã eu vou {trabalhar} no escritório.|Morgen ga ik op kantoor werken.
6052|A1|Quero {morar} no Brasil um dia.|Ik wil ooit in Brazilië wonen.
6053|A1|Eu gosto de {ler} livros.|Ik lees graag boeken.
6054|A1|Vou {comprar} um presente para minha mãe.|Ik ga een cadeau voor mijn moeder kopen.
6055|A1|Quero {falar} com o diretor.|Ik wil met de directeur spreken.
6056|A1|Você pode me {ajudar} com a mala?|Kun je me helpen met de koffer?
6057|A1|Posso {pagar} com cartão?|Kan ik met een kaart betalen?
6058|A1|Meu sobrinho é {pequeno}, tem só dois anos.|Mijn neefje is klein, hij is pas twee.
6059|A1|Esse hotel é muito {caro}, não tenho dinheiro para isso.|Dit hotel is erg duur, daar heb ik geen geld voor.|*
6060|A1|Meu filho está {doente}, com febre.|Mijn zoon is ziek, hij heeft koorts.
6061|A2|Todo mês eu pago o {aluguel} do apartamento.|Elke maand betaal ik de huur van het appartement.
6062|A2|Garçom, a {conta}, por favor.|Ober, de rekening, alstublieft.|*
6063|A2|Tinha muitos carros na rua, cheguei atrasado por causa do {trânsito}.|Er waren veel auto's op straat, ik was te laat door het verkeer.
6064|A2|Comprei o remédio na {farmácia}.|Ik heb het medicijn bij de apotheek gekocht.
6065|A2|Está chovendo, leva o {guarda-chuva}.|Het regent, neem de paraplu mee.
6066|A2|Perdi a {chave} de casa.|Ik ben de huissleutel kwijt.
6067|A2|Coloca o leite na {geladeira}.|Zet de melk in de koelkast.
6068|A2|Meu avô está no {hospital} depois da operação.|Mijn opa ligt na de operatie in het ziekenhuis.
6069|A2|Moro em um {bairro} muito tranquilo.|Ik woon in een heel rustige buurt.
6070|A2|Hoje é dia de levar o {lixo} para fora.|Vandaag moet het afval naar buiten.
6071|A2|Vou à {padaria} comprar um bolo.|Ik ga naar de bakker om een taart te kopen.
6072|A2|O {garçom} trouxe a comida errada.|De ober bracht het verkeerde eten.
6073|A2|Vamos ver o {cardápio} antes de pedir.|Laten we het menu bekijken voordat we bestellen.
6074|A2|De {sobremesa}, quero um sorvete.|Als toetje wil ik een ijsje.
6075|A2|Domingo vamos fazer um {churrasco} com os amigos.|Zondag gaan we barbecueën met vrienden.
6076|A2|Tenho uma {reunião} com meu chefe às nove.|Ik heb om negen uur een vergadering met mijn baas.
6077|A2|Meu {chefe} me deu um dia de folga.|Mijn baas gaf me een vrije dag.
6078|A2|O {salário} é bom, mas o trabalho é difícil.|Het salaris is goed, maar het werk is moeilijk.
6079|A2|Estudei muito para a {prova} de amanhã.|Ik heb hard geleerd voor de toets van morgen.
6080|A2|O trem já está na {estação}.|De trein staat al op het station.
6081|A2|Vou buscar minha irmã no {aeroporto}.|Ik ga mijn zus ophalen van het vliegveld.
6082|A2|Preciso fazer a {mala} para a viagem.|Ik moet mijn koffer pakken voor de reis.
6083|A2|Comprei a {passagem} de ônibus pela internet.|Ik heb het buskaartje via internet gekocht.
6084|A2|Não posso viajar para o exterior sem {passaporte}.|Ik kan niet naar het buitenland reizen zonder paspoort.
6085|A2|Meu {vizinho} mora no apartamento ao lado.|Mijn buurman woont in het appartement hiernaast.
6086|A2|Vamos ao {casamento} da minha prima no sábado.|We gaan zaterdag naar de bruiloft van mijn nicht.|*
6087|A2|Tenho muita {saudade} da minha família.|Ik mis mijn familie erg.
6088|A2|Não posso {esquecer} o aniversário dela.|Ik mag haar verjaardag niet vergeten.|*
6089|A2|Não entendi a gramática, você pode {explicar} de novo?|Ik snapte de grammatica niet, kun je het nog eens uitleggen?
6090|A2|Quero {alugar} um carro nas férias.|Ik wil in de vakantie een auto huren.
6091|A2|Preciso de um pano para {limpar} a mesa.|Ik heb een doek nodig om de tafel schoon te maken.
6092|A2|Eu gosto de {viajar} e conhecer outros países.|Ik houd ervan te reizen en andere landen te leren kennen.
6093|A2|Nunca fui ao Brasil, mas quero {conhecer} o país.|Ik ben nog nooit in Brazilië geweest, maar ik wil het land leren kennen.
6094|A2|Meu irmão é {casado} e tem dois filhos.|Mijn broer is getrouwd en heeft twee kinderen.
6095|A2|Ele mora {sozinho} em um apartamento pequeno.|Hij woont alleen in een klein appartement.
6096|A2|Estou {nervoso} por causa da entrevista.|Ik ben zenuwachtig voor het gesprek.
6097|A2|Comer frutas é {saudável}.|Fruit eten is gezond.
6098|A2|Que filme {chato}! Quase dormi.|Wat een saaie film! Ik viel bijna in slaap.|*
6099|A2|Hoje eu vou {fazer compras} no shopping.|Vandaag ga ik winkelen in het winkelcentrum.
6100|A2|Acho que tudo vai {dar certo} no final.|Ik denk dat alles uiteindelijk goed komt.`;
export type PtWord = {nr: number; level: string; text: string; word: string; nl: string; meant: boolean};
export const PT_WORDS: PtWord[] = WORD_ROWS.split('\n').map(r => { const [nr, level, text, nl, meant] = r.split('|'); return {nr: Number(nr), level, text, nl, meant: meant === '*', word: targetOf(text)}; });
/** v253: words with the same meaning that fit the same sentence. With another first letter than the one on the screen: "Goede zin, maar …". */
const SAME_PT: Record<string, string[]> = {bicicleta: ['bike'], cachorro: ['cão'], trânsito: ['tráfego', 'engarrafamento'], sozinho: ['só'], mãe: ['mamãe'], pão: ['pães'], música: ['músicas'], nervoso: ['nervosa'], bebê: ['neném', 'nenê'], beber: ['tomar'], morar: ['viver'], falar: ['conversar'], celular: ['telefone'], cardápio: ['menu'], dinheiro: ['grana']};
type Own = {id: string; term: string; translation: string; status?: string | null};
const bare = (s: string) => s.toLowerCase().trim().replace(/^(o|a|os|as|um|uma) /, '').replace(/\s+/g, ' ');
export function ptWordExercise(b: PtWord, w: Own): Exercise {
  return {vocab_id: w.id, term: w.term, topic: null, form: 'word', variant: 'vast-' + b.nr, sentence: gapOf(b.text), instruction: 'Vul het ontbrekende woord in.', cue: w.translation.slice(0, 200), hints: [], options: [], answers: [b.word, ...(SAME_PT[b.word] || [])].map(a => [a]), forms: [], extra: {meaning: w.translation.slice(0, 200), alone: false, ...(b.meant ? {meant: true} : {})},
    notes: [{k: '{0} = {1}', a: [w.term, w.translation]}]};
}
/** Sentences for the learner's own words: words that are due first, then words without a sentence. A word has one sentence, so
 *  it comes back when the word is repeated; never two of the same word in stock, and a mastered word stays away. */
export function pickWordsPt(words: Own[], count: number, old: {vocab_id: string | null; topic: string | null; used_on?: string | null}[], due: string[] = [], ok: number[] = APPROVED_PT): Exercise[] {
  const mine = old.filter(x => x.vocab_id && !x.topic), stock = new Set(mine.filter(x => !x.used_on).map(x => x.vocab_id)), had = new Set(mine.map(x => x.vocab_id)), by = new Map(PT_WORDS.filter(b => ok.includes(b.nr)).map(b => [bare(b.word), b]));
  const can = words.filter(w => w.status !== 'mastered' && w.translation.trim() && by.has(bare(w.term)) && !stock.has(w.id) && (!had.has(w.id) || due.includes(w.id)));
  return can.map((w, i) => ({w, i})).sort((a, b) => Number(had.has(b.w.id)) - Number(had.has(a.w.id)) || a.i - b.i).slice(0, Math.max(0, count)).map(({w}) => ptWordExercise(by.get(bare(w.term))!, w));
}
