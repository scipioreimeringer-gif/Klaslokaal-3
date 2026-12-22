import 'server-only';
// v132: two strictly separated Google accounts. Account B (business) is the normal connection with the full lessons;
// account A (Preply) is this separate one. Lingavio asks A only for busy times and puts only "Busy" blocks in a calendar
// of its own there. Both accounts have their own token; no event is ever copied from one to the other.
import type {SupabaseClient} from '@supabase/supabase-js';
import {HttpError} from './ai';
import {accessToken, encrypt, g, GoogleError, listCalendars, revoke, RevokedError, sha256, syncTeacher, type Ctx} from './gcal';
import {readWindow} from './gcalImport';
import {blockBody, blockDiff, busyTimes, ownBusyTimes, type BusyTime, type Range, type RawBlock, type RawBusy} from '../gcal/times';

const S = 'https://www.googleapis.com/auth/calendar.';
/** The least Google offers for this: names of the calendars (to choose), busy times, and calendars Lingavio made itself. */
export const SHIELD_SCOPES = [S + 'calendarlist.readonly', S + 'freebusy', S + 'app.created'];
/** Only after an explicit choice (own Preply earnings per student need the lesson title). */
export const NAMES_SCOPE = S + 'events.readonly';
const AHEAD = 180 * 86400e3, enc = encodeURIComponent;
const REVOKED = 'Google heeft de toegang tot je Preply-account ingetrokken of de verbinding is verlopen. Koppel het opnieuw.';
const UNREADABLE = 'Je Preply-agenda kon niet worden gelezen. Je website toont geen tijden tot dit weer lukt.';
const UNWRITTEN = 'De blokken voor Preply konden niet allemaal worden bijgewerkt. Lingavio probeert het later opnieuw.';
export const LEAK = 'Stop: je zakelijke agenda is ook zichtbaar in je Preply-account. Zolang dat zo is, zet Lingavio er geen lessen met namen in. Haal het delen in Google Agenda weg en synchroniseer opnieuw.';

export type ShieldCtx = {refresh_enc: string; names: boolean; calendar_id: string | null; calendars: {id: string; name: string}[]; status: string; last_error: string | null; leak: boolean; read_at: string | null;
  business_calendar: string | null; business_busy_only: boolean};
/** null = no separate Preply account (or before v132.sql). */
export async function shieldCtx(db: SupabaseClient): Promise<ShieldCtx | null> {
  const {data, error} = await db.rpc('shield_context');
  if (error && !/shield_context|Not allowed/.test(error.message)) throw new HttpError(500, 'database');
  return error ? null : data as ShieldCtx | null;
}
async function rpc(db: SupabaseClient, fn: string, args: Record<string, unknown> = {}) {
  const {data, error} = await db.rpc(fn, args);
  if (error) throw new HttpError(500, error.message);
  return data as unknown;
}
const state = (db: SupabaseClient, s: {status?: string; error?: string | null; leak?: boolean; pushed?: boolean}) =>
  rpc(db, 'shield_state', {p_status: s.status || null, p_error: s.error || null, p_leak: s.leak ?? null, p_pushed: !!s.pushed});
const gone = (e: unknown) => e instanceof GoogleError && (e.status === 404 || e.status === 410);
/** Google asks to slow down or is briefly unavailable → wait and try again, at most three times. */
async function patient<T>(f: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) try { return await f(); } catch (e) {
    if (i >= 3 || !(e instanceof GoogleError) || !(e.status === 429 || e.status >= 500 || /rateLimit/i.test(e.reason))) throw e;
    await new Promise(r => setTimeout(r, 300 * 2 ** i + Math.random() * 200));
  }
}
async function tokenOf(db: SupabaseClient, c: ShieldCtx) {
  try { return await accessToken(c.refresh_enc); }
  catch (e) { if (e instanceof RevokedError) { await state(db, {status: 'revoked', error: REVOKED}); throw new HttpError(409, REVOKED); } throw e; }
}

/* ---------------- account B: other busy appointments block lesson time too ---------------- */
type BusyCfg = {calendars: {id: string; name: string; titles?: boolean}[] | null; at: string | null; error: string | null; status: string} | null;
export async function busyCfg(db: SupabaseClient): Promise<BusyCfg> { const {data, error} = await db.rpc('gcal_busy'); return error ? null : data as BusyCfg; }
/** true = known well enough (or not used). Only times are asked for; the title only
 *  after the explicit choice (v137), for the owner's own agenda. */
export async function syncBusy(db: SupabaseClient, maxAgeMs = 0): Promise<boolean> {
  const cfg = await busyCfg(db);
  if (!cfg?.calendars?.length) return true;
  if (cfg.at && !cfg.error && Date.now() - Date.parse(cfg.at) < maxAgeMs) return true;
  const from = new Date().toISOString(), to = new Date(Date.now() + AHEAD).toISOString();
  try {
    const ctx = (await db.rpc('gcal_context')).data as Ctx | null;
    if (!ctx || ctx.status === 'revoked') throw new Error('revoked');
    const token = await accessToken(ctx.refresh_enc);
    const events = (await Promise.all(cfg.calendars.map(async cal => {
      const out: BusyTime[] = [];
      let page: string | undefined;
      for (let i = 0; ; i++) {
        if (i >= 20) throw new Error('too many');                                         // an incomplete list would look "free"
        const p = new URLSearchParams({singleEvents: 'true', timeMin: from, timeMax: to, maxResults: '250',
          fields: `timeZone,nextPageToken,items(id,${cal.titles ? 'summary,' : ''}status,transparency,start,end,extendedProperties/private,attendees(self,responseStatus))`, ...(page ? {pageToken: page} : {})});
        const j = await patient(() => g<{items?: RawBusy[]; timeZone?: string; nextPageToken?: string}>(token, `/calendars/${enc(cal.id)}/events?` + p.toString()));
        out.push(...ownBusyTimes(j.items || [], j.timeZone || 'UTC', id => 'g:' + sha256(cal.id + ' ' + id).slice(0, 32), !!cal.titles));
        if (!j.nextPageToken) return out;
        page = j.nextPageToken;
      }
    }))).flat();
    await rpc(db, 'gcal_busy_apply', {p_events: events, p_from: from, p_to: to, p_error: null});
    return true;
  } catch {
    await db.rpc('gcal_busy_apply', {p_events: [], p_from: from, p_to: to, p_error: 'Je andere Google-afspraken konden niet worden gelezen.'});
    return false;
  }
}

/* ---------------- account A: read ---------------- */
async function freeBusy(token: string, ids: string[], from: number): Promise<BusyTime[]> {
  const step = 60 * 86400e3, parts = Array.from({length: Math.ceil(AHEAD / step)}, (_, i) => [from + i * step, Math.min(from + AHEAD, from + (i + 1) * step)]);
  const all = await Promise.all(parts.map(async ([a, b]) => {
    const j = await patient(() => g<{calendars?: Record<string, {busy?: Range[]; errors?: unknown[]}>}>(token, '/freeBusy', {method: 'POST',
      body: JSON.stringify({timeMin: new Date(a).toISOString(), timeMax: new Date(b).toISOString(), items: ids.map(id => ({id}))})}));
    return ids.flatMap(id => { const c = j.calendars?.[id]; if (!c || c.errors?.length || !c.busy) throw new Error('unreadable'); return c.busy; });  // never "free" by mistake
  }));
  return busyTimes(all.flat());
}
async function readPreply(db: SupabaseClient, c: ShieldCtx, token: string) {
  const ids = c.calendars.map(x => x.id).filter(id => id !== c.calendar_id);               // never our own blocks: no loop
  if (!ids.length) throw new Error('no calendar');
  const now = Date.now();
  if (c.names) {
    const w = await Promise.all(ids.map(id => readWindow(token, id)));
    await rpc(db, 'shield_read_apply', {p_events: w.flatMap(x => x.events.map(({id, title, start, end}) => ({id, title, start, end}))), p_from: w[0].from, p_to: w[0].to});
  } else await rpc(db, 'shield_read_apply', {p_events: await freeBusy(token, ids, now), p_from: new Date(now).toISOString(), p_to: new Date(now + AHEAD).toISOString()});
}
/** For the booking page: are the Preply times known well enough? Read live when older than maxAgeMs. */
export async function shieldReady(db: SupabaseClient, c: ShieldCtx, maxAgeMs: number): Promise<boolean> {
  if (c.status === 'revoked') return false;
  if (c.read_at && Date.now() - Date.parse(c.read_at) < maxAgeMs && c.last_error !== UNREADABLE) return true;
  try {
    await readPreply(db, c, await tokenOf(db, c));
    if (c.last_error === UNREADABLE) await state(db, {});
    return true;
  } catch (e) { if (!(e instanceof HttpError)) await state(db, {error: UNREADABLE}); return false; }
}

/* ---------------- account A: write ---------------- */
/** Is the calendar with names visible in the Preply account (shared by hand, for example)? */
const visible = (cals: {id: string}[], c: Pick<ShieldCtx, 'business_calendar' | 'business_busy_only'>) => !!c.business_calendar && !c.business_busy_only && cals.some(x => x.id === c.business_calendar);

async function ownCalendar(db: SupabaseClient, token: string, timeZone: string) {
  const cal = await patient(() => g<{id: string}>(token, '/calendars', {method: 'POST', body: JSON.stringify({summary: 'Busy', timeZone})}));
  await rpc(db, 'shield_set', {p_calendar: cal.id, p_calendars: null});
  return cal.id;
}
async function blocksIn(token: string, cal: string) {
  const out: RawBlock[] = [], from = new Date().toISOString();
  let page: string | undefined;
  do {
    const p = new URLSearchParams({singleEvents: 'true', timeMin: from, maxResults: '250',
      fields: 'nextPageToken,items(id,status,summary,description,location,transparency,attendees,extendedProperties,start,end)', ...(page ? {pageToken: page} : {})});
    const j = await patient(() => g<{items?: RawBlock[]; nextPageToken?: string}>(token, `/calendars/${enc(cal)}/events?` + p.toString()));
    out.push(...(j.items || []));
    page = j.nextPageToken;
  } while (page);
  return out;
}
/** Makes Lingavio's own calendar equal to the plan; also repairs blocks that were changed or deleted in Google. */
async function pushBlocks(db: SupabaseClient, c: ShieldCtx, token: string, timeZone: string) {
  let cal = c.calendar_id || await ownCalendar(db, token, timeZone), written = 0;
  for (let round = 0; round < 3; round++) {
    let have: RawBlock[];
    // first what is there, THEN the plan: a block made meanwhile by another sync is always in the plan and never removed
    try { have = await blocksIn(token, cal); } catch (e) { if (!gone(e)) throw e; cal = await ownCalendar(db, token, timeZone); have = []; }
    const d = blockDiff(await rpc(db, 'shield_plan') as BusyTime[], have), path = `/calendars/${enc(cal)}/events`, known = new Set(have.map(x => x.id));
    const todo: {id: string; w: BusyTime | null}[] = [...d.write.map(w => ({id: w.id, w})), ...d.remove.map(id => ({id, w: null}))];
    if (!todo.length) return written;
    let next = 0;
    await Promise.all(Array.from({length: 4}, async () => {
      while (next < todo.length) {
        const {id, w} = todo[next++];
        if (!w) { try { await patient(() => g(token, `${path}/${enc(id)}?sendUpdates=none`, {method: 'DELETE'})); } catch (e) { if (!gone(e)) throw e; } }
        else {
          const put = () => patient(() => g(token, `${path}/${enc(id)}?sendUpdates=none`, {method: 'PUT', body: JSON.stringify(blockBody(w))}));
          if (known.has(id)) await put();
          else try { await patient(() => g(token, `${path}?sendUpdates=none`, {method: 'POST', body: JSON.stringify({id, ...blockBody(w)})})); }
            catch (e) { if (e instanceof GoogleError && e.status === 409) await put(); else throw e; }   // deleted earlier → back
        }
        written++;
      }
    }));
  }
  return written;
}

/** Everything for the Preply account: read B's other appointments, read A's busy times, write the blocks. */
export async function syncShield(db: SupabaseClient, read = true): Promise<{written: number} | null> {
  const c = await shieldCtx(db);
  if (!c) return null;
  if (c.status === 'revoked') throw new HttpError(409, REVOKED);
  if (read) await syncBusy(db, 30e3);
  const token = await tokenOf(db, c), errors: string[] = [];
  let written = 0, leak: boolean | undefined;
  if (read) await readPreply(db, c, token).catch(() => { errors.push(UNREADABLE); });
  try {
    const cals = await patient(() => listCalendars(token, true));
    leak = visible(cals, c);
    written = await pushBlocks(db, c, token, cals.find(x => x.primary)?.timeZone || 'UTC');
  } catch { errors.push(UNWRITTEN); }
  // without reading, an earlier "cannot be read" stays visible
  await state(db, {status: 'ok', error: errors[0] || ((leak ?? c.leak) ? LEAK : !read && c.last_error === UNREADABLE ? UNREADABLE : null), leak, pushed: !errors.includes(UNWRITTEN)});
  if (errors.length) throw new HttpError(502, errors[0]);
  return {written};
}

/** Never a name in a calendar that the Preply account can see: checked live before the business account is written. */
export async function guardNames(db: SupabaseClient, calendarId?: string) {
  const c = await shieldCtx(db);
  if (!c) return;
  const look = {business_calendar: calendarId || c.business_calendar, business_busy_only: calendarId ? false : c.business_busy_only};
  if (!look.business_calendar || look.business_busy_only) return;
  let leak = c.leak;
  try { if (c.status !== 'revoked') leak = visible(await listCalendars(await accessToken(c.refresh_enc), true), look); } catch { /* the last known answer counts */ }
  if (leak !== c.leak && !calendarId) await state(db, {error: leak ? LEAK : null, leak});
  if (leak) throw new HttpError(409, LEAK);
}
export async function syncMain(db: SupabaseClient, origin: string, webhookUrl: string | null) {
  await guardNames(db);
  return syncTeacher(db, origin, webhookUrl);
}

/* ---------------- connect / choose / disconnect ---------------- */
/** Own calendars of the Preply account that can hold Preply lessons (never Lingavio's own). */
const readable = async (token: string, own: string | null) => (await listCalendars(token, true)).filter(x => x.owner && x.id !== own).map(x => ({id: x.id, name: x.name}));
export async function connectShield(db: SupabaseClient, email: string, refresh: string, access: string, names: boolean) {
  const {error} = await db.rpc('shield_connect', {p_email: email, p_refresh_enc: encrypt(refresh), p_names: names});
  if (error) throw /SAME_ACCOUNT/.test(error.message) ? new HttpError(409, 'Dit Google-account is al je zakelijke koppeling. Kies je Preply-account.') : new HttpError(500, error.message);
  const c = await shieldCtx(db);
  if (!c?.calendars.length) await rpc(db, 'shield_set', {p_calendar: null, p_calendars: (await readable(access, c?.calendar_id || null)).filter(x => !/lingavio|^busy$/i.test(x.name)).slice(0, 20)});
}
async function need(db: SupabaseClient) {
  const c = await shieldCtx(db);
  if (!c) throw new HttpError(404, 'Je Preply-account is niet gekoppeld.');
  return c;
}
export async function shieldCalendars(db: SupabaseClient) { const c = await need(db); return readable(await tokenOf(db, c), c.calendar_id); }
export async function chooseShield(db: SupabaseClient, ids: string[]) {
  const pick = (await shieldCalendars(db)).filter(x => ids.includes(x.id)).slice(0, 20);
  if (!pick.length) throw new HttpError(400, 'Kies minstens één agenda, anders weet Lingavio niet wanneer je Preply-lessen hebt.');
  await rpc(db, 'shield_set', {p_calendar: null, p_calendars: pick});
}
/** Removes Lingavio's own calendar with all blocks from account A, withdraws the access and forgets the account. */
export async function disconnectShield(db: SupabaseClient) {
  const c = await shieldCtx(db);
  let incomplete = false;
  if (c) {
    if (c.calendar_id) try { const t = await accessToken(c.refresh_enc); await patient(() => g(t, `/calendars/${enc(c.calendar_id!)}`, {method: 'DELETE'})); } catch (e) { incomplete = !gone(e); }
    await revoke(c.refresh_enc);
  }
  await rpc(db, 'shield_disconnect');
  return {ok: true, incomplete};
}
