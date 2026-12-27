// v178: what a teacher shares about one lesson: feedback, pronunciation points and lesson material (supabase/v178.sql).
import type {SupabaseClient} from '@supabase/supabase-js';
import {LIB_COLS, type LibraryItem} from './library.ts';

export type LessonShare = {feedback: string; pronunciation: string; materials: LibraryItem[]; /** which version this is */ updatedAt?: string; /** before v178.sql */ missing: boolean; error: string};
export const NO_SHARE: LessonShare = {feedback: '', pronunciation: '', materials: [], missing: false, error: ''};
export const shareMissing = (code?: string) => code === 'PGRST205' || code === '42P01';
/** Links to material the reader may no longer open are left out. */
export function toShare(s: {data: unknown; error: {code?: string; message: string} | null}, links: {data: unknown; error: {code?: string; message: string} | null}, items: LibraryItem[]): LessonShare {
  const e = s.error || links.error, row = s.data as {feedback?: string; pronunciation?: string; updated_at?: string} | null;
  const ids = new Set(((links.data || []) as {item_id: string}[]).map(x => x.item_id));
  return {feedback: row?.feedback || '', pronunciation: row?.pronunciation || '', materials: items.filter(i => ids.has(i.id)), updatedAt: row?.updated_at, missing: !!e && shareMissing(e.code), error: e && !shareMissing(e.code) ? e.message : ''};
}
export async function loadShare(db: SupabaseClient, student: string, key: string): Promise<LessonShare> {
  const [s, l] = await Promise.all([db.from('lesson_shares').select('feedback,pronunciation,updated_at').eq('student_id', student).eq('lesson_key', key).maybeSingle(),
    db.from('lesson_materials').select('item_id').eq('student_id', student).eq('lesson_key', key)]);
  const ids = ((l.data || []) as {item_id: string}[]).map(x => x.item_id);
  const i = ids.length ? await db.from('library_items').select(LIB_COLS).in('id', ids).order('level').order('lesson_no') : {data: []};
  return toShare(s, l, (i.data || []) as LibraryItem[]);
}
export const saveShare = (db: SupabaseClient, student: string, key: string, x: {feedback: string; pronunciation: string}) =>
  db.from('lesson_shares').upsert({student_id: student, lesson_key: key, feedback: x.feedback.trim(), pronunciation: x.pronunciation.trim()}, {onConflict: 'student_id,lesson_key'});
/** Material of a lesson is always also ready for the learner under "Lesmateriaal". */
export async function addMaterial(db: SupabaseClient, student: string, key: string, item: string) {
  const a = await db.from('library_access').upsert({student_id: student, item_id: item}, {onConflict: 'student_id,item_id', ignoreDuplicates: true});
  return a.error ? a : db.from('lesson_materials').upsert({student_id: student, lesson_key: key, item_id: item}, {onConflict: 'student_id,lesson_key,item_id', ignoreDuplicates: true});
}
/** Only the link with this lesson goes; the learner keeps the material. */
export const removeMaterial = (db: SupabaseClient, student: string, key: string, item: string) =>
  db.from('lesson_materials').delete().eq('student_id', student).eq('lesson_key', key).eq('item_id', item);
