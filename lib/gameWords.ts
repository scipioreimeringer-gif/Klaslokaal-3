// v252: which words a student practised in the games (pure, unit-tested, no AI, no database). New rounds keep their words in
// details.words. Older rounds are read back from the stored answers of that moment; words of the bank were never stored there.
export type PlayedWord = {t: string; m: string; ok: boolean};
export const playedWord = (term: string, meaning: string, ok: boolean): PlayedWord => ({t: String(term || '').trim().slice(0, 200), m: String(meaning || '').trim().slice(0, 200), ok});

export const WORD_GAMES = ['flashcards', 'match', 'typing', 'quiz'];
/** How many words are shown before "show everything". */
export const FEW = 8;
export type Play = {id: string; kind: string; total: number; created_at: string; duration_seconds?: number | null; details: {words?: PlayedWord[]} | null};
export type Logged = {source: string; result: string; vocab_id: string | null; direction: string | null; prompt: string | null; correct: string | null; created_at: string};
export type GameWord = {key: string; term: string; meaning: string; times: number; missed: number};

const kept = (p: Play) => (Array.isArray(p.details?.words) ? p.details.words.filter(w => w && typeof w.t === 'string' && w.t.trim()) : []);
/** The moment of an older round: its answers were stored while it was played (the last one can arrive just after the round). */
const span = (p: Play) => { const end = Date.parse(p.created_at); return [end - ((p.duration_seconds || 0) + 15) * 1000, end + 10_000]; };
/** The period to read the stored answers of; null = every round has its own words. */
export function periodOf(plays: Play[]): {from: string; to: string; kinds: string[]} | null {
  const old = plays.filter(p => !kept(p).length && p.total > 0); if (!old.length) return null;
  return {from: new Date(Math.min(...old.map(p => span(p)[0]))).toISOString(), to: new Date(Math.max(...old.map(p => span(p)[1]))).toISOString(), kinds: [...new Set(old.map(p => p.kind))]};
}

/** Every word once, those that went wrong first. lost = cards of older rounds whose word was not stored. */
export function gameWords(plays: Play[], logged: Logged[] = [], vocab: Map<string, {term: string; translation: string}> = new Map()): {words: GameWord[]; lost: number} {
  const all = new Map<string, GameWord>(), used = new Set<Logged>(); let lost = 0;
  const log = logged.slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const p of plays.slice().sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    let words = kept(p);
    if (!words.length) {
      const [from, to] = span(p), round = new Map<string, PlayedWord>();
      for (const a of log) {
        const at = Date.parse(a.created_at); if (used.has(a) || a.source !== p.kind || at < from || at > to) continue; used.add(a);
        const v = a.vocab_id ? vocab.get(a.vocab_id) : null, back = !v && WORD_GAMES.includes(a.source) && a.direction === 'active';   // meaning → word
        const w = playedWord(v?.term || (back ? a.correct : a.prompt) || '', v ? v.translation : (back ? a.prompt : a.correct) || '', !['wrong', 'unknown', 'self_again'].includes(a.result));
        const id = a.vocab_id || w.t.toLowerCase(), had = round.get(id); if (!w.t) continue;
        if (!had) round.set(id, w); else if (!w.ok) had.ok = false;   // a card that came back in the same round is one card
      }
      words = [...round.values()]; lost += Math.max(0, p.total - words.length);
    }
    for (const w of words) {
      const key = w.t.trim().toLowerCase(), x = all.get(key) || {key, term: w.t.trim(), meaning: w.m || '', times: 0, missed: 0};
      all.set(key, {...x, meaning: x.meaning || w.m || '', times: x.times + 1, missed: x.missed + (w.ok ? 0 : 1)});
    }
  }
  return {words: [...all.values()].sort((a, b) => Number(b.missed > 0) - Number(a.missed > 0)), lost};
}
