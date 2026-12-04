// v86: "second chance" feedback (elicitation before the answer). After a first wrong answer the learner gets a hint: the
// stored rule/explanation with every correct answer hidden. No AI call. Pure and unit-tested.
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Hides every correct answer (whole words, case-insensitive) in a text. */
export function maskAnswers(text: string, answers: string[]): string {
  let out = String(text || '');
  const list = [...new Set(answers.map(a => String(a || '').trim()).filter(a => a.length > 0))].sort((a, b) => b.length - a.length);
  for (const a of list) out = out.replace(new RegExp('(^|[^\\p{L}\\p{N}])' + esc(a) + '(?=$|[^\\p{L}\\p{N}])', 'giu'), '$1…');
  return out;
}

/** The hint after a first wrong answer: explanation without the answer; '' when nothing useful is left. */
export function hintFor(q: {explain?: string; answers: string[]}): string {
  const masked = maskAnswers(q.explain || '', q.answers).trim();
  const letters = masked.replace(/…/g, '').replace(/[^\p{L}]/gu, '');
  return letters.length >= 12 ? masked : '';
}

/** Kinds that get a second chance (closed questions with one checkable answer). */
export const SECOND_CHANCE = new Set(['mc', 'fill', 'correct', 'order']);
