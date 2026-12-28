// v211: a daily reminder in the learner's own calendar: free, no account, no permission, and it also works when the app is closed.
const TITLE: Record<string, string> = {nl: 'Dagelijkse oefeningen', en: 'Daily exercises', pt: 'Exercícios diários', es: 'Ejercicios diarios', fr: 'Exercices quotidiens', de: 'Tägliche Übungen'};
export const SITE = 'https://www.lingavio.com/oefenen', MINUTES = 15;
export const okTime = (s: string | null | undefined): s is string => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '');
export const titleFor = (lang: string) => 'Lingavio: ' + (TITLE[lang] || TITLE.en);
const pad = (n: number) => String(n).padStart(2, '0');
/** Start and end without a time zone: seven in the evening is seven in the evening wherever the learner is. */
export function span(time: string, day: string) { const [h, m] = time.split(':').map(Number), a = new Date(Date.parse(day + 'T00:00:00Z') + (h * 60 + m) * 6e4), f = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`; return [f(a), f(new Date(a.getTime() + MINUTES * 6e4))]; }
/** The calendar file (iPhone, Mac, Outlook). The fixed UID keeps a second one from becoming a second appointment in most calendars. */
export function reminderFile(time: string, lang: string, day: string): string {
  const [from, to] = span(time, day), title = titleFor(lang);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lingavio//Oefenen//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:dagelijks-oefenen@lingavio.com', `DTSTAMP:${from}Z`, `DTSTART:${from}`, `DTEND:${to}`, 'RRULE:FREQ=DAILY', `SUMMARY:${title}`, `DESCRIPTION:${SITE}`, `URL:${SITE}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
export const googleLink = (time: string, lang: string, day: string) => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({action: 'TEMPLATE', text: titleFor(lang), dates: span(time, day).join('/'), details: SITE, recur: 'RRULE:FREQ=DAILY', trp: 'false'});
