// v254: the answers of the daily exercises of the last weeks, the newest first, for lib/wordex/adapt.ts. Used by the server (what is put
// ready) and by the screens (feedback), so both decide with the same answers. `before` leaves out that day: a day does not change while it is made.
import type {SupabaseClient} from '@supabase/supabase-js';
import {grammarBank} from '../grammar.ts';
import {firstAnswers, type AttemptRow} from '../practiceResults.ts';
import {LEVELS, TOPICS} from './topics.ts';
import {levelOfVariant} from './bank.ts';
import {LOOK_BACK, type Result} from './adapt.ts';

/** "wx:vast-239" = a fixed sentence, "gr:nl:…" = a question of the built-in grammar; anything else has no known level. */
export function levelOfRef(ref: string | null | undefined, lang: string): string | null {
  const r = String(ref || ''); if (r.startsWith('wx:')) return levelOfVariant(r.slice(3));
  const g = r.startsWith('gr:') ? grammarBank(lang).find(x => x.key === r) : null; return g ? LEVELS[Math.max(1, g.level) - 1] || null : null;
}
export function toResults(rows: AttemptRow[], lang: string): Result[] {
  const code = new Map(TOPICS.filter(t => t.lang === lang).map(t => [t.title, t.code as string]));
  return firstAnswers(rows).filter(r => r.item_kind === 'grammar').sort((a, b) => b.created_at.localeCompare(a.created_at)).map(r => ({topic: code.get(r.topic || '') || r.topic || '', ok: !['wrong', 'unknown', 'self_again'].includes(r.result), day: r.day, level: levelOfRef(r.ref, lang)}));
}
export async function loadResults(db: SupabaseClient, studentId: string, lang: string, day: string, before = true): Promise<Result[]> {
  const from = new Date(Date.parse(day) - LOOK_BACK * 864e5).toISOString().slice(0, 10), q = db.from('practice_attempts').select('created_at,day,source,item_kind,ref,vocab_id,topic,topic_key,qtype,direction,prompt,answer,answer2,correct,accepted,result,hint,explanation,seconds').eq('student_id', studentId).eq('source', 'daily').eq('item_kind', 'grammar').gte('day', from);
  const r = await (before ? q.lt('day', day) : q.lte('day', day)).order('created_at', {ascending: false}).limit(400);
  return r.error ? [] : toResults((r.data || []) as AttemptRow[], lang);   // unknown = the own level, as if nothing was made yet
}
