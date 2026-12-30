// v231: the one line above the folded calendar connections (pure, unit-tested).
export type LinkState = 'on' | 'off' | 'todo' | 'problem';
/** What needs attention goes first: a connection that stopped, then one that is not finished, then what works. */
export function foldLine(states: Record<string, LinkState | null>): {kind: 'problem' | 'todo' | 'on' | 'none'; names: string[]} {
  for (const kind of ['problem', 'todo', 'on'] as const) { const names = Object.keys(states).filter(k => states[k] === kind); if (names.length) return {kind, names}; }
  return {kind: 'none', names: []};
}
