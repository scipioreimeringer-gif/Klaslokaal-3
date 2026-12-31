# Lingavio (voorheen TeachyRooms) — overdrachtsnotities

Stand: 24 december 2026. Bedoeld om zonder voorkennis verder te kunnen.
**Er staan bewust geen geheimen in dit bestand** (geen sleutels, wachtwoorden, tokens of client secrets); alleen
de *namen* van variabelen. Geheimen staan in Vercel (omgevingsvariabelen) en lokaal in `.env.test.local` (niet in git).

> Let op de spelling: het domein is **lingavio.com** (met een **g**), niet "linkavio".

---

## 1. Wat de app is en wat hij doet

Lingavio is een online platform voor **taallessen 1-op-1** (nu vooral Nederlands als tweede taal en Braziliaans
Portugees, opgezet om universeel te zijn voor talen). Eén docent-eigenaar plus leerlingen; andere docenten kunnen zich
aanmelden en worden door de beheerder goedgekeurd.

**Voor de docent**
- **Startscherm ("Vandaag-cockpit")**: volgende les groot bovenaan, kerncijfers (alleen als er iets te tonen is),
  kaart **"Verdiend"** (vandaag / deze week / deze maand + laatste 7 dagen), leerlingen met snelle "Les starten",
  openstaande taken, ingeklapte statistieken (incl. betrouwbaarheid van de AI-foutanalyse).
- **Leerlingen**: kaarten die openklappen met volgende les en knoppen *Klaslokaal*, *Canvas*, *Profiel openen*;
  per leerling een profiel met lessen, notities, woorden, huiswerk, opnames, leerlijn en AI-lesverslagen.
- **Agenda**: lessen plannen (ook wekelijks), verplaatsen, annuleren; tijdzones per persoon; bedrag per dag en per
  les; synchronisatie met **Google Calendar**.
- **Betalingen**: tarief per leerling, prijs per les (copy bij het plannen), betaald/openstaand, lespakketten.
- **Lesmateriaal**: bibliotheek, leerlijnen (curricula NL `nt2-*` en PT `ptbr-*`), tools.
- **Beheer** (alleen admin): docentaanvragen goedkeuren + **foutmeldingen** uit de app en het klaslokaal.

**Het klaslokaal** (live les)
- Video en geluid peer-to-peer (PeerJS/WebRTC, met TURN-server als terugval), opnemen (audio, met toestemming),
  scherm delen, gedeeld **Canvas** (tekst, pagina's per les) en **Bord** (tekenen), notities, spelletjes
  (30 Seconds, Taboe, Flashcards), AI-hulp (woordenlijst, verslag, vertalen).
- **Reacties** van de docent (confetti, vuurwerk, hartjes, …) over het hele scherm met **eigen getekende emoji**.
- **Camera-instellingen**: weergave, spiegelen, **microfoon/camera kiezen** (ook tijdens de les) en **achtergrond**
  (uit / licht vervagen / sterk vervagen / eigen foto; draait lokaal met MediaPipe, kost geen extra bandbreedte).
- Canvas-AI zet de woordenlijst onderaan **dezelfde lespagina**; knop **"Origineel"** toont/herstelt de versie van
  vóór de AI-knop.

**Voor de leerling**
- Dashboard, **dagelijkse leerroute** (rondes met oefeningen), **dagelijkse uitdaging** (persoonlijke vragen op basis
  van de grammatica en woorden uit de laatste lessen; tweede kans met hint na een fout antwoord), woordenbank met
  herhaling op afstand, spelletjes, voortgang (statistieken, leerlijn, werkpunten met trend "verbeterd / minder /
  nog vaak"), huiswerk maken.

**AI (OpenAI)** — alleen op een klik, gebatcht, gevalideerd, met daglimieten:
lesanalyse uit opnames (transcriptie → fouten/onderwerpen/woorden; de docent keurt fouten goed/af), huiswerk,
dagelijkse vragen, feedback op zinnen, woordherkenning, lesvoorbereiding, vertalen. Namen van leerling en docent
worden vóór elke AI-aanroep vervangen door plaatshouders (`[NAAM1]`) en daarna teruggezet.

---

## 2. Techniek

| Onderdeel | Wat |
|---|---|
| Framework | **Next.js 15** (App Router, `app/`), **React 19**, TypeScript, gewone CSS (`app/style.css`), `lucide-react` iconen |
| Lettertypes | **Lexend** (tekst) + **Bricolage Grotesque** (titels/bedragen), zelf gehost via `next/font` |
| Hosting | **Vercel**, project `teachyrooms4u` in team **en-el-mapa**. `main` → Production, `develop` → Preview |
| Database/auth/opslag | **Supabase** (Postgres met Row Level Security, Auth, Storage-buckets `recordings`, `homework`, `canvas-images`) |
| AI | OpenAI via `lib/server/openai.ts` (`chatJson`, strikt JSON-schema) en `lib/server/ai.ts` (`askFast`/`askStrong`, `transcribe`, daglimieten) |
| Video | PeerJS + WebRTC in het klaslokaal; TURN via `/api/turn` (alleen ingelogd) |
| Achtergrond | MediaPipe Tasks Vision (selfie-segmentatie), pas geladen als iemand vervaging aanzet |
| Tests | `node --test` unit tests (`tests/unit`, ±75 bestanden), PGlite-databasetests met RLS (`tests/db`), Playwright end-to-end (`tests/e2e`) |
| CI | GitHub Actions `.github/workflows/tests.yml`: typecheck + unit + db-tests bij elke push naar `develop`/`main` |
| Repo | GitHub `scipioreimeringer-gif/Klaslokaal-3`; lokaal `C:\Users\scipi\Documents\TeachyRooms` |

**Mappen en belangrijkste bestanden**
- `app/` — pagina's: `/` (dashboard), `/leerlingen`, `/agenda` (+ `/agenda/google`), `/klaslokaal/live`,
  `/oefenen` (+ `/dagelijks`), `/voortgang`, `/betalingen`, `/beheer`, `/account`, `/mijn-profiel`, `/taken`,
  `/bibliotheek`, `/leerlijnen`, `/tools`, `/uitnodiging`, `/lesruimte`, `/portugees`.
- `app/api/` — serverroutes: `ai/*` (analyse, huiswerk, voorbereiden, vertalen, ordenen), `daily/prepare`,
  `practice/check`, `vocab/detect`, `memory`, `games/round`, `calendar/[action]` (+ webhook), `turn`,
  `cron/retention`, `homework-ai`, `homework-file`.
- `components/` — o.a. `Nav.tsx`, `Auth.tsx`, `Agenda.tsx`, `Payments.tsx`, `Earnings.tsx`, `DailyPractice.tsx`,
  `DailyRoute.tsx`, `Progress.tsx`, `TeacherOverview.tsx`, `AiQuality.tsx`, `ErrorReporter.tsx`, `StudentData.tsx`.
- `lib/` — logica: `billing.ts`, `daily.ts`, `dailyAi.ts`, `feedback.ts`, `pseudonym.ts`, `errorTrend.ts`,
  `analysis/*` (lesanalyse), `server/*` (AI, Google Calendar, analyse-runner), `i18n/messages.ts` (alle teksten in
  5 talen: en, pt-BR, es, fr, de), `classroomBridge.ts` (koppeling app ↔ klaslokaal).
- `public/legacy/index.html` — **het klaslokaal** (één groot bestand, ±500 KB). Nieuwe functies worden als genummerde
  blokken onderaan toegevoegd (`/* === vNN: … */`); oude blokken niet herschrijven. Teksten: `public/legacy/i18n.js`.
- `supabase/` — migraties `schema.sql`, `v21`–`v23`, `vNN.sql` (laatste: **v85.sql**). Testproject-hulp in
  `supabase/test-project/`. Read-only controle: `supabase/check-migrations.sql`.
- `scripts/` — o.a. `build-test-schema.mjs`, `build-migration-check.mjs`, `check-preview-db.mjs`, `test-login-link.mjs`.
- `docs/` — `regression-tests.md`, `claude-setup.md`, `lingavio-domein-checklist.md`, `legal/` (concepten).
- `CLAUDE.md` — werkafspraken en projectgeheugen voor Claude; `.claude/` — skills, agents, toestemmingen.

**Omgevingsvariabelen (alleen namen; waarden staan in Vercel)**
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `OPENAI_API_KEY`, `OPENAI_MODEL`,
`OPENAI_MODEL_STRONG`, `OPENAI_TRANSCRIBE_MODEL`, `OPENAI_TRANSCRIBE_PROMPT`, `OPENAI_TRANSCRIBE_USD_PER_MIN`,
`OPENAI_BASE_URL`, `AI_DAILY_LIMITS`, `TURN_ICE_SERVERS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`GCAL_TOKEN_KEY`, `GCAL_WEBHOOK_URL`, `CRON_SECRET`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_BUILD_ENV`,
`NEXT_PUBLIC_BUILD_REF`, `NEXT_PUBLIC_BUILD_SHA`.
Lokaal voor tests (`.env.test.local`): `TEST_SUPABASE_URL`, `TEST_SUPABASE_PUBLISHABLE_KEY`, `TEST_SUPABASE_SECRET_KEY`,
`TEST_PREVIEW_URL`, `VERCEL_AUTOMATION_BYPASS_SECRET`, wachtwoorden van de drie fictieve testaccounts.

**Werkwijze (afgesproken)**
1. Ontwikkelen op `develop` → automatisch Vercel **Preview** (gebruikt de **test**-database).
2. Testen (unit, db, build, end-to-end op de Preview met fictieve testaccounts).
3. Pas na **expliciete goedkeuring van de eigenaar** mergen naar `main` → Production.
4. Productie-SQL: eerst back-up, dan `supabase/check-migrations.sql` (read-only), dan alleen ontbrekende `vNN.sql`;
   de eigenaar draait SQL zelf in de Supabase SQL Editor. Nooit destructieve SQL zonder toestemming.

---

## 3. Inloggen (auth)

- Via **Supabase Auth** met twee manieren: **Google** (`signInWithOAuth`, provider Google) en een **e-mail-inloglink**
  (`signInWithOtp`, maakt zo nodig een account aan). Sessie blijft bewaard op het apparaat.
- Rollen in `profiles.role`: `admin`, `teacher`, `student`, `pending_teacher`, `rejected_teacher`. Eén account kan
  docent én leerling zijn (moduswissel). Docentaanvragen keurt de beheerder goed op `/beheer`.
- Serverroutes werken met de sessie van de gebruiker (RLS beslist); alleen de dagelijkse opruimtaak gebruikt een
  service/secret key (`SUPABASE_SECRET_KEY`, nog niet ingesteld — zie §7).
- De Google-**login** loopt via de callback van Supabase (`https://<productieproject>.supabase.co/auth/v1/callback`);
  de Google-**agenda**-koppeling is een aparte OAuth-flow van de app zelf met redirect `<site>/agenda/google`.

**Site URL en Redirect URLs (productieproject)** — volgens de eigenaar op 2 dec 2026 ingesteld als:
- Site URL: `https://www.lingavio.com`
- Redirect URLs: `https://www.lingavio.com/**`, `https://lingavio.com/**`, en (overgangsperiode)
  `https://teachyrooms4u.vercel.app/**`
- *Niet door Claude te controleren (geen toegang tot het dashboard).* Gecontroleerd is wel: www.lingavio.com gebruikt
  het productieproject en het Google-inloggen start correct (doorsturen naar accounts.google.com).
- Het **testproject** heeft als Site URL nog `http://localhost:3000` en geen redirect-URL's (bewust niet aangepast).

---

## 4. Domein: lingavio.com

| Onderdeel | Status |
|---|---|
| Gekocht | ✅ `lingavio.com`, via **Vercel** (2 dec 2026); nameservers `ns1/ns2.vercel-dns.com` |
| Vercel-koppeling | ✅ `www.lingavio.com` gekoppeld aan project `teachyrooms4u`; `lingavio.com` stuurt (308) door naar `https://www.lingavio.com`; https werkt |
| DNS | ✅ beheerd door Vercel (geen handmatige records nodig) |
| Hoofdadres | **https://www.lingavio.com** (het oude `teachyrooms4u.vercel.app` werkt nog) |
| Supabase (productie) | ✅ volgens de eigenaar ingesteld (zie §3), nog te testen: inloggen en terugkomen op www.lingavio.com |
| Google OAuth (agenda) | ⚠️ half af — zie §5 |
| Extra domeinen | ❌ `lingavio.pt` / `lingavio.nl` niet gekocht (waren vrij bij controle) |
| Eigen Supabase-domein | ❌ niet ingesteld (optioneel, betaald) — daarom toont Google "continue to …supabase.co" |

Stappenlijst: `docs/lingavio-domein-checklist.md`.

---

## 5. Google OAuth (Google Cloud-project `klaslokaal2`)

**OAuth-clients** (client-ID's zijn niet geheim; secrets wél en staan hier niet):
- **"Klaslokaal2"** (aangemaakt 10 nov 2026, ID begint met `117500605456-rlp6…`) — vermoedelijk de client die de
  app gebruikt (`GOOGLE_CLIENT_ID` in Vercel). Hier moeten worden **toegevoegd** (zonder bestaande regels te
  verwijderen): origin `https://www.lingavio.com` en redirect `https://www.lingavio.com/agenda/google`.
  **Status: onbekend / nog te doen.**
- **"Web client 2"** (aangemaakt 1 dec 2026, ID begint met `117500605456-fsqd…`) — per ongeluk nieuw aangemaakt, met
  alleen de lingavio-adressen. Het **client secret hiervan is in de chat gedeeld** → advies: deze client
  **verwijderen** (hij wordt niet gebruikt). Status: onbekend.
- Controle: begint `GOOGLE_CLIENT_ID` in Vercel met `…-rlp6`, dan "Klaslokaal2" aanpassen en "Web client 2" verwijderen.
  Begint hij met `…-fsqd`, dan niets verwijderen maar het secret vervangen (nieuw secret in `GOOGLE_CLIENT_SECRET`
  in Vercel, daarna Redeploy).

**OAuth consent screen**
- Wat er nu precies ingevuld is, is **niet gecontroleerd** (geen toegang).
- Nog te doen: app-naam **Lingavio**, logo, startpagina `https://www.lingavio.com`, geautoriseerd domein
  `lingavio.com`, en links naar privacyverklaring en gebruiksvoorwaarden (die zijn nog concept, zie §7).

---

## 6. Wat er in deze sessies veranderd is (per onderwerp)

Versienummers verwijzen naar commits en `tests/unit/vNN.test.mjs`.

**Klaslokaal**
- v72 flexibele panelen; v78 spelletjes-paneel gerepareerd; v79 paneelkop ⋯/✕, lesmetrics, reacties.
- v81 reacties over het hele scherm (confetti, vuurwerk, …); v82 **eigen getekende emoji** (19 SVG's) in menu, badge
  en deeltjes.
- v84 rustig licht ontwerp (witte balken, status als tekst, startkaart vóór de les, grip-icoon, "Applaus!/Vuurwerk!").
- v85 echte docentnaam i.p.v. een vaste naam; foutmeldingen naar de app.
- v89 `?paneel=cv` opent het Canvas; v90 **microfoon/camera kiezen** + **achtergrond vervagen/eigen foto**;
  v91 AI-woordenlijst op **dezelfde** Canvas-pagina + knop **"Origineel"**.

**Docent-schermen**
- v73 compacte navigatie/dashboards; v83 startscherm "Vandaag-cockpit" (na ontwerppanel met 3 perspectieven).
- v87 **les verplaatsen** vanuit het lesvenster; v88 **lesprijs** per les/leerling + kaart **"Verdiend"** + bedragen in
  de agenda; v89 openklappende leerlingkaarten.

**Leerling-schermen en AI**
- v74–v76 dashboards, dagelijkse uitdaging en leerroute; v77 huiswerk/multiple choice gerepareerd.
- v80 dagelijkse vragen op basis van de **grammatica en woorden van de laatste lessen**, met controle door het sterkere
  model (n.a.v. feedback van een leerling over dubbelzinnige vragen).
- v86 **tweede kans met hint**, **namen uit AI-aanroepen**, **betrouwbaarheid AI-foutanalyse**, **trend per werkpunt**.

**Ontwerp**
- v88 nieuwe typografie (Lexend + Bricolage Grotesque, rustige labels), ook op basis van 4 varianten van de designer.

**Professionalisering / beheer**
- Werkwijze develop → Preview → goedkeuring → main; aparte **testdatabase** met fictieve accounts
  (`docent@ / leerling.nl@ / leerling.pt@teachyrooms.test`); Playwright end-to-end tests; veilige toestemmingen in
  `.claude/settings.json`; CLAUDE.md en skills bijgewerkt.
- v85: GitHub Actions; tabel `client_errors` (+ overzicht op `/beheer`); dagelijkse opruimtaak op de server
  (`/api/cron/retention`, `vercel.json`); concepten privacyverklaring en voorwaarden (`docs/legal/`).
- v92: **naam overal Lingavio** (interne namen zoals opslagsleutels, `window.teachyBridge` en de verborgen kenmerken
  van agenda-afspraken bleven bewust `teachy*`, zodat er niets verloren gaat).

**SQL die de eigenaar draaide**: o.a. v72, v75, v76 en **v85** (v85 in het testproject zeker; op productie volgens de
eigenaar "succes" — te bevestigen met `select count(*) from public.client_errors;`).

---

## 7. Open punten, half af, bekende problemen

**Direct**
- [ ] Inloggen testen op **https://www.lingavio.com** (Google én e-maillink): kom je terug op www.lingavio.com?
- [ ] Google: "Klaslokaal2" aanvullen met de lingavio-adressen, **"Web client 2" verwijderen** (secret gelekt in chat).
- [ ] OAuth consent screen: naam Lingavio, logo, domein, links.
- [ ] Supabase e-mailsjablonen (inlogmail) controleren op de oude naam "TeachyRooms".

**Te controleren of in te stellen**
- [ ] `v85.sql` op productie bevestigen (tabel `client_errors`).
- [ ] Dagelijkse opruimtaak activeren: `CRON_SECRET` en `SUPABASE_SECRET_KEY` in Vercel (Production) zetten. Zonder
      deze antwoordt `/api/cron/retention` met 503 (bewust; opruimen gebeurt dan alleen als een docent het dashboard opent).
- [ ] Privacyverklaring en gebruiksvoorwaarden (`docs/legal/*-concept.md`) laten controleren, invullen en online zetten
      — nodig voordat andere docenten het gebruiken (AVG).
- [ ] Back-ups van productie: controleren of het Supabase-abonnement dagelijkse back-ups heeft.

**Niet of beperkt getest**
- Achtergrondvervaging met een echt gezicht (alleen met nepcamera getest).
- Canvas-AI-stap van v91 op de Preview (het voorbeeld verscheen niet; mogelijk geen OpenAI-sleutel op Preview).
- Wisselen van microfoon in een echte les met twee echte apparaten; reacties tussen twee echte deelnemers.

**Bekende beperkingen**
- Klaslokaal is 1-op-1 (peer-to-peer); groepslessen vergen een andere video-opzet (kosten).
- Klaslokaal gebruikt nog zijn eigen lettertype (staat los van de app).
- Achtergrond: in een ander browsertabblad gaat tijdelijk het gewone camerabeeld mee; microfoon wisselen kan niet
  tijdens een opname.
- Leerling ziet bedragen nog in het eigen betalingsoverzicht (alleen uit het lesvenster gehaald).
- Google-inlogscherm toont "continue to …supabase.co" (oplosbaar met een betaald eigen Supabase-domein).
- De Vercel-project- en Supabase-projectnamen heten nog "teachyrooms…" (alleen intern zichtbaar).

**Volgende ideeën (uit eerdere analyses)**
- Fase 2: welkomststappen voor nieuwe docenten, hulp/FAQ, e-mailherinneringen, AI-budget per docent, eigen gegevens
  downloaden/account verwijderen.
- AI-pakket B (luisteren/dictee), C (spreken/schrijven), D (leesteksten/examentraining).
- Fase 3: leerlijnen voor andere talen, online betalen, groepslessen, klaslokaal ombouwen naar React.

---

## 8. Supabase-projecten

| Project | Ref (begint met) | Gebruik |
|---|---|---|
| **Productie** | `fxvwtoyzkwagdrvhqoer` | **Live site** (www.lingavio.com en teachyrooms4u.vercel.app, branch `main`). Echte docenten en leerlingen. |
| **teachyrooms-test** | `svexuonumxwejyduuodb` | **Preview** (branch `develop`) en end-to-end tests. Alleen fictieve accounts; schema uit `supabase/test-project/schema-all.sql`. Nooit echte gegevens. |

Controle dat de Preview nooit de productie-database gebruikt: `node scripts/check-preview-db.mjs`.

---

## 9. Nieuwe dagelijkse oefeningen (in aanbouw, akkoord van de eigenaar op 24 december 2026)

Doel: elke oefening is een hele zin met een **goedgekeurd woord** van de leerling, over de **grammatica die de docent kiest**.
Vervangt later alleen de 10 vragen van de dagelijkse uitdaging; de spellen erna blijven. Na elke fase stoppen voor een test.
Pas aan voor leerlingen na uitdrukkelijk akkoord.

| Fase | Inhoud | Stand |
|---|---|---|
| 1 | Woordenlijst met goedkeuring | live sinds 25 december 2026 (v148) |
| 2 | Grammaticakeuze, hints, eerste drie oefenvormen | code live sinds 26 december 2026 (v155), alleen als proef voor de docent; `supabase/v155.sql` staat in het testproject, nog niet in productie (tot dan is de kaart daar niet zichtbaar); leerlingen zien niets |
| 3 | Zinsvolgorde, uitdrukkingen, herhaling, dagelijkse set | code live sinds 26 december 2026 (v160), alleen als proef voor de docent; `supabase/v160.sql` staat in het testproject (26 december 2026, rechten gecontroleerd), nog niet op productie; leerlingen zien niets |
| 3b | Verbeteringen na het nakijken door de docent (v165) | op develop; `supabase/v165.sql` staat in het testproject (26 december 2026), nog niet op productie; nu testrondes |
| 4 | Docentoverzicht | nog niet begonnen |

**Fase 1, hoe het werkt**
- AI-woorden (canvas en lesverslag) gaan naar `vocab_suggestions` en wachten op de docent; per docent in te stellen op
  direct toevoegen (`vocab_prefs.auto_add`). Bronnen per leerling: `vocab_sources`.
- `vocab_items.approved_at` = goedgekeurd. Leeg bij eigen woorden van de leerling en niveauwoorden. **Fase 2 mag alleen
  woorden gebruiken met `approved_at` én die `practisable()` doorlaat** (losse zinnen in oude lijsten vallen zo af).
- Basisvorm en splitsen: AI stelt voor, `lib/vocab/baseform.ts` keurt goed (elk woord moet echt in de tekst staan).
  Twijfel tussen geheel en losse woorden: kolom `parts`, de docent kiest. `seen` = hoe het woord geschreven stond.
- Afgewezen of door de docent verwijderd = status `rejected`, komt nooit vanzelf terug; terugzetten kan in de woordenlijst.
- Namen van leerling en docent worden verborgen voor de AI; canvastekst geldt als gegevens, niet als opdracht.
- Vormen aanpassen: `components/VocabApproval.tsx` (`WordForms`), regels in `lib/vocab/forms.ts`.
- Portugees houdt de huidige oefeningen tot er Portugese onderwerpen zijn.
- Nieuw: `npm run lint` (ESLint, alleen voor ontwikkeling); draait ook in GitHub Actions.

**Fase 2, hoe het werkt** (kaart "Nieuwe oefeningen (proef)" bij de leerling, alleen voor Nederlands)
- De docent kiest hoogstens 3 onderwerpen (`practice_topics` per taal, `student_topics` per leerling). Niets gekozen = alleen
  woordenschat.
- `lib/wordex/plan.ts`: de **code** kiest woord, onderwerp en precieze vorm uit de opgeslagen vormen. De AI schrijft alleen de zin.
- `/api/word-exercises` (alleen docent): per groep van 9 drie aanroepen: zinnen schrijven, blind oplossen (alle goede antwoorden)
  en een strenge taalredacteur. `lib/wordex/check.ts` beslist: hint, extra goed antwoord opslaan, of weggooien.
- Nakijken gebeurt in code (`judge`): hoofdletters en leestekens tellen niet, een typefout geeft een nieuwe poging.
- Melden: `report_word_exercise()`; een gemelde oefening is verborgen tot de docent hem terugzet of verwijdert.
- Verandert een woord (vorm, term, goedkeuring), dan vervallen de oefeningen ermee (trigger `vocab_items_exercises`).
- **Aanzetten voor leerlingen**: `word_practice.enabled`, overal uit. Er is met opzet nog geen knop of functie voor; dat komt
  na akkoord van de eigenaar op fase 3. De oude keuze "Wie kiest de grammatica?" (v145) geldt tot dan voor de huidige oefening.
- De Preview heeft een eigen daglimiet voor AI-oefeningen: 400 aanroepen per 24 uur (`lib/server/ai.ts`; productie 200). `AI_DAILY_LIMITS` in Vercel gaat voor.
- v167 (feedback testronde 1): `lib/wordex/verbs.ts` weet per werkwoord en betekenis wat verplicht is; onbekende werkwoorden worden één keer gevraagd en bewaard in `vocab_items.grammar.use` (geen SQL nodig). De ronde wordt samengesteld door `scripts/testronde-kies.mjs`.
- De controle gebruikt sinds v165 `gpt-5.4` (`OPENAI_MODEL_CHECK` om te wisselen), het schrijven het gewone model.

- v192 (testronde 2): na de eerste controle volgen een tweede lezer en een zoekactie naar andere antwoorden (`lib/wordex/second.ts`); een betere zin van de redacteur gaat opnieuw door de controle. Een klik kost nu ongeveer 13 tot 15 AI-aanroepen in plaats van 9. Geen SQL. Op de Preview kan `scripts/proef-controle.mjs` de twee controles op vaste zinnen proberen. Voor een andere testversie dan `develop`: `TEST_BASE_URL=https://teachyrooms4u-git-<branch met streepjes>-en-el-mapa.vercel.app` ervoor zetten (branchnaam kort houden, anders kort Vercel het adres in).

**Fase 3, hoe het werkt**
- Zinsvolgorde (inversie, bijzinnen): het begin van de zin staat vast. De code zet de zin zelf in elkaar, maakt de andere
  mogelijke volgordes en weigert wat fout klinkt (`oddOrder`: "morgen mij"); de controle zegt welke volgordes goed zijn.
- Uitdrukkingen: het meest zeggende woord ontbreekt (`expressionGap`), in een passende situatie.
- Herhaling per combinatie van woord en grammatica (`word_schedule`, `answer_word_exercise`): fout = morgen, goed = na 3 dagen,
  daarna na 7 dagen, derde keer goed = klaar. Altijd een nieuwe zin (`used_on`).
- **Beheerst** (besluit eigenaar 26 december 2026, vervangt de herhaling op dag 16): is een combinatie klaar en staat er geen fout
  open, dan krijgt het woord status `mastered` en komt het niet meer in de oefeningen. Een fout haalt het terug. Alleen als er
  voor een gekozen onderwerp niets anders is, helpt een beheerst woord bij grammatica die er nog niet mee geoefend is.
  De spellen houden hun eigen ritme (v117: beheerste woorden kort terug na 14, 30, 60 en 120 dagen).
- Nieuwe woorden: `lib/wordex/levelWords.ts` stelt er 5 voor uit de ingebouwde lijst op het niveau van de leerling (nooit
  verzonnen); de docent voegt ze met één klik toe (`/api/vocab/level`, één AI-aanroep voor de vormen).
- Dagelijkse set: `lib/wordex/daily.ts`, aantal per dag 5 tot 20 (`word_practice.per_day`), bevroren in `daily_runs` (kind `wx`).
  Vervangt alleen de tien vragen, en alleen bij `word_practice.enabled`. De voorraad vult de docent met "10 oefeningen maken".
- **Andere talen** (wens eigenaar 26 december 2026): alle talen van het platform krijgen dezelfde opzet met hun eigen grammatica.
  Per taal nodig: onderwerpen (`practice_topics`, `topics.ts`), plannen per vorm, de juiste opgeslagen woordvormen, eigen
  controleregels en 30 nagelezen voorbeelden. Volgorde: Nederlands, dan Portugees, daarna Engels, Spaans, Frans en Duits.
  Tot dan houden die leerlingen de huidige oefeningen.

**v165, na het nakijken van 30 oefeningen** (regels: `OEFENREGELS.md`, eerst lezen voor je iets aan de oefeningen verandert)
- Voorbeeld van een goede opdracht: "Vorige week ____ (opbellen, verleden tijd) mijn zus de tandarts ____."
- Drie stappen per woord (`steps.ts`), knop Hulp, derde uitkomst "Goede zin, maar …" (`near.ts`), afwisseling (`variety.ts`).
- Vervangt de regel "drie keer goed is beheerst": een woord is pas beheerst na de vierde keer goed, zonder hulp (na 3, 7 en 16 dagen).
- Voer `v160.sql` **nooit opnieuw uit na** `v165.sql`: dat zet de oude functie terug.
- Testronde: `scripts/testronde.mjs` (alleen testproject, maakt drie fictieve leerlingen en ruimt die zelf op) → `testrondes/`.

**Huiswerk = de dagelijkse oefeningen** (besluit eigenaar 26 december 2026, v163)
- De docent keurt niets goed en publiceert niets: hij ziet alleen gedaan of niet gedaan (`components/DailyDone.tsx`, `lib/dailyDone.ts`)
  in de tab Huiswerk, op Home bij de leerling en in de leerlingenlijst. Bron: `practice_sessions` met kind `daily`.
- Na een les wordt geen huiswerkconcept meer gemaakt (`noHomework` in `lib/server/analysisRunner.ts`). Oude concepten
  (`origin = 'ai_analysis'`, zonder `published_at`) blijven in de database en worden niet meer getoond.
- Zelf extra huiswerk geven kan nog, ingeklapt en in één stap (meteen zichtbaar voor de leerling).
- Idee, nog niet gebouwd: de leerling maakt zelf een oefenblad van 1 of 2 pagina's (tekst, vragen, aanbevolen grammatica).

## v166 — accounts verwijderen
- Iedereen: Instellingen → Account verwijderen. Beheerder: Accounts beheren (`/beheer`) → zoeken → Verwijderen. Het beheerdersaccount is beschermd.
- Database: `supabase/v166.sql` (`delete_account`, alles of niets). Leerling weg: de docent houdt alleen lesdatums en betalingen zonder naam. Docent weg: diens leerlingen/lessen gaan mee, de accounts van de leerlingen blijven.
- Bestanden: wachtrij `account_files`, opgeruimd door `/api/account` en opnieuw geprobeerd door de dagelijkse opruimtaak. Vereist `SUPABASE_SECRET_KEY`; zonder sleutel wordt er niets verwijderd.

## v172 — dashboard: lessen eerst, geld als laatste (wens eigenaar 27 december 2026)
- Volgorde: volgende les, lijst "Daarna" (`components/UpcomingList.tsx`), lescijfers, leerlingen en taken, statistieken, Financieel overzicht.
- De lijst gebruikt wat `NextLessonPanel` al laadt (60 dagen). Dubbele lessen (twee keer uit Preply, of ook in Lingavio gepland) vallen
  weg in `upcoming()` in `lib/lessons.ts`; alleen in deze lijst, de tellingen en bedragen zijn niet veranderd.
- `Figures` = lescijfers, `FinanceOverview` = geld (met Openstaand in de strook en het oogje voor alle bedragen, `teachy-money-hide`).

## v173 — leerlingmenu en docentnotities (wens eigenaar 27 december 2026)
- Menu leerling: Huiswerk is geen apart item meer (aantal achter de taal; ook op Overzicht en onder de bel), Mijn lessen opent `/mijn-profiel?tab=lessen`,
  Mijn account = `/docenten` (nieuw), `/betalingen` (leerling ziet alleen de eigen betalingen) en `/account`. Oude links blijven werken.
- `supabase/v173.sql`: notitie bij lesonderwerp en leerdoel en de vrije lesgeschiedenis verhuizen naar tabellen die alleen de eigen docent leest.
  De app werkt voor en na deze SQL (`lib/teacherNotes.ts`), maar de afscherming geldt pas als de SQL is uitgevoerd.

## v174 — overzicht over alle talen en een startpagina per taal (fase 2 leerlingomgeving)
- `components/StudentOverview.tsx` (Overzicht): volgende les, vandaag te doen (huiswerk van alle docenten + dagelijkse oefeningen per taal), Mijn talen
  (met "Taal toevoegen"), deze week, laatste twee betalingen, docenten. `components/StudentDash.tsx` = tab Home van één taal: één grote volgende stap.
- Volgorde van die stap: `lib/nextStep.ts` (huiswerk → dagelijks → woorden herhalen → zelf oefenen). XP, weekdoel en prestaties staan ingeklapt onder "Mijn cijfers".
- Geen SQL. Zelfde hooks als Voortgang en Oefenen; `useStats` laadt gelijktijdige aanvragen één keer. AI-vragen worden op Overzicht alleen voor de actieve taal klaargezet.

## Meldingen (v175)
- Regels in `supabase/v175.sql` (na v170): triggers maken de meldingen, `read_at` is de enige gelezen-status. Eén ongelezen melding per opdracht, gesprek of woordenlijst.
- Gelezen = de inhoud is geopend, via de melding of een andere weg: `useSeen` in `components/useNotes.ts` (aangeroepen door huiswerk, agenda, chat en woordenlijst). Het belletje openen markeert niets. Gezien is nooit gemaakt of nagekeken.
- Een nieuwe soort melding: soort toevoegen in de SQL-check, `NOTE_KINDS`, `noteText`/`noteHref`, het icoon in `NoteRow.tsx` en `useSeen` op de pagina die de inhoud toont.
- Zonder v175.sql toont het belletje de oude meldingen nog wel, maar worden ze niet als gelezen opgeslagen.

## v175 — Mijn lessen in drie groepen (fase 3 leerlingomgeving)
- `components/StudentLessons.tsx` + `lib/lessonBook.ts` (getest): tabs Aankomend, Afgerond, Geannuleerd (ook "niet verschenen"). Titel = onderwerpen van de docent
  (`lesson_goals`), anders die van het gepubliceerde verslag, anders taal en niveau. Huiswerkstatus alleen van gekoppeld, verstuurd huiswerk. Geen SQL, geen AI.
- Een voorbije agendales zonder klaslokaalregistratie staat er zonder nummer bij; het aantal "lessen" in de kop telt zoals eerder alleen geregistreerde lessen.
- De docent houdt de bestaande lijst (`LessonCards`). Een geopende les is nog `LessonDetail` (fase 4).

## v176 — docentdashboard op één laptopscherm (wens eigenaar 27 december 2026)
- Volgorde: volgende les + "Daarna", Financieel overzicht, vier cijfers, daarna de rest (uitnodigingen, maanddoelen, leerlingen, taken, statistieken).
- "Welkom terug" en de beheerdersregel zijn weg; Accounts beheren staat voor de admin in het menu, "Leerling toevoegen" in het blok Leerlingen.
- Alleen indeling en CSS (blok v176 onderaan `app/style.css`): vanaf 1201 px staan de twee geldkaarten naast elkaar; bij een laag scherm (tot 710 px) nog iets lager.

## v177 — geopende les van de leerling (fase 4 leerlingomgeving)
- `components/StudentLesson.tsx`: samenvatting, dan "Nu oefenen" (open huiswerk, woorden van deze les, onderwerp), dan naslaan. Een blok zonder inhoud staat er niet. De docent houdt `LessonDetail`.
- Eigen adres: `/mijn-profiel?student=…&tab=lessen&les=<sleutel>` (`address` in `StudentData.tsx`); de terugknop werkt per les.
- Woorden per les: `useLessonWords` + `wordsOfLesson` (twee lessen op één dag lopen niet door elkaar). `LessonWordGames` gebruikt de bestaande spelletjes en herhaling.
- Geen SQL, geen AI bij openen. Uitspraak, materiaal en docentfeedback per les hebben nog geen veld (fase 5).

## v178 — feedback, uitspraak en lesmateriaal per les (fase 5 leerlingomgeving)
- `supabase/v178.sql`: `lesson_shares` (tekst die de leerling mag lezen) en `lesson_materials` (koppeling naar `library_access`: niet meer klaargezet = ook weg bij de les). Eerst v174.
- `components/LessonShare.tsx`: de docent vult het in op de lespagina, de leerling leest het in `StudentLesson`. Vóór de SQL ziet de leerling niets extra's.
- Privénotities blijven in `teacher_private_notes`, `lesson_goal_notes` en `goal_progress_notes`. Meldingen openden al de juiste opdracht (v175).

## v179 — lessen uit de bibliotheek bij de leerlijn (wens eigenaar 27 december 2026)
- `lib/curriculum/lessons.ts` koppelt les en onderwerp op taal, niveau en nummer. Geen SQL en geen stap bij het uploaden. Alleen gedeelde lessen; een eigen les van een docent staat onder "Andere lessen".
- pt, en, es, fr, de: lesnummer = onderwerpnummer. Nederlands heeft een eigen koppellijst (143 lessen); verandert de nummering van de lessen, pas dan die lijst aan.
- Leerlijnen en het leertraject van een leerling: knop "Open les" (`components/TopicLessons.tsx`), alleen voor docenten. De pagina Leerlijnen toont nu dezelfde onderwerpen als het leertraject (`visibleGoals`).
- Klaslokaal: "Bestand openen" (knop in de onderbalk, menu van Slides en het lege paneel; op telefoon via ⋯) opent op taal en niveau van de leerling.

## v180 — opruimen (fase 6 leerlingomgeving)
- Leerling: de tabbladen Oefenen en Voortgang bij een taal zijn weg; `/oefenen` en `/voortgang` zijn de enige plek. Oude links gaan via `redirects()` in `next.config.mjs`.
- `TeacherTabs` (`components/Languages.tsx`): twee docenten voor één taal, ook op Oefenen en Voortgang (`?student=`).
- Docent: de lege pagina `/tools` is weg. Ongebruikte schermdelen verwijderd (`ReadyForYou`, `StudentProgress`, `lib/ready`, `lib/conjugation` en losse onderdelen). Geen SQL, geen gegevens gewist.
- Bewust gebleven: `/portugees`, `/lesruimte` (oude lesteksten), Bord, Opnames, Taken en Meldingen.

## v181 — melding bij feedback op een les
- SQL: `supabase/v181.sql` (na v175 en v178). Nieuwe soort `feedback_lesson`; de melding bevat alleen welke les en de datum, nooit de tekst zelf.
- Hoogstens één ongelezen melding per les. Zelfde tekst opnieuw opslaan of alleen lesmateriaal toevoegen geeft geen melding; feedback weghalen haalt de ongelezen melding weg.
- Gelezen zodra de leerling de les met de feedback opent (`StudentLesson`), of als de les niet meer bestaat. `updated_at` van `lesson_shares` komt van de server.

## v194 — "Ken ik" twee keer, een maand rust (wens eigenaar 27 december 2026)
- `supabase/v194.sql` (bij de eigenaar bekend en uitgevoerd als `v192.sql`, zelfde inhoud; na v183): `vocab_items.known_times`, `vocab_srs` en `record_practice_item` met ritme 1 · 30 · 60 · 120 dagen. Zonder deze SQL werkt de app, maar met het oude ritme.
- Rust = `resting` (`lib/wordSelect.ts`) voor woorden en `mistakeRests` (`lib/daily.ts`) voor eigen fouten. "Hele woordenbank" toont alles.
- Knoppen: "Deze ken ik al" / "Deze fout ken ik" in de dagelijkse vragen en Fouten verbeteren, "Ken ik" in de woordenlijst van de leerling.
- Ook A0/A1 krijgt de ronde Fouten verbeteren zodra er minstens twee eigen fouten zijn. Bij Oefenen: tot 8 eigen fouten per ronde.
- Canvas: "zou moeten" is een woordpaar; een Nederlandse toelichting tussen haakjes is niet meer de betekenis; grammatica wordt ook herkend uit twee of meer voorbeeldzinnen (`exampleKeys`), de zinnen zelf komen niet in de woordenlijst.

## v192 — oefeningen op basis van drie bronnen, grammatica met vaste zinnen
- Bronnen: aangevinkte grammatica per leerling, goedgekeurde woorden en zekere fouten uit gepubliceerde lesverslagen (`lib/wordex/mistakes.ts`). Een fout over niet-aangevinkte grammatica staat als voorstel bij de docent.
- Grammatica komt alleen uit vaste zinnen die de eigenaar goedkeurde (`lib/wordex/bank.ts`, `bankGap.ts`, `APPROVED`; 220 goedgekeurd op 27 december 2026). Woordenschat gaat nog via OpenAI. Geen testrondes meer die OpenAI-tegoed kosten.
- De overige 15 onderwerpen (nr 221-400, `lib/wordex/bankMore.ts`) staan sinds v196 ook aan.
- v196 (28 dec): de hele leerlijn A1 t/m C1: 65 onderwerpen, 892 vaste zinnen (nr 401-892 in `lib/wordex/bankRest.ts`). Op verzoek van de eigenaar op Productie gezet om daar te testen; eerst `supabase/v196.sql` uitvoeren (na v195). Een goed gemaakte vaste zin komt niet terug; één onderwerp is na 1 tot 4 dagen op.
- SQL: `supabase/v195.sql` (na v165; het nummer v192 is bij de eigenaar al gebruikt voor v194). Zonder deze stap worden vaste zinnen niet bewaard en komen er alleen woordoefeningen.
- Leerlingen zien niets tot de docent bij die leerling "Laten zien aan deze leerling" aanvinkt (functie `set_word_practice_enabled`, v196). Standaard uit. Uitzetten brengt de oude dagelijkse vragen terug.

## v197 — dagelijkse oefeningen voor Braziliaans Portugees (wens eigenaar 28 december 2026)
- Zelfde opzet als Nederlands: aangevinkte grammatica, eigen woorden en fouten uit gepubliceerde lesverslagen. 32 onderwerpen (A1 tot en met B2) met 384 vaste zinnen, nr 5001-5384, en 100 zinnen bij woorden uit de ingebouwde lijst, nr 6001-6100 (`lib/wordex/bankPt.ts`).
- Voor Portugees gaat er niets naar OpenAI, ook niet voor woorden. Een eigen woord zonder zin in `PT_WORDS` krijgt dus geen oefening.
- De code maakt alle werkwoordsvormen (`lib/wordex/ptverb.ts`) en controleert elk antwoord daarmee.
- Op de site gezet om te testen (eigenaar, 28 december 2026: "zet alles op main, ik test het daarop"). Geen moedertaalspreker heeft de zinnen nog gelezen. Een leerling ziet niets zolang de oefeningen voor die leerling uit staan. SQL: `supabase/v197.sql` (na v195).

## v198 — leerlingdashboard: elke dag oefenen staat voorop (wens eigenaar 27 december 2026)
- Volgorde: dagelijkse oefeningen (groot, links), volgende les (rechts), open huiswerk, dan "Mijn voortgang" met vier cijfers. Schermdelen in `components/StudentToday.tsx`.
- Mijn talen, betalingen en docenten staan niet meer op het dashboard, wel in het menu. Alleen een onbetaalde les geeft nog een regel. "Taal toevoegen" staat in het menu en opent Instellingen.
- De cijfers komen uit `useStats` en `motivationOf` (zelfde als Voortgang). Geen SQL, geen AI.

## v199 — dagelijkse oefeningen voor Engels (wens eigenaar 28 december 2026)
- Zelfde opzet als Portugees: aangevinkte grammatica, eigen woorden en fouten uit gepubliceerde lesverslagen. 60 onderwerpen (A1 tot en met C1) met 720 vaste zinnen, nr 7001-7720, en 100 zinnen bij woorden, nr 8001-8100 (`lib/wordex/bankEn.ts`). Niets gaat naar OpenAI.
- Aan sinds het akkoord van de eigenaar (28 december 2026): `EN_ON = true` in `lib/wordex/topics.ts`; `false` verbergt Engels weer voor iedereen. SQL: `supabase/v199.sql` (na v195). Een leerling ziet niets zolang de oefeningen voor die leerling uit staan.
- Volgende taal: een bestand zoals `bankEn.ts` (zinnen, regels, werkwoordsvormen), een regel in `lib/wordex/langs.ts`, de onderwerpen in `topics.ts`, een functie in `mistakes.ts`, vertalingen en SQL. `lib/wordex/fixed.ts` blijft gelijk.
- Een andere tijd die ook een goede zin geeft, wordt niet fout gerekend ("Goede zin, maar ..."). Korte en lange vormen (don't, do not) zijn allebei goed. Geen moedertaalspreker heeft de zinnen gelezen.

## v200 — eisen van de App Store, deel 1 (28 december 2026)
- SQL: `supabase/v200.sql` (na v197). Zonder deze SQL vraagt de app niets en verandert er niets.
- Elke leerling beantwoordt één keer twee vragen (`components/PrivacyChoices.tsx`): 16 of ouder (anders naam en akkoord van een ouder) en wel of geen AI. Nooit vóór het klaslokaal. Aanpassen kan bij Instellingen.
- De server vraagt `ai_blocked` in `enforceLimit` vóór elke AI-aanroep. Geen keuze = geen AI vanuit de leerling; "nee" geldt ook voor de docent bij die leerling. Lesopnames houden hun eigen toestemming per opname.
- Chat: bericht melden (beheerder ziet alleen dat bericht op /beheer) en blokkeren (dan kan niemand in dat gesprek nog sturen; alleen wie blokkeerde kan het opheffen).
- Inloggen: Apple verschijnt pas met `NEXT_PUBLIC_APPLE_LOGIN=1`, nadat Apple in Supabase is ingesteld. `/login?wachtwoord=1` is voor de testaccount van Apples keurders; zo'n account maakt de eigenaar zelf in Supabase.
- Het privacybeleid is hierop aangepast.

## v200 — alleen de microfoon van de leerling opnemen (wens eigenaar 28 december 2026)
- De opname bevat alleen het geluid van de leerling. De stem van de docent wordt niet opgenomen, bewaard of uitgeschreven. Eén bestand: `student_track_path` = `storage_path` (zo herkent `isStudentOnly` het). Geen SQL.
- Uitschrijven kost daardoor de helft (één spoor in plaats van twee). De fouten blijven "zeker": elke regel is van de leerling (`studentOnly` in `lib/analysis/core.ts`).
- Het verslag mist de vragen, uitleg en verbeteringen van de docent. "Behandeld" en nieuwe woorden komen uit lesdoelen, notities, bord en wat de leerling zelf zegt. Spreektijd van de docent wordt niet meer gemeten.
- Oude opnames (met docentspoor) en geïmporteerde audio werken zoals voorheen.

## v201 — iPhone-app (28 december 2026)
- Map `mobile/` (Capacitor 9, Node 24, Xcode 27). `npm run sync` maakt van een kopie van de site losse pagina's en zet die in de app; `/api/…` blijft op www.lingavio.com. Geen kopie van de code: een wijziging in de site komt mee bij de volgende bouw.
- De site herkent de app aan `window.LingavioApp` (`lib/native.ts`). In de browser verandert er niets.
- Inloggen gaat via het browservenster van iOS en komt terug op `lingavio://login`. In Supabase bij Redirect URLs toevoegen: `lingavio://login/**`.
- Alleen in de app: dagelijkse herinnering bij Instellingen (op de telefoon zelf gepland) en de knop "Inloggen met een wachtwoord" voor Apples keurders. Beheer zit niet in de app.
- Proefbouw zonder Apple-account: GitHub Actions `iphone-app` (simulator, met schermfoto's).
- Naar TestFlight: GitHub Actions `testflight`, alleen met de hand en vanaf `main`. Vraagt vier geheimen in GitHub (staan bovenin het bestand); de databasewaarden leest hij van www.lingavio.com. Nog nooit gedraaid: dat kan pas met het Apple-account.

## v203 — gekozen grammatica geeft altijd oefeningen (melding eigenaar 28 december 2026)
- Koos de docent een onderwerp dat boven het niveau van de leerling begint, dan kwamen er 0 oefeningen, met de onjuiste melding dat er geen goedgekeurde zinnen zijn. Nu krijgt de leerling de makkelijkste zinnen van dat onderwerp (`bankFor`) en ziet de docent vanaf welk niveau het onderwerp begint (`startsAbove`). Geldt voor Nederlands, Portugees en Engels. Geen SQL.

## v204 — onderwerpen per taal (melding eigenaar 28 december 2026)
- Kreeg een leerling een andere lestaal, dan hielden de onderwerpen van de vorige taal de drie plaatsen bezet en was er niets aan te vinken. Nu tellen alleen onderwerpen en klaarstaande oefeningen van de huidige taal (`readyTopics`, `lang`). Een nieuwe keuze vervangt de oude in de database. Geen SQL.

## v205 — na het nakijken staat het hele woord er (melding eigenaar 28 december 2026)
- Staat de eerste letter al klaar en typt de leerling alleen de rest ("alar"), dan toont het scherm na het nakijken het hele woord ("falar"), ook bij een fout antwoord (`whole` in `lib/wordex/check.ts`). Het nakijken zelf is niet veranderd. Geldt voor alle talen. Geen SQL.

## v206 — Portugees compleet tot en met C1 (wens eigenaar 28 december 2026)
- Portugees stopte bij B2 met één onderwerp. Erbij: 35 onderwerpen uit de leerlijn die nog misten (A1 6, A2 7, B1 6, B2 10, C1 6), 420 vaste zinnen, nr 5385-5804 (`lib/wordex/bankPtMore.ts`). Samen 67 onderwerpen en 804 zinnen. Niets gaat naar OpenAI.
- De toekomst met één woord (farei, terá) maakt de code zelf (`fut` in `ptverb.ts`); alle andere nieuwe onderwerpen zijn een keuze uit drie, met één verdedigbaar antwoord. Waar Brazilianen in de spreektaal iets anders zeggen (assistir o jogo), staat die vorm niet als fout antwoord in de lijst.
- Bestaat het antwoord van een woordoefening uit meer woorden (fim de semana), dan staat dat er vooraf bij, in elke taal (`wordsAsked` in `steps.ts`; melding eigenaar: "f" + "im" was fout zonder uitleg).
- SQL: `supabase/v206.sql` (na v197). Zonder die SQL staan de onderwerpen wel in de lijst, maar kan de docent ze niet kiezen. Geen moedertaalspreker heeft de zinnen gelezen.

## v207 — elke dag zes korte rondes, woorden komen vanzelf (wens eigenaar 28 december 2026)
- Staat de schakelaar per leerling aan, dan maakt `lib/wordex/session.ts` de dag: flashcards, woorden, een ronde per grammaticaonderwerp, eigen lesfouten of koppelen. De rondes staan in `daily_runs.route`; het scherm is `components/WordSession.tsx` binnen `DailyRoute.tsx`. Schakelaar uit = de oude dagelijkse vragen.
- `/api/word-exercises/fill` vult de voorraad aan zonder AI: wachtende canvaswoorden, dan woorden van het niveau (`source = 'level'`), dan vaste zinnen. 463 Nederlandse woordzinnen, nr 2001-2463 (`bankNlWords.ts`). De betekenis van niveauwoorden komt uit de lijst, `/api/vocab/gloss` slaat ze over.
- Nieuwe woorden van canvas en lesverslag gaan nu standaard direct in de woordenlijst; de keuze "eerst goedkeuren" per leerling blijft gelden. De oude AI-route `/api/word-exercises` staat er nog, maar geen knop gebruikt hem.
- SQL: `supabase/v207.sql` (na v196). Zonder die SQL vult de voorraad zich niet aan.

## v208 — Nederlands B2 moeilijker (28 december 2026)
- 107 van de 146 B2-zinnen hadden maar twee antwoorden. Ze zijn herschreven met drie antwoorden en zinnen over werk en nieuws, onder hetzelfde nummer. Engels en Portugees hadden dit probleem niet. Geen SQL.
- Een zin die al klaarstaat bij een leerling volgt voortaan de bank (`latest` in `lib/wordex/bank.ts`): na herschrijven ziet de leerling de nieuwe tekst.

## v209 — Dagelijkse oefeningen nagelopen (28 december 2026)
- Vijf dagen gespeeld met een nagemaakte leerling in drie talen, op telefoon en computer. Geen SQL.
- **De ronde met lesfouten kwam nooit:** de dag werd gepland voordat de lesfouten geladen waren. `useGameSets` zet de woorden nu als laatste.
- Een zin verklapt het antwoord van een latere zin niet meer (`hideAnswers` in `lib/wordex/session.ts`); zinnen die elkaar verklapten zijn herschreven. Ook 30 Nederlandse, 3 Portugese en 1 Engelse woordzin verbeterd.
- C1: 12 van de 24 keuzes met twee antwoorden hebben er nu drie. De andere 12 gaan over enkelvoud of meervoud; daar zijn er maar twee.
- Telefoon: de knoppen onder een flashcard vielen achter het menu. Binnen de dagelijkse route één titel, balk en kruisje. Zachte kleur bij een fout, ook bij lesfouten. De tijd ("tegenwoordige tijd") staat bij Portugees en Engels in de uitlegtaal.

## v211 — Zes verbeteringen aan de dagelijkse oefeningen (28 december 2026)
Geen SQL en geen AI. Scipio: "Ja, bouw alles".
- **Docent, tabblad Overzicht:** `components/PracticeReview.tsx` + `lib/practiceReview.ts`: wat is de laatste 14 dagen geoefend en wat ging
  minstens twee keer fout, met het laatste voorbeeld. Vervangt de twee lijsten van altijd in `TeacherDailyOverview`; moeilijke woorden van
  langer geleden staan nog onder Oefenresultaten.
- **Luisterknop:** `components/Listen.tsx` + `lib/speech.ts`, met de stem van het apparaat. Zonder stem voor de taal is er geen knop;
  Portugees alleen met een Braziliaanse stem. Op een kaart nooit het antwoord voordat hij is omgedraaid.
- **Betekenis in de eigen taal ("Uitleg in"):** `lib/wordex/meanings.ts`, vaste lijst bij de woorden met een vaste zin. Alleen wat je ziet
  verandert; het antwoord en wat de docent terugziet niet. Eigen woorden van de docent zonder vaste zin houden hun eigen vertaling.
  Een nieuw woord met een vaste zin krijgt ook een regel in deze lijst (de test faalt anders).
- **Grammaticaniveaus** zijn inklapbaar; open staan het niveau van de leerling en niveaus met een keuze.
- **Fouten nog een keer** op het eindscherm (`toRedo`): er wordt niets opgeslagen, het eerste antwoord telt.
- **Herinnering:** `components/Reminder.tsx`, `lib/reminder.ts`, `/api/practice/reminder`: een dagelijkse afspraak in de eigen agenda.

## v212 — rustigere schermen (28 december 2026)
- Leerlingpagina van de docent: één kaart "Dagelijkse oefeningen". De schakelaar "Vaste, gecontroleerde zinnen" (`word_practice.enabled`) bepaalt welke instellingen je ziet: aan = `WordExercises`, uit = `GrammarChoice` (AI-vragen) en de vaste zinnen ingeklapt om te proberen.
- Oefenen toont alleen spelletjes die nu kunnen, met één regel over wat er met meer woorden bijkomt.
- Voortgang: vier cijfers, de rest onder "Meer cijfers" (`StatsView`, ook bij de docent).
- Lessen tellen heeft één regel: `withoutClass` in `lib/stats.ts`, gebruikt door `lessonsGiven`, `lessonBook` en `useStats` (`given`). XP en mijlpalen tellen nog steeds alleen lessen in het klaslokaal (`lessons`).
- Homepage even breed als de kop. Geen SQL, geen AI.

## v213 — AI alleen met een docent (wens eigenaar 28 december 2026)
- Een leerling gebruikt AI pas als die actief gekoppeld is aan een goedgekeurde docent. Geen koppeling, gearchiveerd of alleen een onbevestigde proefles van de website = geen AI. De regel staat in SQL (`ai_state`, `has_active_teacher`); `ai_blocked` volgt die, dus elke AI-route valt eronder.
- Docenten worden al door de beheerder goedgekeurd; een aanvraag alleen geeft geen AI.
- Het oude klaslokaalwachtwoord (`KLAS_PASSWORD`) opent `/api/ai` niet meer; dat kan alleen een ingelogde docent.
- SQL: `supabase/v213.sql` (na v200). Zonder die SQL blijft de regel van v200 gelden.

## v214 — Levendiger (28 december 2026)
Wens eigenaar: "sommige dingen zien er een beetje saai uit", "zet alles maar live". Geen SQL, geen AI.
- Kop per pagina: `page-head ph tone-…` met `components/PageIcon.tsx`. Een nieuwe pagina krijgt ook zo'n kop; Agenda houdt de eigen donkere kop.
- Klaslokaal: volgende les bovenaan, vlag per taal, en geen "Nog geen leerlingen" meer tijdens het laden. Eerste geplande les per kaart: `components/useNextStarts.ts`.
- Mijn docenten: één kaart per docent met de talen eronder.
- Betalingen van de leerling: `lib/myPayments.ts` (nu te betalen, wacht op bevestiging, komend, betaald). Een geannuleerde les telt niet meer als te betalen, net als bij de docent.
- Flashcards: in het midden, stapeltje, een kleur per kaart. Elke kaart is een nieuw element: terugdraaien liet eerst even het volgende antwoord zien.
- "Soort onbekend" heet nu "Spelletjes". Lege agendadagen zijn op de telefoon één regel.
- Homepage: drie vragen om zelf te proberen (`lib/landing/tryIt.ts`), vaste zinnen, er wordt niets opgeslagen.

## v216 — dagelijkse oefeningen voor Duits (wens eigenaar 28 en 29 december 2026)
- Zelfde opzet als Engels: 66 onderwerpen (A1 tot en met C1) met 792 vaste zinnen, nr 10001-10792, en 100 zinnen bij woorden, nr 10851-10950 (`lib/wordex/bankDe.ts`). Werkwoordsvormen: `lib/wordex/deverb.ts`. Geen AI, geen kosten. Twee keer door Claude nagelezen, niet door een moedertaalspreker.
- `DE_ON` in `lib/wordex/topics.ts`; `false` verbergt Duits voor iedereen. SQL: `supabase/v216.sql` (na v195), alleen nieuwe rijen in `practice_topics`. Een leerling ziet niets zolang de oefeningen voor die leerling uit staan.
- Lesfouten: `topicOfDe` in `lib/wordex/mistakesDe.ts` kijkt eerst naar de naam van de fout en daarna naar de woorden die veranderden, omdat namen als "Naamvallen" en "Voorzetsels" te breed zijn. Drie nagemaakte lessen in `tests/fixtures/lesfouten/de*.txt`.
- Een vergeten umlaut (er fahrt, Bucher) is in het Duits een echte fout (`accentReal` in `lib/exercise.ts`); ss voor ß en ue voor ü zijn goed.
- Zelfstandige naamwoorden staan met hun lidwoord op de kaart en in de woordenlijst (`listed`). Vertaalspel: een woord is ook goed zonder lidwoord, nu voor alle talen (`SMALL_WORD` in `lib/quiz.ts`).
- Een andere vorm in een antwoord van meer woorden (konnten Sie in plaats van könnten Sie) telt niet meer als typefout; geldt voor alle talen.
- Spelletjes op de oefenpagina krijgen hun woorden en zinnen uit `gameBank.ts` (v218). Bij "Fouten verbeteren" heeft Duits nog geen vaste zinnen: eerst nakijken, dan pas in `CHECKED`. In het klaslokaal gebruiken 30 Seconds, Taboe en Flashcards alleen de eigen woorden van de leerling.

## v215 — Spaans (29 december 2026)
Wens eigenaar: dezelfde dagelijkse oefeningen voor alle talen, en de spelletjes en lesfouten getest met verzonnen lessen. Geen AI.
- `lib/wordex/bankEs.ts`: 65 onderwerpen (A1 t/m C1), zinnen 9001-9780, woordzinnen 9801-9950. Vormen: `lib/wordex/esverb.ts`. Aan/uit: `ES_ON` in `topics.ts`.
- Algemeen Spaans (Spanje en Latijns-Amerika), geen vosotros of vos. Nagelezen door Claude, niet door een moedertaalspreker.
- Lesfouten: `topicOfEs` in `lib/wordex/mistakes.ts` zoekt het grammaticaonderwerp bij een fout. Vier verzonnen lessen met 128 fouten staan in `tests/fixtures/lesfouten/es*.txt`.
- Spelletjes: v218 vult ze met de vaste zinnen (`lib/wordex/gameBank.ts`). Erbij in v215: grammatica in de meerkeuzequiz (drie keuzes), geen verkeerde werkwoordsvorm goedkeuren om een accent (hablo, habló), en vaste zinnen bij "Fouten verbeteren" voor Engels en Spaans. Daar staan alleen zinnen die op zichzelf fout zijn: onderwerpen waar het andere woord ook kan staan in `MEANT`, losse zinnen in `ALSO_FINE`. Voor een nieuwe taal eerst nakijken, dan pas in `CHECKED` zetten.
- SQL: `supabase/v215.sql` (na v195). Zonder die SQL kan de docent de Spaanse onderwerpen niet opslaan.

## v217 — Dagelijkse oefeningen Frans (29 december 2026)
Wens eigenaar: dezelfde dagelijkse oefeningen voor alle talen. Geen AI: alles staat vast in de code.
- 64 onderwerpen van A1 tot en met C1, 768 zinnen (11001-11768) en 150 woordzinnen (11801-11950) in `lib/wordex/bankFr.ts`. Vrij tot 11999.
- `lib/wordex/frverb.ts` maakt de werkwoordsvormen; een test vergelijkt elk antwoord daarmee. `lib/wordex/mistakesFr.ts` zoekt het onderwerp bij een lesfout, ook als het verslag alleen een brede naam geeft.
- Zelfstandige naamwoorden staan in lijsten en op kaarten met hun lidwoord (`listed`). Zonder lidwoord typen is ook goed.
- `soeur` telt als `sœur`. Een vergeten accent is een tikfout: nog een keer proberen.
- `slip` in `check.ts`: een andere vorm in een antwoord van meer woorden (te lève voor me lève) is geen tikfout. Geldt voor alle talen.
- Vier nagemaakte lessen in `tests/fixtures/lesfouten/fr*.txt`.
- "Fouten verbeteren" krijgt ook Franse vaste zinnen. Alle foute zinnen zijn gelezen; wat op zichzelf goed Frans is staat in `ALSO_FINE` of `MEANT` (`gameBank.ts`).
- SQL: `supabase/v217.sql` (na v195), alleen nieuwe onderwerpen. Nog niet nagekeken door een moedertaalspreker.

## v218 — Lesfouten en spelletjes getest (29 december 2026)

Wens eigenaar: per taal een nagemaakte les met grammaticafouten, die goed terugkomen, en alle oefeningen en spelletjes nakijken.
- Twaalf nagemaakte lessen (nl, pt, en) in `tests/fixtures/lesfouten/`. De stap waarin OpenAI de fouten uit de opname haalt is nagebootst, alles daarna is de echte code.
- `lib/analysis/core.ts`: het verslag bewaart nu ook de eigen naam van de fout (`rule`) en de hele zin (`said`). Oude verslagen hebben die velden niet en blijven werken.
- `lib/wordex/mistakes.ts`: `topicOf` kijkt ook naar de veranderde woorden; `ownMistakes` kiest wat er terugkomt.
- `lib/practice.ts`: ronde "Fouten verbeteren" met de hele zin, en eerst wat fout ging, dan wat nog nooit gevraagd is.
- `lib/wordex/gameBank.ts`: spelletjes voor talen zonder eigen woordenbank. `bankIn` (meanings.ts): betekenissen in de taal van de leerling.
- Geen SQL en geen AI.

## v219 — Meldingen in de iPhone-app (29 december 2026)

Wens eigenaar: meldingen voor een les die eraan komt, om een les te plannen en voor de dagelijkse oefeningen.
- `lib/notices.ts` bepaalt wat en wanneer, `components/AppNotices.tsx` haalt de gegevens op en `mobile/src/app.ts` geeft ze aan de iPhone. De telefoon plant ze zelf: geen server, geen SQL, geen kosten. Op de website gebeurt er niets.
- Les: een dag en een half uur van tevoren (ook voor de docent). Les plannen: 2 en 9 dagen na de laatste les als er geen nieuwe is. Oefenen: elke dag op de gekozen tijd, niet als het al gedaan is, wie de app niet opent krijgt ze steeds minder vaak en na 14 dagen niet meer.
- De meldingen worden opnieuw gemaakt als de app opent of naar de achtergrond gaat. Wordt een les verzet terwijl de app dicht blijft, dan klopt de melding pas weer na het openen. Direct bericht bij een wijziging vraagt pushberichten via Apple en een server.
- Geen namen in de tekst, want die kan op een vergrendeld scherm staan.

## v220 — Zelf aanbevolen grammatica in de dagelijkse oefeningen zetten (wens eigenaar 29 december 2026)

- Kaart "Aanbevolen om te oefenen" bij het werk van een leerling (`components/TopicAdvice.tsx`) is niet meer leeg: eerst onderwerpen met minder dan 70% goed, dan fouten uit de les, dan onderwerpen van het niveau die nog niet goed gaan (`lib/topicPick.ts`). Samen hoogstens drie.
- De kaart laat zien wat er in de dagelijkse oefeningen zit. De docent haalt daar iets weg of kiest zelf een onderwerp per niveau. Hoogstens drie; bij een vierde vraagt de kaart welk onderwerp eruit mag.
- Een naam uit huiswerk of de leerlijn krijgt het bijbehorende onderwerp van de dagelijkse oefeningen (`dailyTopic`). Heet dat anders, dan staat de naam op de knop.
- Staan de vaste zinnen uit, dan kiest de kaart uit de leerlijn en maakt de AI de vragen, zoals daarvoor.
- Geen SQL en geen AI-aanroep voor de aanbevelingen.

## v221 — Een zin verbeteren door op de fout te tikken (wens eigenaar 29 december 2026)

- De hele zin overtypen was te veel werk. Nu tik je op een woord en verbeter je alleen dat: zoveel woorden als nodig, ook een woord erbij, weg of naar een andere plek (`SpotFix` in `components/ExerciseBits.tsx`, `fixWords`/`fixSentence`/`fixEligible` in `lib/exercise.ts`). Vervangt v109, dat alleen bij precies een fout woord werkte.
- Overal waar je een zin verbetert: de dagelijkse vragen, "Fouten verbeteren" en huiswerk. Nagekeken wordt nog steeds de hele zin. De tweede poging gaat verder waar de eerste ophield.
- Alleen als het goede antwoord een heel andere zin is, blijft het een tekstvak.
- `lib/guess.ts` (`needsLesson`): een lesfout waarvan je het goede antwoord alleen in de les kon weten (chamá-lo / chamá-los, hem / haar, een andere tijd zonder tijdwoord) komt niet meer als vraag terug. Voor de grammatica telt de fout nog wel mee. Regels per taal, geen AI. De nagemaakte lessen in `tests/fixtures/lesfouten` blijven allemaal over.

## v222 — Alleen woorden van de lestaal (wens eigenaar 29 december 2026)

- Aanleiding: "krekel" en "trip" stonden op de flashcards van een leerling Portugees. Ze kwamen uit het lesverslag: de leerling zei ze in een andere taal en de AI zette ze bij de nieuwe woorden.
- `lib/vocab/language.ts` beslist zonder AI of een woord duidelijk bij een andere taal hoort: het wordt daar minstens tien keer zo vaak gebruikt en staat niet in het woordenboek van de lestaal (of het wordt hier bijna nooit en elders meer dan honderd keer zo vaak gebruikt). Onbekende woorden en leenwoorden blijven. Uitzonderingen: `BORROWED`. Duits heeft geen woordenboek in de lijst (licentie), alleen gebruik en onze eigen zinnen.
- De lijst `lib/vocab/languageData.ts` (ruim 200.000 woorden, 0,5 MB) is gemaakt met `scripts/build-word-languages.mjs`. Bron: FrequencyWords, CC BY-SA 4.0. Alleen op de server; de browser vraagt `/api/vocab/language` welke woorden wegblijven.
- Nieuwe woorden (canvas, lesverslag): omgedraaid als dat zeker is ("krekel = grilo"), anders weggelaten. De AI van het lesverslag krijgt één regel extra: alleen woorden van de lestaal.
- In een les wordt vaak even Engels of een andere taal gesproken. Een zin die voor minstens de helft uit woorden van een andere taal bestaat, telt niet als fout (`spokenElsewhere`); "Eu vi um trip" wel. Woorden die in beide talen bestaan (amigo, casa) en leenwoorden (meeting) blijven.
- Woorden die er al staan: niets verwijderd. Ze doen niet mee en wachten bij de docent onder "Zinnen om na te kijken" (label "Andere taal"). "Zo houden" zet ze terug. Zelf getypte woorden worden nooit beoordeeld.
- Geen SQL. Een dag die al begonnen is, houdt zijn kaarten; de volgende dag zijn ze weg. De iPhone-app heeft de pagina's zelf en heeft dus een nieuwe build nodig.

## v223 — Dagelijkse oefeningen op het hele scherm (wens eigenaar 29 december 2026)

- `<Nav focus>` verbergt menu, bovenbalk en onderbalk. `components/PracticeMode.tsx` is het oefenscherm: kop, pijltje terug, vorig antwoord, kleur per ronde (`toneOf`).
- Het pijltje vraagt "Wil je echt teruggaan?". De dagelijkse oefeningen gaan later verder waar je was; een gemengde oefening en "Nog een keer doen" beginnen opnieuw, en dat staat er dan bij. Na de laatste ronde gaat het pijltje meteen terug.
- "Vorig antwoord" is alleen kijken: niets verandert aan het antwoord of de score. Een nieuw spel dat `recordItem` gebruikt doet vanzelf mee. Na verversen is het leeg tot het volgende antwoord.
- Toetsenbord op de iPhone: de pagina zelf schuift niet meer, alleen het deel onder de kop. Velden hebben letters van 19px, want iOS zoomt in op kleinere. Oefeningen staan op een telefoon daarom bovenaan en niet in het midden.
- Een andere taal kies je op Oefenen, niet meer op het oefenscherm zelf.
- Geen SQL en geen AI.

## v224 — De pagina past op het iPhone-scherm, menu open met een veeg (wens eigenaar 29 december 2026)
- iOS zoomt in op een veld met letters kleiner dan 16px en blijft daarna ingezoomd: de pagina schuift dan opzij. In `app/style.css`
  (onderaan) hebben alle velden op een telefoon nu minstens 16px. Maak velden dus niet kleiner; overloop niet verbergen maar oplossen.
- `lib/sideSwipe.ts`: vegen vanaf de linkerrand (36px) opent het menu, terugvegen sluit het. Alleen waar de balk beneden (`.bottomnav`, v228) zichtbaar is, dus
  niet in de oefenmodus (v223) en niet in het klaslokaal. De pagina's zitten in de iPhone-app: na een wijziging is een nieuwe build nodig.

## v225 — Kort beginscherm in de iPhone-app (wens eigenaar 29 december 2026)

- Wie niet is ingelogd ziet in de app `components/AppStart.tsx`: het vult het hele scherm, scrolt niet en heeft twee knoppen: Account aanmaken en Inloggen. Hoe (Google, Apple, e-mail, wachtwoord) staat op de stap erna, met daar ook de voorwaarden.
- Alleen in de app (`nativeApp()`). De homepage en de inlogpagina van de website zijn hetzelfde gebleven.
- De versie staat niet meer op dit scherm, wel bij Instellingen na het inloggen.
- De strook met tijd, wifi en batterij hoort nu bij de app: de pagina's lopen erachter door (`viewportFit:'cover'` alleen in de app, `contentInset: never`). Wat bovenaan of onderaan staat houdt afstand via `.in-app` onderaan `app/style.css`. Een nieuw vast element aan de rand heeft daar ook een regel nodig. De app staat vast op licht, zodat de tijd donker blijft op de lichte pagina.
- `useStill` uit het oefenscherm (v223) houdt de pagina stil, ook met het toetsenbord open.
- Geen SQL en geen AI. Pas te zien na een nieuwe build in TestFlight.

## v226 — Geen zinnen op flashcards (wens eigenaar 29 december 2026)

- Aanleiding: "em quais estados" stond op een flashcard. Op het canvas staat ook weleens een zin of een stuk daarvan met de vertaling erachter, en alles van drie woorden ging door.
- `vocabUnit` in `lib/vocab/unit.ts` is nu streng: drie woorden of meer mogen alleen in de vorm van een woordenboek (dar um jeito, fim de semana, af en toe) of als vaste uitdrukking uit `lib/vocab/expressions.ts`. Een groep die begint met een voorzetsel, vraagwoord of telwoord moet ook in die lijst staan. Voor alle zes de talen, zonder AI.
- Heeft het lesverslag of de controle van het canvas iets een uitdrukking genoemd, dan blijft dat meestal staan. "Welke" en "hoeveel" zijn altijd een stuk van een vraag.
- Een uitdrukking die ten onrechte wegblijft: toevoegen aan `KNOWN` in `expressions.ts`, of de docent kiest "Zo houden".
- Niets verwijderd: deze woorden wachten bij de docent onder "Zinnen om na te kijken". De leerling ziet ze niet meer in de lijst. Zelf getypte woorden blijven.
- Geen SQL en geen extra AI-aanroepen. De iPhone-app heeft een nieuwe build nodig.

## v227 — Oefenen simpel (wens eigenaar 30 december 2026)
- Op Oefenen staan alleen nog de dagelijkse oefeningen en de oefeningen die klaarstaan. Open huiswerk staat er alleen als het er is. "Voor jou klaar"
  (`components/ForYou.tsx`) is weg; "Zelf oefeningen laten maken" staat niet meer op de pagina.
- Een knop "Oefenen" bij één onderwerp (Voortgang, les, leerlijn) gebruikt nog `?onderwerp=` en opent die oefeningen alleen, met "Terug naar Oefenen".
- Alle kaarten zijn even breed, ook als de laatste alleen op een rij staat. Geen SQL, geen AI, niets verwijderd uit de database.

## v228 — Eén menu op de telefoon (wens eigenaar 30 december 2026)

- Op een telefoon stonden twee menu's: een knop linksboven en de balk beneden. Alleen de balk beneden is er nog. Linksboven staat het logo (naar Overzicht).
- Leerling: Overzicht, Oefenen, Mijn lessen, Agenda en Meer (`BAR` in `components/Nav.tsx`). Docent: Dashboard, Agenda, Leerlingen, AI en Meer.
- Meer, of een veeg vanaf links, opent het zijmenu. Wat al in de balk staat, staat daar op een telefoon niet nog een keer (`.in-bar`). Meer is gekleurd als de open pagina daaronder valt.
- De bovenste balk blijft op een telefoon bovenaan de pagina staan en schuift weg bij het scrollen. In de app houdt een effen strook (`.main:before`) tekst weg achter de klok.
- De balk beneden schoof aan het einde van de pagina 34pt omhoog. Dat was de ruimte van `contentInset: always` (t/m build 8); v225 zette die op `never`. `overscroll-behavior:none` op `.in-app` haalt ook het doorveren weg.
- Op de computer is niets veranderd. Geen SQL en geen AI. In de iPhone-app pas te zien na een nieuwe build.

## v229 — Berichten over het hele scherm en mooier (wens eigenaar 29 december 2026)

- Op een telefoon en tablet (tot 900px) vullen de berichten het hele scherm; op de computer blijft het een paneel rechts. Zelfde opmaak: mintgroene kop (in de app ook achter de klok) met de lijst of het gesprek als wit blad eronder.
- Lijst: grotere foto's, een vaste kleur voor wie geen foto heeft (`tint`), en de tijd of datum van het laatste bericht. Gesprek: "Vandaag" en "Gisteren", eigen berichten donkergroen, en een begroeting als er nog niets is gestuurd.
- Blokkeren staat nu als rond icoon in de kop van het gesprek. Dat en het vlaggetje (melden) moeten blijven: regel van de App Store.
- `useKeys` (uit `useStill`, `components/PracticeMode.tsx`) laat het schrijfveld boven het toetsenbord staan. Het nieuwste bericht blijft in beeld.
- Geen SQL en geen AI. In de iPhone-app pas te zien na een nieuwe build.

## v230 — Leerlingpagina van de docent mooier en rustiger, met geplande lessen (wens eigenaar 29 december 2026)

- Geplande lessen (`components/PlannedLessons.tsx`): de volgende les groot, daaronder de rest. Op Home de eerste vier, onder Lessen allemaal. Een les samen met broer of zus telt mee. Tikken opent de les in de agenda; Les plannen opent het formulier met deze leerling al gekozen (`/agenda?nieuw=1&leerling=…`). Geïmporteerde Preply-lessen staan er niet bij.
- Bovenaan staan alleen naam, niveau, taal en de knoppen Les starten, Canvas en Instellingen. Achter Instellingen: e-mailadres, lestaal, lesprijs, pakketten, uitnodigingslink en leerling beheren. Is de leerling nog niet gekoppeld, dan blijft Uitnodigingslink in beeld.
- Home: cijfers in één strook; grammatica, doelen en notities en grafieken zijn ingeklapt.
- Woorden: eerst de lijst. Toevoegen, filters en instellingen zitten elk achter een knop. Per woord alleen woord, betekenis en (computer) status; het pijltje toont de rest. Voorstellen en woorden om goed te keuren blijven altijd in beeld. De woordenlijst van de leerling is niet veranderd.
- Leerlijn: niveau, filters en meerdere tegelijk aanpassen achter één knop.
- Er is geen functie weg en geen instelling veranderd. Een nieuwe instelling op deze pagina hoort achter een van deze knoppen.
- Geen SQL en geen AI. De iPhone-app heeft een nieuwe build nodig.

## v231 — Lessen van de leerling in de agenda, koppelingen ingeklapt (wens eigenaar 29 december 2026)

- "Mijn lessen" is weg uit het menu en als tabblad. Een les die voorbij is, opent vanuit de agenda een eigen pagina (`/agenda?student=…&verslag=…`, `components/StudentLesson.tsx`): wat er behandeld is, de woorden, huiswerk en oefenen. Terug = dezelfde dag in de agenda.
- `pairLessons` in `lib/lessonBook.ts` koppelt lespagina's aan afspraken. Een les die nooit in de agenda stond, staat op zijn eigen dag. Een les zonder verslag heeft dezelfde pagina, zonder samenvatting. "Eerdere lessen" onder de dagen is de lijst met alles, ingeklapt.
- Tijd en betaling van een voorbije les: "Afspraak bekijken" op de lespagina. Geplande en geannuleerde lessen openen het venster zoals voorheen.
- Oude links (`/mijn-profiel?tab=lessen`) gaan naar de agenda. In de balk op de telefoon kwam Voortgang op die plek; Woorden, Huiswerk, Bord en Opnames staan bij de taal (onder Meer).
- Onder de agenda is alles een ingeklapte regel (`components/AgendaFold.tsx`), voor docent en leerling. De panelen van Google, Preply en Apple blijven geladen als hij dicht is, want ze synchroniseren bij het openen van de agenda. De regel noemt eerst een koppeling die niet werkt (`lib/agendaLinks.ts`).
- De docentkant van Lessen is niet veranderd. Geen SQL en geen AI.

## v232 — Dagelijkse oefeningen laden sneller, en zeggen het als het niet lukt (melding eigenaar 30 december 2026)

- Het laadrondje werd sinds v223 over de hele breedte uitgerekt (dunne draaiende lijnen). Het heeft weer zijn eigen maat, en in de oefenmodus staat nu overal hetzelfde wachtkaartje (`Waiting` in `components/PracticeMode.tsx`).
- Het wachten kwam doordat alles na elkaar werd geladen, ook ontbrekende betekenissen die de AI nog moest maken (dat mag een minuut duren). Nu gaat alles tegelijk en wacht de leerling hooguit 4 seconden op betekenissen (`GLOSS_WAIT`). De AI maakt ze gewoon af en bewaart ze voor de volgende keer; zolang geldt de opgeslagen betekenis of de vertaling. Er is geen extra AI-aanroep.
- Een dag die al gepland is, begint meteen en wacht niet meer op de woordenlijsten (behalve de quiz).
- Mislukt het laden, dan staat er een melding met "Opnieuw proberen". Duurt het langer dan 10 seconden, dan verschijnt die knop onder de balk. Zonder verbinding worden niet meer de oude vragen gepland.
- Geen SQL. De iPhone-app heeft een nieuwe build nodig.

## v233 — Geen dubbel woord tussen haakjes, uitleg in de gekozen taal (melding eigenaar 30 december 2026)

- "Trouxe ___ prova para a aula. (prova)" en "Quero ___ ver hoje. (ver)": deze vragen zijn door de AI gemaakt. Het woord tussen haakjes stond al in de zin en had niets te maken met het gevraagde woord. `lib/tidyFill.ts` haalt het weg als het gevraagde woord een lidwoord, voorzetsel, voornaamwoord of zoiets is, in alle zes de talen. De vakjes werkwoord, tijd en persoon verdwijnen dan ook. Gebeurt bij het tonen, dus ook bij een dag die al klaarstond. Nieuw huiswerk krijgt hetzelfde.
- "a prova" en "uma prova" kunnen allebei: bij een lidwoord staat er nu "(bepaald lidwoord)" of "(onbepaald lidwoord)", behalve als dat het antwoord verraadt.
- Vragen waarin de spreker zichzelf ziet, helpt of belt ("Quero me ver hoje"), en vragen met uitleg in een andere taal dan gekozen, worden geweigerd: nieuwe worden niet bewaard, opgeslagen vragen niet meer gekozen. De AI krijgt dezelfde regels mee.
- Alleen duidelijke gevallen worden herkend; een vreemde zin van een andere soort kan nog voorkomen. De eigen vaste zinnen zijn allemaal nagelopen (test).
- Geen SQL en geen extra AI-aanroepen per dag. De iPhone-app heeft een nieuwe build nodig.

## v234 — Rare zinnen eruit, ook die uit een lesopname (wens eigenaar 30 december 2026)

- "Quero me ver": zo'n zin wordt wel eens gezegd in een les, maar moet niet zo terugkomen. De lesanalyse geeft bij elke fout nu ook aan of de zin, met de verbetering erin, een goede oefenzin is (`odd` in `ChunkSchema`). Geen extra aanroep, wel een extra veld in dezelfde.
- `lib/oddSentence.ts` beslist. Verslagen van vóór v234 hebben het veld niet; daar herkent de code alleen duidelijke gevallen: jezelf zien, helpen of bellen (zes talen), gestotter ("eu eu") en een zin die halverwege stopt.
- Zo'n zin komt niet in "Fouten verbeteren", niet in de dagelijkse vragen en is geen voorbeeld voor huiswerk. De fout blijft in het verslag staan en telt mee voor het onderwerp, dat met andere zinnen wordt geoefend.
- De docent ziet erbij "rare zin, wordt niet geoefend". Wie de zin verbetert, laat hem weer meedoen.
- Alle vaste Nederlandse en Portugese zinnen zijn nagelezen. Raar waren alleen de ingebouwde werkwoordzinnen in `lib/grammar.ts`, waar één zin bij elke persoon en tijd moest passen ("Jij ziet elke dag mijn vrienden", "Você vê meus amigos", "Mijn ouders maken elke dag huiswerk"). Die hebben een ander vervolg gekregen; de sleutels zijn gelijk gebleven.
- Test: `tests/unit/v234.test.mjs` met nagemaakte lessen in `tests/fixtures/rarezinnen/`. Of de AI het veld goed invult, is niet met een echte opname getest.
- Geen SQL. De iPhone-app heeft een nieuwe build nodig.

## v235 — Een bestand staat meteen in de les, en je scrolt erdoorheen (wens eigenaar 30 december 2026)

- "15 slides geladen", maar er kwam niets in beeld. Twee oorzaken. Bij de leerling ging het paneel nooit vanzelf open (alleen een stipje). En bij de docent ging het paneel weer dicht als het openen van het bestand het delen van het scherm beëindigde.
- Nu gaat het paneel bij allebei open zodra het bestand geladen is, ook bij een leerling die later binnenkomt. Sluit de docent het, dan sluit het ook bij de leerling.
- Alle pagina's staan onder elkaar en je scrolt met muis, trackpad of vinger. Een liggende slide past in zijn geheel, een staande pagina (A4) krijgt de breedte. De pijltjes springen per pagina.
- De leerling volgt de docent naar dezelfde plek, ook op een ander schermformaat. De leerling mag zelf scrollen; dat verandert niets bij de docent. Zodra de docent weer scrolt, volgt de leerling weer. Zoomen blijft ieder voor zich.
- Tekenen werkt per pagina, met dezelfde sleutels als voorheen, dus bewaarde aantekeningen blijven.
- De leerling krijgt de pagina's als plaatjes, één voor één en alleen als er niets anders wacht: eerst rond de docent (12 pagina's voor en na). Een pagina verder weg vraagt de leerling op (`slneed`). Nieuwe berichten: `sldoc`, `slopen`, `slpos`, `slneed`; de oude (`slide`, `chunk`, `show`) zijn gelijk.
- Alleen pdf. PowerPoint: Bestand, Opslaan als, PDF.
- Getest met docent en leerling in twee browservensters met nagemaakte camera's (computer en telefoonformaat), niet in een echte les.
- Geen SQL en geen AI. De iPhone-app heeft een nieuwe build nodig.

## v236 — Huiswerk waarin de vraag zelf fout was (melding eigenaar 30 december 2026)

- Vijf vragen in "Oefeningen Nederlands A1" (23 december) klopten zelf niet. Oorzaak: tot v163 (26 december) maakte ook het lesverslag huiswerk (`origin = 'ai_analysis'`), zonder één controle. Dat was herkenbaar aan een meerkeuzevraag met twee opties en 12 vragen (3 per soort fout). De huiswerkmaker (`/api/ai/exercises`) controleert wel, maar vier van de vijf fouten had de code daar ook niet zeker tegengehouden.
- `lib/homework/fair.ts` (geen AI, zes talen): twee goede opties, een antwoord waarmee de zin fout wordt ("zou gaan ik"), een voorwaardelijke vorm op A0/A1, een uitleg over -e bij een antwoord zonder -e (alleen Nederlands), en een verbeterzin waarin alleen een hoofdletter fout is. Zo'n vraag komt niet in nieuw huiswerk. De opdracht aan de AI en de tweede controle noemen deze gevallen ook; er is geen extra aanroep.
- Huiswerk dat al klaarstaat: bij een vraag over lidwoorden telt "Het" ook goed naast "Dit" (`alsoRight`), en een uitleg die het antwoord tegenspreekt wordt niet getoond. Alleen bij het oude huiswerk zonder controle wordt een onduidelijke vraag overgeslagen (`skipOld`): hij telt niet mee en de docent ziet "Overgeslagen". Zulke vragen komen ook niet meer terug in de dagelijkse oefening.
- Bewaard huiswerk en bewaarde beoordelingen veranderen niet. De docent kan een oud antwoord zelf goed rekenen met "Beoordeling aanpassen".
- Test: `tests/unit/v236.test.mjs`. De zes vaste zinnenbanken (4756 zinnen) zijn door dezelfde controle gehaald om vals alarm te vinden. Niet met echte AI getest.
- Geen SQL. De iPhone-app heeft een nieuwe build nodig.

## v237 — Eén goed antwoord en oefenen met de echte grammaticafouten (wens eigenaar 30 december 2026)

- Alle vaste vragen in zes talen zijn door Claude nagelezen (3265 keuzevragen, ongeveer 1600 invul- en volgordevragen en de ingebouwde Nederlandse en Portugese grammaticavragen in `lib/grammar.ts`). Ruim 50 keuzevragen hadden een tweede goed antwoord ("Mijn zoon verveelt ___": zich, maar ook me); die kregen een andere afleider of zin. Bij 15 volgordevragen ontbraken goede volgordes. De nummers zijn gelijk gebleven; vragen die al klaarstaan volgen de nieuwe tekst.
- Vragen van de AI: `moreRight` (`lib/dailyAi.ts`, met `articleOpen` en `tenseOpen` uit `lib/guess.ts` en de controles van `lib/homework/fair.ts`) weigert een vraag met twee goede antwoorden, ook als hij al bewaard is. Hij wordt dan niet getoond en niet verwijderd. Op de 3265 nagelezen vragen slaat de controle 17 keer onterecht alarm. De opdracht aan de AI en aan de nakijker noemt de gevallen; geen extra aanroep, wel kan een leerling vaker nieuwe vragen nodig hebben.
- Fouten uit de les: `heardWrong` houdt verkeerd verstane woorden eruit (ook bij de aanbevolen grammatica en de dagvragen), `ownMistakes` geeft de regel mee en laat woordkeuze weg, `withRule` zet na elke fout een vaste zin over dezelfde regel. In de dagelijkse ronde hoogstens drie fouten met hun zin.
- Beperkt: scheidbare werkwoorden krijgen geen zin na de fout (die zinnen hebben twee plekken). Een verschil dat je niet hoort maar dat de leerling wel fout doet, valt ook weg.
- Test: `tests/unit/v237.test.mjs` en de nagemaakte lessen in `tests/fixtures/lesfouten/`; de laatste ronde is in zes talen nagespeeld in de browser met nagemaakte gegevens. Niet met echte AI of een echte opname getest.
- Geen SQL. De iPhone-app heeft een nieuwe build nodig.

## v238 — Openingsscherm en soepel van pagina naar pagina (wens eigenaar 30 december 2026)

- Bij het openen kwamen er vier verschillende beelden na elkaar (wit, donkergroen met een draaicirkel, licht, een pagina vol draaicirkels). Nu is er één openingsscherm (`components/Splash.tsx`): het logo, de naam eronder, en daarna meteen een gevulde pagina. (Hoe lang het blijft staan: zie v246.)
- De iPhone tekent zelf hetzelfde logo op dezelfde plek (`LaunchScreen.storyboard`, `LaunchLogo`). Dat beeld blijft staan tot de pagina het logo heeft overgenomen (`@capacitor/splash-screen`, nieuw pakket van Capacitor zelf). Eerst verdween het na 4 seconden vanzelf; op een heel trage nagebootste iPhone gaf dat een leeg scherm, dus nu wacht het op de pagina.
- Elke pagina bouwde zijn eigen menu, bovenbalk en onderbalk opnieuw op. Die blijven nu staan (`NavHost` in `components/Nav.tsx`, in `app/layout.tsx`); alleen de pagina wisselt. Het klaslokaal, de openbare pagina's en het inloggen doen hier niet aan mee. Een nieuwe pagina met menu: zet het adres in `HOSTED`.
- Terug naar een pagina die al eens open was: die staat er meteen, met wat er de vorige keer stond, en wordt stil ververst (`lib/keep.ts`). Alleen in het geheugen, per account, en leeg zodra iemand anders inlogt. De eerste keer dat een pagina opent, moet hij nog laden.
- Een nieuwe pagina komt zacht op, het vakje in de onderbalk schuift mee, en een draaicirkel verschijnt pas na 0,3 seconde. Wie op de telefoon "Verminder beweging" aan heeft, krijgt geen beweging.
- Geen SQL en geen AI. De iPhone-app heeft een nieuwe build nodig.

## v239 — Zien hoeveel je aan een leerling hebt verdiend (wens eigenaar 30 december 2026)

- Op de leerlingpagina van de docent (Overzicht) staat naast lessen, woorden, huiswerk en laatste les nu ook "verdiend". De leerling krijgt dit niet te zien.
- Het is de waarde van alle gegeven lessen, vanaf de eerste les, met dezelfde regels als "Lessen gegeven" bij Betalingen (`earnedFrom` in `lib/finance.ts`): eigen prijs van de les, anders de vaste prijs, of het deel van het pakket. Geannuleerde lessen tellen niet mee. Het is dus niet hetzelfde als ontvangen geld.
- Lessen zonder prijs worden genoemd ("2 zonder prijs"). Broers en zussen hebben samen les: daar staat het bedrag van allebei, met "samen met ...".
- Zijn de bedragen op het startscherm verborgen, dan staat er "•••"; een tik laat het bedrag zien.
- Lessen via Preply tellen niet mee: die zijn niet aan een leerling gekoppeld, alleen aan een naam.
- Geen SQL en geen AI. De iPhone-app heeft een nieuwe build nodig.
- Test: `tests/unit/v239.test.mjs`.

## v240 — Woordenlijst en kladblok in het canvas (wens eigenaar 30 december 2026)

- Nieuwe woorden komen niet meer uit de opname (het lesverslag), maar uit het canvas. Het verslag merkt bekende woorden nog wel als moeilijk. Oudere verslagen (lessen tot en met 30 december, `NO_RECORDED_WORDS` in `lib/vocab/unit.ts`) blijven hun woorden tonen, en bestaande woordenlijsten veranderen niet.
- Boven in het canvas staat een inklapbare woordenlijst. De docent typt een woord en de betekenis komt vanzelf; "de kaas = cheese" in één keer kan ook. Het is dezelfde centrale lijst (`vocab_items`, bron `teacher`), dus de woorden komen vanzelf terug in de dagelijkse oefeningen, flashcards en spelletjes. Tabblad "Herhalen": hoogstens 15 woorden uit eerdere lessen die aan de beurt zijn. "Oefenen" verbergt de betekenissen bij de leerling; de docent tikt op een woord om hem te tonen. Dat telt niet mee in de herhaling.
- Een zin komt niet in de lijst. De docent kan hem in het kladblok zetten of toch als uitdrukking toevoegen. Het kruisje staat alleen bij woorden die vandaag gemaakt zijn.
- Onder in het canvas staat een inklapbaar kladblok, per pagina bewaard (`page.kb`). Docent en leerling typen er tegelijk in; de wijzigingen worden samengevoegd (berichten `kb` en `kbop`). Uit het kladblok komen geen woorden. Het lesverslag leest het wel mee.
- Open of dicht bij de docent geldt ook bij de leerling. De leerling mag het zelf anders zetten.
- Woorden uit de gewone tekst op het canvas blijven ook in de lijst komen; dat is per leerling uit te zetten bij de woordenlijst.
- PeerJS weigert lijsten die op de pagina om het klaslokaal heen gemaakt zijn. Maak een lijst voor de leerling daarom in het klaslokaal zelf (zie `tests/unit/v240.test.mjs`).
- Code: `lib/classroomWords.ts` en het blok v240 in `public/legacy/index.html`. Test: `tests/unit/v240.test.mjs`, `tests/db/v240.test.mjs`, en docent en leerling in twee browservensters met nagemaakte camera's (computer en telefoonformaat). Niet in een echte les en niet met echte AI getest.
- Geen SQL. AI: één kleine vertaling per nieuw woord zonder betekenis; de woordcontrole na een lesverslag is weg. De iPhone-app heeft een nieuwe build nodig.

## v241 — Alleen de woordenlijst boven in het canvas geeft woorden (wens eigenaar 31 december 2026)

- Gewone tekst op het canvas is alleen voor uitleg en komt niet meer in de woordenlijst, net als het kladblok, tekeningen en opnames. Dat geldt voor alle leerlingen en alle talen, dus het vinkje per leerling (v148) is weg. Ook weg: het ophalen twee minuten na het typen, na het lesverslag, en de knoppen ervoor in het canvas, de woordenlijst en de spelletjes.
- "Woorden uit deze pagina" (AI-knop in het canvas) blijft: die maakt alleen een gesorteerde lijst op een nieuwe pagina.
- Woorden die al in de lijst staan of nog op goedkeuring wachten, blijven. De keuze "eerst goedkeuren / direct toevoegen" is weg, omdat er geen woorden meer door AI gevonden worden.
- Huiswerk met woorden van het canvas gebruikt nu ook de woorden die in de woordenlijst zijn getypt (dat ontbrak in v240).
- Een klaslokaal dat nog openstond vraagt soms nog om woorden; `/api/vocab/detect` geeft dan niets terug en gebruikt geen AI. Die route vult alleen nog Nederlandse woordvormen aan.
- Geen SQL. Minder AI: het herkennen van canvastekst is weg. Test: `tests/unit/v241.test.mjs`. De iPhone-app heeft een nieuwe build nodig.

## v242 — Knoppen op dezelfde plek (wens eigenaar 31 december 2026)

- Docent en leeromgeving hebben dezelfde plekken, in het menu op de computer en in de balk op de telefoon: Dashboard eerst (bij de leerling heette dat Overzicht) en Agenda als derde, in het midden van de balk. Docent: Dashboard, Leerlingen, Agenda, AI, Meer. Leerling: Dashboard, Oefenen, Agenda, Voortgang, Meer.
- De AI-assistent zit ook op de pagina van een leerling (knop AI). Daar staat die leerling al gekozen; dat geldt ook voor de knop in de balk als je op die pagina bent.
- In de iPhone-app was het stuk achter de klok een witte strook. Nu loopt het scherm door tot boven: de bovenste balk heeft geen eigen kleur meer, en wat omhoog schuift vervaagt achter de klok zodat de tijd leesbaar blijft (`.main:before`). Alleen in de app.
- Geen SQL en geen nieuwe AI-aanroepen. De iPhone-app heeft een nieuwe build nodig.

## v243 — Huiswerk uit de dagelijkse oefeningen, juiste datum en eerlijker nakijken (melding eigenaar 30 december 2026)

- **Datum:** de taak "Huiswerk nakijken" had een zelfbedachte deadline van drie dagen na het inleveren (23 december werd 26 december). Nu staat er "Gemaakt: 23 december" en geen deadline (`made` in `lib/tasks.ts`; ook dashboard en bel).
- **Huiswerk:** "Nieuw huiswerk geven" kiest vaste zinnen van de dagelijkse oefeningen (`lib/homework/daily.ts`, `components/DailyHomework.tsx`). De docent kiest hoogstens 4 onderwerpen en 5, 10 of 15 zinnen; de lesfouten staan vooraan. Elke zin kan eruit of vervangen worden. Geen AI. De leerling maakt het in het scherm van de dagelijkse oefeningen en kan later verder. In de opdracht staat het nummer van de zin (`wx`), dus een verbeterde zin is ook in wachtend huiswerk verbeterd.
- Ouder huiswerk en eigen concepten van de AI blijven werken. Een taal zonder vaste zinnen houdt de oude maker. "Zelf typen" en "Zelf extra oefenen" van de leerling zijn niet veranderd.
- **Nakijken:** `otherClause` en `laterRight` (`lib/homework/fair.ts`), `isFormTopic` en `nearAnswer` (`lib/nearly.ts`). Staat een antwoord op fout terwijl het nu goed of bijna goed is, dan ziet de docent dat met een knop; bewaarde cijfers veranderen niet vanzelf. De leestekst bij een open vraag staat nu ook bij de docent.
- De opdracht aan de AI die open antwoorden nakijkt, heeft een regel erbij: bij een leesvraag telt de inhoud.
- Geen SQL. Test: `tests/unit/v243.test.mjs`; geven, maken, herladen en nakijken nagespeeld in zes talen met nagemaakte gegevens. Echte AI niet getest.

## v244 — Een taak op het dashboard meteen wegstrepen (melding eigenaar 31 december 2026)

- Het vakje bij "Openstaande taken" sloeg wel op, maar daarna werden alle taken opnieuw opgehaald. Dat duurde seconden zonder dat er iets te zien was, dus het vakje leek niets te doen.
- De taak verdwijnt nu meteen, ook bij de bel en op /taken (`markTask` in `components/Tasks.tsx`). Alleen het opslaan gaat naar de database. Lukt dat niet, dan komt de taak terug met een melding. Onder de lijst staat de weggestreepte taak met "Terugzetten".
- Het vakje reageert ook op een klik vlak ernaast en toont een vinkje als je het aanwijst.
- Een automatische taak wegstrepen verandert het huiswerk of de betaling zelf niet.
- Geen SQL, geen AI. Test: `tests/unit/v244.test.mjs`. De iPhone-app heeft een nieuwe build nodig.

## v245 — Vernieuwen door te trekken, en AI niet dubbel betalen (wens eigenaar 31 december 2026)

- Trek op de telefoon of tablet boven aan een pagina naar beneden: alleen die pagina vraagt de gegevens opnieuw op (ook de tellers van de bel en berichten). De site zelf wordt niet opnieuw geladen en er wordt niets nieuws gemaakt. In de iPhone-app kon je eerst helemaal niet vernieuwen.
- Niet tijdens de dagelijkse oefeningen, met een open venster of menu, of als er in een veld nog getypte tekst staat (die zou weg zijn).
- Dagelijkse vragen met AI (alleen voor leerlingen bij wie de woordoefeningen uit staan): die stonden al één keer per dag vast in de database. Na een mislukte poging mocht het nog een keer; dat gebruikt nu alleen wat er al is. Vaste zinnen gebruiken geen AI.
- Betekenissen van eigen woorden (`/api/vocab/gloss`): een woord waarvoor de AI niets bruikbaars gaf ("hotel" = "hotel", of een uitleg in het Engels) werd bij elk bezoek opnieuw gevraagd. Nu wordt er altijd iets opgeslagen, en twee gelijke vragen tegelijk worden er één.
- Een nieuwe pagina die bij het openen AI gebruikt, moet het antwoord eerst opslaan: vernieuwen opent de pagina opnieuw.
- Code: `lib/pull.ts`, `components/PullRefresh.tsx`, `NavHost` in `components/Nav.tsx`. Geen SQL. De iPhone-app heeft een nieuwe build nodig.

## v246 — Het openingsscherm laat je niet wachten (vraag eigenaar 31 december 2026)

- Het logo hield het laden niet op, maar bleef staan voor een pagina die er al was: in de app minstens 1,3 seconde, en overal tot 1,5 seconde voor de cijfers. De vaste tijd is weg en het wachten op cijfers is hooguit 0,3 seconde (`components/Splash.tsx`). Cijfers die later komen, vullen zich in op de pagina zelf.
- De beweging van het logo en het verdwijnen zijn korter. Geen SQL en geen AI. De iPhone-app heeft een nieuwe build nodig.

## v247 — Proeflestijden zijn de beschikbaarheid (wens eigenaar 31 december 2026)

- Er was een aparte lijst tijden voor proeflessen. Nu gelden de tijden van "Beschikbaarheid instellen" in de agenda voor leerlingen én voor proeflessen op de website. De pagina Proeflessen toont ze en opent hetzelfde venster.
- Lessen, Preply en geblokkeerde tijden gaan er nog steeds af, de pauze voor en na een proefles blijft, en "Vrije dagen" blijft alleen voor proeflessen.
- De tijdzone volgt de beschikbaarheid. De oude proeflestijden blijven opgeslagen (`booking_settings.week`), maar tellen niet meer mee. Bestaande boekingen veranderen niet.
- In het venster van de beschikbaarheid staat bovenaan "Meerdere dagen tegelijk": kies de dagen, zet de tijden één keer en vul ze in. De dagen waarop je nu werkt zijn al gekozen; andere dagen veranderen niet.
- SQL: `supabase/v247.sql`, na v140. Eerst de SQL, dan de site. Geen AI. De iPhone-app heeft een nieuwe build nodig voor het nieuwe scherm; de tijden zelf kloppen meteen na de SQL.
- Test: `tests/db/v247.test.mjs`, `tests/unit/v247.test.mjs`.

## v248 — Nederlandse oefeningen getest van A1 tot en met C1 (wens eigenaar 31 december 2026)

- Getest: alle 892 vaste zinnen en 591 woorden door de nakijkcode en met de hand nagelezen; op elk niveau drie dagen dagelijkse oefeningen, alle spelletjes en "Fouten verbeteren" in de browser. Nagemaakte leerlingen, geen AI.
- Uitdrukkingen zonder vaste zin (*een afspraak maken*, *het valt mee*, *zich vergissen*) werden gevraagd zonder het eerste woordje en waren fout als je ze helemaal typte. Nu wordt de hele uitdrukking gevraagd en is het met en zonder dat woordje goed (`looseAnswers` in `lib/wordex/fixed.ts`), ook voor wat al klaarstond (`latest`). Alleen Nederlands.
- Woorden met dezelfde betekenis in dezelfde zin (*tv*, *broodje*) zijn goed; met een andere letter dan op het scherm (*ijskast*) "Goede zin, maar …" (`SAME_NL` in `session.ts`).
- Negen woorden waar bij de eerste letter ook een ander woord past (*drukke s…*: straat of stad) houden hun betekenis erbij.
- Twaalf vragen met woordvolgorde keuren nog een goede volgorde goed; bij drie bijzinnen is de volgorde met de tijd achteraan geen fout meer.
- Geen SQL, geen AI. Test: `tests/unit/v248.test.mjs`. De iPhone-app heeft een nieuwe build nodig.

## v249 — Leerling boekt binnen het betaalde tegoed, anders een voorstel (keuze eigenaar 30 december 2026)

- Een leerling kon altijd zelf boeken binnen de beschikbaarheid, ook zonder betaalde lessen. Nu staat boven de tijden hoeveel betaalde lessen er over zijn. Past de les (of de hele wekelijkse reeks) in het tegoed, dan staat hij meteen vast. Anders stuurt de leerling een voorstel.
- De database beslist (`supabase/v249.sql`): `book_lesson` weigert alles wat niet gedekt is (`NO_CREDIT`). Pakketten in minuten (v144) en tegoed in lessen (v63) tellen allebei; geplande lessen die nog van het tegoed af gaan, zijn er al van afgetrokken. Wie per les achteraf of per maand betaalt, heeft geen tegoed en stuurt dus altijd een voorstel.
- De docent ziet voorstellen boven de agenda, als taak op het dashboard en als melding. Goedkeuren plant de les(sen) meteen; is het moment intussen bezet, dan blijft het voorstel staan. Bij een antwoord krijgt de leerling een melding. De leerling kan een voorstel intrekken; hoogstens 10 tegelijk open.
- Een voorstel houdt de tijd niet vast: een ander kan dat moment nog boeken. De docent plant zelf zoals altijd, ook zonder tegoed.
- Hersteld: "Les boeken" vanaf het dashboard bleef soms laden, omdat het venster openging voordat de docent bekend was.
- Code: `components/LessonRequests.tsx`, `lib/requests.ts`, `BookingForm` in `components/Agenda.tsx`. Test: `tests/db/v249.test.mjs`, `tests/unit/v249.test.mjs`, en nagespeeld in de browser met nagemaakte gegevens (telefoon en computer).
- SQL nodig: `supabase/v249.sql`. Zonder dit bestand werkt boeken zoals eerst. Geen AI. De iPhone-app heeft een nieuwe build nodig; een oude app toont een korte tekst als er geen tegoed is.

## v250 — Testlokaal, leerling kiezen linksboven en een mooiere balk (wens eigenaar 31 december 2026)

- De knop "Klaslokaal" van de docent opent niet meer het lokaal van de laatste leerling, maar het **testlokaal** (`/klaslokaal/live` zonder leerling). Camera, microfoon, canvas, bord, bestanden en scherm delen werken er. Er is geen leerling, dus er wordt niets in de database gelezen of bewaard en niemand kan binnenkomen (`createTestBridge` in `lib/classroomBridge.ts`). Opnemen, notities, AI, spelletjes en de leerlinglink staan daar uit. "Les starten" bij een leerling of in de agenda opent nog steeds meteen dat lokaal. Voor een leerling verandert er niets.
- Linksboven in elk klaslokaal is de naam een knop met de lijst van leerlingen: testlokaal bovenaan, dan wie het eerst les heeft. Vanaf 8 leerlingen met een zoekveld. Wie al in de les was, gaat meteen mee naar het andere lokaal; een camera of microfoon die uit stond, blijft uit. Is er een leerling verbonden, dan vraagt het klaslokaal eerst of je wilt wisselen.
- De balk onderaan bestaat uit drie witte blokken met gekleurde iconen. Alleen opmaak (blok v250 in `public/legacy/index.html`); het kleine telefoonscherm van de leerling (`body.sp`) is niet veranderd. Op smallere schermen vallen de woorden bij de iconen weg.
- Geen SQL en geen AI. Test: `tests/unit/v250.test.mjs`, `tests/db/bridge.test.mjs`, en docent en leerling in twee browservensters met nagemaakte camera's. De iPhone-app heeft een nieuwe build nodig.

## v251 — Effecten in het klaslokaal mooier, met eigen geluid per taal (wens eigenaar 31 december 2026)

- Elk effect heeft nu geluid. Dat bestaat uit het effect zelf (krekels, applaus, vuurwerk), een stem die de tekst in de **lestaal** zegt, en bij de feestelijke effecten een kort muziekje van die taal: draaiorgel (nl), samba (pt), fanfare (en), flamenco (es), accordeon (fr), polka (de).
- De teksten staan in de lestaal, ook bij bewaarde favorieten. Is de taal van het scherm anders, dan staat de betekenis er klein onder. Een eigen tekst van de docent blijft zoals getypt en krijgt wel het geluid, geen stem.
- Het venster is nieuw: op de telefoon over de hele breedte, op de laptop in twee kolommen, alles met tekst eronder. Bovenaan kies je de taal van de effecten (standaard die van de leerling) en zet je het geluid voor jullie allebei aan of uit (`snd` in `klas-react-t`).
- Vier nieuwe effecten: haan, eend, tromgeroffel en trombone ("Jammer!"). Applaus en langzaam applaus zijn nu verschillend.
- De donkere plaat achter een effect is een zachte schaduw geworden die niet meer afgesneden wordt aan de rand van het scherm.
- Code: blok v251 in `public/legacy/index.html`, met kleine haakjes in v77 en v81. Het bericht heeft `l` (lestaal) en `s` (geluid) erbij. Geluid gaat alleen naar de luidspreker (eigen AudioContext), niet in de microfoon of de opname.
- Geluiden: `public/legacy/sfx/` (2 MB, geladen per taal), gemaakt met `scripts/effect-sounds/`. Geen betaalde dienst. Geen SQL, geen AI. Test: `tests/unit/v251.test.mjs`. De iPhone-app heeft een nieuwe build nodig.
- Ook in deze versie: `tests/db/v45.test.mjs` gebruikt datums in 2099. Met vaste datums in december 2026 faalde de test vanaf 31 december vanzelf.
- Nog te doen na het live zetten: een keer proberen in een echte les met twee mensen en op een echte iPhone (met de stille stand aan en uit).

## v252 — De docent ziet welke woorden met de spelletjes zijn geoefend (wens eigenaar 31 december 2026)

- Bij "Wat … heeft gemaakt" stond bij Flashcards en andere spelletjes alleen de score. Nu staan de woorden erbij met hun betekenis, en of ze goed gingen of "Nog oefenen". Wat misging staat bovenaan. Eerst acht, met "Alles tonen" de rest. Ook bij de spelletjes na de dagelijkse oefeningen.
- Een ronde bewaart zijn woorden nu zelf (`details.words` in `practice_sessions`), ook woorden uit de oefenbank.
- Oudere rondes: de eigen woorden worden teruggelezen uit `practice_attempts` (zelfde spel, tijdens die ronde). Woorden uit de oefenbank zijn toen niet bewaard; dat staat erbij.
- Code: `lib/gameWords.ts`, `components/GameWords.tsx`. Geen SQL, geen AI. Test: `tests/unit/v252.test.mjs`. De iPhone-app heeft een nieuwe build nodig, ook om de nieuwe rondes van leerlingen in de app te bewaren.

## v253 — Portugese oefeningen en spelletjes getest van A1 tot en met C1 (wens eigenaar 31 december 2026)

- Getest: alle 804 vaste zinnen, 446 woorden en 534 vragen van de spelletjes nagelezen; op elk niveau dagelijkse oefeningen, alle spelletjes en "Fouten verbeteren" in de browser. Nagemaakte leerlingen, geen AI. Geen moedertaalspreker heeft meegekeken.
- Een woord zonder vaste zin mét lidwoord getypt (*a calçada*) was fout. Nu goed, in alle talen (`looseAnswers` en `coreOf` in `lib/wordex/fixed.ts`), ook voor wat al klaarstond (`latest`). In een zin (*na a cama*) is het "Goed woord, maar “a” hoort hier niet bij."; met het verkeerde lidwoord (*o calçada*) "let op het lidwoord" (`extraWord` in `check.ts`).
- Vaste uitdrukkingen worden heel gevraagd (*a gente*, *a pé*, *de nada*, *uma questão de tempo*); de lijst staat in `WHOLE`. *Obrigada* en *cansada* zijn ook goed.
- Synoniemen in dezelfde zin (*bike*, *cão*) zijn goed of "Goede zin, maar …" (`SAME_PT`). Bij veertien woorden waar een ander woord met dezelfde letter past (*Minha c…*: casa of cama) blijft de betekenis staan (`*` in `WORD_ROWS`).
- Spelletjes: de zinnen van de dagelijkse oefeningen doen nu mee (`ptGrammar` in `gameBank.ts`), want boven A2 kwamen bijna alleen makkelijke zinnen langs. Vijf vragen met een tweede goed antwoord of een "fout" die geen fout was, zijn verbeterd.
- Alle woorden hebben nu een Nederlandse betekenis (`PT_NL` in `meanings.ts`); op B1 en hoger stond Engels tussen het Nederlands, waardoor het goede antwoord opviel. Een betekenis van de docent wordt nooit vervangen. In Spaans, Frans en Duits is een deel van de betekenissen nog Engels.
- Quiz: het eigen woord valt niet meer op door zijn lidwoord, en een spreekwoord wordt niet meer bij de komma afgekapt.
- Geen SQL, geen AI. Test: `tests/unit/v253.test.mjs`. De iPhone-app heeft een nieuwe build nodig.

## v254 — Oefeningen op het niveau van de leerling, met een stap terug en terugkoppeling (wens eigenaar 31 december 2026)

- Het niveau dat de docent kiest, bepaalt de zinnen. Zinnen die nog klaarstonden van een lager niveau tellen niet meer mee, dus een leerling die van A1 naar A2 gaat krijgt meteen A2. Is het eigen niveau van een onderwerp op, dan komt eerst terug wat een week geleden was, en daarna pas iets makkelijkers.
- **Stap terug per onderwerp:** minstens drie antwoorden en de helft of meer van de laatste zes fout. Dan is van de drie zinnen er één op het eigen niveau en zijn er twee één niveau lager, nooit meer. Heeft het onderwerp geen lager niveau (Verleden tijd begint op A2), dan krijgen twee zinnen keuzes in plaats van typen. Drie keer achter elkaar goed = terug naar het eigen niveau.
- **Geen grammatica gekozen:** eerst oefende de leerling dan alleen woorden. Nu kiest de app twee onderwerpen van het niveau: een lastig onderwerp of een onderwerp van een lesfout (hoogstens één), dan wat begonnen is, dan nieuw. Een keuze van de docent gaat altijd voor.
- **De tien vragen van vroeger** (vaste zinnen uit): een leerling op A2 kreeg ook A1-vragen ("Wij ___ elke dag met de fiets"). Nu alleen nog als er te weinig is, als zo'n vraag eerder fout ging, of als de helft van de laatste tien fout ging (dan om en om). De vragen van de AI zijn niet veranderd.
- **Terugkoppeling:** de leerling ziet aan het eind per onderwerp hoe het ging en wat er de volgende keer gebeurt. De docent ziet op het tabblad Huiswerk de kaart "Niveau van de oefeningen": wat er goed gaat op dit niveau, waar de app een stap terug deed, en na twintig antwoorden op het eigen niveau een advies (18 of meer goed: hoger; 8 of minder: lager). Het niveau verandert alleen als de docent tikt.
- Code: `lib/wordex/adapt.ts`, `lib/wordex/results.ts`, `stockFor` in `session.ts`, `components/LevelCard.tsx`. Het niveau van een zin staat vanaf nu bij het antwoord (`ref` = `wx:vast-<nr>` in `practice_attempts`); antwoorden van daarvoor tellen niet mee in het advies.
- Geen SQL, geen AI. Test: `tests/unit/v254.test.mjs` (drie weken nagespeeld voor elk onderwerp in zes talen) en in de browser met nagemaakte leerlingen. De iPhone-app heeft een nieuwe build nodig.

## v255 — Oefenen vanuit de leerlijn, met spelvormen per punt (wens eigenaar 31 december 2026)

- Op Oefenen staat de kaart "Oefenen vanuit de leerlijn". De leerling kiest een punt (zoals Bijzinnen) en dan "Alles door elkaar oefenen" of een spelvorm: Kiezen, Goed of fout, Invullen, Zin bouwen, Fout verbeteren, Luister en schrijf (alleen met een stem op het apparaat) en Snelle ronde (60 seconden). Welke vormen er zijn hangt af van het punt.
- **Afwisseling:** eerst zinnen die nog niet gevraagd zijn, dan wat fout ging, dan wat het langst geleden is. In een gemengde ronde komt een zin terug in een andere vorm dan de vorige keer.
- **Zinnen:** de vaste zinnen van de dagelijkse oefeningen, in alle zes talen. Voor Nederlands 405 nieuwe (12001 tot en met 12405, `lib/wordex/bankNl2.ts`), geschreven en nagelezen door Claude, nog niet door de docent. Ze komen ook in de dagelijkse oefeningen.
- **Docent:** tabblad Leerlijn, blok "Hoe gaat het oefenen per punt?": percentage goed van de laatste 20 antwoorden, aantal, richting en wat er fout ging. Hetzelfde staat bij elk punt van de leerlijn. Dagelijkse oefeningen tellen mee.
- **Koppeling met de leerlijn:** `lib/curriculum/practise.ts` zegt per punt (433 punten) welke oefeningen erbij horen. Links "Oefenen" over een onderwerp openen nu deze gratis oefeningen; zelf laten maken met AI kan nog via `?onderwerp=…&ai=1` en blijft bij onderwerpen zonder vaste zinnen.
- Een zin met een fout woord wordt alleen getoond waar dat zeker fout is (`clearlyWrong`): Nederlands zin voor zin nagelezen, andere talen strenger beperkt.
- Opslag: `practice_attempts` met `ref` `wx:vast-<nr>` en `qtype` `line:<vorm>`, bron quiz, sentence of errors (niet daily, dus het niveau van v254 verandert niet), en een ronde in `practice_sessions` als `exercise`.
- Geen SQL, geen AI. Test: `tests/unit/v255.test.mjs` en in de browser met nagemaakte leerlingen. De iPhone-app heeft een nieuwe build nodig.

## v256 — Zelf kiezen welke meldingen je krijgt, met pushberichten in de iPhone-app (wens eigenaar 31 december 2026)

- Instellingen → Meldingen (ook via de bel): hoe lang voor de les (10 minuten, half uur, 1 uur, 3 uur, 1 dag, 2 dagen; zoveel als je wilt, of geen), herinneringen om te oefenen of een les te plannen, en per soort nieuws aan of uit. De docent en de leerling hebben elk hun eigen lijst (`NOTE_CHOICES` in `lib/notifications.ts`).
- Wat uit staat, wordt niet gemaakt: niet op de telefoon en niet bij de bel (`note_wanted` in `supabase/v256.sql`). De keuze per soort hoort bij het account; de tijd voor de les en de herinneringen bij de telefoon, want die plant de telefoon zelf (v219).
- Pushberichten: een nieuwe melding roept vanuit de database (pg_net) `/api/push` aan met alleen haar id. Die route haalt haar één keer op (`push_claim`) en stuurt haar naar Apple (`lib/server/apns.ts`). Geen betaalde dienst, geen AI. In de tekst staan geen namen, titels of scores.
- `push_devices`: welke iPhone bij welk account hoort. Uitloggen haalt de telefoon eruit, een ander account neemt hem over, account verwijderen wist hem.
- Nodig in Vercel (Production): `APNS_KEY_ID` en `APNS_KEY` (een sleutel met "Apple Push Notifications service" van developer.apple.com) en de bestaande `SUPABASE_SECRET_KEY`. Zonder sleutel werkt alles behalve de pushberichten.
- TestFlight: de workflow zet pushberichten zelf aan voor de app-id (`mobile/push-capability.mjs`) en in de handtekening (`mobile/push-sign.sh`). Lukt dat niet, dan gaat de app zonder pushberichten naar TestFlight en staat er een waarschuwing bij de run. Een nieuwe build is nodig.
- Een nieuwe soort melding: ook in `NOTE_GROUP`, `NOTE_CHOICES`, `pushText` en `note_group` (SQL).
- Test: `tests/db/v256.test.mjs`, `tests/unit/v256.test.mjs`, en nagespeeld in de browser met een nagemaakte iPhone-app. Nog niet getest: een echt pushbericht op een echte iPhone.

## v257b — Effecten in het klaslokaal zonder stem (wens eigenaar 31 december 2026)

- De stem die de tekst van een effect uitsprak is weg, in alle zes talen. Het geluid van het effect, het muziekje per taal, de animatie en de tekst op het scherm blijven. Het muziekje begint nu kort na het effect in plaats van na de stem.
- De stembestanden in `public/legacy/sfx/` en het maken ervan (`scripts/effect-sounds/`) zijn verwijderd. Geen SQL, geen AI. Test: `tests/unit/v251.test.mjs`. De iPhone-app heeft een nieuwe build nodig.

## v257 — Eén doorlopend laadscherm bij de dagelijkse oefeningen (wens eigenaar 31 december 2026)

- Het laadscherm begon drie keer: op de kaart bij Oefenen, bij het openen van de pagina en bij het klaarzetten van de oefeningen. Nu is er één (`components/OneWait.tsx`), om de hele pagina heen. Elke stap meldt alleen dat hij wacht (`useOneWait`); het scherm blijft staan tot niets meer wacht. Een nieuwe stap die moet laden, gebruikt `Waiting` en krijgt dus nooit een eigen laadscherm.
- Het tekstballonnetje van het dashboard (`components/Buddy.tsx`) springt tussen de letters. De balk is na anderhalve seconde al op 80%, gaat daarna langzamer en loopt vol zodra de oefening er is. Hij gaat nooit terug. Met "Verminder beweging" aan staat alles stil.
- De kaart op Oefenen staat er meteen, zonder balk. De melding met "Opnieuw proberen" (v232) is gebleven.
- Geen SQL en geen AI. De iPhone-app heeft een nieuwe build nodig.

## v258 — Hint en uitleg in de gekozen taal (wens eigenaar 31 december 2026)
- Aanleiding: "Vocês podem ___ ajudar agora? (us)" met Portugese uitleg, terwijl "Uitleg in" op Nederlands stond. De AI-vragen van de dag hielden zich niet altijd aan de taal, en een vraag die al klaarstond veranderde niet mee als de leerling een andere taal koos.
- `lib/ownText.ts` zet bij het tonen alle hulp in de gekozen taal: het woord tussen haakjes, de opdracht, de uitleg, de betekenis en het onderwerp. Ook voor vragen die al klaarstaan. Wat goed is, verandert niet.
- Kleine woorden (ons, met, omdat …) staan in een eigen tabel voor zes talen; andere woorden komen uit de bestaande woordenlijsten. Een onbekend woord blijft zoals het is. De vertaling is nooit gelijk aan het antwoord.
- Staat de uitleg in een andere taal, dan komt de vaste, zelf geschreven regel van het onderwerp ervoor in de plaats (`ruleIn`). Is niet duidelijk welke regel bedoeld is, dan staat er geen uitleg, alleen het voorbeeld.
- Fouten uit de les ("Fouten verbeteren"): de reden uit het lesverslag is in de lestaal geschreven en gaat op dezelfde manier. Eigen woorden bij de vaste oefeningen gebruiken de vertaling die al bewaard is voor de gekozen taal.
- `wrongLanguage` (`lib/tidyFill.ts`) herkent meer. De opdracht aan de AI en de controle erna zeggen nu uitdrukkelijk in welke taal de hint moet staan; het aantal aanroepen blijft gelijk.
- Na het nakijken staat het antwoord in de zin, ook bij deze vragen.
- Geen SQL. Test: `tests/unit/v258.test.mjs` en in de browser met een nagemaakte leerling, in zes talen. Niet getest: echte AI-vragen. De iPhone-app heeft een nieuwe build nodig.

## v259 — Een woord alleen in een zin die ervoor gemaakt is (wens eigenaar 31 december 2026)

- Aanleiding: "Como se chama ___?" met als antwoord "feedback". De voorbeeldzin bij een woord is vaak gewoon wat er in de les gezegd werd, of de regel eronder op het canvas. "Zinnen aanvullen" en de dagelijkse vragen haalden het woord daaruit.
- `lib/wordex/example.ts` kiest nu de zin, in alle zes talen: eerst de nagelezen zin van de dagelijkse oefeningen als het woord daarin staat, anders de voorbeeldzin bij een woord dat de docent of leerling zelf heeft toegevoegd, als die helpt. Een vraag over een woord (hoe heet, wat betekent) of een te korte zin telt niet.
- Is er geen goede zin, dan komt het woord alleen terug op flashcards, in het vertaalspel, de quiz en bij koppelen; de plek in "Zinnen aanvullen" gaat naar een nagelezen zin. Ook op de achterkant van een oefenkaart staat dan geen losse leszin meer.
- `buildDaily` en `sentenceSet` lezen `example` niet meer om een vraag te maken, alleen `gap`. In de woordenlijst zelf verandert niets. Geen SQL, geen AI. Test: `tests/unit/v259.test.mjs`.

## v261 — Zien hoe goed de verbinding van de leerling is (wens eigenaar 31 december 2026)

- De docent gaat in het klaslokaal met de muis over het beeld van de leerling (telefoon of tablet: tikken, na 8 seconden weer weg) en ziet linksonder: goede, matige of slechte verbinding, of "Verbinding valt weg", met de vertraging en hoeveel er niet aankomt. De leerling ziet dit niet.
- Gemeten uit de lopende videoverbinding (`getStats`, elke 2 seconden, over de laatste 12). Er wordt niets extra verstuurd of bewaard, en aan de verbinding, camera en opname verandert niets.
- Grenzen: matig vanaf 3% verlies, 350 ms vertraging of een beeld dat stilstaat; slecht vanaf 8% of 600 ms. Tot 350 ms is goed, want tussen Europa en Brazilië is 200 tot 300 ms gewoon.
- De meting geldt voor de hele weg tussen beide kanten. Bij matig of slecht staat er daarom bij dat het ook aan het eigen internet kan liggen.
- Geen SQL, geen AI. Test: `tests/unit/v261.test.mjs`, en in de browser met twee nagemaakte deelnemers en nagebootst verlies (5% en 20%), vertraging en wegvallen. Nog niet getest in een echte les. De iPhone-app heeft een nieuwe build nodig.
