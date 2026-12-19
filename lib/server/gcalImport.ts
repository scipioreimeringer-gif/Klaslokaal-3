import 'server-only';
// v124: Preply lessons → Lingavio. One way and read-only: the chosen calendar is only READ (events.list / events.watch);
// Lingavio never writes to it. The whole window is read every time, so a moved or cancelled lesson is always right.
import type {SupabaseClient} from '@supabase/supabase-js';
import {accessToken, g, RevokedError, stopChannel, watch, type Ctx} from './gcal';
import {importEvents, type ImportEvent} from '../gcal/import';

export type ImportCtx = {calendar_id: string | null; calendar_name: string | null; at: string | null; error: string | null; channel_id: string | null; resource_id: string | null; expires_at: string | null};
/** null = not connected or before v124.sql. */
export async function importCtx(db: SupabaseClient): Promise<ImportCtx | null> {
  const {data, error} = await db.rpc('gcal_import');
  return error ? null : data as ImportCtx | null;
}
/** v125: every copy of a Preply lesson of this account, past ones too (only copies: the lessons live in Preply / Google).
 *  Runs with the user's own rights (RLS: own appointments only). */
export async function removeImported(db: SupabaseClient, uid: string): Promise<number> {
  if ((await db.rpc('shield_context')).data) return 0;                                  // v132: they belong to the separate Preply account
  const {data, error} = await db.from('personal_events').delete().eq('owner_id', uid).eq('kind', 'preply').select('id');
  return error ? 0 : (data || []).length;                                              // before v59.sql/v124.sql there are none
}
export async function readWindow(token: string, calendarId: string) {
  const from = new Date(Date.now() - 30 * 86400e3).toISOString(), to = new Date(Date.now() + 180 * 86400e3).toISOString();
  const events: ImportEvent[] = [];
  let page: string | undefined;
  for (let i = 0; ; i++) {
    if (i >= 20) throw new Error('Te veel afspraken in deze agenda.');                  // an incomplete list would remove good copies
    const p = new URLSearchParams({singleEvents: 'true', orderBy: 'startTime', timeMin: from, timeMax: to, maxResults: '250',
      fields: 'nextPageToken,items(id,status,summary,transparency,start,end,extendedProperties)', ...(page ? {pageToken: page} : {})});
    const j = await g<{items?: Parameters<typeof importEvents>[0]; nextPageToken?: string}>(token, `/calendars/${encodeURIComponent(calendarId)}/events?` + p.toString());
    events.push(...importEvents(j.items || []));
    if (!j.nextPageToken) break;
    page = j.nextPageToken;
  }
  return {events, from, to};
}
/** Reads the chosen calendar and keeps its push channel alive. A failure is stored and shown; the copies stay as they are. */
export async function syncImport(db: SupabaseClient, ctx: Pick<Ctx, 'refresh_enc'> | null, webhookUrl: string | null): Promise<{imported?: number; importError?: string}> {
  const imp = ctx ? await importCtx(db) : null;
  if (!ctx || !imp?.calendar_id) return {};
  const state = (c: Awaited<ReturnType<typeof watch>> | null, error: string | null) => db.rpc('gcal_import_state', {p_channel_id: c?.id || null, p_resource_id: c?.resourceId || null, p_token_hash: c?.tokenHash || null, p_expires: c?.expires || null, p_error: error});
  try {
    const token = await accessToken(ctx.refresh_enc), w = await readWindow(token, imp.calendar_id);
    const r = await db.rpc('gcal_import_apply', {p_calendar: imp.calendar_id, p_events: w.events, p_from: w.from, p_to: w.to});
    if (r.error) throw new Error(r.error.message);
    if (webhookUrl && (!imp.expires_at || Date.parse(imp.expires_at) < Date.now() + 3 * 86400e3)) {
      const c = await watch(token, imp.calendar_id, webhookUrl).catch(() => null);      // no push: read again whenever the agenda opens
      if (c) { await state(c, null); await stopChannel(token, imp.channel_id, imp.resource_id); }
    }
    return {imported: r.data as number};
  } catch (e) {
    if (e instanceof RevokedError) return {importError: 'revoked'};                     // the connection itself already shows this
    const m = e instanceof Error ? e.message : String(e);
    await state(null, m);
    return {importError: m};
  }
}
