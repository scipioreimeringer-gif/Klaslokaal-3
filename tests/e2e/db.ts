// Supabase clients signed in as the FICTIONAL test accounts (test project only) — for looking up ids, privacy checks
// and cleaning up what a test created. Never a secret/service key here: everything runs with the user's own rights (RLS).
import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import {env, ACCOUNTS, type Role} from './env';

const cache = new Map<Role, SupabaseClient>();
export async function as(role: Role): Promise<SupabaseClient> {
  const hit = cache.get(role); if (hit) return hit;
  const db = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_PUBLISHABLE_KEY, {auth: {persistSession: false}});
  const {error} = await db.auth.signInWithPassword({email: ACCOUNTS[role].email, password: ACCOUNTS[role].password!});
  if (error) throw error;
  cache.set(role, db); return db;
}
/** The two seeded lesson relations (Lisa: Dutch, João: Portuguese). */
export async function relations() {
  const {data, error} = await (await as('teacher')).from('students').select('id,name,curriculum_subject,user_id');
  if (error) throw error;
  const nl = data!.find(s => s.curriculum_subject === 'nl'), pt = data!.find(s => s.curriculum_subject === 'pt');
  if (!nl || !pt) throw new Error('Seed missing: run supabase/test-project/seed-test-accounts.sql in the test project.');
  return {nl: nl.id as string, pt: pt.id as string};
}
