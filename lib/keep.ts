// v238: what a page showed last time, kept in memory while Lingavio is open. Going back to a page shows that at once and refreshes it
// quietly, instead of an empty page with a spinner on every visit. Never on disk; forgotten when somebody else signs in.
const kept = new Map<string, unknown>();
export const keptOf = <T>(key: string): T | undefined => kept.get(key) as T | undefined;
export const keep = <T>(key: string, value: T): T => { kept.set(key, value); return value; };
/** Without a prefix: everything. */
export const forget = (prefix = '') => { for (const k of [...kept.keys()]) if (k.startsWith(prefix)) kept.delete(k); };
/** v245: what was loaded less than ms ago need not be asked again, unless the learner or teacher refreshed the page since then (expire). */
let since = 0;
export const expire = () => { since = Date.now(); };
export const recent = (at: number, ms: number) => at > since && Date.now() - at < ms;
