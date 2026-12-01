// v85: pure helpers for the error reports (unit-tested); used by components/ErrorReporter.tsx.
export type ErrorRow = {message: string; source: string; path: string | null; created_at: string};

/** Noise we never report (browser extensions, aborted requests, ResizeObserver warnings). */
export function ignorable(message: string): boolean {
  return !message || /ResizeObserver loop|chrome-extension:|moz-extension:|AbortError|The user aborted|Load failed|NetworkError when attempting|Failed to fetch|Script error\.?$/i.test(message);
}

/** Groups reports by message (newest first). */
export function groupErrors(rows: ErrorRow[]) {
  const m = new Map<string, {message: string; count: number; last: string; sources: Set<string>; paths: Set<string>}>();
  for (const r of rows) {
    const g = m.get(r.message) || {message: r.message, count: 0, last: r.created_at, sources: new Set<string>(), paths: new Set<string>()};
    g.count++; if (r.created_at > g.last) g.last = r.created_at; g.sources.add(r.source); if (r.path) g.paths.add(r.path); m.set(r.message, g);
  }
  return [...m.values()].sort((a, b) => b.last.localeCompare(a.last));
}
