// v135: opens an invitation link (lib/invite.ts) and connects such an account to the student's own login.
// The token travels in the body and is never logged.
import {createClient} from '@supabase/supabase-js';
import {authUser} from '../../../lib/server/ai';
import {bookingConfigured, hashToken, serverKey, serviceDb} from '../../../lib/server/booking';
import {checkProof, makeProof} from '../../../lib/server/inviteProof';
import {checkKey} from '../../../lib/keyCheck';
import {enterByInvitation, isDirect, lookAtInvitation} from '../../../lib/invite';

export const dynamic = 'force-dynamic';
const out = (b: unknown, status = 200) => Response.json(b, {status, headers: {'Cache-Control': 'no-store'}});

export async function POST(req: Request) {
  try {
    const raw = await req.text(), b = (raw.length < 600 ? JSON.parse(raw) : {}) as {action?: string; token?: unknown; proof?: unknown};
    if (b.action === 'check') { await authUser(req); return out(await checkKey(serverKey(), serviceDb)); }
    if (!bookingConfigured()) return out({state: 'login'});
    const key = serverKey();
    if (b.action === 'mail' || b.action === 'own') {
      const {user} = await authUser(req);
      if (b.action === 'own') {
        if (typeof b.proof !== 'string' || !checkProof(b.proof, user.id, key)) return out({state: 'gone'});
        const {error} = await serviceDb().auth.admin.updateUserById(user.id, {app_metadata: {teachy_invite: null}});
        return error ? out({state: 'error'}, 502) : out({state: 'ok'});
      }
      if (!isDirect(user) || !user.email) return out({state: 'gone'});
      const mail = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {auth: {persistSession: false, autoRefreshToken: false}});
      const {error} = await mail.auth.signInWithOtp({email: user.email, options: {shouldCreateUser: false, emailRedirectTo: new URL(req.url).origin + '/koppelen?k=' + makeProof(user.id, key)}});
      return error ? out({state: 'error'}, 502) : out({state: 'ok'});
    }
    if (typeof b.token !== 'string' || !/^[0-9a-f]{64}$/.test(b.token)) return out({state: 'gone'});
    const hash = hashToken(b.token);
    return out(b.action === 'enter' ? await enterByInvitation(serviceDb(), hash) : await lookAtInvitation(serviceDb(), hash));
  } catch { return out({state: 'login'}); }   // never a dead end: logging in with the invited address always works
}
