// v130: trial lessons from the teacher's website — shared, pure parts (input rules, default settings, e-mail texts).
import {z} from 'zod';

const clean = (max: number) => z.string().transform(s => s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim()).pipe(z.string().max(max));
const token = z.string().regex(/^[A-Za-z0-9_-]{40,64}$/);
const start = z.string().max(40).refine(s => !Number.isNaN(Date.parse(s)));
export const BookingInput = z.discriminatedUnion('action', [
  z.object({action: z.literal('slots'), token}),
  z.object({action: z.literal('book'), token, start, first_name: clean(60).pipe(z.string().min(1)), last_name: clean(80).pipe(z.string().min(1)), email: clean(254).pipe(z.string().min(5)),
    level: clean(40).default(''), goal: clean(1000).default(''), timezone: clean(64), language: z.enum(['nl', 'en', 'es']).default('en'), website: z.string().max(200).default('')}),
  z.object({action: z.literal('view'), token}),
  z.object({action: z.literal('paid'), token}),
  z.object({action: z.literal('cancel'), token}),
  z.object({action: z.literal('join'), token}),
  z.object({action: z.literal('move'), token, start}),
]);
export type BookingRequest = z.infer<typeof BookingInput>;

/** Refusals of the database → HTTP status; everything else is an internal error (never shown to the visitor). */
export const REFUSAL: Record<string, number> = {NOT_FOUND: 404, INVALID: 400, LIMIT: 429, TAKEN: 409, TOO_LATE: 409, GONE: 410};

export type Block = {s: string; e: string};
export type WeekBlock = Block & {d: number};
export type DayException = {from: string; to: string; blocks: Block[]};
export type BookingSettings = {slug: string; enabled: boolean; require_calendar: boolean; timezone: string; minutes: number; buffer_minutes: number; step_minutes: number; min_notice_hours: number; max_days: number;
  pay_hours: number; pay_before_hours: number; change_hours: number; price_cents: number; currency: string; payment_info: string; notify_email: string | null; week: WeekBlock[]; exceptions: DayException[]};

/** Stored when the teacher gives no fixed payment details: the student reads, in the own language, that a message follows.
 *  The booking page of the website knows this sentence too (book/index.html): change both together. */
export const PAY_LATER = 'Je krijgt van mij bericht hoe je kunt betalen.';
/** MAIL_FROM on Resend's shared test address can only reach the owner of the Resend account → only the teacher's own notices. */
export const ownerMailOnly = (from: string) => /@resend\.dev\b/i.test(from);

export type BookingMessage = {id: number; kind: string; slug: string; first_name: string; last_name: string; email: string; language: 'nl' | 'en' | 'es'; level: string; goal: string; starts_at: string; visitor_timezone: string;
  teacher_timezone: string; minutes: number; payment_due: string; price_cents: number; currency: string; payment_info: string; change_hours: number; teacher: string; owner_email: string};

const LOCALE = {nl: 'nl-NL', en: 'en-GB', es: 'es-ES'};
export const when = (iso: string, tz: string, lang: 'nl' | 'en' | 'es') => new Intl.DateTimeFormat(LOCALE[lang], {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: tz}).format(new Date(iso)) + ` (${tz.replace(/_/g, ' ')})`;
const money = (m: BookingMessage, lang: 'nl' | 'en' | 'es') => new Intl.NumberFormat(LOCALE[lang], {style: 'currency', currency: m.currency}).format(m.price_cents / 100);

const TXT = {
  en: {hi: 'Hi', bye: 'Kind regards,', lesson: 'Trial lesson', mins: 'minutes', view: 'View, move or cancel your lesson',
    request: ['Your trial lesson is reserved, please pay to confirm', 'Your time is reserved. Your lesson is confirmed as soon as your payment has been received.'], pay: 'Pay before', how: 'How to pay', later: 'I will send you a message explaining how to pay.', after: 'Have you paid? Open the link below and click "I have paid".',
    confirmed: ['Your trial lesson is confirmed', 'Your payment has been received and your lesson is confirmed.'], join: 'You can join the lesson through the same link.', rule: 'You can move or cancel free of charge until {0} hours before the lesson.',
    expired: ['Your reservation has expired', 'We did not receive a payment in time, so the reservation below has expired. You are welcome to book a new time.'],
    declined: ['Your trial lesson could not be confirmed', 'Unfortunately, the lesson below cannot take place. If you have already paid, please reply to this e-mail.'],
    cancelled: ['Your trial lesson is cancelled', 'The lesson below has been cancelled.'], moved: ['Your trial lesson has been moved', 'Your lesson now takes place at the time below.']},
  nl: {hi: 'Hoi', bye: 'Groet,', lesson: 'Proefles', mins: 'minuten', view: 'Bekijk, verplaats of annuleer je les',
    request: ['Je proefles is gereserveerd, betaal om te bevestigen', 'Je tijd is gereserveerd. Je les staat vast zodra je betaling binnen is.'], pay: 'Betaal vóór', how: 'Zo betaal je', later: PAY_LATER, after: 'Heb je betaald? Open de link hieronder en klik op "Ik heb betaald".',
    confirmed: ['Je proefles staat vast', 'Je betaling is binnen en je les staat vast.'], join: 'Via dezelfde link kom je bij de les.', rule: 'Je kunt gratis verplaatsen of annuleren tot {0} uur voor de les.',
    expired: ['Je reservering is vervallen', 'Er is geen betaling op tijd binnengekomen, dus de reservering hieronder is vervallen. Je kunt altijd een nieuwe tijd boeken.'],
    declined: ['Je proefles kan niet doorgaan', 'De les hieronder kan helaas niet doorgaan. Heb je al betaald? Beantwoord dan deze mail.'],
    cancelled: ['Je proefles is geannuleerd', 'De les hieronder is geannuleerd.'], moved: ['Je proefles is verplaatst', 'Je les is nu op het tijdstip hieronder.']},
  es: {hi: 'Hola', bye: 'Un saludo,', lesson: 'Clase de prueba', mins: 'minutos', view: 'Ver, cambiar o cancelar tu clase',
    request: ['Tu clase de prueba está reservada, paga para confirmarla', 'Tu hora está reservada. La clase queda confirmada en cuanto recibamos el pago.'], pay: 'Paga antes del', how: 'Cómo pagar', later: 'Te enviaré un mensaje con cómo puedes pagar.', after: '¿Ya has pagado? Abre el enlace de abajo y haz clic en "Ya he pagado".',
    confirmed: ['Tu clase de prueba está confirmada', 'Hemos recibido tu pago y la clase está confirmada.'], join: 'Puedes entrar a la clase con el mismo enlace.', rule: 'Puedes cambiar o cancelar gratis hasta {0} horas antes de la clase.',
    expired: ['Tu reserva ha caducado', 'No recibimos el pago a tiempo, así que la reserva de abajo ha caducado. Puedes reservar otra hora cuando quieras.'],
    declined: ['Tu clase de prueba no puede confirmarse', 'Lamentablemente, la clase de abajo no puede realizarse. Si ya has pagado, responde a este correo.'],
    cancelled: ['Tu clase de prueba está cancelada', 'La clase de abajo ha sido cancelada.'], moved: ['Tu clase de prueba ha cambiado de hora', 'Tu clase es ahora a la hora indicada abajo.']},
};
const OWNER: Record<string, string> = {owner_new: 'Nieuwe proefles', owner_reported: 'Betaling gemeld, controleer of het geld binnen is', owner_cancelled: 'Proefles geannuleerd door de leerling', owner_moved: 'Proefles verplaatst door de leerling'};

/** Plain-text e-mail for one message; null = unknown kind. `link` = the visitor's secret page ('' when unknown). */
export function mailFor(m: BookingMessage, link: string, adminUrl: string): {to: string; replyTo: string; subject: string; text: string} | null {
  if (OWNER[m.kind]) return {to: m.owner_email, replyTo: m.email, subject: `${OWNER[m.kind]}: ${m.first_name} ${m.last_name}${m.kind === 'owner_new' && m.level ? ` (${m.level})` : ''}`,
    text: [m.kind === 'owner_new' ? 'Je hebt een nieuwe proefles. Hij staat al in je agenda in Lingavio.' : `${OWNER[m.kind]}.`, '', `Naam: ${m.first_name} ${m.last_name}`, m.level ? `Niveau: ${m.level}` : null, `Les: ${when(m.starts_at, m.teacher_timezone, 'nl')}, ${m.minutes} minuten`,
      m.goal ? `Doel: ${m.goal}` : null, `E-mail: ${m.email}`, `Prijs: ${money(m, 'nl')}`,
      m.kind === 'owner_new' && m.price_cents > 0 && m.payment_info === PAY_LATER ? `\nBeantwoord deze mail om te laten weten hoe de leerling kan betalen. Zonder betaling vervalt de reservering op ${when(m.payment_due, m.teacher_timezone, 'nl')}.` : null,
      m.kind === 'owner_cancelled' ? 'Was er al betaald? Dan betaal je het bedrag zelf terug.' : null, '', `Bekijken en bevestigen: ${adminUrl}`].filter(x => x !== null).join('\n')};
  const L = TXT[m.language] || TXT.en, k = m.kind as 'request' | 'confirmed' | 'expired' | 'declined' | 'cancelled' | 'moved';
  if (!['request', 'confirmed', 'expired', 'declined', 'cancelled', 'moved'].includes(k)) return null;
  const [subject, intro] = L[k], active = k === 'request' || k === 'confirmed' || k === 'moved';
  return {to: m.email, replyTo: m.owner_email, subject, text: [`${L.hi} ${m.first_name},`, '', intro, '', `${L.lesson}: ${when(m.starts_at, m.visitor_timezone, m.language)}, ${m.minutes} ${L.mins}`,
    ...(k === 'request' ? ['', `${L.pay} ${when(m.payment_due, m.visitor_timezone, m.language)}: ${money(m, m.language)}`, '', `${L.how}:`, m.payment_info === PAY_LATER ? L.later : m.payment_info, '', L.after] : []),
    ...(k === 'confirmed' ? ['', L.join] : []), ...(active ? ['', L.rule.replace('{0}', String(m.change_hours))] : []), ...(active && link ? ['', `${L.view}: ${link}`] : []), '', L.bye, m.teacher].join('\n')};
}
