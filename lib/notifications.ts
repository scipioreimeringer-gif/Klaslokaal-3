// v149: text and link of a notification (pure, unit-tested). Rows come from triggers in supabase/v149.sql, v170.sql, v175.sql, v181.sql and v249.sql.
import {GAME_LABEL, workTitle, type WorkKind} from './work.ts';

export type NoteKind = 'lesson_planned' | 'lesson_moved' | 'lesson_cancelled' | 'lesson_request' | 'lesson_request_declined' | 'homework_new' | 'homework_feedback' | 'feedback_lesson' | 'message_new' | 'words_added' | 'daily_done' | 'homework_done' | 'practice_done';
/** v175: a kind this version does not know yet is skipped, never shown as something else. */
export const NOTE_KINDS: readonly string[] = ['lesson_planned', 'lesson_moved', 'lesson_cancelled', 'lesson_request', 'lesson_request_declined', 'homework_new', 'homework_feedback', 'feedback_lesson', 'message_new', 'words_added', 'daily_done', 'homework_done', 'practice_done'];
export type Notification = {id: string; student_id: string | null; kind: NoteKind; ref_id: string | null;
  data: {starts_at?: string; from?: string; count?: number; title?: string; /* v170 */ topics?: string[] | null; score?: number; total?: number; day?: string; session?: string; game?: string | null; /* v181: the lesson page in the agenda */ key?: string; /* v175: the homework was deleted */ gone?: boolean}; created_at: string; read_at: string | null};

/** v256: the switch in the settings that a kind belongs to; the database has the same list (note_group in supabase/v256.sql). */
export const NOTE_GROUP: Record<NoteKind, string> = {lesson_planned: 'lessons', lesson_moved: 'lessons', lesson_cancelled: 'lessons', lesson_request_declined: 'lessons', lesson_request: 'requests', message_new: 'messages',
  homework_new: 'homework_new', homework_feedback: 'feedback', feedback_lesson: 'feedback', words_added: 'words', daily_done: 'daily', homework_done: 'homework', practice_done: 'practice'};
/** Which switches there are: per side of the lesson, with the Dutch text. daily, homework and practice are columns of v170, the rest is in `off`. */
export const NOTE_CHOICES: Record<'teacher' | 'student', [group: string, text: string][]> = {
  teacher: [['homework', 'Je leerling heeft je huiswerk gemaakt'], ['daily', 'Je leerling heeft de dagelijkse oefeningen gemaakt'], ['practice', 'Je leerling heeft zelf extra geoefend'], ['requests', 'Je leerling stelt een les voor'], ['lessons', 'Een les is gepland, verplaatst of geannuleerd'], ['messages', 'Je hebt een nieuw bericht']],
  student: [['lessons', 'Een les is gepland, verplaatst of geannuleerd'], ['homework_new', 'Er is nieuw huiswerk'], ['feedback', 'Je docent heeft feedback gegeven'], ['words', 'Er staan nieuwe woorden in je woordenlijst'], ['messages', 'Je hebt een nieuw bericht']]};
/** v256: the text on the phone. It can be on a locked screen and goes through Apple: no names, titles or scores. */
export function pushText(n: Pick<Notification, 'kind' | 'data'>): [string, ...(string | number)[]] {
  const own: Partial<Record<NoteKind, string>> = {daily_done: 'Je leerling heeft de dagelijkse oefeningen gemaakt', homework_done: 'Je leerling heeft je huiswerk gemaakt', practice_done: 'Je leerling heeft zelf extra geoefend', homework_new: 'Er is nieuw huiswerk', homework_feedback: 'Je hebt feedback op je huiswerk', message_new: 'Je hebt een nieuw bericht'};
  return own[n.kind] ? [own[n.kind]!] : noteText({kind: n.kind, data: {count: n.data.count}});
}

const ONE = {lesson_planned: 'Nieuwe les gepland', lesson_moved: 'Les verplaatst', lesson_cancelled: 'Les geannuleerd', lesson_request: 'Voorstel voor een les', lesson_request_declined: 'Je voorstel ging niet door'};
const MORE = {lesson_planned: '{0} nieuwe lessen gepland', lesson_moved: '{0} lessen verplaatst', lesson_cancelled: '{0} lessen geannuleerd', lesson_request: 'Voorstel voor {0} lessen', lesson_request_declined: 'Je voorstel voor {0} lessen ging niet door'};
/** v170: a student made something: which of the three kinds; null for the other notifications. */
export const workKindOf = (k: NoteKind): WorkKind | null => (k === 'daily_done' ? 'daily' : k === 'homework_done' ? 'homework' : k === 'practice_done' ? 'self' : null);
/** Dutch text (translation key) with its values. `tr` translates the names the app itself gives (a game, "Huiswerk"). */
export function noteText(n: Pick<Notification, 'kind' | 'data'>, who = '', tr: (s: string) => string = s => s): [string, ...(string | number)[]] {
  const {score, total, count, title, topics, game} = n.data, name = who || tr('Je leerling'), scored = !!total;
  if (n.kind === 'daily_done') return scored ? ['{0} heeft de dagelijkse oefeningen gemaakt: {1} van {2} goed.', name, score || 0, total!] : ['{0} heeft de dagelijkse oefeningen gemaakt.', name];
  if (n.kind === 'homework_done') { const w = workTitle(title, topics?.map(topic => ({topic})), tr('Huiswerk')); return scored ? ['{0} heeft je huiswerk gemaakt: {1}, {2} van {3} goed.', name, w, score || 0, total!] : ['{0} heeft je huiswerk gemaakt: {1}.', name, w]; }
  if (n.kind === 'practice_done') { const w = game ? tr(GAME_LABEL[game] || game) : workTitle(title, null, tr('Eigen oefening')); return scored ? ['{0} heeft zelf extra geoefend: {1}, {2} van {3} goed.', name, w, score || 0, total!] : ['{0} heeft zelf extra geoefend: {1}.', name, w]; }
  const c = count || 1, work = () => workTitle(title, topics?.map(topic => ({topic})), tr('Huiswerk'));
  if (n.kind === 'homework_new') return ['Nieuw huiswerk: {0}', work()];
  if (n.kind === 'homework_feedback') return ['Feedback op je huiswerk: {0}', work()];
  if (n.kind === 'feedback_lesson') return ['Feedback op je les'];
  if (n.kind === 'message_new') return c > 1 ? ['{0} nieuwe berichten van {1}', c, who || tr('Onbekend')] : ['Nieuw bericht van {0}', who || tr('Onbekend')];
  if (n.kind === 'words_added') return c > 1 ? ['{0} nieuwe woorden in je woordenlijst', c] : ['Nieuw woord in je woordenlijst'];
  return [(c > 1 ? MORE : ONE)[n.kind], c];
}
/** v175: one homework of the learner; the page opens it at once. */
export const homeworkHref = (student: string, assignment: string) => `/mijn-profiel?student=${encodeURIComponent(student)}&tab=huiswerk&werk=homework%3A${encodeURIComponent(assignment)}`;
/** v231: one lesson of the learner, opened inside the agenda. */
export const reportHref = (student: string, key: string) => `/agenda?student=${encodeURIComponent(student)}&verslag=${encodeURIComponent(key)}`;
export function noteHref(n: Pick<Notification, 'kind' | 'ref_id' | 'student_id' | 'data'>) {
  const enc = encodeURIComponent;
  if (n.kind === 'homework_new' || n.kind === 'homework_feedback') return homeworkHref(n.student_id || '', n.ref_id || '');
  if (n.kind === 'feedback_lesson') return reportHref(n.student_id || '', n.data.key || '');
  if (n.kind === 'words_added') return `/mijn-profiel?student=${enc(n.student_id || '')}&tab=woorden`;
  if (n.kind === 'message_new') return '/?chat=' + enc(n.student_id || '');
  if (workKindOf(n.kind)) {
    const ref = n.kind === 'daily_done' ? 'daily:' + (n.data.day || '') : n.kind === 'homework_done' ? 'homework:' + (n.ref_id || '') : n.data.game ? `game:${n.data.game}_${n.data.day || ''}` : 'self:' + (n.ref_id || '');
    return `/leerlingen?student=${enc(n.student_id || '')}&tab=huiswerk&werk=${enc(ref)}`;
  }
  if (n.kind === 'lesson_request' || n.kind === 'lesson_request_declined') return '/agenda?voorstel=' + enc(n.ref_id || '');
  return '/agenda?les=' + enc(n.ref_id || '');
}
/** v175: the link of a notification in the list. The page that opens reads ?melding= and marks it once the content is there. */
export const noteLink = (n: Pick<Notification, 'id' | 'kind' | 'ref_id' | 'student_id' | 'data'>) => { const h = noteHref(n); return n.kind === 'message_new' ? h : h + '&melding=' + encodeURIComponent(n.id); };
/** One account can be teacher and learner: only what belongs to the profile that is open now. */
export const notesFor = <T extends Pick<Notification, 'student_id' | 'kind'>>(list: T[], mode: string | null, mine: Set<string>): T[] =>
  list.filter(n => NOTE_KINDS.includes(n.kind) && (mode === 'student') === (!!n.student_id && mine.has(n.student_id)));
/** "5 minuten geleden"; after a week the date. Null = less than a minute ago. */
export function agoText(at: string, now: number, loc: string): string | null {
  const s = Math.max(0, (now - Date.parse(at)) / 1000), f = new Intl.RelativeTimeFormat(loc, {numeric: 'always'});
  if (s < 60) return null; if (s < 3600) return f.format(-Math.floor(s / 60), 'minute'); if (s < 86400) return f.format(-Math.floor(s / 3600), 'hour'); if (s < 7 * 86400) return f.format(-Math.floor(s / 86400), 'day');
  return new Date(at).toLocaleDateString(loc, {day: 'numeric', month: 'long', ...(new Date(at).getFullYear() !== new Date(now).getFullYear() ? {year: 'numeric'} : {})});
}
