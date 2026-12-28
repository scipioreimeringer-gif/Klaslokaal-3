// v202: the lessons of one account as a calendar file, for Apple Calendar and other calendar apps. They cannot sign in:
// the long random code in the address is the key, and the database decides what it opens (v202.sql). Read-only.
import {createClient} from '@supabase/supabase-js';
import {feedFile, type ExtraItem} from '../../../../../lib/gcal/items';

export const dynamic = 'force-dynamic';
const none = () => new Response('Not found', {status: 404, headers: {'Cache-Control': 'no-store'}});

export async function GET(req: Request, {params}: {params: Promise<{token: string}>}) {
  const token = (await params).token.replace(/\.ics$/, '');
  if (!/^[0-9a-f]{64}$/.test(token)) return none();
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {auth: {persistSession: false, autoRefreshToken: false}});
  const {data, error} = await db.rpc('calendar_feed', {p_token: token});
  // a passing fault must not look like "this calendar is gone" (and the code never goes into a log)
  if (error) return new Response('Try again later', {status: 503, headers: {'Cache-Control': 'no-store', 'Retry-After': '600'}});
  if (!data) return none();
  const f = data as {names: boolean; items: ExtraItem[]};
  return new Response(feedFile(f.items, new URL(req.url).origin, f.names), {headers: {
    'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="lingavio.ics"',
    'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer'}});
}
