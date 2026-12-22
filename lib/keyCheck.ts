// v136: tells the teacher WHAT is wrong with the server key (SUPABASE_SECRET_KEY), never the key itself.
import type {SupabaseClient} from '@supabase/supabase-js';

/** Copying often takes a space, a line end or quotes along. */
export const cleanKey = (k: string | undefined) => (k || '').trim().replace(/^(["'])(.*)\1$/, '$2').trim();
/** The public key (new or old format) opens nothing on the server. */
export function isPublicKey(k: string) {
  if (k.startsWith('sb_publishable_')) return true;
  const part = k.split('.')[1]; if (!part || k.startsWith('sb_')) return false;
  try { return (JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as {role?: string}).role !== 'service_role'; } catch { return false; }
}
export type KeyState = {state: 'ready' | 'nokey' | 'public' | 'refused' | 'trouble'; code?: string};
export async function checkKey(key: string, db: () => SupabaseClient): Promise<KeyState> {
  if (!key) return {state: 'nokey'};
  if (isPublicKey(key)) return {state: 'public'};
  try {
    const c = db(), [table, auth] = await Promise.all([c.from('student_invitations').select('id').limit(1), c.auth.admin.getUserById('00000000-0000-4000-8000-000000000000')]);
    if (table.status === 401 || auth.error?.status === 401 || auth.error?.status === 403) return {state: 'refused'};
    if (table.error) return {state: 'trouble', code: table.error.code || String(table.status)};
    return auth.error && auth.error.status !== 404 ? {state: 'trouble', code: 'auth ' + (auth.error.status || '?')} : {state: 'ready'};
  } catch { return {state: 'trouble', code: 'net'}; }
}
