// v93: Lingavio terms of service (public at /terms) and the contact page text (/contact).
// Not legal advice; the owner is responsible for the final text.
import {SITE} from './site';
import type {LegalDoc, LegalLang} from './types';

const en: LegalDoc = {
  title: 'Terms of Service',
  intro: [`These terms apply to the use of Lingavio (${SITE.url}), an online platform for one-to-one language lessons operated by ${SITE.owner}, based in ${SITE.country.en}. By creating an account or using Lingavio you agree to these terms. Please also read our Privacy Policy (${SITE.url}/privacy).`],
  sections: [
    {h: '1. The service', p: [
      'Lingavio offers teachers and students an online classroom (video, canvas, whiteboard, games), lesson planning with optional Google Calendar sync, homework, personal practice, progress overviews and optional AI features such as lesson reports. Features can change as Lingavio develops.',
      'Lingavio does not currently charge users through the platform. Agreements about lesson prices and payments are made directly between teacher and student; Lingavio only helps the teacher keep track of them and does not process payments. If we introduce paid features, we will inform you in advance.',
    ]},
    {h: '2. Your account', list: [
      'You sign in with Google or with a sign-in link sent to your e-mail address. Keep access to your account secure and do not share it.',
      'Students are invited by their teacher. Teachers apply for a teacher profile, which we review before it is activated.',
      'Students under 16 may only use Lingavio with the consent of a parent or legal guardian (see the Privacy Policy, section 10).',
    ]},
    {h: '3. Teachers', list: [
      'You are responsible for the lessons, materials and data you add about your students, and for using them lawfully.',
      'You only record a lesson or request an AI lesson report with the student’s consent (and, for students under 16, the consent of a parent or guardian). Lingavio asks for this consent in the classroom; you do not try to get around it.',
      'You check AI-generated reports, homework and exercises before relying on them.',
    ]},
    {h: '4. Acceptable use', p: ['You may not use Lingavio to:'], list: [
      'break the law or infringe the rights of others (for example privacy, copyright or portrait rights);',
      'share content that is offensive, discriminatory, threatening or sexually explicit;',
      'gain access to accounts, data or systems that are not yours, or disrupt or overload Lingavio;',
      'make recordings of others without their consent.',
    ], after: ['We may suspend or close an account that breaks these rules.']},
    {h: '5. Your content', p: [
      'You keep all rights to the content you add (notes, homework, uploads, recordings). You give us permission to store, process and show it only as far as needed to provide Lingavio to you and the people you have lessons with.',
    ]},
    {h: '6. AI features', p: [
      'AI features are optional and only run when you use them or have given consent. AI output can contain mistakes and is not a substitute for the teacher’s judgement. Daily limits may apply to keep the service reliable and affordable.',
    ]},
    {h: '7. Google services', p: [
      'If you sign in with Google or connect Google Calendar, Google’s own terms also apply to your Google account. You can disconnect Google Calendar in the Lingavio agenda at any time. How we handle Google user data is described in the Privacy Policy, section 3.',
    ]},
    {h: '8. Availability and liability', p: [
      'We do our best to keep Lingavio available, secure and working correctly, but we cannot guarantee that it will always be available without interruption or errors. Keep your own copies of important material.',
      'To the extent permitted by law, we are not liable for indirect damage or for loss caused by interruptions, data loss or mistakes in AI output. Nothing in these terms limits liability that cannot be limited by law, or your mandatory rights as a consumer.',
    ]},
    {h: '9. Ending your use', p: [
      `You can stop using Lingavio at any time and delete your account yourself under Settings, or ask us to do it by e-mailing ${SITE.email}. We may end or change the service with reasonable notice; we will give you the opportunity to receive your data where possible.`,
    ]},
    {h: '10. Changes and applicable law', p: [
      `We may change these terms; we will announce important changes in advance in the app or by e-mail. Portuguese law applies, without prejudice to the mandatory consumer protection rules of the country where you live. Questions: ${SITE.email}. Last updated: ${SITE.updated}.`,
    ]},
  ],
};

const nl: LegalDoc = {
  title: 'Gebruiksvoorwaarden',
  intro: [`Deze voorwaarden gelden voor het gebruik van Lingavio (${SITE.url}), een online platform voor 1-op-1 taallessen dat wordt beheerd door ${SITE.owner}, gevestigd in ${SITE.country.nl}. Door een account aan te maken of Lingavio te gebruiken ga je akkoord met deze voorwaarden. Lees ook ons privacybeleid (${SITE.url}/privacy).`],
  sections: [
    {h: '1. De dienst', p: [
      'Lingavio biedt docenten en leerlingen een online klaslokaal (video, canvas, whiteboard, spelletjes), lesplanning met optionele synchronisatie met Google Agenda, huiswerk, persoonlijke oefeningen, voortgangsoverzichten en optionele AI-functies zoals lesverslagen. Functies kunnen veranderen naarmate Lingavio zich ontwikkelt.',
      'Lingavio brengt gebruikers op dit moment niets in rekening via het platform. Afspraken over lesprijzen en betalingen maken docent en leerling rechtstreeks met elkaar; Lingavio helpt de docent alleen die bij te houden en verwerkt geen betalingen. Komen er betaalde functies, dan laten we je dat vooraf weten.',
    ]},
    {h: '2. Je account', list: [
      'Je logt in met Google of met een inloglink die naar je e-mailadres wordt gestuurd. Houd de toegang tot je account veilig en deel die niet.',
      'Leerlingen worden uitgenodigd door hun docent. Docenten vragen een docentprofiel aan, dat wij beoordelen voordat het actief wordt.',
      'Leerlingen jonger dan 16 jaar mogen Lingavio alleen gebruiken met toestemming van een ouder of wettelijk vertegenwoordiger (zie het privacybeleid, hoofdstuk 10).',
    ]},
    {h: '3. Docenten', list: [
      'Je bent verantwoordelijk voor de lessen, materialen en gegevens die je over je leerlingen toevoegt, en voor rechtmatig gebruik daarvan.',
      'Je neemt een les alleen op of vraagt alleen een AI-lesverslag aan met toestemming van de leerling (en bij leerlingen jonger dan 16 met toestemming van een ouder of voogd). Lingavio vraagt die toestemming in het klaslokaal; je probeert dat niet te omzeilen.',
      'Je controleert door AI gemaakte verslagen, huiswerk en oefeningen voordat je erop vertrouwt.',
    ]},
    {h: '4. Toegestaan gebruik', p: ['Je mag Lingavio niet gebruiken om:'], list: [
      'de wet te overtreden of inbreuk te maken op rechten van anderen (zoals privacy, auteursrecht of portretrecht);',
      'inhoud te delen die beledigend, discriminerend, bedreigend of seksueel expliciet is;',
      'toegang te krijgen tot accounts, gegevens of systemen die niet van jou zijn, of Lingavio te verstoren of te overbelasten;',
      'opnames van anderen te maken zonder hun toestemming.',
    ], after: ['We kunnen een account dat deze regels overtreedt blokkeren of sluiten.']},
    {h: '5. Jouw inhoud', p: [
      'Je behoudt alle rechten op de inhoud die je toevoegt (notities, huiswerk, uploads, opnames). Je geeft ons toestemming die op te slaan, te verwerken en te tonen voor zover dat nodig is om Lingavio te leveren aan jou en de mensen met wie je les hebt.',
    ]},
    {h: '6. AI-functies', p: [
      'AI-functies zijn optioneel en werken alleen als je ze gebruikt of er toestemming voor hebt gegeven. AI-uitvoer kan fouten bevatten en vervangt het oordeel van de docent niet. Er kunnen daglimieten gelden om de dienst betrouwbaar en betaalbaar te houden.',
    ]},
    {h: '7. Diensten van Google', p: [
      'Log je in met Google of koppel je Google Agenda, dan gelden voor je Google-account ook de voorwaarden van Google. Je kunt Google Agenda altijd ontkoppelen in de Lingavio-agenda. Hoe we met Google-gebruikersgegevens omgaan, staat in hoofdstuk 3 van het privacybeleid.',
    ]},
    {h: '8. Beschikbaarheid en aansprakelijkheid', p: [
      'We doen ons best om Lingavio beschikbaar, veilig en goed werkend te houden, maar we kunnen niet garanderen dat het altijd zonder onderbreking of fouten werkt. Bewaar zelf kopieën van belangrijk materiaal.',
      'Voor zover de wet dat toestaat, zijn we niet aansprakelijk voor indirecte schade of voor verlies door storingen, gegevensverlies of fouten in AI-uitvoer. Niets in deze voorwaarden beperkt aansprakelijkheid die wettelijk niet beperkt mag worden, of je dwingende rechten als consument.',
    ]},
    {h: '9. Stoppen', p: [
      `Je kunt altijd stoppen met Lingavio en je account zelf verwijderen bij Instellingen, of ons dat vragen door te mailen naar ${SITE.email}. We kunnen de dienst beëindigen of wijzigen met een redelijke termijn; waar mogelijk geven we je de gelegenheid je gegevens te ontvangen.`,
    ]},
    {h: '10. Wijzigingen en toepasselijk recht', p: [
      `We kunnen deze voorwaarden wijzigen; belangrijke wijzigingen kondigen we vooraf aan in de app of per e-mail. Op deze voorwaarden is Portugees recht van toepassing, onverminderd de dwingende consumentenregels van het land waar je woont. Vragen: ${SITE.email}. Laatst bijgewerkt: ${SITE.updated}.`,
    ]},
  ],
};

export const TERMS: Record<LegalLang, LegalDoc> = {en, nl};

export const CONTACT: Record<LegalLang, LegalDoc> = {
  en: {title: 'Contact', intro: [`Lingavio is operated by ${SITE.owner}, based in ${SITE.country.en}.`], sections: [
    {h: 'E-mail', p: [`For questions about Lingavio, your account, privacy or deleting your data: ${SITE.email}. We usually reply within a few working days, and always within one month for privacy requests.`]},
    {h: 'Students', p: ['Questions about your lessons, homework or appointments are best sent to your own teacher.']},
  ]},
  nl: {title: 'Contact', intro: [`Lingavio wordt beheerd door ${SITE.owner}, gevestigd in ${SITE.country.nl}.`], sections: [
    {h: 'E-mail', p: [`Voor vragen over Lingavio, je account, privacy of het verwijderen van je gegevens: ${SITE.email}. We reageren meestal binnen een paar werkdagen, en op privacyverzoeken altijd binnen een maand.`]},
    {h: 'Leerlingen', p: ['Vragen over je lessen, huiswerk of afspraken stel je het best aan je eigen docent.']},
  ]},
};
