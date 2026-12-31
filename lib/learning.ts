'use client';
import {within} from './within';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {AnalysisDoc, AnalysisStatus} from './analysisTypes';
import {relationLanguage} from './languages';
import {t, translated, getLang} from './i18n';
import {authFetch} from './authFetch';
import {shownMeaning, type Gloss} from './gloss';

export type VocabItem = {id: string; student_id: string; term: string; translation: string; example: string; kind: 'word' | 'expression'; status: 'new' | 'practicing' | 'mastered'; source: 'teacher' | 'lesson' | 'ai' | 'student' | 'level' | 'canvas';
  /* v35 */ lang?: string | null; pos?: string | null; /* v44 */ level?: string | null; lesson_id?: string | null; source_page?: string | null; difficult?: boolean; /* v148 */ approved_at?: string | null; grammar?: unknown; /* v222 */ foreign?: boolean; created_at: string; lesson_date: string | null; correct_count: number; wrong_count: number; streak: number; due_at: string; last_practiced_at: string | null};
export type Goal = {id: string; code: string | null; subject: string; level: string; skill: string; title: string; description: string; sort: number; owner_teacher: string | null};
export type GoalStatus = 'not_started' | 'in_progress' | 'covered' | 'review' | 'mastered';
export type GoalProgress = {student_id: string; goal_id: string; status: GoalStatus; basis: 'teacher' | 'ai_confirmed' | 'practice' | 'intake'; note: string; lesson_date: string | null; updated_at: string;
  /* v34 */ hidden?: boolean; title_override?: string | null; level_override?: string | null; lesson_refs?: string[]};
export type AnalysisRow = {id: string; student_id: string; recording_id: string | null; lesson_date: string; status: AnalysisStatus; transcript: string | null; source_quality: string; draft: AnalysisDoc | null; final: AnalysisDoc | null; error: string | null; approved_at: string | null; created_at: string; is_test?: boolean};
export type PracticeSession = {id: string; kind: string; score: number; total: number; duration_seconds: number; assignment_id: string | null; created_at: string};

/** Exactly four statuses, in this order (in_progress is shown as "Nog oefenen"). */
export const GOAL_STATUS_LABEL: Record<GoalStatus, string> = translated({not_started: 'Nog niet behandeld', covered: 'In ontwikkeling', in_progress: 'In ontwikkeling', review: 'Extra oefenen', mastered: 'Beheerst'});   // v64: four statuses; older "covered" counts as in development
/** v64: the four statuses shown and set ("covered" from before stays stored and is shown as In ontwikkeling). */
export const GOAL_STATUSES: GoalStatus[] = ['not_started', 'in_progress', 'review', 'mastered'];
export const shownStatus = (s: GoalStatus | null | undefined): GoalStatus => (s === 'covered' ? 'in_progress' : s || 'not_started');
export const SKILLS = ['grammatica', 'woordenschat', 'zinsbouw', 'communicatie', 'uitspraak', 'spreken', 'luisteren', 'lezen', 'schrijven', 'overig'] as const;
export const SKILL_LABEL: Record<string, string> = translated({grammatica: 'Grammatica', woordenschat: 'Woordenschat', zinsbouw: 'Zinsbouw', communicatie: 'Communicatie', uitspraak: 'Uitspraak', spreken: 'Spreken', luisteren: 'Luisteren', lezen: 'Lezen', schrijven: 'Schrijven', overig: 'Overig'});
export const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export const SUBJECTS: Record<string, string> = translated({nl: 'Nederlands', en: 'Engels', es: 'Spaans', pt: 'Portugees', fr: 'Frans', de: 'Duits'});
export const VOCAB_STATUS_LABEL = translated({new: 'Nieuw', practicing: 'Aan het oefenen', mastered: 'Beheerst'} as const);

/** Same rule as the server (lib/server/context.ts). */
export const subjectOf = relationLanguage;

export async function authedPost<T>(db: SupabaseClient, path: string, body: unknown): Promise<T> {
  const r = await authFetch(db, path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body && typeof body === 'object' && !Array.isArray(body) ? {uiLang: getLang(), ...body} : body)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(t((j as {error?: string}).error || '') || t('Fout {0}', r.status));
  return j as T;
}

/** The AI may be making new meanings (up to a minute). It goes on and stores them for the next time; now the stored ones are used (withMeaning). */
export const GLOSS_WAIT = 4000;
// v245: going back or refreshing while a request is still running waits for that one, so the AI never makes the same meanings twice
type Glosses = {glosses?: Record<string, Gloss>; tl?: string};
const asking = new Map<string, Promise<Glosses>>();
function askGlosses(db: SupabaseClient, studentId: string, ex: string) {
  const k = studentId + ':' + ex, p = asking.get(k) || authedPost<Glosses>(db, '/api/vocab/gloss', {studentId, lang: ex}).finally(() => asking.delete(k));
  asking.set(k, p); return p;
}
/** v95: word meanings for practice (stored ones + the missing ones filled once by AI). Never throws: {} when unavailable. */
export async function loadGlosses(db: SupabaseClient, studentId: string, ex: string): Promise<{glosses: Record<string, Gloss>; tl: string}> {
  try { const r = await within(askGlosses(db, studentId, ex), GLOSS_WAIT, {}); return {glosses: r.glosses || {}, tl: r.tl || ex}; }
  catch { return {glosses: {}, tl: ex}; }
}
/** v95: what the learner sees as meaning (A1: translation; from A2: meaning in the new language) + the translation as help. */
export function withMeaning<T extends {id: string; translation: string}>(items: T[], g: {glosses: Record<string, Gloss>; tl: string}, level: string | null | undefined): (T & {help: string})[] {
  return items.map(i => { const m = shownMeaning({translation: i.translation, gloss: g.glosses[i.id] || (i as {gloss?: Gloss | null}).gloss}, level, g.tl); return {...i, translation: m.meaning, help: m.help}; });
}

/** v222: the stored words that belong to another language (decided on the server, no AI). Not reachable: nothing is marked. */
export async function foreignWords(db: SupabaseClient, studentId: string): Promise<Set<string>> {
  try { return new Set((await within(authedPost<{ids?: string[]}>(db, '/api/vocab/language', {studentId}), 8000, {})).ids || []); } catch { return new Set(); }
}
export async function loadVocab(db: SupabaseClient, studentId: string) {
  const [r, foreign] = await Promise.all([db.from('vocab_items').select('*').eq('student_id', studentId).order('created_at', {ascending: false}), foreignWords(db, studentId)]);
  return {items: ((r.data || []) as VocabItem[]).map(v => (foreign.has(v.id) ? {...v, foreign: true} : v)), error: r.error?.message || null};
}

/** Insert words, skipping ones already in the list (case-insensitive unique index). */
export async function addVocab(db: SupabaseClient, studentId: string, words: {term: string; translation: string; example?: string; kind?: 'word' | 'expression'}[], source: VocabItem['source'], lessonDate?: string | null) {
  let added = 0, skipped = 0;
  for (const w of words) {
    const term = w.term.trim(); if (!term) continue;
    const r = await db.from('vocab_items').insert({student_id: studentId, term, translation: w.translation.trim(), example: (w.example || '').trim(), kind: w.kind || (term.includes(' ') ? 'expression' : 'word'), source, lesson_date: lessonDate || null});
    if (r.error) skipped++; else added++;
  }
  return {added, skipped};
}

/** Approve an AI analysis: final version visible to the student, chosen words → vocabulary, chosen goals → progress. */
export async function approveAnalysis(db: SupabaseClient, a: AnalysisRow, final: AnalysisDoc, goals: {code: string; status: Exclude<GoalStatus, 'mastered' | 'not_started'>}[], userId: string) {
  if (a.is_test) throw new Error(t('Een TEST-analyse wordt nooit met een leerling gedeeld.')); // nothing is written for tests
  const vocab = await addVocab(db, a.student_id, final.vocabulary, 'ai', a.lesson_date);
  let goalsSaved = 0;
  if (goals.length) {
    const {data: rows} = await db.from('curriculum_goals').select('id,code').in('code', goals.map(g => g.code));
    for (const g of goals) {
      const id = (rows || []).find(r => r.code === g.code)?.id; if (!id) continue;
      const cur = await db.from('student_goal_progress').select('status').eq('student_id', a.student_id).eq('goal_id', id).maybeSingle();
      if (cur.data?.status === 'mastered' || (cur.data?.status === 'covered' && g.status === 'in_progress')) continue; // never lower a teacher's judgement
      const r = await db.from('student_goal_progress').upsert({student_id: a.student_id, goal_id: id, status: g.status, basis: 'ai_confirmed', lesson_date: a.lesson_date, updated_at: new Date().toISOString()}, {onConflict: 'student_id,goal_id'});
      if (!r.error) goalsSaved++;
    }
  }
  const r = await db.from('lesson_analyses').update({status: 'approved', final, approved_by: userId, approved_at: new Date().toISOString(), updated_at: new Date().toISOString()}).eq('id', a.id);
  if (r.error) throw new Error(r.error.message);
  return {vocab, goalsSaved};
}

/** Retention: remove this teacher's recordings and analyses past their expiry date (default 12 months). */
export async function purgeExpired(db: SupabaseClient) {
  const now = new Date().toISOString();
  const recs = await db.from('lesson_recordings').select('id,storage_path,teacher_track_path,student_track_path').lt('expires_at', now).limit(50);
  if (recs.error || !recs.data?.length) { await db.from('lesson_analyses').delete().lt('expires_at', now); return 0; }
  await db.storage.from('recordings').remove(recs.data.flatMap(r => [r.storage_path, r.teacher_track_path, r.student_track_path]).filter(Boolean) as string[]);
  await db.from('lesson_recordings').delete().in('id', recs.data.map(r => r.id));
  await db.from('lesson_analyses').delete().lt('expires_at', now);
  return recs.data.length;
}

export {checkText} from './answers';
