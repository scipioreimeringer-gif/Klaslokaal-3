// v45: Google Calendar for teachers — status, connect (OAuth), calendars, sync, settings, disconnect.
// Every action runs with the teacher's own Supabase session (RLS + checked functions); tokens stay on the server.
import {authUser, HttpError, jsonError} from '../../../../lib/server/ai';
import {accessToken, authUrl, cleanupOldEvents, encrypt, exchangeCode, gcalConfigured, listCalendars, ownEventIds, primaryEmail, RECENT, removeEvents, revoke, RevokedError, signState, stateKind, stopChannel, verifyState, type Ctx} from '../../../../lib/server/gcal';
import {importCtx, removeImported, syncImport} from '../../../../lib/server/gcalImport';
import {bookingConfigured, pushCalendar, serviceDb} from '../../../../lib/server/booking';
import {busyCfg, connectShield, guardNames, NAMES_SCOPE, SHIELD_SCOPES, shieldCtx, syncBusy, syncMain, syncShield} from '../../../../lib/server/shield';
import {after} from 'next/server';

export const maxDuration = 60;
const REVOKED = 'Google heeft de toegang ingetrokken of de verbinding is verlopen. Ontkoppel en verbind Google Calendar opnieuw.';
export const dynamic = 'force-dynamic';

const originOf = (req: Request) => new URL(req.url).origin;
const redirectOf = (req: Request) => originOf(req) + '/agenda/google';
function webhookOf(req: Request) {
  const u = process.env.GCAL_WEBHOOK_URL || originOf(req) + '/api/calendar/webhook';
  return /^https:\/\//.test(u) ? u : null; // Google only calls https addresses (local development: sync on open/click)
}

async function ctxOf(db: Awaited<ReturnType<typeof authUser>>['db']) {
  const {data, error} = await db.rpc('gcal_context');
  if (error) throw new HttpError(/gcal_context/.test(error.message) ? 503 : 500, /gcal_context/.test(error.message) ? 'Voer eerst supabase/v45.sql uit.' : error.message);
  return data as Ctx | null;
}

/** v132: the separate Preply account. When it was the normal connection until now, that one moves out first: Lingavio's
 *  own events (perhaps with names) leave the account and its old token is forgotten. Past Preply lessons stay. */
async function connectPreply(db: Awaited<ReturnType<typeof authUser>>['db'], uid: string, code: string, redirect: string, names: boolean) {
  if ((await db.rpc('shield_status')).error) throw new HttpError(503, 'Voer eerst supabase/v132.sql uit.');
  if (!(await db.rpc('is_teacher')).data) throw new HttpError(403, 'Alleen voor docenten.');
  const t = await exchangeCode(code, redirect, names ? [...SHIELD_SCOPES, NAMES_SCOPE] : SHIELD_SCOPES), email = await primaryEmail(t.access);
  if (!email) throw new HttpError(502, 'Google gaf niet door welk account dit is. Probeer opnieuw.');
  const old = await ctxOf(db), oldEmail = old ? ((await db.rpc('gcal_status')).data as {email?: string | null} | null)?.email || null : null;
  let left = false, moved = false;
  if (old && !oldEmail) throw new HttpError(409, 'Ontkoppel eerst je gewone Google-koppeling en probeer het dan opnieuw.');
  if (old && oldEmail!.toLowerCase() === email.toLowerCase()) {
    const mine = (await ownEventIds(db, uid, old)).mine;
    let token: string | null = null;
    try { token = await accessToken(old.refresh_enc); await stopChannel(token, old.channel_id, old.resource_id); const i = await importCtx(db); if (i) await stopChannel(token, i.channel_id, i.resource_id); } catch { /* old access already gone */ }
    // first forget the links, then remove: a removed event can never come back as "cancelled in Google"
    const d = await db.rpc('gcal_disconnect'); if (d.error) throw new HttpError(500, d.error.message);
    moved = true;
    try { const r = await removeEvents(token!, (await listCalendars(token!)).filter(c => c.owner || c.id === old.calendar_id).map(c => c.id), {keep: () => new Set(), mine, since: 0}, 30000); left = r.failed + r.left > 0; } catch { left = true; }
  }
  await connectShield(db, email, t.refresh, t.access, names);
  return {ok: true, preply: true, moved, left};
}

export async function GET(req: Request, {params}: {params: Promise<{action: string}>}) {
  try {
    const {action} = await params;
    const {db, user} = await authUser(req);
    if (action === 'status') {
      const r = await db.rpc('gcal_status');
      if (r.error) return Response.json({configured: gcalConfigured(), migration: false, connected: false});
      const s = r.data as {connected?: boolean; status?: string};
      // v125: not connected = no Preply lessons either (also clears what an earlier disconnect left behind)
      if (s.connected === false) return Response.json({configured: gcalConfigured(), migration: true, ...s, cleared: await removeImported(db, user.id)});
      // v52: access withdrawn in the Google account (or an unreadable token) is noticed right away, also when no
      // calendar was chosen yet (then no sync runs) — the agenda shows it and offers to disconnect / reconnect
      if (s.connected && s.status !== 'revoked' && gcalConfigured()) {
        const ctx = await ctxOf(db).catch(() => null);
        if (ctx) try { await accessToken(ctx.refresh_enc); } catch (e) {
          if (e instanceof RevokedError) {
            await db.rpc('gcal_save_state', {p_sync_token: null, p_reset_sync: false, p_channel_id: null, p_resource_id: null, p_token_hash: null, p_expires: null, p_status: 'revoked', p_error: REVOKED});
            return Response.json({configured: true, migration: true, ...s, status: 'revoked', last_error: REVOKED, push: false});
          }
        }
      }
      const imp = s.connected ? await importCtx(db) : null;                                 // v124 (null before v124.sql)
      const busy = await busyCfg(db), shield = !!await shieldCtx(db).catch(() => null);      // v132 (null before v132.sql)
      return Response.json({configured: gcalConfigured(), migration: true, ...s, shield, busy: busy && {calendars: busy.calendars, at: busy.at, error: busy.error}, import: shield ? null : imp && {calendar_id: imp.calendar_id, calendar_name: imp.calendar_name, at: imp.at, error: imp.error}});
    }
    if (action === 'calendars') {
      const ctx = await ctxOf(db);
      if (!ctx) throw new HttpError(404, 'Google Calendar is niet verbonden.');
      const all = await listCalendars(await accessToken(ctx.refresh_enc), true);
      return Response.json({calendars: all.filter(c => c.writable), readable: all.map(c => ({id: c.id, name: c.name})), current: ctx.calendar_id});
    }
    throw new HttpError(404, 'Onbekende actie');
  } catch (e) { return e instanceof RevokedError ? Response.json({error: 'Google heeft de toegang ingetrokken. Verbind Google Calendar opnieuw.'}, {status: 409}) : jsonError(e); }
}

export async function POST(req: Request, {params}: {params: Promise<{action: string}>}) {
  try {
    const {action} = await params;
    const {db, user} = await authUser(req);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    // v132: a student booked, moved or cancelled → the teacher's calendars (and the Preply block) follow right away,
    // also when the teacher is offline. Only the own teachers; nothing about the result goes back.
    if (action === 'notify') {
      const {data} = await db.from('students').select('teacher_id').eq('user_id', user.id).limit(20);
      const ids = [...new Set(((data || []) as {teacher_id: string}[]).map(x => x.teacher_id))].filter(id => id !== user.id).slice(0, 5), origin = originOf(req);
      if (ids.length && bookingConfigured()) after(async () => { const s = serviceDb(); for (const id of ids) await pushCalendar(s, id, origin); });
      return Response.json({ok: true});
    }
    // v57: every account with lessons (given or followed) may connect its OWN Google account (before v57.sql: teachers only)
    const may = await db.rpc('gcal_may_connect');
    const allowed = may.error ? (await db.rpc('is_teacher')).data : may.data;
    if (!allowed) throw new HttpError(403, 'Alleen accounts met lessen kunnen een agenda koppelen.');

    if (action === 'types') {
      // v119: "alleen als Bezet" is part of the same explicit choice (before v119.sql only "off" is possible)
      if (typeof body.busy === 'boolean') {
        const b = await db.rpc('gcal_set_busy_only', {p_on: body.busy});
        if (b.error && (body.busy || !/gcal_set_busy_only/.test(b.error.message))) throw new HttpError(/gcal_set_busy_only/.test(b.error.message) ? 503 : 400, /gcal_set_busy_only/.test(b.error.message) ? 'Voer eerst supabase/v119.sql uit.' : b.error.message);
      }
      const r = await db.rpc('gcal_set_types', {p_teaching: body.teaching === true, p_learning: body.learning === true, p_personal: body.personal === true});
      if (r.error) throw new HttpError(/gcal_set_types/.test(r.error.message) ? 503 : 400, /gcal_set_types/.test(r.error.message) ? 'Voer eerst supabase/v57.sql uit.' : r.error.message);
      // v132: other appointments in this account block lesson time too (only start and end are read)
      if (body.block === true) {
        const c = await ctxOf(db), st = (await db.rpc('gcal_status')).data as {email?: string | null; calendar_name?: string | null} | null;
        const list = [c?.calendar_id ? {id: c.calendar_id, name: st?.calendar_name || ''} : null, st?.email && st.email !== c?.calendar_id ? {id: st.email, name: st.email} : null].filter(Boolean);
        if (!(await db.rpc('gcal_busy_set', {p_calendars: list})).error) await syncBusy(db);
      }
      // v123: left by an earlier connection: this account's own cancelled lessons and events in the other mode (with names)
      let stale = 0;
      try {
        const ctx = await ctxOf(db);
        if (ctx?.calendar_id) { const ids = await ownEventIds(db, user.id, ctx); stale = (await removeEvents(await accessToken(ctx.refresh_enc), [ctx.calendar_id], {keep: () => ids.keep, mine: ids.mine, since: RECENT(), names: !!ctx.busy_only}, 15000)).removed; }
      } catch (e) { if (e instanceof RevokedError) throw e; /* the sync itself goes on; "Opruimen" can do it later */ }
      return Response.json({queued: r.data, stale, ...(await syncMain(db, originOf(req), webhookOf(req)))});
    }

    if (action === 'connect') return Response.json({url: authUrl(redirectOf(req), signState(user.id))});

    if (action === 'callback') {
      if (!verifyState(String(body.state || ''), user.id)) throw new HttpError(400, 'De koppeling is verlopen of hoort bij een ander account. Probeer opnieuw.');
      const kind = stateKind(String(body.state));
      if (kind) return Response.json(await connectPreply(db, user.id, String(body.code || ''), redirectOf(req), kind === 'preply-names'));
      const t = await exchangeCode(String(body.code || ''), redirectOf(req));
      const email = await primaryEmail(t.access);
      // v132: names may never go to the account that Preply reads
      const a = (await db.rpc('shield_status')).data as {email?: string} | null;
      if (a?.email && (!email || a.email.toLowerCase() === email.toLowerCase())) throw new HttpError(409, 'Dit is je Preply-account. Kies hier je zakelijke Google-account.');
      // v52: another Google account than before → the old one is cleaned up first (its push channel stopped and its
      // access withdrawn where still possible); the database then starts this account from scratch (v52.sql)
      const old = await ctxOf(db).catch(() => null), oldEmail = old ? await db.rpc('gcal_status').then(x => (x.data as {email?: string | null} | null)?.email || null, () => null) : null;
      if (old && oldEmail !== email) {
        try { const tok = await accessToken(old.refresh_enc); await stopChannel(tok, old.channel_id, old.resource_id); } catch { /* old access already gone */ }
        await revoke(old.refresh_enc);
        const d = await db.rpc('gcal_disconnect'); if (d.error) throw new HttpError(500, d.error.message);
      }
      const {error} = await db.rpc('gcal_connect', {p_email: email, p_refresh_enc: encrypt(t.refresh)});
      if (error) throw new HttpError(500, /gcal_connect/.test(error.message) ? 'Voer eerst supabase/v45.sql uit.' : error.message);
      return Response.json({ok: true, calendars: await listCalendars(t.access)});
    }

    if (action === 'calendar') {
      const id = String(body.id || ''), name = String(body.name || '').slice(0, 200);
      const ctx = await ctxOf(db); if (!ctx) throw new HttpError(404, 'Google Calendar is niet verbonden.');
      const token = await accessToken(ctx.refresh_enc);
      const cals = await listCalendars(token);
      if (!cals.some(c => c.id === id)) throw new HttpError(400, 'Kies een agenda waarin je afspraken mag maken.');
      if ((await importCtx(db))?.calendar_id === id) throw new HttpError(400, 'Uit deze agenda leest Lingavio je Preply-lessen. Kies een andere agenda voor je Lingavio-lessen.');
      if (((await db.rpc('gcal_status')).data as {busy_only?: boolean} | null)?.busy_only !== true) await guardNames(db, id); // v132
      const moved = ctx.calendar_id && ctx.calendar_id !== id ? ctx.calendar_id : null;
      const ids = moved ? await ownEventIds(db, user.id, ctx).catch(() => null) : null;
      if (moved) await stopChannel(token, ctx.channel_id, ctx.resource_id);
      const r = await db.rpc('gcal_choose_calendar', {p_calendar: id, p_name: name || cals.find(c => c.id === id)!.name});
      if (r.error) throw new HttpError(500, r.error.message);
      // v123: another calendar = moving: Lingavio's own events leave the old one (the links are gone, so this can no
      // longer be seen as "deleted in Google" and never touches a lesson)
      if (moved && ids) await removeEvents(token, [moved], {keep: () => new Set(), mine: ids.mine, since: RECENT()}, 15000).catch(() => null);
      return Response.json({queued: r.data, ...(await syncMain(db, originOf(req), webhookOf(req)))});
    }

    if (action === 'busy') {
      const b = await db.rpc('gcal_set_busy_only', {p_on: body.on === true});
      if (b.error) throw new HttpError(/gcal_set_busy_only/.test(b.error.message) ? 503 : 400, /gcal_set_busy_only/.test(b.error.message) ? 'Voer eerst supabase/v119.sql uit.' : b.error.message);
      return Response.json({queued: b.data, ...(await syncMain(db, originOf(req), webhookOf(req)))});
    }

    if (action === 'cleanup') {
      // v119/v123: old Lingavio events in the other calendars + events without a current lesson in the chosen one
      const ctx = await ctxOf(db); if (!ctx) throw new HttpError(404, 'Google Calendar is niet verbonden.');
      const done = await cleanupOldEvents(db, user.id, await accessToken(ctx.refresh_enc), ctx);
      const s = await syncMain(db, originOf(req), webhookOf(req)) as {failed?: number};
      if (!s.failed) await db.rpc('gcal_clear_error');                                    // our own clean-up is no "changed in Google" warning
      return Response.json(done);
    }

    if (action === 'import') {
      // v124: the calendar with Preply lessons: read only, '' = stop
      const ctx = await ctxOf(db); if (!ctx) throw new HttpError(404, 'Google Calendar is niet verbonden.');
      if (body.id && await shieldCtx(db)) throw new HttpError(400, 'Je Preply-tijden komen al uit je aparte Preply-account.');
      const id = String(body.id || ''), old = await importCtx(db), token = await accessToken(ctx.refresh_enc);
      if (id && id === ctx.calendar_id) throw new HttpError(400, 'In deze agenda zet Lingavio zelf je lessen. Kies de agenda waarin Preply je lessen zet.');
      const cal = id ? (await listCalendars(token, true)).find(c => c.id === id) : null;
      if (id && !cal) throw new HttpError(400, 'Deze agenda is niet gevonden in je Google-account.');
      const r = await db.rpc('gcal_set_import', {p_calendar: id || null, p_name: cal?.name || null});
      if (r.error) throw new HttpError(/gcal_set_import/.test(r.error.message) ? 503 : 400, /gcal_set_import/.test(r.error.message) ? 'Voer eerst supabase/v124.sql uit.' : r.error.message);
      if (old?.calendar_id && old.calendar_id !== id) { await stopChannel(token, old.channel_id, old.resource_id); await removeImported(db, user.id); }
      return Response.json(await syncImport(db, ctx, webhookOf(req)));
    }

    if (action === 'busy-from') {
      // v132: which calendars of the business account block lesson time ([] = none)
      const ctx = await ctxOf(db); if (!ctx) throw new HttpError(404, 'Google Calendar is niet verbonden.');
      const ids = Array.isArray(body.ids) ? body.ids.map(String) : [], all = await listCalendars(await accessToken(ctx.refresh_enc), true);
      // v137: titles only after an explicit choice; switching them off also forgets the stored ones (an empty list clears all)
      const had = !!(await busyCfg(db))?.calendars?.some(c => c.titles), titles = typeof body.titles === 'boolean' ? body.titles : had;
      if (had && !titles) await db.rpc('gcal_busy_set', {p_calendars: []});
      const r = await db.rpc('gcal_busy_set', {p_calendars: all.filter(c => ids.includes(c.id)).slice(0, 20).map(c => ({id: c.id, name: c.name, ...(titles ? {titles: true} : {})}))});
      if (r.error) throw new HttpError(503, 'Voer eerst supabase/v132.sql uit.');
      await syncBusy(db); await syncShield(db, false).catch(() => null);
      return Response.json({ok: true});
    }

    if (action === 'sync') {
      if (body.retry === true) await db.rpc('gcal_clear_error');
      // v124: Preply lessons at the same time; a failure there has its own message and never stops the normal sync
      const [own, preply] = await Promise.allSettled([syncMain(db, originOf(req), webhookOf(req)), ctxOf(db).then(c => syncImport(db, c, webhookOf(req))), syncBusy(db, 30e3)]);
      if (own.status === 'rejected') throw own.reason;
      return Response.json({...own.value, ...(preply.status === 'fulfilled' ? preply.value : {})});
    }

    if (action === 'settings') {
      const r = await db.rpc('gcal_set_invite', {p_on: body.invite === true});
      if (r.error) throw new HttpError(500, r.error.message);
      return Response.json(await syncMain(db, originOf(req), webhookOf(req)));
    }

    if (action === 'disconnect') {
      // v52: works ALSO when the Google access was already withdrawn or the token is invalid/unreadable: Google is
      // asked to stop the push channel and withdraw access where that is still possible (best effort), and the
      // connection is ALWAYS removed here: encrypted token, Google e-mail, chosen calendar, sync token, push channel,
      // lesson↔event links and pending changes. Lessons, students and appointments in Lingavio stay untouched.
      // v123: on request (body.remove) Lingavio's own events leave Google too. The connection is removed FIRST, so a
      // deleted event can never come back as "cancelled in Google" and change a lesson; the access is withdrawn last.
      const ctx = await ctxOf(db).catch(() => null);
      let token: string | null = null, mine: Set<string> | null = null;
      if (ctx) {
        try { token = await accessToken(ctx.refresh_enc); await stopChannel(token, ctx.channel_id, ctx.resource_id); const imp = await importCtx(db); if (imp) await stopChannel(token, imp.channel_id, imp.resource_id); } catch { /* token already invalid: Google stops the channel itself, and our webhook ignores unknown channels */ }
        if (token && body.remove === true) mine = await ownEventIds(db, user.id, ctx).then(x => x.mine, () => null);
      }
      const r = await db.rpc('gcal_disconnect');
      if (r.error) throw new HttpError(500, r.error.message);
      await removeImported(db, user.id);
      let gone: {removed: number; failed: number; left: number} | null = null;
      if (ctx && token && mine) try {
        const cals = (await listCalendars(token)).filter(c => c.owner || c.id === ctx.calendar_id).map(c => c.id);
        gone = await removeEvents(token, cals, {keep: () => new Set(), mine, since: 0}, 35000);
      } catch { /* reported below: gone stays null */ }
      if (ctx) await revoke(ctx.refresh_enc);
      return Response.json({ok: true, removed: gone?.removed || 0, incomplete: body.remove === true && (!gone || gone.failed + gone.left > 0)});
    }
    throw new HttpError(404, 'Onbekende actie');
  } catch (e) { return e instanceof RevokedError ? Response.json({error: 'Google heeft de toegang ingetrokken. Verbind Google Calendar opnieuw.'}, {status: 409}) : jsonError(e); }
}
