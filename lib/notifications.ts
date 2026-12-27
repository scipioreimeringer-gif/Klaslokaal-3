// v149: text and link of a notification (pure, unit-tested). Rows come from triggers in supabase/v149.sql and v170.sql.
import {GAME_LABEL, workTitle, type WorkKind} from './work.ts';

export type NoteKind = 'lesson_planned' | 'lesson_moved' | 'lesson_cancelled' | 'homework_feedback' | 'daily_done' | 'homework_done' | 'practice_done';
export type Notification = {id: string; student_id: string | null; kind: NoteKind; ref_id: string | null;
  data: {starts_at?: string; from?: string; count?: number; title?: string; /* v170 */ topics?: string[] | null; score?: number; total?: number; day?: string; session?: string; game?: string | null}; created_at: string; read_at: string | null};

const ONE = {lesson_planned: 'Nieuwe les gepland', lesson_moved: 'Les verplaatst', lesson_cancelled: 'Les geannuleerd', homework_feedback: 'Feedback op je huiswerk'};
const MORE = {lesson_planned: '{0} nieuwe lessen gepland', lesson_moved: '{0} lessen verplaatst', lesson_cancelled: '{0} lessen geannuleerd', homework_feedback: 'Feedback op je huiswerk'};
/** v170: a student made something: which of the three kinds; null for the other notifications. */
export const workKindOf = (k: NoteKind): WorkKind | null => (k === 'daily_done' ? 'daily' : k === 'homework_done' ? 'homework' : k === 'practice_done' ? 'self' : null);
/** Dutch text (translation key) with its values. `tr` translates the names the app itself gives (a game, "Huiswerk"). */
export function noteText(n: Pick<Notification, 'kind' | 'data'>, who = '', tr: (s: string) => string = s => s): [string, ...(string | number)[]] {
  const {score, total, count, title, topics, game} = n.data, name = who || tr('Je leerling'), scored = !!total;
  if (n.kind === 'daily_done') return scored ? ['{0} heeft de dagelijkse oefeningen gemaakt: {1} van {2} goed.', name, score || 0, total!] : ['{0} heeft de dagelijkse oefeningen gemaakt.', name];
  if (n.kind === 'homework_done') { const w = workTitle(title, topics?.map(topic => ({topic})), tr('Huiswerk')); return scored ? ['{0} heeft je huiswerk gemaakt: {1}, {2} van {3} goed.', name, w, score || 0, total!] : ['{0} heeft je huiswerk gemaakt: {1}.', name, w]; }
  if (n.kind === 'practice_done') { const w = game ? tr(GAME_LABEL[game] || game) : workTitle(title, null, tr('Eigen oefening')); return scored ? ['{0} heeft zelf extra geoefend: {1}, {2} van {3} goed.', name, w, score || 0, total!] : ['{0} heeft zelf extra geoefend: {1}.', name, w]; }
  const c = count || 1; return [(c > 1 ? MORE : ONE)[n.kind], c];
}
export function noteHref(n: Pick<Notification, 'kind' | 'ref_id' | 'student_id' | 'data'>) {
  const enc = encodeURIComponent;
  if (n.kind === 'homework_feedback') return `/mijn-profiel?student=${enc(n.student_id || '')}&tab=huiswerk`;
  if (workKindOf(n.kind)) {
    const ref = n.kind === 'daily_done' ? 'daily:' + (n.data.day || '') : n.kind === 'homework_done' ? 'homework:' + (n.ref_id || '') : n.data.game ? `game:${n.data.game}_${n.data.day || ''}` : 'self:' + (n.ref_id || '');
    return `/leerlingen?student=${enc(n.student_id || '')}&tab=huiswerk&werk=${enc(ref)}`;
  }
  return n.ref_id ? '/agenda?les=' + enc(n.ref_id) : '/agenda';
}
