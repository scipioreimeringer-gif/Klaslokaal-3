// v168: the older payment tests, on the calculation that is used now (lib/finance.ts). Not a test itself.
import {ledger, lessonsLeft, total, within} from '../../lib/finance.ts';
export function figures(lessons, packages, month, now, uses = []) {
  // `used` lessons that are not in the list: taken from the package long ago
  const old = packages.flatMap(p => Array.from({length: (p.used || 0) - uses.filter(u => u.package_id === p.id).length}, (_, i) => ({lesson_id: 'old' + i, package_id: p.id, minutes: 50})));
  const l = ledger({lessons, packages: packages.map(p => ({student_id: 's', ...p})), uses: [...uses, ...old], records: [], events: [], prices: [], tariffs: {}, names: new Map()}, now, 'UTC');
  return {received: total(within(l.received, month)), outstanding: total(l.open), given: total(within(l.given, month)), lessonsGiven: within(l.given, month).length, prepaidLeft: lessonsLeft(l.prepaid)};
}
