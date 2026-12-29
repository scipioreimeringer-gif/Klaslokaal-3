// Server-only AI helpers. Never import from client components.
// All AI runs on OpenAI (one key: OPENAI_API_KEY): text tasks via Chat Completions with
// strict JSON-schema output, speech-to-text via the transcription endpoint.
// Every route authenticates with the user's own Supabase session, so RLS decides access.
import 'server-only';
import {createClient, type SupabaseClient, type User} from '@supabase/supabase-js';
import type {z} from 'zod';
import {AiError, chatJson, modelCheck, modelFast, modelStrong, pricePerMTok} from './openai';
import {TRANSCRIBE_PROMPT, unclearMark} from '../transcript';
import {pseudonymizer} from '../pseudonym';

export const MODEL_FAST = modelFast();
export const MODEL_STRONG = modelStrong();

export class HttpError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }

export async function authUser(req: Request): Promise<{db: SupabaseClient; user: User; token: string}> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new HttpError(500, 'Supabase-configuratie ontbreekt');
  if (!token) throw new HttpError(401, 'Log eerst in');
  const db = createClient(url, key, {global: {headers: {Authorization: `Bearer ${token}`}}, auth: {persistSession: false, autoRefreshToken: false}});
  const {data: {user}, error} = await db.auth.getUser(token);
  if (error || !user) throw new HttpError(401, 'Ongeldige sessie, log opnieuw in');
  return {db, user, token};
}

export function jsonError(e: unknown) {
  const status = e instanceof HttpError || e instanceof AiError ? e.status : 500;
  const message = e instanceof Error ? e.message : 'Onbekende fout';
  return Response.json({error: message}, {status});
}

/** names (v86): people's names are replaced by [NAAM1]… before the call and put back in the answer (privacy). */
type AskOpts = {maxTokens?: number; effort?: 'low' | 'medium' | 'high'; log?: UsageCtx; names?: (string | null | undefined)[]};
async function ask<S extends z.ZodType>(model: string, schema: S, system: string, user: string, opts: AskOpts): Promise<z.infer<S>> {
  const ps = pseudonymizer(opts.names || []);
  const sys = ps.active ? ps.hide(system) + '\nPeople\'s names are replaced by placeholders such as [NAAM1]; keep them exactly as they are.' : system;
  const r = await chatJson({schema, name: (opts.log?.kind || 'result') + '_output', system: sys, user: ps.hide(user), model, fallbackModel: modelFast(), maxTokens: opts.maxTokens, effort: opts.effort});
  if (opts.log) await logUsage(opts.log, r.model, r.inputTokens, r.outputTokens);
  return ps.show(r.data);
}
/** Fast tasks: translation, exercises, lesson preparation (OPENAI_MODEL). */
export const askFast = <S extends z.ZodType>(schema: S, system: string, user: string, opts: AskOpts = {}) => ask(modelFast(), schema, system, user, {effort: 'low', ...opts});
/** Quality-critical tasks: lesson analysis, canvas restructuring (OPENAI_MODEL_STRONG, falls back to OPENAI_MODEL). */
export const askStrong = <S extends z.ZodType>(schema: S, system: string, user: string, opts: AskOpts = {}) => ask(modelStrong(), schema, system, user, {effort: 'medium', maxTokens: 16000, ...opts});
/** v165: only the independent check of the word exercises (OPENAI_MODEL_CHECK, default gpt-5.4). */
export const askCheck = <S extends z.ZodType>(schema: S, system: string, user: string, opts: AskOpts & {model?: string} = {}) => ask(opts.model || modelCheck(), schema, system, user, {effort: 'low', maxTokens: 16000, ...opts});
/** Speech-to-text via OpenAI, with timestamped segments (used to merge per-speaker tracks). */
export async function transcribe(audio: Blob, filename: string, languageHint?: string, log?: UsageCtx): Promise<{text: string | null; segments: {start: number; end: number; text: string}[]; duration: number; reason?: string}> {
  const none = (reason: string) => ({text: null, segments: [], duration: 0, reason});
  if (!process.env.OPENAI_API_KEY) return none('Transcriptie niet beschikbaar: OPENAI_API_KEY ontbreekt in Vercel');
  if (audio.size > 25 * 1024 * 1024) return none('Opname is groter dan 25 MB; transcriptie overgeslagen');
  const form = new FormData();
  form.append('file', audio, filename);
  form.append('model', process.env.OPENAI_TRANSCRIBE_MODEL || 'whisper-1');
  form.append('response_format', 'verbose_json');
  if (languageHint && /^[a-z]{2}$/.test(languageHint)) form.append('language', languageHint);
  // v72: same model; a style prompt asks for VERBATIM text (learner mistakes, hesitations and repetitions kept) instead of
  // cleaned-up sentences. Overridable via OPENAI_TRANSCRIBE_PROMPT ('' switches it off).
  const prompt = process.env.OPENAI_TRANSCRIBE_PROMPT ?? TRANSCRIBE_PROMPT;
  if (prompt) form.append('prompt', prompt.slice(0, 800));
  const r = await fetch((process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '') + '/audio/transcriptions', {method: 'POST', headers: {Authorization: `Bearer ${process.env.OPENAI_API_KEY}`}, body: form});
  const j = await r.json().catch(() => ({})) as {text?: string; duration?: number; segments?: {start: number; end: number; text: string; avg_logprob?: number; no_speech_prob?: number}[]; error?: {message?: string}};
  if (!r.ok) return none('Transcriptie mislukt: ' + (j.error?.message || r.status));
  const duration = Math.round(Number(j.duration) || 0);
  if (log) await logUsage(log, process.env.OPENAI_TRANSCRIBE_MODEL || 'whisper-1', 0, 0, duration);
  // v72: low-confidence segments are marked, so the analysis never registers a certain error on them
  return {text: String(j.text || '').trim(), segments: (j.segments || []).map(s => ({start: Number(s.start) || 0, end: Number(s.end) || 0, text: unclearMark(String(s.text || ''), s.avg_logprob, s.no_speech_prob)})), duration};
}

/* ---------------- usage log, cost estimate and fair-use limits ---------------- */
export type UsageKind = 'translate' | 'tidy' | 'analysis' | 'transcription' | 'exercises' | 'prepare' | 'assistant' | 'vocab' | 'games';
export type UsageCtx = {db: SupabaseClient; userId: string; kind: UsageKind; studentId?: string | null; cached?: boolean};
/** Audio price per minute (OpenAI whisper-1; override via env). Token prices: see pricePerMTok in ./openai. */
const AUDIO_USD_PER_MIN = () => Number(process.env.OPENAI_TRANSCRIBE_USD_PER_MIN || '0.006');
export function estimateCost(model: string, input: number, output: number, audioSeconds = 0) {
  const p = pricePerMTok(model);
  return (input * p[0] + output * p[1]) / 1e6 + (audioSeconds / 60) * (audioSeconds ? AUDIO_USD_PER_MIN() : 0);
}
async function logUsage(ctx: UsageCtx, model: string, input: number, output: number, audioSeconds = 0) {
  const kind: UsageKind = audioSeconds ? 'transcription' : ctx.kind;
  await ctx.db.from('ai_usage').insert({user_id: ctx.userId, student_id: ctx.studentId || null, kind, model, input_tokens: input, output_tokens: output, audio_seconds: audioSeconds, cost_usd: Number(estimateCost(model, input, output, audioSeconds).toFixed(5)), cached: !!ctx.cached});
}
/** Daily limits per user (non-cached calls). Configurable via env AI_DAILY_LIMITS='{"translate":400}'. */
const DEFAULT_LIMITS: Record<UsageKind, number> = {translate: 400, tidy: 30, analysis: 15, transcription: 40, exercises: 200 /* v66: counts AI calls; one homework = 4–6 small calls (blocks + review), so ≈ 40 homework sets */, prepare: 30, assistant: 60, vocab: 250, games: 60};
/** v167: the limit and what is used of it, so that a big job can see beforehand whether it fits. */
export async function usageToday(db: SupabaseClient, userId: string, kind: UsageKind): Promise<{used: number | null; limit: number}> {
  // the test environment has more room for test rounds of exercises (owner, 26 December 2026; 400 to 800 on 27 December); production keeps 200
  const base = process.env.VERCEL_ENV === 'preview' ? {...DEFAULT_LIMITS, exercises: 800} : DEFAULT_LIMITS; let limits = base;
  try { limits = {...base, ...JSON.parse(process.env.AI_DAILY_LIMITS || '{}')}; } catch { /* keep defaults */ }
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const {count, error} = await db.from('ai_usage').select('id', {count: 'exact', head: true}).eq('user_id', userId).eq('kind', kind).eq('cached', false).gte('created_at', since);
  return {used: error ? null : count || 0, limit: limits[kind]}; // null: v28 not installed yet, no limit bookkeeping possible
}
/** v200: did the learner say yes to AI, and v213: does the learner have a teacher? (SQL ai_blocked.) Before v200.sql nothing changes; any other failure = no AI. */
export async function aiBlocked(db: SupabaseClient, studentId?: string | null): Promise<boolean> {
  const {data, error} = await db.rpc('ai_blocked', {p_student: studentId || null});
  return error ? !(error.code === 'PGRST202' || error.code === '42883') : data === true;
}
export const AI_OFF = 'AI staat uit voor deze leerling. De leerling kan dit aanzetten bij Instellingen.';
export const AI_NO_TEACHER = 'Dit werkt zodra je docent je heeft toegevoegd aan Lingavio.';
/** v213: why is AI off? Only for the message; ai_blocked decides (before v213.sql there is only one reason). */
async function whyBlocked(db: SupabaseClient, studentId?: string | null): Promise<string> {
  const {data} = await db.rpc('ai_state', {p_student: studentId || null});
  return data === 'no_teacher' ? AI_NO_TEACHER : AI_OFF;
}
/** Every AI route calls this first: is there a teacher (v213) and did the learner say yes (v200), then the daily limit.
 *  Lesson recordings have their own consent; only the teacher can start those. */
export async function enforceLimit(db: SupabaseClient, userId: string, kind: UsageKind, studentId?: string | null) {
  if (kind !== 'analysis' && await aiBlocked(db, studentId)) throw new HttpError(403, await whyBlocked(db, studentId));
  const {used, limit} = await usageToday(db, userId, kind);
  if (used !== null && used >= limit) throw new HttpError(429, `Daglimiet bereikt voor deze AI-functie (${limit} per 24 uur). Probeer het later opnieuw.`);
}
export const LANG_NAMES: Record<string, string> = {nl: 'Dutch', pt: 'Brazilian Portuguese', en: 'English', es: 'Spanish', fr: 'French', de: 'German'};
export const langName = (code: string | null | undefined) => LANG_NAMES[code || ''] || 'Dutch';
/** Interface language for explanations/instructions: the one sent by the client, else the user's profile setting, else Dutch.
 *  (Separate from the language being learned; exercises themselves stay in that language.) */
export async function uiLanguage(db: SupabaseClient, userId: string, requested?: unknown): Promise<string> {
  if (typeof requested === 'string' && /^(nl|en|pt|es|fr|de)$/.test(requested)) return requested;
  const {data} = await db.from('profiles').select('preferred_language').eq('id', userId).maybeSingle();
  const p = (data as {preferred_language?: string} | null)?.preferred_language;
  return p && /^(nl|en|pt|es|fr|de)$/.test(p) ? p : 'nl';
}
