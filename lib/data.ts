'use client';
import type {SupabaseClient} from '@supabase/supabase-js';
import {progressOf, type LegacyWord} from './classroomMapping';
import {t, locale} from './i18n';
import {practisable} from './vocab/unit';
import {mergeLessons, distinctWords, lessonsGiven, withPlanned, type AgendaTime, type AgendaLike, type SessionLike} from './stats';

export type StudentRecord = {
  id: string; teacher_id: string; user_id: string | null; name: string; email: string; subject: string;
  notes: string; goals: string; homework: string; history: string;
  level: string | null; lesson_language: string | null; about: string | null; room_code?: string | null;
  archived_at?: string | null; curriculum_subject?: string | null;
};
export type LessonEntry = {id: string; student_id: string; lesson_date: string; notes: string; homework: string; words: LegacyWord[] | null; updated_at: string};
export type Recording = {id: string; student_id: string; storage_path: string; mime_type: string; size_bytes: number; duration_seconds: number; teacher_consent_at: string; student_consent_at: string; created_at: string; ai_consent_teacher_at?: string | null; ai_consent_student_at?: string | null; lesson_id?: string | null};
export type ClassroomState = {board: BoardData | null; canvas: CanvasDoc | null; updated_at: string};
export type BoardObj = {id: string; c: string; p?: number[]; ty?: 'tx'; x?: number; y?: number; txt?: string; w?: number; sz?: number};
export type BoardData = {list: string[]; cur: string; objs: Record<string, BoardObj[]>};
export type CanvasDoc = {pages: {id: string; title: string; html: string; kb?: string}[]; cur: number};

export const STUDENT_COLUMNS_BASE = 'id,teacher_id,user_id,name,email,subject,notes,goals,homework,history';
export const STUDENT_COLUMNS_V27 = STUDENT_COLUMNS_BASE + ',level,lesson_language,about,room_code';
export const STUDENT_COLUMNS_V28 = STUDENT_COLUMNS_V27 + ',archived_at,curriculum_subject';

/** True when an error means "the v27 migration has not been run yet". */
export function isMissingMigration(e: {message?: string; code?: string} | null | undefined) {
  if (!e) return false;
  return e.code === '42P01' || e.code === '42703' || e.code === 'PGRST205' || e.code === 'PGRST204' || /does not exist|could not find|schema cache/i.test(e.message || '');
}
export const MIGRATION_HINT = 'De database-update v27 is nog niet uitgevoerd. Voer supabase/v27.sql uit in de Supabase SQL Editor.';

/** Load students with the v27 columns, falling back to the old columns if v27 is not installed. */
export async function loadStudents(db: SupabaseClient, filter: {teacherId?: string; userId?: string}) {
  const build = (cols: string) => {
    let q = db.from('students').select(cols).order('name');
    if (filter.teacherId) q = q.eq('teacher_id', filter.teacherId);
    if (filter.userId) q = q.eq('user_id', filter.userId).neq('teacher_id', filter.userId); // as a student: never relations I teach myself
    return q;
  };
  const r28 = await build(STUDENT_COLUMNS_V28);
  if (!r28.error) return {data: (r28.data || []) as unknown as StudentRecord[], error: null, v27: true, v28: true};
  const r = await build(STUDENT_COLUMNS_V27);
  if (!r.error) return {data: (r.data || []) as unknown as StudentRecord[], error: null, v27: true, v28: false};
  if (!isMissingMigration(r.error)) return {data: [] as StudentRecord[], error: r.error.message, v27: true, v28: false};
  const old = await build(STUDENT_COLUMNS_BASE);
  return {data: (old.data || []) as unknown as StudentRecord[], error: old.error?.message || null, v27: false, v28: false};
}

/** Only the newest approved analysis (the function sorts newest first). Never fails the bundle: no access,
 *  an old database or a missing function simply gives no "Aandachtspunten". */
async function latestSummary(db: SupabaseClient, studentId: string): Promise<{data: unknown[] | null; error: unknown}> {
  try {
    const q = db.rpc('student_lesson_summaries', {sid: studentId}) as unknown as PromiseLike<{data: unknown[] | null; error: unknown}> & {limit?: (n: number) => PromiseLike<{data: unknown[] | null; error: unknown}>};
    return await (typeof q.limit === 'function' ? q.limit(1) : q);
  } catch (e) { return {data: null, error: e}; }
}
export async function loadStudentBundle(db: SupabaseClient, studentId: string) {
  const [lessons, recordings, assignments, state, sess, vocab, agenda] = await Promise.all([
    db.from('lesson_entries').select('id,student_id,lesson_date,notes,homework,words,updated_at').eq('student_id', studentId).order('lesson_date', {ascending: false}),
    db.from('lesson_recordings').select('*').eq('student_id', studentId).order('created_at', {ascending: false}),
    db.from('assignments').select('id,published_at').eq('student_id', studentId),
    db.from('classroom_states').select('board,canvas,updated_at').eq('student_id', studentId).maybeSingle(),
    // v43: registered lessons (joint presence) and the real word list; both optional on an older database
    db.from('lesson_sessions').select('id,student_id,lesson_date,started_at,ended_at,joint_seconds,registered_at,lesson_id,recording_id,language').eq('student_id', studentId).order('started_at', {ascending: false}),
    db.from('vocab_items').select('student_id,term,translation,created_at,source,pos,lang').eq('student_id', studentId).order('created_at', {ascending: false}),
    db.from('lessons').select('id,student_id,starts_at,ends_at,status').eq('student_id', studentId).order('starts_at', {ascending: false}),   // v144: lessons given, recorded or not
  ]);
  const sessions = sess.error ? null : withPlanned((sess.data || []) as SessionLike[], agenda.error ? [] : (agenda.data || []) as AgendaTime[]); // v151: lesson time = agenda
  // v39: latest teacher-approved analysis (same access rule for teacher and student) → "Aandachtspunten" in the header.
  // Separate call: a missing function on an older database must not affect the queries above.
  const latest = await latestSummary(db, studentId);
  const ids = (assignments.data || []).map(a => a.id as string);
  const subs = ids.length ? await db.from('homework_submissions').select('assignment_id').in('assignment_id', ids) : {data: [] as {assignment_id: string}[], error: null};
  const missing = isMissingMigration(lessons.error) || isMissingMigration(recordings.error) || isMissingMigration(state.error);
  const L = (lessons.data || []) as LessonEntry[], given = lessonsGiven(agenda.error ? [] : (agenda.data || []) as AgendaLike[], mergeLessons(L, sessions));
  // v147: words and fixed expressions only — the same rule as the practice; loose groups wait for the teacher under Woorden
  const vocabRows = practisable((vocab.error ? [] : vocab.data || []) as {student_id: string; term: string; translation: string | null; created_at: string; source: string | null; pos: string | null; lang: string | null}[]);
  return {
    given,
    vocab: vocabRows,
    missing,
    error: missing ? t(MIGRATION_HINT) : (lessons.error?.message || recordings.error?.message || state.error?.message || null),
    lessons: L,
    recordings: (recordings.data || []) as Recording[],
    state: (state.data || null) as ClassroomState | null,
    sessions,
    progress: (() => {
      const p = progressOf(given, (assignments.data || []) as {published_at: string | null}[], (subs.data || []) as {assignment_id: string}[]);
      const V = vocabRows;
      return V.length ? {...p, words: distinctWords(V)} : {...p, words: progressOf(mergeLessons(L, sessions)).words}; // v43: words = the real word list, never counted twice
    })(),
    latestAnalysis: (latest.error ? null : ((latest.data || []) as {lesson_date: string; final: unknown}[])[0] || null),
  };
}

export function allWords(lessons: LessonEntry[]) {
  const seen = new Map<string, {nl: string; uit: string; date: string}>();
  for (const l of lessons) for (const w of l.words || []) {
    const k = (w.nl || '').trim().toLowerCase();
    if (k && !seen.has(k)) seen.set(k, {nl: w.nl, uit: w.uit || '', date: l.lesson_date});
  }
  return Array.from(seen.values());
}

export async function recordingUrl(db: SupabaseClient, path: string) {
  const {data, error} = await db.storage.from('recordings').createSignedUrl(path, 600);
  return error ? {url: null, error: error.message} : {url: data.signedUrl, error: null};
}

export async function deleteRecording(db: SupabaseClient, r: Recording) {
  const tr = await db.from('lesson_recordings').select('teacher_track_path,student_track_path').eq('id', r.id).maybeSingle(); // v28 columns; ignored before v28
  const paths = [...new Set([r.storage_path, ...(tr.error ? [] : [tr.data?.teacher_track_path, tr.data?.student_track_path])].filter((p): p is string => !!p))]; // v200: student only = the same file
  const del = await db.from('lesson_recordings').delete().eq('id', r.id).select('id');
  if (del.error) return del.error.message;
  if (!del.data?.length) return t('Geen toestemming om deze opname te verwijderen.');
  const file = await db.storage.from('recordings').remove(paths);
  return file.error ? t('Opname-gegevens verwijderd, maar het bestand kon niet worden gewist: {0}', file.error.message) : null;
}

export const niceDate = (iso: string) => new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString(locale(), {weekday: 'short', day: 'numeric', month: 'long', year: 'numeric'});
export const duration = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
