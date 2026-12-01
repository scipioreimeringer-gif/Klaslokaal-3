// v86: how reliable is the AI's error analysis? Measured from the teacher's own decisions (approved / edited / rejected)
// — no extra AI call. Only reports with per-error decisions count (older reports have no real decisions). Pure, tested.
import {ERROR_TYPES, type ErrorItem, type ErrorType} from './core.ts';

type Tally = {approved: number; edited: number; rejected: number};
const pct = (n: number, d: number) => (d ? Math.round(n / d * 100) : 0);
const add = (t: Tally, e: ErrorItem) => { if (e.status === 'rejected') t.rejected++; else if (e.edited) t.edited++; else t.approved++; };
const sum = (t: Tally) => t.approved + t.edited + t.rejected;

export function aiReliability(docs: unknown[]) {
  const all: Tally = {approved: 0, edited: 0, rejected: 0}, byType = new Map<ErrorType, Tally>();
  const byCert: Record<'certain' | 'uncertain', Tally> = {certain: {approved: 0, edited: 0, rejected: 0}, uncertain: {approved: 0, edited: 0, rejected: 0}};
  let pending = 0, reports = 0;
  for (const d of docs) {
    const errs = (d as {errors?: ErrorItem[]} | null)?.errors;
    if (!Array.isArray(errs)) continue;
    reports++;
    for (const e of errs) {
      if (e.kind !== 'error' || e.later) continue;
      if (e.status === 'pending' && !e.edited) { pending++; continue; }
      add(all, e); add(byCert[e.certainty === 'uncertain' ? 'uncertain' : 'certain'], e);
      const t = byType.get(e.type) || {approved: 0, edited: 0, rejected: 0}; add(t, e); byType.set(e.type, t);
    }
  }
  const decided = sum(all);
  return {
    reports, decided, pending,
    correctPct: pct(all.approved + all.edited, decided), exactPct: pct(all.approved, decided), editedPct: pct(all.edited, decided), rejectedPct: pct(all.rejected, decided),
    certainPct: pct(byCert.certain.approved + byCert.certain.edited, sum(byCert.certain)), uncertainPct: pct(byCert.uncertain.approved + byCert.uncertain.edited, sum(byCert.uncertain)),
    certainN: sum(byCert.certain), uncertainN: sum(byCert.uncertain),
    byType: ERROR_TYPES.map(type => ({type, n: sum(byType.get(type) || {approved: 0, edited: 0, rejected: 0}), pct: pct((byType.get(type)?.approved || 0) + (byType.get(type)?.edited || 0), sum(byType.get(type) || {approved: 0, edited: 0, rejected: 0}))}))
      .filter(x => x.n >= 3).sort((a, b) => a.pct - b.pct),
  };
}
