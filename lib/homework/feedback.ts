// v171: the AI draft for homework feedback is a few short grammar points, never an essay. Pure and unit-tested:
// the lengths are enforced here, not only asked for in the prompt.
export const FEEDBACK_RULES = `You help a language teacher with a very short feedback draft for a learner. Look only at grammar (word order, verbs, articles, spelling and the like).
good: at most 2 grammar topics the learner clearly gets right. improve: at most 3 grammar topics to work on, most important first.
Each point is in simple Dutch, 2 to 12 words: the topic, and for improve a tiny example from the learner's own answers when it helps, like "woordvolgorde: morgen ga ik (niet: morgen ik ga)".
Use only what the answers really show; ignore typing slips and missing answers. If there is nothing certain, return an empty list.
No full sentences of praise, no markdown, no question-by-question review, no offers or closing remarks.`;

const MAX_POINT = 110;
const clean = (s: string) => s.replace(/[*_#`]+/g, '').replace(/\s+/g, ' ').replace(/^\s*[-•–✓✗]\s*/, '').trim();
const points = (list: string[], max: number) => [...new Set(list.map(clean))].filter(p => p && p.length <= MAX_POINT).slice(0, max);

/** Plain text for the teacher's text box; an empty string when no usable point is left. */
export function feedbackText(r: {good: string[]; improve: string[]}): string {
  const block = (head: string, list: string[]) => list.length ? head + '\n' + list.map(p => '- ' + p).join('\n') : '';
  return [block('Dit gaat goed:', points(r.good, 2)), block('Dit gaat minder goed:', points(r.improve, 3))].filter(Boolean).join('\n\n');
}
