// v249: booking within the lessons that are paid for (pure, unit-tested). The database decides (supabase/v249.sql); this is what the screen says.
export type LessonRequest = {id: string; student_id: string; starts_at: string; ends_at: string; timezone: string; weeks: number; status: 'pending' | 'accepted' | 'declined' | 'withdrawn'; decided_at: string | null};
export type BookingMode = 'loading' | 'book' | 'request';
/** credit: lessons left; undefined = not known yet; null = the database has no v249 yet, then booking works as before. */
export const bookingMode = (credit: number | null | undefined, lessons: number): BookingMode => (credit === undefined ? 'loading' : credit === null || credit >= lessons ? 'book' : 'request');
/** Dutch text (translation key) with its values, above the free times. */
export function creditText(credit: number, lessons: number): [string, ...number[]] {
  if (credit <= 0) return ['Je hebt geen betaalde lessen over. Je stuurt een voorstel en je docent keurt het goed.'];
  if (credit < lessons) return ['Je hebt nog {0} betaalde lessen over. Voor {1} lessen stuur je een voorstel.', credit, lessons];
  return credit === 1 ? ['Je hebt nog 1 betaalde les over.'] : ['Je hebt nog {0} betaalde lessen over.', credit];
}
/** What is on the screen: the teacher sees what waits for an answer; the learner also a recent "no" (7 days). */
export function openRequests<T extends LessonRequest>(rows: T[], learnerIds: Set<string>, now: number): {teach: T[]; learn: T[]} {
  const next = rows.filter(r => Date.parse(r.starts_at) > now), mine = (r: T) => learnerIds.has(r.student_id);
  return {teach: next.filter(r => !mine(r) && r.status === 'pending'), learn: next.filter(r => mine(r) && (r.status === 'pending' || r.status === 'declined' && !!r.decided_at && now - Date.parse(r.decided_at) < 7 * 86400e3))};
}
