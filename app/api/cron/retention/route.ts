// v85: daily retention clean-up on the server (Vercel Cron, see vercel.json) — recordings and AI analyses past their
// expiry date are removed for ALL teachers, also when a teacher does not log in for a while. Before v85 this only ran
// when a teacher opened the dashboard (that stays as an extra safety net).
// Needs two server-only environment variables in Vercel (never NEXT_PUBLIC_, never in the repo):
//   CRON_SECRET (Vercel sends it as "Authorization: Bearer …") and SUPABASE_SECRET_KEY (service/secret key).
// Without them the route does nothing (503) — nothing breaks.
import {createClient} from '@supabase/supabase-js';
import {purgeExpired} from '../../../../lib/learning';
import {removeAccountFiles} from '../../../../lib/accountFiles';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET, key = process.env.SUPABASE_SECRET_KEY, url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !key || !url) return Response.json({skipped: 'not configured'}, {status: 503});
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({error: 'unauthorized'}, {status: 401});
  const db = createClient(url, key, {auth: {persistSession: false, autoRefreshToken: false}});
  let removed = 0;
  for (let i = 0; i < 20; i++) { const n = await purgeExpired(db); removed += n; if (n < 50) break; } // 50 per batch
  const accountFiles = await removeAccountFiles(db).catch(() => -1);                                     // v166: files of deleted accounts that were left
  return Response.json({ok: true, recordingsRemoved: removed, accountFiles});
}
