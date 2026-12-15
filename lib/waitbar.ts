// v115 (owner): a waiting bar from 0 to 100 % that reaches 80 % quickly and then moves on slowly, so waiting feels
// short. Pure and unit-tested. fast = seconds to reach 80 %; after that it creeps towards 99 % and never reaches
// 100 % by itself (100 % = really done).
export function waitPct(sec: number, fast = 6): number {
  if (!(sec > 0)) return 0;
  if (sec < fast) { const x = sec / fast; return 80 * (1 - (1 - x) * (1 - x)); }      // ease-out to 80 %
  return Math.min(99, 80 + 19 * (1 - Math.exp(-(sec - fast) / (fast * 2.5))));      // slow last part
}
