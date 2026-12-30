// Homework: the optional deadline and the answers that were given (pure, unit-tested). Kinds and statuses: lib/work.ts (v170).

/** "Nog 3 dagen" / "Vandaag" / "2 dagen te laat" — whole calendar days, null without a deadline. */
export function dueIn(due: string | null | undefined, now = Date.now()): {days: number} | null {
  if (!due) return null;
  const day = (ms: number) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);
  return {days: day(Date.parse(due)) - day(now)};
}

/* v113: per exercise what the learner answered and whether it was right (teacher review + learner's own view).
 * Source 1: the practice session saved with the homework (details.items[].given/result, incl. the AI check of open
 * answers). Source 2 (older or missing session): the submission text "N. <prompt>\n   Antwoord: <given>". */
export type HwResult = 'correct' | 'accent' | 'near' | 'wrong' | null;
export type HwAnswer = {given: string; result: HwResult; /** v236: the question was no good and was not asked */ skipped?: boolean};
type DItem = {prompt?: string; given?: string; result?: string | null; skipped?: boolean};
export function hwAnswers(items: {prompt: string}[], details: {items?: DItem[]} | null | undefined, text: string): HwAnswer[] {
  const d = details?.items;
  if (Array.isArray(d) && d.length === items.length) return d.map(x => ({given: String(x.given ?? ''), result: x.result === 'correct' || x.result === 'accent' || x.result === 'near' || x.result === 'wrong' ? x.result : null, ...(x.skipped ? {skipped: true} : {})}));
  const out: HwAnswer[] = items.map(() => ({given: '', result: null})); const src = String(text || ''); let at = 0;
  const heads = items.map((it, i) => `${i + 1}. ${it.prompt}\n   Antwoord: `);
  const pos = heads.map(h => { const k = src.indexOf(h, at); if (k >= 0) at = k + h.length; return k; });
  pos.forEach((k, i) => { if (k < 0) return; const from = k + heads[i].length; const next = pos.slice(i + 1).find(p => p >= 0);
    const g = src.slice(from, next === undefined ? undefined : next).replace(/\n+$/, ''); out[i] = {given: g === '—' ? '' : g, result: null}; });
  return out;
}
