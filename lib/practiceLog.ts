// v106: ONE call per answered item, for every exercise type: the attempt is logged (practice_attempts — the teacher's
// "Oefenresultaten") and the shared spaced repetition is updated (word → vocab_items, grammar/mistake → practice_items),
// both in the database function record_practice (v106.sql). Before v106.sql is run, the older functions are used.
import type {SupabaseClient} from '@supabase/supabase-js';

export type PracticeSource = 'daily' | 'flashcards' | 'quiz' | 'typing' | 'match' | 'sentence' | 'conjugate' | 'errors';
/** correct · second (right at the second attempt, after a hint) · wrong · unknown ("Weet ik niet") ·
 *  self_known / self_again (flashcard self-assessment) · other (correct, but not the construction practised) */
export type PracticeResult = 'correct' | 'near' | 'second' | 'wrong' | 'unknown' | 'self_known' | 'self_again' | 'other';
export type Attempt = {source: PracticeSource; result: PracticeResult; item_kind?: 'word' | 'grammar' | 'mistake' | 'homework'; ref?: string | null; vocab_id?: string | null;
  topic?: string | null; topic_key?: string | null; qtype?: string; direction?: 'passive' | 'active' | null; prompt?: string; answer?: string; answer2?: string;
  correct?: string; accepted?: string[]; hint?: string | null; explanation?: string | null; seconds?: number; day?: string};

const today = () => new Date().toLocaleDateString('en-CA');
const cut = (s: unknown, n: number) => (typeof s === 'string' ? s.slice(0, n) : undefined);
/** The payload as stored (lengths within the table limits; nothing personal beyond the answer itself). */
export function attemptPayload(a: Attempt) {
  return {source: a.source, result: a.result, item_kind: a.item_kind || (a.vocab_id ? 'word' : 'grammar'), ref: cut(a.ref, 200), vocab_id: a.vocab_id || undefined,
    topic: cut(a.topic, 120), topic_key: cut(a.topic_key, 200), qtype: cut(a.qtype, 20), direction: a.direction || undefined, prompt: cut(a.prompt, 400),
    answer: cut(a.answer, 400), answer2: cut(a.answer2, 400), correct: cut(a.correct, 400), accepted: (a.accepted || []).slice(0, 10).map(x => String(x).slice(0, 200)),
    hint: cut(a.hint || undefined, 400), explanation: cut(a.explanation || undefined, 600), seconds: a.seconds === undefined ? undefined : Math.max(0, Math.min(3600, Math.round(a.seconds))), day: a.day || today()};
}
const missing = (e: {code?: string; message: string}) => e.code === 'PGRST202' || /could not find the function/i.test(e.message);

/** srs: true/false = update the repetition with this outcome; null = only log (e.g. a repeated card in the same round). */
export async function logPractice(db: SupabaseClient, studentId: string, a: Attempt, srs: boolean | null): Promise<void> {
  let r = await db.rpc('record_practice', {p_student: studentId, p: attemptPayload(a), p_srs: srs});
  if (r.error?.code === '23514' && a.result === 'near') r = await db.rpc('record_practice', {p_student: studentId, p: attemptPayload({...a, result: 'correct'}), p_srs: srs});   // before v170.sql: right is right, never lose the answer
  if (!r.error || srs === null || !missing(r.error)) return;
  if (a.vocab_id) await db.rpc('record_vocab_practice', {item: a.vocab_id, correct: srs});
  else if (a.ref && /^(gr|err|hw):/.test(a.ref)) await db.rpc('record_practice_item', {p_student: studentId, p_key: a.ref.slice(0, 200), p_kind: a.ref.startsWith('err:') ? 'error' : a.ref.startsWith('hw:') ? 'homework' : 'grammar', p_label: (a.topic || '').slice(0, 120), p_correct: srs});
}
