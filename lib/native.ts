// v201: the iPhone app (mobile/) shows these same pages from inside the app. mobile/src/app.ts puts window.LingavioApp there before
// the page starts; on the website it does not exist and everything here falls back to what it was.
import type {Provider, SupabaseClient} from '@supabase/supabase-js';

/** path: the page of the app that opens when the message is tapped. */
export type AppNotice = {at: number; title: string; body: string; path: string};
export type NativeApp = {
  /** The website: for links that are shared with somebody else. */ site: string;
  /** Start of the address that brings a sign-in back into the app. */ login: string;
  /** Google does not allow signing in inside an app's own page: this opens the system's browser sheet. */ open(url: string): Promise<void>;
  /** Messages the phone shows by itself, without a server. plan() replaces everything that was planned before. */
  notices: {allowed(ask: boolean): Promise<boolean>; plan(list: AppNotice[]): Promise<void>};
  /** v256: the address of this phone for push messages; null when Apple gives none. Not in builds before v256. */
  push?: {token(): Promise<string | null>};
};
declare global { interface Window { LingavioApp?: NativeApp } }
export const nativeApp = (): NativeApp | null => (typeof window === 'undefined' ? null : window.LingavioApp || null);
export const siteOrigin = () => nativeApp()?.site || window.location.origin;
/** Where a sign-in returns: on the website the given address, in the app the same page of the app. */
export const loginReturn = (web: string) => { const a = nativeApp(); return a ? a.login + new URL(web, window.location.href).pathname : web; };

export async function signInWith(db: SupabaseClient, provider: Provider, web: string, queryParams?: Record<string, string>) {
  const a = nativeApp();
  const {data, error} = await db.auth.signInWithOAuth({provider, options: {redirectTo: loginReturn(web), ...(queryParams ? {queryParams} : {}), ...(a ? {skipBrowserRedirect: true} : {})}});
  if (!error && a && data.url) await a.open(data.url);
  return {error};
}
