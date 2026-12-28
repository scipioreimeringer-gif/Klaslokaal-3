// v207: one fixed sentence for every word of the built-in Dutch list (lib/wordbank/nl.ts, A1 to B2), so that a word comes into the
// daily exercises by itself and costs nothing. Written by hand, no AI of the site. Pure, unit-tested.
//   nr | level | sentence with {word} | * = another word starts with the same letter: the meaning always stays
// Never change a number: it is stored as "vast-<nr>". The answer is always the word as it is in the list, without the article.
import type {WordRow} from './fixed.ts';

const ROWS = `2001|A1|Ik lees een {boek} over dieren.
2002|A1|Ik wil graag een boterham met {kaas}.
2003|A1|Deze jas kost 300 euro. Dat is te {duur}.
2004|A1|Ik ga douchen. Waar is de {badkamer}?
2005|A1|Het is dertig graden. Ik heb het {warm}.
2006|A1|Wat een {mooi} huis! Ik wil hier ook wonen.|*
2007|A1|Mijn ouders hebben twee kinderen: mijn {zus} en ik.
2008|A1|Mijn vader werkt op een {kantoor} in de stad.
2009|A1|Het is warm. Wil je een {ijsje} met chocolade?
2010|A1|Het is mooi weer. De {zon} schijnt.
2011|A1|Het is warm hier. Mag het {raam} open?
2012|A1|Het vriest. Ik heb het {koud}.
2013|A1|In de zomer zwemmen we in de {zee}.
2014|A1|Na het sporten wil ik eerst {douchen}.
2015|A1|Ik kan het niet kopen. Ik heb geen {geld} bij me.
2016|A1|In juli gaan we op {vakantie} naar Spanje.
2017|A1|Ik ben moe. Ik ga {slapen}.
2018|A1|Ik heb dorst. Mag ik een glas {water}?
2019|A1|We hebben geen melk meer. Ik ga naar de {supermarkt}.
2020|A1|In de les moet je veel Nederlands {praten}.
2021|A1|Zullen we pizza eten? Goed {idee}!
2022|A1|Het kind slaapt met een {knuffel} in bed.
2023|A1|Een {koe} geeft melk.
2024|A1|Mijn {familie} woont in Brazilië: mijn ouders, mijn ooms en mijn tantes.
2025|A1|Ik kan mijn telefoon niet vinden. Wil je me helpen {zoeken}?
2026|A1|Ik heb een zus en een {broer}.
2027|A1|Het {kind} is vijf jaar en gaat al naar school.
2028|A1|Het eten staat op {tafel}.
2029|A1|Mijn zus rijdt graag op haar {paard}.
2030|A1|Jan is twee meter. Hij is heel {lang}.
2031|A1|Ik hou van je met heel mijn {hart}.
2032|A1|Mag ik dit cadeau nu {openen}?
2033|A1|Onze {kat} vangt muizen.
2034|A1|De kinderen zingen een {liedje}.
2035|A1|Drink je je koffie met {melk} en suiker?
2036|A1|Ik ben ziek. Ik ga morgen naar de {dokter}.
2037|A1|Neem een paraplu mee, want er komt {regen}.
2038|A1|De {les} begint om negen uur en de leraar is er al.
2039|A1|Ik kan nu niet praten. Ik heb geen {tijd}.
2040|A1|Er zitten twintig kinderen in de {klas}.
2041|A1|Onze {buurman} woont in het huis naast ons.
2042|A1|Ik eet brood bij het {ontbijt}, om acht uur 's ochtends.
2043|A1|We gaan niet met de trein, maar met de {auto}.
2044|A1|Op vakantie slapen we in een {hotel}.
2045|A1|We wonen in een groot {huis} met een tuin.
2046|A1|De {lucht} is blauw. Er zijn geen wolken.
2047|A1|Ik ben {blij}, want ik heb een nieuwe baan.
2048|A1|Mijn vader en {moeder} wonen in Utrecht.
2049|A1|Het is slecht {weer}. Het regent de hele dag.
2050|A1|Een roos is een mooie rode {bloem}.
2051|A1|Ik wil Nederlands {leren}, want ik woon in Nederland.
2052|A1|Hoe laat is het? Er hangt een {klok} aan de muur.
2053|A1|Amsterdam is een {groot} dorp, zeggen veel mensen.
2054|A1|Ik eet elke dag fruit: een {appel} of een banaan.
2055|A1|Een {varken} is roze en woont op de boerderij.
2056|A1|Ik zoek een huis, want ik wil in Den Haag {wonen}.
2057|A1|De soep heeft geen smaak. Er moet {zout} in.
2058|A1|Zij heeft een mooie stem en kan goed {zingen}.
2059|A1|Ik ga met de {bus} naar mijn werk. De halte is om de hoek.
2060|A1|Zoek Amsterdam eens op de {kaart} van Nederland.
2061|A1|In de boom zit een {vogel} te zingen.
2062|A1|Ik heb honger. Zullen we iets {eten}?
2063|A1|Deze broek kost maar tien euro. Dat is {goedkoop}.
2064|A1|Op zaterdag doen we de {boodschappen} in de supermarkt.
2065|A1|Friet maak je van een grote {aardappel}.
2066|A1|Ik heb het hele huis gepoetst. Alles is nu {schoon}.
2067|A1|Ik heb dorst. Ik wil iets {drinken}.
2068|A1|Ik heb geen auto. Ik ga elke dag {fietsen} naar mijn werk.
2069|A1|Om twaalf uur eten we een broodje als {lunch}.
2070|A1|Ik heb vandaag geen tijd. Ik heb het erg {druk}.
2071|A1|Ik schrijf een e-mail op mijn {computer}.
2072|A1|Ik moet morgen van negen tot vijf {werken}.
2073|A1|De bakker verkoopt vers {brood}.
2074|A1|De kinderen spelen buiten met een {bal}.
2075|A1|Op zaterdag en zondag is het {weekend}.
2076|A1|Kan ik hier met mijn pas {betalen}?
2077|A1|Onze {leraar} geeft ons veel huiswerk.
2078|A1|In het water zwemt een {eend}. Hij eet brood.
2079|A1|De kat zoekt een {muis}.
2080|A1|Mijn telefoon is oud. Ik wil een {nieuw} toestel.
2081|A1|Deze tas is zwaar. Kun je me {helpen}?
2082|A1|Ik ga met mijn dochter naar het zwembad, want zij wil leren {zwemmen}.
2083|A1|Ik ben blij met mijn nieuwe {baan} bij een groot bedrijf.
2084|A1|Ik wil vanavond pasta {koken}.
2085|A1|'s Avonds kijken we naar een film op de {televisie}.
2086|A1|Ik ga naar de winkel, want ik wil een jas {kopen}.
2087|A1|Tom is een goede {vriend} van mij. Ik ken hem al tien jaar.
2088|A1|Kaarten is een leuk {spel} voor vier mensen.
2089|A1|Hij is verdrietig. Er loopt een {traan} over zijn gezicht.
2090|A1|We vliegen naar Spanje. Het {vliegtuig} vertrekt om tien uur.
2091|A1|De {soep} is nog heet. Eet hem met een lepel.
2092|A1|Mijn zus heeft een {baby} van twee maanden.
2093|A1|Wat een {lekker} eten! Mag ik nog een beetje?
2094|A1|Een aap eet graag een gele {banaan}.
2095|A1|Ik heb slecht geslapen. Ik ben erg {moe}.
2096|A1|In Nederland gaan veel mensen met de {fiets} naar school.
2097|A1|De koeien eten {gras}.
2098|A1|Ga zitten. Hier is een {stoel}.
2099|A1|Mijn opa is 95 jaar. Hij is heel {oud}.
2100|A1|Heb je een pen? Ik wil iets {schrijven}.
2101|A1|Ik heb morgen om tien uur een {afspraak} bij de dokter.
2102|A1|Ik ga niet fietsen. Ik ga {lopen}, want het is dichtbij.
2103|A1|Er is veel {wind}. Mijn hoed waait weg.
2104|A1|Na school maken de kinderen hun {huiswerk}.
2105|A1|Ik wil naar muziek {luisteren}.
2106|A1|Ik heb koorts. Ik ben {ziek} en blijf in bed.
2107|A1|Een schildpad loopt heel {langzaam}.
2108|A1|Hij speelt {gitaar} en zij zingt.
2109|A1|Het feest was heel {leuk}. We hebben veel gedanst.
2110|A1|Drink je je thee met {suiker}?
2111|A1|Ik kan mijn andere {schoen} niet vinden. Ik heb er maar één.
2112|A1|Een {konijn} heeft lange oren en eet wortels.
2113|A1|Het is nacht. De {maan} staat aan de hemel.
2114|A1|Ik wil iets opschrijven. Heb je een {pen} voor me?
2115|A1|Wil je koffie of {thee}?
2116|A1|Ik ben moe. Ik ga naar {bed}.
2117|A1|Ik wil mijn tanden poetsen, maar waar is mijn {tandenborstel}?
2118|A1|Ik woon in een drukke {straat} met veel winkels.
2119|A1|De {trein} naar Utrecht vertrekt van spoor vijf.
2120|A1|Ik wil een nieuwe jas kopen. Waar is een goede {winkel}?
2121|A1|Ze is altijd vrolijk en heeft een mooie {lach}.
2122|A1|Het is koud buiten. Doe je {jas} aan!
2123|A1|De kinderen willen buiten {spelen}.
2124|A1|In onze tuin staat een {boom} met appels.
2125|A1|De kinderen leren lezen op {school}.
2126|A1|We wandelen graag in het {bos}, tussen de bomen.
2127|A1|Ik ga mijn moeder {bellen}. Waar is mijn telefoon?
2128|A1|Ik kan je niet bellen. Mijn {telefoon} is kapot.
2129|A1|Ik moet mijn {hond} drie keer per dag uitlaten.
2130|A1|De bus is er nog niet. We moeten nog even {wachten}.
2131|A1|In de bioscoop draait een spannende {film}.
2132|A1|Mijn vader kookt in de {keuken}.
2133|A1|We gaan zwemmen in het {zwembad}.
2134|A1|Ik ben jarig. Er is {taart} met kaarsjes voor iedereen.
2135|A1|Veel {plezier} op het feest vanavond!
2136|A1|Het is winter. Er ligt {sneeuw} op de weg.
2137|A1|Ik eet bij het ontbijt een gekookt {ei}.
2138|A1|De trein rijdt heel {snel}: 300 kilometer per uur.
2139|A1|Ik begrijp het niet. Mag ik een {vraag} stellen?
2140|A1|Een hart is het symbool van de {liefde}.
2141|A1|Mijn {vader} en moeder komen zondag eten.
2142|A1|Er is muziek op het feest. Zullen we {dansen}?
2143|A1|De {vis} zwemt in het water.
2144|A1|Om zes uur is het {avondeten} klaar.
2145|A1|Mijn kamer is heel {klein}. Er past alleen een bed in.
2146|A1|Ik wil dit boek graag {lezen}.
2147|A1|Er is iemand bij de {deur}. Doe jij open?
2148|A1|Ik eet een {boterham} met kaas.
2149|A1|Bah, dit bord is {vies}. Kun je het afwassen?
2150|A1|Elke ochtend drink ik een kop {koffie} met melk.
2151|A2|Ik wil graag nieuwe mensen {ontmoeten}, want ik ken hier nog niemand.
2152|A2|Zeg maar wat je ervan vindt. Je mag {eerlijk} zijn.
2153|A2|Vandaag is er een grote {kans} op regen.|*
2154|A2|Kom je zaterdag op mijn {verjaardagsfeest}? Ik word dertig.
2155|A2|Ajax speelt vanavond een belangrijke {wedstrijd} tegen PSV.
2156|A2|Ik heb morgen een {sollicitatiegesprek}. Ik hoop dat ik de baan krijg.
2157|A2|De {toerist} vraagt de weg naar het museum en maakt overal foto's.
2158|A2|Ik kijk nooit naar zulke films. Ik vind ze veel te {eng}.
2159|A2|Een {stroopwafel} is een ronde Nederlandse koek met stroop.
2160|A2|Na het eten krijgen we ijs als {toetje}.
2161|A2|Ik haal elke zaterdag vers brood bij de {bakker}.
2162|A2|We moeten twee uur voor de vlucht op het {vliegveld} zijn.
2163|A2|Ik train drie keer per week in de {sportschool}.
2164|A2|Aan het eind van de maand krijg ik mijn {salaris}.
2165|A2|De buren maken te veel lawaai. Ik ga bij hen {klagen}.
2166|A2|Heb je je {koffer} al gepakt? Morgen vertrekken we.
2167|A2|Groente en fruit eten is {gezond}.
2168|A2|We willen geen auto kopen, maar er een {huren} voor het weekend.
2169|A2|Ik moet veel leren, want morgen heb ik een {examen}.
2170|A2|Ik neem een kroket en een grote {patat} met mayonaise.
2171|A2|Heb je al een {kaartje} voor de trein gekocht?
2172|A2|In de winter is {schaatsen} op het ijs erg populair in Nederland.
2173|A2|Van {schrik} liet ze het glas vallen.
2174|A2|Texel is een {eiland} in het noorden van Nederland.
2175|A2|Hij ligt de hele dag op de bank. Hij is echt {lui}.
2176|A2|Ik weet niet of ik het kan, maar ik wil het {proberen}.
2177|A2|Goedenavond, wij hebben een {reservering} voor vier personen om zeven uur.
2178|A2|Om tien uur heb ik een {vergadering} met mijn collega's.
2179|A2|We gaan wandelen met de hond in het {park}.
2180|A2|Doe je vieze kleren maar in de {wasmachine}.
2181|A2|Ik heb een mooie {herinnering} aan die vakantie.
2182|A2|Zet jij de {vuilniszak} even buiten? Hij is vol.
2183|A2|Er staat een {fout} in deze zin. Het woord is niet goed geschreven.
2184|A2|We gaan volgende maand {verhuizen} naar een groter huis.
2185|A2|Ik heb al een week buikpijn. Ik maak een afspraak bij de {huisarts}.
2186|A2|De {leeuw} is de koning van de dieren.
2187|A2|Een {kip} legt eieren.
2188|A2|Morgen heb ik mijn rijexamen. Ik ben erg {zenuwachtig}.
2189|A2|In de {spits} zijn de treinen altijd vol.
2190|A2|In de {lente} komen er nieuwe blaadjes aan de bomen.
2191|A2|Toen haar kat doodging, had ze veel {verdriet}.
2192|A2|Voor mijn studie loop ik drie maanden {stage} bij een bedrijf.
2193|A2|Je kunt de soep in twee minuten warm maken in de {magnetron}.
2194|A2|Nederland is plat, maar in Zwitserland is de hoogste {berg} meer dan 4000 meter.
2195|A2|Ik heb geen geld bij me. Kan ik met mijn {pinpas} betalen?
2196|A2|Pas op, dat {mes} is scherp!
2197|A2|De zoon van mijn zus is mijn {neef}.
2198|A2|In de hoek van de kamer zit een grote {spin} in haar web.
2199|A2|Anna is mijn beste {vriendin}. We kennen elkaar van school.
2200|A2|Ik zoek werk. Ik ga {solliciteren} bij een hotel.
2201|A2|Voor een nieuw paspoort moet je naar het {gemeentehuis}.
2202|A2|Bij de {grens} tussen de twee landen moesten we ons paspoort laten zien.
2203|A2|Zullen we voor zaterdag {afspreken}? Dan gaan we samen lunchen.
2204|A2|De verkoper helpt een {klant} in de winkel.
2205|A2|De kinderen spelen in de {tuin} achter het huis.
2206|A2|De acteur staat al twintig jaar op het {toneel}.
2207|A2|Het was een {spannend} boek. Ik wilde steeds weten hoe het verderging.
2208|A2|Schrijf het op, anders ga ik het {vergeten}.
2209|A2|Op vrijdag drinken we na het werk een {borrel} met de collega's.
2210|A2|Mijn oma en {opa} zijn al vijftig jaar getrouwd.
2211|A2|Zet de melk in de {koelkast}, anders wordt ze zuur.
2212|A2|Mijn opa en {oma} passen op de kinderen.
2213|A2|Het regent. Neem je {paraplu} mee.
2214|A2|Fotograferen is mijn {hobby}. Ik doe het elk weekend.
2215|A2|Een fiets is erg {handig} in de stad.
2216|A2|De zus van mijn moeder is mijn {tante}.
2217|A2|De broer van mijn vader is mijn {oom}.
2218|A2|Door de zware {storm} zijn er bomen omgevallen.
2219|A2|Ik kan zijn naam niet {onthouden}. Hoe heet hij ook alweer?
2220|A2|Ik ga elke week naar de sportschool. Ik heb een {abonnement} voor een jaar.
2221|A2|Een klavertje met vier blaadjes brengt {geluk}.
2222|A2|Het hotel was prima. We zijn erg {tevreden}.
2223|A2|Ze werkt bij een groot {bedrijf} met vijfhonderd werknemers.
2224|A2|In de {herfst} vallen de bladeren van de bomen.
2225|A2|Het was een {gezellig} feest met al onze vrienden.
2226|A2|Mijn vader is {boos}, omdat ik te laat thuiskwam.
2227|A2|Toen hij uit de gevangenis kwam, kon hij eindelijk van zijn {vrijheid} genieten.
2228|A2|Als ik later oud ben, wil ik de hele wereld rond {reizen}.
2229|A2|Ober, mogen we het {menu} zien? We willen iets bestellen.
2230|A2|Ik zet de {wekker} op zes uur, want ik moet vroeg opstaan.
2231|A2|We zwemmen in de zomer in een {meer} in het bos.
2232|A2|We nemen een {fles} wijn mee naar het feest.
2233|A2|Appels en bananen zijn {fruit}.
2234|A2|De film was zo {saai} dat ik in slaap viel.
2235|A2|Ik wil een dag vrij. Ik moet het aan mijn {baas} vragen.
2236|A2|Er valt een {blad} van de boom.
2237|A2|Een {schildpad} draagt zijn huis op zijn rug.
2238|A2|Elke maand betaal ik 900 euro {huur} voor mijn appartement.
2239|A2|'s Avonds zitten we op het strand en kijken we naar de {zonsondergang}.
2240|A2|Een {olifant} is groot en grijs en heeft een lange neus.
2241|A2|Van een {schaap} krijg je wol.
2242|A2|Ze luistert de hele dag naar {muziek}.
2243|A2|Ober, mag ik de {rekening}? Dan kan ik betalen.
2244|A2|Met mooi weer liggen we op het {strand} aan zee.
2245|A2|Ik wil een nieuwe fiets kopen, dus ik moet eerst geld {sparen}.
2246|A2|De Rijn is een lange {rivier}.
2247|A2|Nederlandse kinderen eten graag een boterham met {pindakaas}.
2248|A2|Mijn vrienden gaan trouwen. De {bruiloft} is in juni.
2249|A2|Wat een lekkere taart! Mag ik het {recept} van je?
2250|A2|Ik lunch elke dag met een {collega} van mijn werk.
2251|A2|Een {slang} heeft geen poten.
2252|A2|De vloer is vies. Waar staat de {stofzuiger}?
2253|A2|Het is {beleefd} om "u" te zeggen tegen oude mensen.
2254|A2|Zolang er leven is, is er {hoop}.
2255|A2|Ik had vannacht een rare {droom}: ik kon vliegen.
2256|A2|Mijn vader leest elke ochtend het nieuws in de {krant}.
2257|A2|Ik begrijp deze regels niet. Ze zijn heel {ingewikkeld}.
2258|A2|Ze studeert rechten aan de {universiteit} van Leiden.
2259|A2|Ik kan de deur niet openen. Ik ben mijn {sleutel} kwijt.
2260|A2|We maken samen een {puzzel} van duizend stukjes.
2261|A2|We willen graag eten {bestellen}. Ik neem de vis.
2262|A2|Sorry dat ik te laat ben. Er stond een lange {file} op de snelweg.
2263|A2|Hij heeft {angst} voor spinnen.
2264|A2|Wat zit er in dat pakje? Ik ben zo {nieuwsgierig}!
2265|A2|Eet je bord leeg. Verse {groente} is gezond, vooral spinazie.
2266|A2|Bak de eieren in een {pan} met een beetje boter.
2267|A2|Ze huilt, want ze is {verdrietig}.
2268|A2|We hebben aardige {buren}. Ze wonen boven ons.
2269|A2|In dit {museum} hangen schilderijen van Rembrandt.
2270|A2|Ik begrijp het niet. Kun je het nog een keer {uitleggen}?
2271|A2|Als je slaagt voor het examen, krijg je een {diploma}.
2272|A2|Rood van {woede} sloeg hij met de deur.
2273|A2|Ons team is heel goed. We gaan de wedstrijd {winnen}.
2274|A2|Mag ik je fiets {lenen}? Je krijgt hem vanavond terug.
2275|A2|Op brood eten Nederlandse kinderen graag chocolade: {hagelslag}.
2276|A2|We slapen in een tent op een {camping}.
2277|A2|De {ober} brengt de menukaart naar onze tafel.
2278|A2|Zaterdag ga ik het hele huis {schoonmaken}.
2279|A2|Met dit werk kun je veel geld {verdienen}.
2280|A2|Niemand vindt het leuk om een wedstrijd te {verliezen}.
2281|A2|Je kamer is een puinhoop. Je moet hem {opruimen}.
2282|A2|We wonen in een rustige {buurt} met veel kinderen.
2283|A2|De trein stopt op het {station} in Leiden.
2284|A2|Hij heeft zijn been gebroken en ligt in het {ziekenhuis}.
2285|A2|Je kunt dit medicijn halen bij de {apotheek}.
2286|A2|In de {bibliotheek} kun je gratis boeken lezen.
2287|A2|Als je met de bus gaat, moet je inchecken met je {ov-chipkaart}.
2288|A2|Kijk op het {rooster} hoe laat de les begint.
2289|A2|Deze trui is te klein. Kan ik hem {ruilen} voor een grotere?
2290|A2|Onze {verhuizing} is op zaterdag. Kun je helpen met de dozen?
2291|A2|Er is geen {wolk} aan de lucht.
2292|A2|Ik maak foto's met mijn nieuwe {camera}.
2293|A2|Al mijn geld en mijn pasjes zitten in mijn {portemonnee}.
2294|A2|De {aap} klimt in de boom en eet een banaan.
2295|A2|Voor een reis naar Amerika heb je een {paspoort} nodig.
2296|A2|We gaan vanavond naar een {concert} van onze favoriete band.
2297|B1|De buurvrouw doet altijd boodschappen voor me. Ze is erg {behulpzaam}.
2298|B1|Neem een {reisverzekering}, dan krijg je geld terug als je koffer kwijtraakt.
2299|B1|Na de {scheiding} gingen haar ouders apart wonen.
2300|B1|Een {wolf} lijkt op een grote hond en leeft in een groep.
2301|B1|Ze hebben al drie jaar een {relatie}, maar ze wonen nog niet samen.
2302|B1|Volgens mij is het een goed plan, maar niet iedereen heeft die {mening}.
2303|B1|Laat je niet door reclame {beïnvloeden}. Kies zelf wat je wilt.
2304|B1|In onze {samenleving} wonen mensen uit veel verschillende landen.
2305|B1|De wet zegt dat iedereen dezelfde rechten heeft. Dat noemen we {gelijkheid}.
2306|B1|Elk voorjaar moet je aangifte doen bij de overheid, want iedereen betaalt {belasting}.
2307|B1|Ik ben lid van een {vereniging} voor wandelaars.
2308|B1|Hij had gelogen en werd rood van {schaamte}.
2309|B1|Op zaterdag kopen we groente en kaas op de {markt}.
2310|B1|Bij de {verkiezingen} stemmen we voor een nieuwe regering.
2311|B1|Minder vliegen is beter voor het {milieu}.
2312|B1|Voor dat land heb je een paspoort en een {visum} nodig.
2313|B1|Ze volgt een {opleiding} tot verpleegkundige.
2314|B1|Ik kan niet kiezen. Wil jij voor mij {beslissen}?
2315|B1|Er was geen plaats meer op de cursus, dus ik sta op de {wachtlijst}.
2316|B1|Hij heeft vaak tegen me gelogen. Ik heb geen {vertrouwen} meer in hem.
2317|B1|Ik wil je {waarschuwen}: de weg is hier erg glad.
2318|B1|Elke ochtend drink ik eerst koffie. Dat is een vaste {gewoonte}.
2319|B1|Zonnepanelen zijn een {duurzaam} alternatief voor gas.
2320|B1|Als manager heb je veel {verantwoordelijkheid}.
2321|B1|De ober was heel vriendelijk, dus we gaven hem een {fooi}.
2322|B1|Vanaf de berg zie je een prachtig {landschap} met bossen en meren.
2323|B1|Voor deze taart heb je maar vier {ingrediënten} nodig: meel, eieren, boter en suiker.
2324|B1|We hebben een probleem, maar nog geen {oplossing}.
2325|B1|De lerares legt alles drie keer rustig uit. Ze is heel {geduldig}.
2326|B1|Hij wil afvallen, dus hij volgt een streng {dieet}.
2327|B1|De voetballers hebben twee keer per week {training}.
2328|B1|Ik had op een beter cijfer gehoopt. Ik ben {teleurgesteld}.
2329|B1|Wie is er {verantwoordelijk} voor de veiligheid op het werk?
2330|B1|Ze krijgt er geen geld voor, want het is {vrijwilligerswerk}.
2331|B1|Na dagen van zware regen kwam er een {overstroming}. Het water stond in de huizen.
2332|B1|In Nederland is een {zorgverzekering} verplicht. Die betaalt de kosten van het ziekenhuis.
2333|B1|In het museum is een {tentoonstelling} over Van Gogh.
2334|B1|Het is moeilijk, maar je mag niet {opgeven}!
2335|B1|Op reis kun je steeds nieuwe plekken {ontdekken}.
2336|B1|Stuur je cv en een {sollicitatiebrief} naar dit adres.
2337|B1|In de {woestijn} is het overdag heet en regent het bijna nooit.
2338|B1|De trein heeft een {vertraging} van twintig minuten.
2339|B1|Het verslag moet morgen af zijn. Dat is de {deadline}.
2340|B1|Door de drukte op het werk heeft ze veel {stress}.
2341|B1|Het bedrijf wil een nieuwe app {ontwikkelen}.
2342|B1|Als je ontslag neemt, heb je een {opzegtermijn} van een maand.
2343|B1|Een {bij} maakt honing.
2344|B1|Glas, papier en plastic gooi je apart weg. Dat heet {afvalscheiding}.
2345|B1|Ik weet dat jij het hebt gedaan. Je kunt het beter {toegeven}.
2346|B1|Voor deze baan moet je twee jaar {ervaring} hebben.
2347|B1|Spanje heeft een warmer {klimaat} dan Nederland.
2348|B1|Hij heeft geen zin meer om te leren. Zijn {motivatie} is weg.
2349|B1|In dit bos zie je soms een {hert} met een groot gewei.
2350|B1|In het begin miste ik mijn familie erg. Ik had veel {heimwee}.
2351|B1|De jonge {generatie} is opgegroeid met internet.
2352|B1|Door de vertraging miste ik mijn {overstap} in Utrecht.
2353|B1|We vinden de prijs te hoog, dus we gaan {onderhandelen}.
2354|B1|Ze wil binnen vijf jaar directeur worden. Ze is erg {ambitieus}.
2355|B1|Ik heb u niet goed verstaan. Kunt u dat {herhalen}?
2356|B1|Niemand weet wat er in de {toekomst} gaat gebeuren.
2357|B1|Hoor je dat? Er komt {onweer} aan. Ik zag net een bliksem.
2358|B1|Veel mensen zoeken een baan. De {werkloosheid} is hoog.
2359|B1|Je kunt altijd op hem rekenen. Hij is heel {betrouwbaar}.
2360|B1|In dit land is de lunch de belangrijkste {maaltijd} van de dag.
2361|B1|Hij traint voor de {marathon}. Dat is ruim 42 kilometer rennen.
2362|B1|Mijn {werkgever} betaalt mijn reiskosten.
2363|B1|Je moet je nieuwe adres doorgeven aan de {gemeente}.
2364|B1|De {vulkaan} op het eiland spuwt vuur en as.
2365|B1|Zestien teams doen mee aan het {toernooi}.
2366|B1|Gelukkig was er niets ernstigs. We waren erg {opgelucht}.
2367|B1|Parijs is de {bestemming} van onze reis.
2368|B1|De boer heeft een {kudde} van honderd schapen.
2369|B1|Er is een {vacature} voor een kok. Heb je zin om te solliciteren?
2370|B1|Bewaar de {kassabon}, dan kun je de schoenen nog ruilen.
2371|B1|Ik kan dit niet alleen beslissen. Ik moet eerst met mijn collega's {overleggen}.
2372|B1|Ik mag geen noten eten, want ik heb een {allergie}.
2373|B1|Volgens de {huisregels} mag je hier na tien uur geen muziek draaien.
2374|B1|Een {gezin} met twee kinderen betaalt hier minder.
2375|B1|Haar bezoek was heel {onverwacht}. We wisten van niets.
2376|B1|Met een goede controle kun je veel fouten {voorkomen}.
2377|B1|Mijn ouders hebben me tijdens mijn studie altijd willen {ondersteunen}.
2378|B1|Ik kan op alle dagen werken. Ik ben heel {flexibel}.
2379|B1|Een hond of een kat is een {huisdier}.
2380|B1|De moeder van mijn man is mijn {schoonmoeder}.
2381|B1|Ik eet geen vlees en geen vis. Ik ben {vegetariër}.
2382|B1|Het huis is mooi. Een {nadeel} is dat er geen tuin is.
2383|B1|Na de lange vlucht uit Japan had ik een week last van een {jetlag}.
2384|B1|In de {dierentuin} zagen we olifanten en apen.
2385|B1|Hij woont op zichzelf en regelt alles alleen. Hij is erg {zelfstandig}.
2386|B1|In je {cv} zet je je opleiding en je werkervaring.
2387|B1|Een {vlinder} heeft mooie gekleurde vleugels.
2388|B1|Ze heeft {promotie} gemaakt. Ze is nu hoofd van de afdeling.
2389|B1|Mijn bestelling is niet aangekomen. Ik ga de {klantenservice} bellen.
2390|B1|Voordat je iets koopt, kun je beter de prijzen {vergelijken}.
2391|B1|De medische wetenschap heeft veel {vooruitgang} geboekt.
2392|B1|Bij de {inburgering} leer je de taal en hoe Nederland werkt.
2393|B1|Ze hebben hun kinderen een strenge {opvoeding} gegeven.
2394|B1|Lees het {contract} goed voordat je je handtekening zet.
2395|B1|Roken is slecht voor je {gezondheid}.
2396|B1|Er zijn veel te weinig huizen. Door de {woningnood} wonen veel jongeren nog bij hun ouders.
2397|B1|De Eiffeltoren is de bekendste {bezienswaardigheid} van Parijs.
2398|B1|Iedereen moet een helm dragen. Het is {verplicht}.
2399|B2|Naast haar baan zorgt ze voor haar zieke moeder. Die {mantelzorg} kost haar veel tijd.
2400|B2|Het artikel is te zwart-wit. Ik mis enige {nuance} in het verhaal.
2401|B2|Ouderen zijn extra {kwetsbaar} voor deze ziekte.
2402|B2|Het rapport geeft een {uitgebreid} overzicht van alle maatregelen, met honderden voorbeelden.
2403|B2|Een mier is een {insect} met zes poten.
2404|B2|Je mag die bewering doen, maar je moet haar wel met cijfers {onderbouwen}.
2405|B2|Door het tekort aan personeel is de {werkdruk} in de zorg enorm.
2406|B2|Voordat je beslist, moet je de voordelen en de nadelen tegen elkaar {afwegen}.
2407|B2|Uit {vliegschaamte} gaan steeds meer mensen met de trein op vakantie.
2408|B2|In dit {natuurgebied} mag niet gebouwd worden, omdat er zeldzame vogels broeden.
2409|B2|Ze schrijft, zingt en acteert. Ze is een heel {veelzijdig} kunstenaar.
2410|B2|Het is makkelijk om het beleid te {bekritiseren}, maar een beter plan heeft niemand.
2411|B2|Neem de snelweg niet, als je de drukte wilt {vermijden}.
2412|B2|Door een {bezuiniging} van tien miljoen verdwijnen er honderden banen.
2413|B2|Amsterdam heeft last van {massatoerisme}: de binnenstad is altijd overvol met bezoekers.
2414|B2|Na de gewonnen finale heerste er {euforie} in het hele land.
2415|B2|Hij ziet altijd beide kanten van een kwestie. Hij heeft een heel {genuanceerd} oordeel.
2416|B2|Als {zzp'er} heb je geen baas, maar ook geen vast inkomen.
2417|B2|De {onderhandeling} over de nieuwe cao duurde tot diep in de nacht.
2418|B2|Beide partijen gaven iets toe en sloten een {compromis}.
2419|B2|Door de jacht dreigt deze {diersoort} uit te sterven.
2420|B2|We kunnen niet alles tegelijk doen. Veiligheid heeft de hoogste {prioriteit}.
2421|B2|Doe het vandaag nog, want van {uitstellen} komt vaak afstel.
2422|B2|Hij kan haar niet vergeven en koestert nog steeds {wrok}.
2423|B2|Iemand afwijzen vanwege zijn afkomst is {discriminatie}.
2424|B2|Op zijn 67e ging hij met {pensioen}.
2425|B2|Ze vond haar baan via haar {netwerk} van oud-collega's.
2426|B2|Dat alle Nederlanders gierig zijn, is een {vooroordeel}.
2427|B2|Haar ervaring gaf de doorslag. Die was {doorslaggevend} bij de keuze.
2428|B2|Iemand met veel {empathie} kan zich goed in een ander verplaatsen.
2429|B2|Door het gebruik van gif neemt de {biodiversiteit} op het platteland af.
2430|B2|Als je de regels overtreedt, moet je de {consequentie} aanvaarden.
2431|B2|De ooievaar is een {trekvogel}: hij brengt de winter door in Afrika.
2432|B2|Door de hoge gasprijs is onze {energierekening} verdubbeld.
2433|B2|Deze organisatie zet zich in voor {natuurbescherming} en koopt bossen op.
2434|B2|Een derde van al het eten wordt weggegooid. Die {voedselverspilling} moet stoppen.
2435|B2|Tijdens het jaarlijkse {functioneringsgesprek} bespreek je met je leidinggevende hoe het gaat.
2436|B2|Door de {vergrijzing} zijn er steeds meer ouderen en steeds minder werkenden.
2437|B2|Blijven of vertrekken? Ze staat voor een lastig {dilemma}.
2438|B2|Na de geboorte van zijn dochter nam hij drie maanden {ouderschapsverlof}.
2439|B2|Het bedrijf is failliet, dus ontslagen zijn {onvermijdelijk}.
2440|B2|Je hoeft me niet te bedanken. Dat ik je help, is toch {vanzelfsprekend}?
2441|B2|Door de aanhoudende {droogte} zijn de oogsten mislukt.
2442|B2|Onderweg luister ik naar een {podcast} over geschiedenis.
2443|B2|Pompoen is een typische {seizoensgroente}: je eet haar vooral in de herfst.
2444|B2|Voor één vergunning moest ik tien formulieren invullen. Wat een {bureaucratie}!
2445|B2|De minister reageerde {terughoudend} en wilde nog geen conclusies trekken.
2446|B2|Omdat ze allebei werken, gaan de kinderen drie dagen naar de {kinderopvang}.
2447|B2|De trage muziek roept een gevoel van {melancholie} op.
2448|B2|Niemand twijfelt aan haar {integriteit}: ze laat zich niet omkopen.
2449|B2|In de {ecologie} bestudeert men de relatie tussen organismen en hun omgeving.
2450|B2|Vrijdag ben ik niet op kantoor. Dat is mijn vaste {thuiswerkdag}.
2451|B2|Door de {klimaatverandering} stijgt de zeespiegel.
2452|B2|Ondanks al haar prijzen is ze heel {bescheiden} gebleven.
2453|B2|Uit {solidariteit} met hun ontslagen collega's legden ze het werk neer.
2454|B2|Bij de {reorganisatie} worden drie afdelingen samengevoegd.
2455|B2|Hij twijfelt nog, maar met goede argumenten kun je hem {overtuigen}.
2456|B2|We hebben de {reisroute} aangepast, zodat we ook langs Wenen komen.
2457|B2|De verhuurder wil ons {tegemoetkomen}: we betalen twee maanden geen huur.
2458|B2|Na al die tegenslag begon ze gewoon opnieuw. Wat een {veerkracht}!
2459|B2|Door humor kun je je problemen een beetje {relativeren}.
2460|B2|Rembrandt is het hoogtepunt van de Nederlandse {schilderkunst}.
2461|B2|Na maanden van te hard werken zit ze thuis met een {burn-out}.
2462|B2|Een {roofdier} jaagt op andere dieren.
2463|B2|Ik wil nogmaals {benadrukken} dat deelname vrijwillig is.`;
export const NL_WORDS: WordRow[] = ROWS.split('\n').map(r => { const [nr, level, text, meant] = r.split('|'), word = /\{([^}]+)\}/.exec(text)![1]; return {nr: Number(nr), level, text, nl: '', mean: '', meant: meant === '*', word}; });
