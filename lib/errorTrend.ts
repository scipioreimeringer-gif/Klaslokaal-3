// v86: does a recurring mistake come back less often? Per LESSON (not per error count: lessons differ in length), over
// the lessons with a report. 'gone' = not in the last 2 lessons any more, 'less' = in fewer of the last 3 lessons than in
// the 3 before, 'still' = in 2+ of the last 3 lessons. null = too little data. Pure and unit-tested.
export type ErrorTrend = 'gone' | 'less' | 'still' | null;

export function errorTrend(occurred: Iterable<string>, allLessonDays: string[]): ErrorTrend {
  const days = [...new Set(allLessonDays)].sort().reverse(), occ = new Set(occurred);
  if (days.length < 3 || !occ.size) return null;
  const recent = days.slice(0, 3), earlier = days.slice(3, 6);
  const inRecent = recent.filter(d => occ.has(d)).length, inEarlier = earlier.filter(d => occ.has(d)).length;
  if (!occ.has(days[0]) && !occ.has(days[1]) && [...occ].some(d => d < days[1])) return 'gone';
  if (earlier.length >= 2 && inRecent / recent.length < inEarlier / earlier.length) return 'less';
  if (inRecent >= 2) return 'still';
  return null;
}
