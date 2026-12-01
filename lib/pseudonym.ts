// v86: names out of AI prompts (privacy, AVG). Before a call, the names of the people involved are replaced by
// placeholders ([NAAM1], [NAAM2] …); the answer gets the real names back. The stored transcript is never changed.
// Full names are matched case-insensitively; single name parts (≥ 3 letters) only when written with a capital, so
// ordinary words (e.g. "test") stay intact. Pure and unit-tested.
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const B = '(^|[^\\p{L}\\p{N}])', E = '(?=$|[^\\p{L}\\p{N}])';

export type Pseudonymizer = {hide(s: string): string; show<T>(v: T): T; active: boolean};

export function pseudonymizer(names: (string | null | undefined)[]): Pseudonymizer {
  const full = [...new Set(names.map(n => String(n || '').trim().replace(/\s+/g, ' ')).filter(n => n.length >= 2))];
  const parts = [...new Set(full.flatMap(n => n.split(' ')).filter(p => p.length >= 3 && /^\p{Lu}/u.test(p)))];
  const rules: {re: RegExp; token: string; name: string}[] = [];
  let n = 0;
  for (const f of full.sort((a, b) => b.length - a.length)) rules.push({re: new RegExp(B + esc(f) + E, 'giu'), token: `[NAAM${++n}]`, name: f});
  for (const p of parts.sort((a, b) => b.length - a.length)) if (!full.includes(p)) rules.push({re: new RegExp(B + esc(p) + E, 'gu'), token: `[NAAM${++n}]`, name: p});
  const hide = (s: string) => rules.reduce((out, r) => out.replace(r.re, '$1' + r.token), String(s ?? ''));
  const back = (s: string) => rules.reduce((out, r) => out.split(r.token).join(r.name), s);
  const show = <T,>(v: T): T => {
    if (!rules.length || v == null) return v;
    if (typeof v === 'string') return back(v) as T;
    if (Array.isArray(v)) return v.map(x => show(x)) as T;
    if (typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, show(x)])) as T;
    return v;
  };
  return {hide, show, active: rules.length > 0};
}
