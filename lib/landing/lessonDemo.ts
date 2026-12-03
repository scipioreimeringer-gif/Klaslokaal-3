// v99: the example lesson in the homepage classroom picture, written naturally per interface language
// (not a word-for-word translation). [brackets] mark the highlighted words on the canvas.
import type {Lang} from '../i18n';

export type LessonDemo = {title: string; skills: string[]; goal: string; sentences: string[]};

export const LESSON_DEMO: Record<Lang, LessonDemo> = {
  nl: {title: 'De afspraak', skills: ['Spreken', 'Woordenschat', 'Grammatica'], goal: 'Een afspraak maken, verzetten en bevestigen.',
    sentences: ['Heb je [tijd] volgende week?', 'Zullen we [een afspraak] maken?', 'Het komt me [niet uit]. Kunnen we het [verplaatsen]?']},
  en: {title: 'The appointment', skills: ['Speaking', 'Vocabulary', 'Grammar'], goal: 'Making, rescheduling and confirming an appointment.',
    sentences: ['Are you [free] next week?', 'Shall we [book a time]?', 'That [doesn’t suit me]. Can we [reschedule]?']},
  pt: {title: 'Marcando um horário', skills: ['Conversação', 'Vocabulário', 'Gramática'], goal: 'Marcar, remarcar e confirmar um horário.',
    sentences: ['Você [tem tempo] na semana que vem?', 'Vamos [marcar um horário]?', 'Para mim [não dá]. Podemos [remarcar]?']},
  es: {title: 'La cita', skills: ['Expresión oral', 'Vocabulario', 'Gramática'], goal: 'Concertar, cambiar y confirmar una cita.',
    sentences: ['¿Tienes [tiempo] la semana que viene?', '¿[Quedamos] el jueves?', 'No me [viene bien]. ¿Podemos [cambiarla]?']},
  fr: {title: 'Le rendez-vous', skills: ['Expression orale', 'Vocabulaire', 'Grammaire'], goal: 'Prendre, déplacer et confirmer un rendez-vous.',
    sentences: ['Tu es [disponible] la semaine prochaine ?', 'On [prend rendez-vous] ?', 'Ça ne [m’arrange] pas. On peut le [décaler] ?']},
  de: {title: 'Der Termin', skills: ['Sprechen', 'Wortschatz', 'Grammatik'], goal: 'Einen Termin vereinbaren, verschieben und bestätigen.',
    sentences: ['Hast du nächste Woche [Zeit]?', 'Wollen wir [einen Termin] ausmachen?', 'Das [passt mir] leider nicht. Können wir ihn [verschieben]?']},
};

/** "Heb je [tijd] volgende week?" → [{text:'Heb je ',mark:false},{text:'tijd',mark:true},…] */
export function parts(s: string) {
  return s.split(/(\[[^\]]+\])/).filter(Boolean).map(p => p.startsWith('[') ? {text: p.slice(1, -1), mark: true} : {text: p, mark: false});
}
