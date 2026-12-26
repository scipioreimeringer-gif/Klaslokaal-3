// v149: text and link of a notification (pure, unit-tested). Rows come from triggers in supabase/v149.sql.
export type Notification = {id: string; student_id: string | null; kind: 'lesson_planned' | 'lesson_moved' | 'lesson_cancelled' | 'homework_feedback'; ref_id: string | null;
  data: {starts_at?: string; from?: string; count?: number; title?: string}; created_at: string; read_at: string | null};

const ONE = {lesson_planned: 'Nieuwe les gepland', lesson_moved: 'Les verplaatst', lesson_cancelled: 'Les geannuleerd', homework_feedback: 'Feedback op je huiswerk'};
const MORE = {lesson_planned: '{0} nieuwe lessen gepland', lesson_moved: '{0} lessen verplaatst', lesson_cancelled: '{0} lessen geannuleerd', homework_feedback: 'Feedback op je huiswerk'};
export function noteTitle(n: Pick<Notification, 'kind' | 'data'>): [string, number] { const c = n.data.count || 1; return [(c > 1 ? MORE : ONE)[n.kind], c]; }
export function noteHref(n: Pick<Notification, 'kind' | 'ref_id' | 'student_id'>) {
  if (n.kind === 'homework_feedback') return `/mijn-profiel?student=${encodeURIComponent(n.student_id || '')}&tab=huiswerk`;
  return n.ref_id ? '/agenda?les=' + encodeURIComponent(n.ref_id) : '/agenda';
}
