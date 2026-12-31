// v93: Lingavio privacy policy (public at /privacy). Written from what the code actually does (December 2026):
// Supabase auth/database/storage, Google Sign-In, optional Google Calendar sync (lib/server/gcal.ts), peer-to-peer
// classroom with a TURN relay, consent-based audio recordings, OpenAI transcription/analysis, retention cron.
// Change the facts here when the code changes. Not legal advice; the owner is responsible for the final text.
import {SITE} from './site';
import type {LegalDoc, LegalLang} from './types';

const POLICY = 'https://developers.google.com/terms/api-services-user-data-policy';
const PERMS = 'https://myaccount.google.com/permissions';

const en: LegalDoc = {
  title: 'Privacy Policy',
  intro: [
    `This privacy policy explains which personal data Lingavio (${SITE.url}) processes, why, how it is stored and protected, with whom it is shared and how it is deleted. It applies to everyone who uses Lingavio: teachers, students and visitors of the website.`,
  ],
  sections: [
    {id: 'controller', h: '1. Who is responsible', p: [
      `Lingavio is an online platform for one-to-one language lessons. It is operated by ${SITE.owner}, based in ${SITE.country.en} (“we”, “us”). For questions about privacy or to exercise your rights, e-mail ${SITE.email}.`,
      'Teachers who use Lingavio decide which lessons, notes, homework and recordings they create for their own students. A teacher is therefore also responsible towards their own students for that lesson content. You can contact your teacher or us about it.',
    ]},
    {id: 'data', h: '2. Which data we process and why', table: {head: ['Data', 'Purpose', 'Retention'], rows: [
      ['Account: e-mail address, name and profile picture (from Google Sign-In or the e-mail sign-in link)', 'Signing in, recognising you, showing your name and picture to the people you have lessons with', 'As long as your account exists'],
      ['Profile: role (teacher/student), languages, level, teacher–student links, interface settings, optional own profile picture', 'Showing the right lessons and materials', 'As long as your account or the link exists'],
      ['Lesson data: schedule (date, time, title, notes), canvas and whiteboard, word lists, homework and uploaded files, chat messages and shared files between teacher and student, practice results, learning goals and progress', 'Giving lessons and tracking progress', 'As long as your account exists, or until the teacher deletes it'],
      ['Lesson price and payment status entered by the teacher (no bank or card details)', 'The teacher’s own lesson administration', 'As long as the teacher’s account exists, or until the teacher deletes it'],
      ['Audio recordings of lessons — only after the student has given consent in the classroom', 'Listening back and (with separate consent) the AI lesson report', '12 months after the recording, then deleted automatically; the teacher can delete earlier'],
      ['Transcripts and AI lesson reports — only with consent for the AI lesson report', 'Feedback, vocabulary and homework tailored to the lesson', '12 months, then deleted automatically; the teacher can delete earlier'],
      ['Age group (under 16 or not), name of the consenting parent, your choice about AI, and messages reported in the chat (only the administrator reads a reported message)', 'Protecting children, respecting your choice and acting on abuse', 'As long as your account exists'],
      ['AI usage counts (type of feature, model, number of tokens or audio seconds, date — no lesson content)', 'Daily limits, preventing abuse and monitoring costs', 'As long as your account exists'],
      ['Error reports (error message, page address, browser type — no lesson content)', 'Finding and fixing technical problems', '30 days'],
      ['Data stored in your browser (sign-in session, language and classroom settings)', 'Keeping you signed in and remembering your settings', 'Until you sign out or clear your browser data'],
    ]}, after: [
      'We do not use advertising or tracking cookies, we do not use analytics services, we do not show advertisements and we do not sell personal data.',
    ]},
    {id: 'google', h: '3. Google user data', p: [
      'Lingavio offers two separate Google integrations. Each is only used when you choose it yourself.',
    ]},
    {id: 'google-signin', h: '3.1 Sign in with Google', p: [
      'When you choose “Sign in with Google”, Google shares the basic profile information that belongs to the standard sign-in permissions (openid, email, profile): your Google account ID, e-mail address, name and profile picture. Sign-in is handled by our authentication provider Supabase.',
      'We use this information only to create your account, sign you in and show your name and picture inside Lingavio to you and the people you have lessons with. It is stored in our Supabase authentication database for as long as your account exists. We do not receive your Google password and we do not get access to your Gmail, Drive, contacts or other Google data through sign-in.',
      `You can stop using Google Sign-In at any time and remove Lingavio’s access at ${PERMS}. This does not delete your Lingavio account; to delete your account, see section 9.`,
    ]},
    {id: 'google-calendar', h: '3.2 Google Calendar (optional, for teachers)', p: [
      'Teachers can connect a Google Calendar so that their Lingavio lessons appear in their own calendar and stay up to date. Students do not connect a calendar. When a teacher connects a calendar for lessons, Google asks for permission for exactly two scopes:',
    ], list: [
      'calendar.calendarlist.readonly — to show the list of your calendars (name, colour, time zone) so that you can choose the calendar Lingavio writes to. We also read the e-mail address of your main calendar to show which Google account is connected.',
      'calendar.events — to create, update and delete the events for your Lingavio lessons in the chosen calendar, and to read changes to those events (for example when you move a lesson in Google Calendar, Lingavio updates the lesson).',
    ], after: [
      'Which data we use: only events that Lingavio created itself, recognised by a hidden Lingavio marker. Of those we use the date, time, status, title and description. Other events are not used, unless you choose that other appointments also block your lesson time: then we read and store only their start and end. Only if you also tick that you want to see the titles, we read and store the title as well; only you see it in your own agenda. We never read the description or guests, and untick it to have the stored titles removed. Events we write contain the date and time of the lesson, a title (for example the student’s name and language) and a link to the lesson in Lingavio. If the teacher turns on “invite students”, the student’s e-mail address is added as a guest, and Google sends the student an invitation.',
      'How it is stored and protected: the long-lived access permission (refresh token) is encrypted with AES-256-GCM on our server before it is stored in our database; short-lived access tokens are only kept in server memory. We also store the chosen calendar, a synchronisation token, the Google event IDs of your lessons and the connection status. All requests to Google are made by our server over encrypted connections.',
      'Separate Preply account (optional): a teacher can also connect a second Google account, the one linked to Preply. For this we ask for calendar.calendarlist.readonly (to choose the calendars), calendar.freebusy (to read when you are busy, without titles) and calendar.app.created (to manage only the calendar “Busy” that Lingavio creates itself). In that calendar we write only the word “Busy” with a start and end time: no names, contact details, prices or links. Only if the teacher ticks it, we also ask for calendar.events.readonly to read the titles of the Preply lessons, for the teacher’s own earnings overview. The two accounts have separate, separately encrypted permissions, and no event is copied from one to the other.',
      'Sharing: Google Calendar data is not shared with anyone, is never sent to OpenAI or another AI service, and is not used for advertising.',
      `Deletion: choose “Disconnect” in the Lingavio agenda. We then revoke the permission at Google and delete the encrypted token, the synchronisation data and the event links from our database. Your lessons in Lingavio and the events already in your Google Calendar stay as they are. You can also remove access at ${PERMS}.`,
    ]},
    {id: 'limited-use', h: '3.3 Google API Services User Data Policy and Limited Use', p: [
      `Lingavio’s use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy (${POLICY}), including the Limited Use requirements. In particular:`,
    ], list: [
      'We only use Google user data to provide and improve the features you see in Lingavio (signing in and showing your lessons in your calendar).',
      'We do not transfer Google user data to others, except when necessary to provide these features, to comply with applicable law, for security reasons, or as part of a merger or acquisition with your prior consent.',
      'We do not use Google user data for advertising, and we do not sell it.',
      'No person reads your Google user data, unless you give explicit permission for a specific item, it is necessary for security purposes (for example investigating abuse), it is required to comply with the law, or it is aggregated and anonymised for internal operations.',
      'We do not use Google user data to develop, improve or train generalised AI or machine-learning models.',
    ]},
    {id: 'classroom', h: '4. Live lessons, recordings and AI', p: [
      'Live lessons: video and audio go directly between the browsers of teacher and student (peer-to-peer, encrypted by WebRTC). When a direct connection is not possible, the encrypted stream is relayed by a TURN server of our provider Metered. Live lessons are not stored by Lingavio unless they are recorded.',
      'Recordings: only the audio of the student’s microphone is recorded (not the teacher’s voice), and only after the student has given consent in the classroom. Both participants see a recording indicator and either of them can stop the recording. Recordings are stored in our Supabase file storage, are only accessible to the teacher and the student of that lesson, and are deleted automatically 12 months after the recording (the teacher can delete them earlier).',
      'AI lesson reports: only when the student has also given consent for the AI lesson report, the recording is converted into text (transcription) and analysed by OpenAI to create a report with new words, points to improve and exercises. The teacher can check, change or hide the report. Transcripts and reports are deleted automatically after 12 months.',
      'Other AI features (for example generating homework, practice questions, translations or tidying lesson notes) only run for a student who has chosen “yes” to AI in Lingavio (Settings → AI and age). Some then run by themselves, such as translating new words and preparing daily exercises. A student who chooses “no” gets no AI, also not through the teacher; if a student has not chosen yet, only the teacher can use them. Before text is sent to OpenAI, the names of the student and teacher are replaced by a placeholder where Lingavio can recognise them.',
      'OpenAI processes this data on our behalf through its API. According to OpenAI’s API data policy, data sent through the API is not used to train their models unless the customer opts in (we have not), and may be kept for up to 30 days to detect abuse. AI output can contain mistakes; it does not take decisions about you with legal or similarly significant effects — the teacher stays in control.',
    ]},
    {id: 'processors', h: '5. Service providers we use', table: {head: ['Provider', 'What for', 'Data'], rows: [
      ['Supabase', 'Database, file storage (recordings, homework, images) and sign-in', 'All account and lesson data described above'],
      ['Vercel', 'Hosting of the website and server functions', 'Data passing through the website, technical logs'],
      ['OpenAI', 'Transcription and AI features (only on request or with consent)', 'Lesson audio, transcripts and text needed for the feature; names replaced where possible'],
      ['Google', 'Google Sign-In and, if connected, Google Calendar', 'See section 3'],
      ['Apple', 'Only if you link Apple Calendar: your lessons in your own calendar', 'Time and language of your lessons; names and the classroom link only if you switch that on. Apple fetches this through a private link that you can stop at any time. Lingavio reads nothing from your Apple calendar'],
      ['Apple', 'Only if you allow notifications in the iPhone app: messages on your phone', 'A code for your phone, the kind of news (such as “new homework”) and which page opens; no names and no content. You choose the notifications in Settings'],
      ['Metered', 'Relay of the live video call when a direct connection is not possible', 'Encrypted audio/video stream, IP address'],
    ]}, after: [
      'These providers process data on our behalf under their data processing terms and may only use it to provide their service to us.',
    ]},
    {id: 'transfers', h: '6. International transfers', p: [
      'Some of these providers are based in the United States or process data there. Where personal data is transferred outside the European Economic Area, this happens on the basis of the safeguards in the providers’ data processing terms, such as the EU Standard Contractual Clauses or certification under the EU–U.S. Data Privacy Framework.',
    ]},
    {id: 'legal-basis', h: '7. Legal basis (GDPR)', list: [
      'Performance of the agreement with you (Art. 6(1)(b) GDPR): your account, lessons, homework, practice and progress.',
      'Consent (Art. 6(1)(a) GDPR): lesson recordings, AI lesson reports and connecting Google Calendar. You can withdraw consent at any time; this does not affect processing that already took place.',
      'Legitimate interest (Art. 6(1)(f) GDPR): security, preventing abuse, AI usage limits and error reports.',
      'Legal obligation (Art. 6(1)(c) GDPR): when the law requires us to keep or provide data.',
    ]},
    {id: 'security', h: '8. Security', p: [
      'All connections use encryption (HTTPS/TLS). Access to data is enforced in the database itself (row-level security): students only see their own data, teachers only see the data of their own students, and administrators have no access to private lesson content. Secret keys are only kept on the server. No system is completely secure; if a data breach occurs that poses a risk to you, we will inform you and the supervisory authority as required by law.',
    ]},
    {id: 'rights', h: '9. Your rights and deleting your data', p: [
      `You have the right to access, correct and delete your personal data, to restrict or object to processing, to data portability, and to withdraw consent. E-mail ${SITE.email}. We answer within one month. You can delete your account and the data linked to it yourself in the app: Settings → Delete account. The administrator can also do this for you at your request.`,
      'When a student account is deleted, everything personal is removed: profile, homework, chat, word lists, reports, recordings and files. The teacher only keeps the dates, prices and payment status of lessons for their own records, without your name or e-mail address. When a teacher account is deleted, all lesson data of that teacher is deleted too; the students keep their own accounts.',
      'In the app itself you can already: change your profile picture, disconnect Google Calendar, and (as a teacher) delete recordings, AI reports, lessons and homework. Students can stop a recording at any time.',
      'If you are not satisfied with how we handle your data, you can lodge a complaint with a supervisory authority, for example the Portuguese Comissão Nacional de Proteção de Dados (https://www.cnpd.pt) or the authority in the EU country where you live (in the Netherlands: Autoriteit Persoonsgegevens, https://www.autoriteitpersoonsgegevens.nl).',
    ]},
    {id: 'children', h: '10. Children and minors', p: [
      'Lingavio can be used by students under 16 only with the consent of a parent or legal guardian. The parent or guardian gives this consent in Lingavio, with their name, before the student uses the learning pages. The teacher arranges it before a first lesson and for lesson recordings and AI lesson reports. Parents and guardians can exercise the rights in section 9 on behalf of their child. Lingavio does not show advertising and does not use children’s data for marketing. If we learn that a child under 16 uses Lingavio without this consent, we will delete the account and its data.',
    ]},
    {id: 'changes', h: '11. Changes', p: [
      `We may update this policy when Lingavio changes. The date below shows the latest version. If a change is important, we will inform you in the app or by e-mail. Last updated: ${SITE.updated}.`,
    ]},
  ],
};

const nl: LegalDoc = {
  title: 'Privacybeleid',
  intro: [
    `Dit privacybeleid legt uit welke persoonsgegevens Lingavio (${SITE.url}) verwerkt, waarom, hoe ze worden opgeslagen en beveiligd, met wie ze worden gedeeld en hoe ze worden verwijderd. Het geldt voor iedereen die Lingavio gebruikt: docenten, leerlingen en bezoekers van de website.`,
  ],
  sections: [
    {id: 'controller', h: '1. Wie is verantwoordelijk', p: [
      `Lingavio is een online platform voor 1-op-1 taallessen. Lingavio wordt beheerd door ${SITE.owner}, gevestigd in ${SITE.country.nl} (“wij”). Voor vragen over privacy of om je rechten uit te oefenen mail je naar ${SITE.email}.`,
      'Docenten die Lingavio gebruiken, bepalen zelf welke lessen, notities, huiswerk en opnames zij voor hun eigen leerlingen maken. Een docent is daarom ook zelf verantwoordelijk tegenover de eigen leerlingen voor die lesinhoud. Je kunt daarover contact opnemen met je docent of met ons.',
    ]},
    {id: 'data', h: '2. Welke gegevens we verwerken en waarom', table: {head: ['Gegevens', 'Doel', 'Bewaartermijn'], rows: [
      ['Account: e-mailadres, naam en profielfoto (via Inloggen met Google of de inloglink per e-mail)', 'Inloggen, je herkennen, je naam en foto tonen aan de mensen met wie je les hebt', 'Zolang je account bestaat'],
      ['Profiel: rol (docent/leerling), talen, niveau, koppeling docent–leerling, instellingen, eventueel een eigen profielfoto', 'De juiste lessen en materialen tonen', 'Zolang je account of de koppeling bestaat'],
      ['Lesgegevens: planning (datum, tijd, titel, notities), canvas en whiteboard, woordenlijsten, huiswerk en geüploade bestanden, chatberichten en gedeelde bestanden tussen docent en leerling, oefenresultaten, leerdoelen en voortgang', 'Lesgeven en voortgang bijhouden', 'Zolang je account bestaat, of tot de docent ze verwijdert'],
      ['Lesprijs en betaalstatus die de docent invult (geen bank- of kaartgegevens)', 'De eigen lesadministratie van de docent', 'Zolang het account van de docent bestaat, of tot de docent ze verwijdert'],
      ['Audio-opnames van lessen — alleen nadat de leerling in het klaslokaal toestemming heeft gegeven', 'Terugluisteren en (met aparte toestemming) het AI-lesverslag', '12 maanden na de opname, daarna automatisch verwijderd; de docent kan eerder verwijderen'],
      ['Transcripties en AI-lesverslagen — alleen met toestemming voor het AI-lesverslag', 'Feedback, woorden en huiswerk die aansluiten op de les', '12 maanden, daarna automatisch verwijderd; de docent kan eerder verwijderen'],
      ['Leeftijdsgroep (jonger dan 16 of niet), naam van de ouder die toestemming geeft, je keuze over AI, en gemelde chatberichten (alleen de beheerder leest een gemeld bericht)', 'Kinderen beschermen, je keuze volgen en optreden bij misbruik', 'Zolang je account bestaat'],
      ['AI-gebruikstellingen (soort functie, model, aantal tokens of audioseconden, datum — geen lesinhoud)', 'Daglimieten, misbruik voorkomen en kosten bewaken', 'Zolang je account bestaat'],
      ['Foutmeldingen (foutmelding, pagina-adres, type browser — geen lesinhoud)', 'Technische problemen opsporen en oplossen', '30 dagen'],
      ['Gegevens in je browser (inlogsessie, taal- en klaslokaalinstellingen)', 'Je ingelogd houden en je instellingen onthouden', 'Tot je uitlogt of je browsergegevens wist'],
    ]}, after: [
      'We gebruiken geen advertentie- of trackingcookies, geen analysediensten, we tonen geen advertenties en we verkopen geen persoonsgegevens.',
    ]},
    {id: 'google', h: '3. Google-gebruikersgegevens', p: [
      'Lingavio heeft twee aparte koppelingen met Google. Elke koppeling wordt alleen gebruikt als je daar zelf voor kiest.',
    ]},
    {id: 'google-signin', h: '3.1 Inloggen met Google', p: [
      'Kies je “Inloggen met Google”, dan deelt Google de basisprofielgegevens die horen bij de standaardrechten voor inloggen (openid, email, profile): je Google-account-ID, e-mailadres, naam en profielfoto. Het inloggen wordt afgehandeld door onze inlogdienst Supabase.',
      'We gebruiken deze gegevens alleen om je account aan te maken, je in te loggen en je naam en foto in Lingavio te tonen aan jou en de mensen met wie je les hebt. Ze worden opgeslagen in onze Supabase-inlogdatabase zolang je account bestaat. We ontvangen je Google-wachtwoord niet en krijgen via het inloggen geen toegang tot je Gmail, Drive, contacten of andere Google-gegevens.',
      `Je kunt altijd stoppen met Inloggen met Google en de toegang van Lingavio intrekken via ${PERMS}. Je Lingavio-account wordt daarmee niet verwijderd; zie daarvoor hoofdstuk 9.`,
    ]},
    {id: 'google-calendar', h: '3.2 Google Agenda (optioneel, voor docenten)', p: [
      'Docenten kunnen een Google Agenda koppelen, zodat hun Lingavio-lessen in hun eigen agenda staan en actueel blijven. Leerlingen koppelen geen agenda. Bij het koppelen van een agenda voor lessen vraagt Google toestemming voor precies twee rechten (scopes):',
    ], list: [
      'calendar.calendarlist.readonly — om de lijst met je agenda’s te tonen (naam, kleur, tijdzone), zodat je kunt kiezen in welke agenda Lingavio schrijft. We lezen ook het e-mailadres van je hoofdagenda om te tonen welk Google-account gekoppeld is.',
      'calendar.events — om de afspraken voor je Lingavio-lessen in de gekozen agenda aan te maken, bij te werken en te verwijderen, en om wijzigingen in die afspraken te lezen (bijvoorbeeld als je een les in Google Agenda verplaatst, past Lingavio de les aan).',
    ], after: [
      'Welke gegevens we gebruiken: alleen afspraken die Lingavio zelf heeft gemaakt, herkenbaar aan een verborgen Lingavio-kenmerk. Daarvan gebruiken we datum, tijd, status, titel en beschrijving. Andere afspraken gebruiken we niet, tenzij je kiest dat andere afspraken ook je lestijd blokkeren: dan lezen en bewaren we alleen begin en eind. Alleen als je ook aanvinkt dat je de titels wilt zien, lezen en bewaren we ook de titel; alleen jij ziet die in je eigen agenda. De beschrijving en gasten lezen we nooit. Zet je het vinkje uit, dan verwijderen we de bewaarde titels. Afspraken die wij schrijven bevatten de datum en tijd van de les, een titel (bijvoorbeeld de naam en taal van de leerling) en een link naar de les in Lingavio. Zet de docent “leerlingen uitnodigen” aan, dan wordt het e-mailadres van de leerling als gast toegevoegd en stuurt Google de leerling een uitnodiging.',
      'Hoe het wordt opgeslagen en beveiligd: de blijvende toegangstoestemming (refresh token) wordt op onze server versleuteld met AES-256-GCM voordat die in onze database wordt opgeslagen; kortlevende toegangstokens bestaan alleen in het geheugen van de server. Verder bewaren we de gekozen agenda, een synchronisatietoken, de Google-afspraak-ID’s van je lessen en de status van de koppeling. Alle verzoeken aan Google lopen via onze server over versleutelde verbindingen.',
      'Apart Preply-account (optioneel): een docent kan ook een tweede Google-account koppelen, het account dat aan Preply hangt. Daarvoor vragen we calendar.calendarlist.readonly (om de agenda’s te kiezen), calendar.freebusy (om te lezen wanneer je bezet bent, zonder titels) en calendar.app.created (om alleen de agenda “Busy” te beheren die Lingavio zelf maakt). In die agenda schrijven we alleen het woord “Busy” met een begin- en eindtijd: geen namen, contactgegevens, prijzen of links. Alleen als de docent dat aanvinkt, vragen we ook calendar.events.readonly om de titels van de Preply-lessen te lezen, voor het eigen overzicht van verdiensten. De twee accounts hebben gescheiden, apart versleutelde toestemmingen en er wordt nooit een afspraak van het ene naar het andere gekopieerd.',
      'Delen: Google Agenda-gegevens worden met niemand gedeeld, nooit naar OpenAI of een andere AI-dienst gestuurd en niet voor advertenties gebruikt.',
      `Verwijderen: kies “Ontkoppelen” in de Lingavio-agenda. We trekken dan de toestemming bij Google in en verwijderen het versleutelde token, de synchronisatiegegevens en de koppelingen met afspraken uit onze database. Je lessen in Lingavio en de afspraken die al in je Google Agenda staan, blijven zoals ze zijn. Je kunt de toegang ook intrekken via ${PERMS}.`,
    ]},
    {id: 'limited-use', h: '3.3 Google API Services User Data Policy en Limited Use', p: [
      `Het gebruik door Lingavio van informatie die via Google API’s is ontvangen, en de overdracht daarvan aan andere apps, voldoet aan de Google API Services User Data Policy (${POLICY}), inclusief de Limited Use-vereisten. Dat betekent onder meer:`,
    ], list: [
      'We gebruiken Google-gebruikersgegevens alleen om de functies die je in Lingavio ziet te leveren en te verbeteren (inloggen en je lessen in je agenda tonen).',
      'We geven Google-gebruikersgegevens niet door aan anderen, behalve als dat nodig is om deze functies te leveren, om aan de wet te voldoen, voor beveiliging, of bij een fusie of overname met jouw voorafgaande toestemming.',
      'We gebruiken Google-gebruikersgegevens niet voor advertenties en verkopen ze niet.',
      'Niemand leest je Google-gebruikersgegevens, tenzij je daar voor een specifiek item uitdrukkelijk toestemming voor geeft, het nodig is voor beveiliging (bijvoorbeeld onderzoek naar misbruik), het wettelijk verplicht is, of de gegevens geanonimiseerd en samengevoegd zijn voor interne bedrijfsvoering.',
      'We gebruiken Google-gebruikersgegevens niet om algemene AI- of machine-learningmodellen te ontwikkelen, te verbeteren of te trainen.',
    ]},
    {id: 'classroom', h: '4. Live lessen, opnames en AI', p: [
      'Live lessen: video en audio gaan rechtstreeks tussen de browsers van docent en leerling (peer-to-peer, versleuteld door WebRTC). Lukt een directe verbinding niet, dan wordt de versleutelde stroom doorgegeven via een TURN-server van onze leverancier Metered. Live lessen worden niet door Lingavio opgeslagen, tenzij ze worden opgenomen.',
      'Opnames: er wordt alleen het geluid van de microfoon van de leerling opgenomen (niet de stem van de docent), en alleen nadat de leerling in het klaslokaal toestemming heeft gegeven. Beide deelnemers zien een opname-indicator en ieder van hen kan de opname stoppen. Opnames worden opgeslagen in onze Supabase-bestandsopslag, zijn alleen toegankelijk voor de docent en de leerling van die les en worden 12 maanden na de opname automatisch verwijderd (de docent kan ze eerder verwijderen).',
      'AI-lesverslagen: alleen als de leerling ook toestemming heeft gegeven voor het AI-lesverslag, wordt de opname omgezet in tekst (transcriptie) en door OpenAI geanalyseerd tot een verslag met nieuwe woorden, verbeterpunten en oefeningen. De docent kan het verslag controleren, aanpassen of verbergen. Transcripties en verslagen worden na 12 maanden automatisch verwijderd.',
      'Andere AI-functies (bijvoorbeeld huiswerk of oefenvragen maken, vertalen of lesnotities opschonen) werken alleen voor een leerling die in Lingavio “ja” heeft gekozen bij AI (Instellingen → AI en leeftijd). Sommige gaan dan vanzelf, zoals het vertalen van nieuwe woorden en het klaarzetten van dagelijkse oefeningen. Kiest een leerling “nee”, dan wordt er geen AI gebruikt, ook niet via de docent. Heeft een leerling nog niet gekozen, dan kan alleen de docent deze functies gebruiken. Voordat tekst naar OpenAI gaat, worden de namen van leerling en docent vervangen door een plaatshouder, voor zover Lingavio ze herkent.',
      'OpenAI verwerkt deze gegevens in onze opdracht via zijn API. Volgens het API-gegevensbeleid van OpenAI worden gegevens die via de API worden verstuurd niet gebruikt om hun modellen te trainen, tenzij de klant daarvoor kiest (wij niet), en kunnen ze tot 30 dagen worden bewaard om misbruik op te sporen. AI-uitvoer kan fouten bevatten; er worden geen besluiten over jou genomen met rechtsgevolgen of vergelijkbare gevolgen — de docent houdt de regie.',
    ]},
    {id: 'processors', h: '5. Dienstverleners die we gebruiken', table: {head: ['Dienstverlener', 'Waarvoor', 'Gegevens'], rows: [
      ['Supabase', 'Database, bestandsopslag (opnames, huiswerk, afbeeldingen) en inloggen', 'Alle account- en lesgegevens hierboven'],
      ['Vercel', 'Hosting van de website en serverfuncties', 'Gegevens die via de website gaan, technische logs'],
      ['OpenAI', 'Transcriptie en AI-functies (alleen op verzoek of met toestemming)', 'Lesaudio, transcripties en de tekst die de functie nodig heeft; namen waar mogelijk vervangen'],
      ['Google', 'Inloggen met Google en, als gekoppeld, Google Agenda', 'Zie hoofdstuk 3'],
      ['Apple', 'Alleen als je Apple Agenda koppelt: je lessen in je eigen agenda', 'Tijd en taal van je lessen; namen en de klaslokaallink alleen als je dat aanzet. Apple haalt dit op via een privélink, die je altijd kunt stoppen. Lingavio leest niets uit je Apple-agenda'],
      ['Apple', 'Alleen als je meldingen toestaat in de iPhone-app: berichten op je telefoon', 'Een code van je telefoon, het soort nieuws (zoals “nieuw huiswerk”) en welke pagina opent; geen namen en geen inhoud. Welke meldingen je krijgt, kies je bij Instellingen'],
      ['Metered', 'Doorgeven van het live videogesprek als een directe verbinding niet lukt', 'Versleutelde audio-/videostroom, IP-adres'],
    ]}, after: [
      'Deze dienstverleners verwerken gegevens in onze opdracht onder hun verwerkersvoorwaarden en mogen ze alleen gebruiken om hun dienst aan ons te leveren.',
    ]},
    {id: 'transfers', h: '6. Doorgifte buiten de EU', p: [
      'Sommige van deze dienstverleners zijn gevestigd in de Verenigde Staten of verwerken daar gegevens. Worden persoonsgegevens buiten de Europese Economische Ruimte doorgegeven, dan gebeurt dat op basis van de waarborgen in de verwerkersvoorwaarden van die dienstverleners, zoals de EU-standaardcontractbepalingen of certificering onder het EU-VS-gegevensprivacykader (Data Privacy Framework).',
    ]},
    {id: 'legal-basis', h: '7. Grondslag (AVG)', list: [
      'Uitvoering van de overeenkomst met jou (art. 6 lid 1 sub b AVG): je account, lessen, huiswerk, oefeningen en voortgang.',
      'Toestemming (art. 6 lid 1 sub a AVG): lesopnames, AI-lesverslagen en het koppelen van Google Agenda. Je kunt je toestemming altijd intrekken; dat heeft geen gevolgen voor verwerking die al heeft plaatsgevonden.',
      'Gerechtvaardigd belang (art. 6 lid 1 sub f AVG): beveiliging, misbruik voorkomen, AI-gebruikslimieten en foutmeldingen.',
      'Wettelijke verplichting (art. 6 lid 1 sub c AVG): als de wet ons verplicht gegevens te bewaren of te verstrekken.',
    ]},
    {id: 'security', h: '8. Beveiliging', p: [
      'Alle verbindingen zijn versleuteld (HTTPS/TLS). Toegang tot gegevens wordt in de database zelf afgedwongen (beveiliging per rij): leerlingen zien alleen hun eigen gegevens, docenten alleen de gegevens van hun eigen leerlingen, en beheerders hebben geen toegang tot privé-lesinhoud. Geheime sleutels staan alleen op de server. Geen enkel systeem is volledig veilig; bij een datalek met risico voor jou informeren we jou en de toezichthouder zoals de wet vereist.',
    ]},
    {id: 'rights', h: '9. Je rechten en je gegevens laten verwijderen', p: [
      `Je hebt het recht op inzage, correctie en verwijdering van je persoonsgegevens, op beperking van en bezwaar tegen verwerking, op overdraagbaarheid en op het intrekken van toestemming. Mail naar ${SITE.email}. We reageren binnen een maand. Je account en de bijbehorende gegevens verwijder je zelf in de app: Instellingen → Account verwijderen. De beheerder kan dit op jouw verzoek ook voor je doen.`,
      'Bij het verwijderen van een leerlingaccount verdwijnt alles wat persoonlijk is: profiel, huiswerk, chat, woordenlijsten, verslagen, opnames en bestanden. De docent houdt alleen de datums, prijzen en betaalstatus van lessen voor de eigen administratie, zonder je naam of e-mailadres. Bij het verwijderen van een docentaccount verdwijnen ook alle lesgegevens van die docent; de leerlingen houden hun eigen account.',
      'In de app zelf kun je nu al: je profielfoto wijzigen, Google Agenda ontkoppelen en (als docent) opnames, AI-verslagen, lessen en huiswerk verwijderen. Leerlingen kunnen een opname altijd stoppen.',
      'Ben je niet tevreden over hoe we met je gegevens omgaan, dan kun je een klacht indienen bij een toezichthouder, bijvoorbeeld de Portugese Comissão Nacional de Proteção de Dados (https://www.cnpd.pt) of de toezichthouder in het EU-land waar je woont (in Nederland: de Autoriteit Persoonsgegevens, https://www.autoriteitpersoonsgegevens.nl).',
    ]},
    {id: 'children', h: '10. Kinderen en minderjarigen', p: [
      'Leerlingen jonger dan 16 jaar kunnen Lingavio alleen gebruiken met toestemming van een ouder of wettelijk vertegenwoordiger. De ouder of voogd geeft die toestemming in Lingavio, met naam, voordat de leerling de leeromgeving gebruikt. De docent regelt die vóór een eerste les en voor lesopnames en AI-lesverslagen. Ouders en voogden kunnen de rechten uit hoofdstuk 9 namens hun kind uitoefenen. Lingavio toont geen advertenties en gebruikt gegevens van kinderen niet voor marketing. Merken we dat een kind jonger dan 16 Lingavio zonder deze toestemming gebruikt, dan verwijderen we het account en de gegevens.',
    ]},
    {id: 'changes', h: '11. Wijzigingen', p: [
      `We kunnen dit beleid aanpassen als Lingavio verandert. De datum hieronder toont de nieuwste versie. Bij een belangrijke wijziging laten we het je weten in de app of per e-mail. Laatst bijgewerkt: ${SITE.updated}.`,
    ]},
  ],
};

export const PRIVACY: Record<LegalLang, LegalDoc> = {en, nl};
