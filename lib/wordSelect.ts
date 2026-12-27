// v106: the ONE word selector of Lingavio — used by flashcards, matching, translating, multiple choice, fill-in and the
// daily challenge (pure, unit-tested, no AI). It uses the whole personal word bank and the shared spaced repetition
// (vocab_items: passive = word → meaning, active = meaning → word, v106.sql), remembers what was shown recently in ANY
// exercise (last_seen_at), and mixes a day of about 50% varied own words · 30% difficult words / errors · 20% new
// level words (recent lessons first). When one group is short, the others fill up. Words are never removed.
export type WordState = 'new' | 'known' | 'difficult' | 'mastered';
export type SrsWord = {id: string; term: string; status?: string | null; wrong_count?: number | null; correct_count?: number | null; streak?: number | null;
  difficult?: boolean | null; due_at?: string | null; last_practiced_at?: string | null; lesson_date?: string | null; created_at?: string | null; level?: string | null;
  srs_passive?: number | null; srs_active?: number | null; due_passive?: string | null; due_active?: string | null; last_wrong_at?: string | null; last_seen_at?: string | null; lapses?: number | null};
export type Mix = {personal: number; difficult: number; fresh: number};
export const DAY_MIX: Mix = {personal: 0.5, difficult: 0.3, fresh: 0.2};
/** v116 daily challenge: what went wrong comes back, a word answered right only when its interval is over (now and
 *  then), the rest is NEW (own words not practised yet, then level words of the built-in bank — see lib/daily.ts). */
export const DAILY_MIX: Mix = {personal: 0.2, difficult: 0.4, fresh: 0.4};
/** v194 (supabase/v194.sql): known once → tomorrow again; known twice → rests 30, then 60 and 120 days. Before: three days (v117). */
export const STEP_DAYS = [0, 1, 30, 60, 120];
export const KNOWN_STEP = 2;

const D = 86400e3;
const ms = (s: string | null | undefined) => (s ? Date.parse(s) : NaN);
const lv = (l: string | null | undefined) => Math.max(0, ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(String(l || '').toUpperCase()));
/** Local calendar day (YYYY-MM-DD) of a timestamp in the browser's time zone (= the student's). */
const localDay = (s: string) => new Date(s).toLocaleDateString('en-CA');
/** v117: a word in its learning phase (right on 1 or 2 days, not known yet) that was not practised today: it belongs in today's practice. */
export function inLearning(w: SrsWord, day: string): boolean {
  const s = w.srs_passive || 0;
  return s >= 1 && s < KNOWN_STEP && w.status !== 'mastered' && !!w.last_practiced_at && localDay(w.last_practiced_at) < day;
}

/** v194: known twice and its month is not over: it stays away from the daily practice and the games (only "Hele woordenbank" shows it). */
export const resting = (w: SrsWord, now = Date.now()) => w.status === 'mastered' && ms(w.due_at) > now;
export function practised(w: SrsWord) { return !!w.last_practiced_at || (w.correct_count || 0) + (w.wrong_count || 0) > 0; }
/** Four states, measured only: new (never practised) · known (on its way) · difficult (errors, lapses or flagged) · mastered. */
export function wordState(w: SrsWord, now = Date.now()): WordState {
  const wrongRecently = Number.isFinite(ms(w.last_wrong_at)) && now - ms(w.last_wrong_at) < 14 * D;
  if (w.status === 'mastered' && (!wrongRecently || resting(w, now))) return 'mastered';
  if (!practised(w)) return w.difficult ? 'difficult' : 'new';
  if (w.difficult || (w.lapses || 0) >= 2 || wrongRecently || ((w.wrong_count || 0) >= 2 && (w.wrong_count || 0) >= (w.correct_count || 0))) return 'difficult';
  return 'known';
}
/** When a direction is due again (active words that were never practised actively are due once the passive step ≥ 2). */
export function dueAt(w: SrsWord, dir: 'passive' | 'active' = 'passive'): number {
  if (dir === 'active') { const a = ms(w.due_active); return Number.isFinite(a) ? a : (w.srs_passive || 0) >= 2 ? 0 : Infinity; }
  const p = ms(w.due_passive); return Number.isFinite(p) ? p : Number.isFinite(ms(w.due_at)) ? ms(w.due_at) : 0;
}
/** Active vs passive knowledge (for the teacher): a direction counts as known from step 2 (survived the 3-day interval). */
export const knowsPassive = (w: SrsWord) => (w.srs_passive || 0) >= KNOWN_STEP || w.status === 'mastered';
export const knowsActive = (w: SrsWord) => (w.srs_active || 0) >= KNOWN_STEP;

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
export function seedOf(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** How many words of each group a set of n gets; what a group cannot fill goes to the others (difficult → personal → new). */
export function splitMix(n: number, have: Mix, mix: Mix = DAY_MIX): Mix {
  const want = {difficult: Math.round(n * mix.difficult), fresh: Math.round(n * mix.fresh), personal: 0};
  want.personal = Math.max(0, n - want.difficult - want.fresh);
  const got: Mix = {personal: Math.min(want.personal, have.personal), difficult: Math.min(want.difficult, have.difficult), fresh: Math.min(want.fresh, have.fresh)};
  let left = n - got.personal - got.difficult - got.fresh;
  for (const k of ['difficult', 'personal', 'fresh'] as const) { if (left <= 0) break; const add = Math.min(left, have[k] - got[k]); if (add > 0) { got[k] += add; left -= add; } }
  return got;
}

export type SelectOpts = {n: number; now?: number; day?: string; seed?: number; level?: string | null; dir?: 'passive' | 'active';
  /** ids already used today in another round (cross-exercise) */ exclude?: Set<string>; mix?: Mix;
  /** v116 (daily challenge): a known or mastered word only when it is due — never to fill up the set; the set may be shorter */ strict?: boolean};
export type Picked<T> = T & {state: WordState};

/** Today's words, in the order they should be practised. Deterministic for a seed (the same deck after a refresh). */
export function selectWords<T extends SrsWord>(words: T[], o: SelectOpts): {list: Picked<T>[]; mix: Mix; have: Mix} {
  const now = o.now ?? Date.now(), day = o.day ?? new Date(now).toLocaleDateString('en-CA'), r = rng(o.seed ?? seedOf(day)), L = lv(o.level || 'C2'), dir = o.dir || 'passive';
  const ex = o.exclude || new Set<string>();
  const seenAt = (w: T) => w.last_seen_at || w.last_practiced_at; // before v106 only the practice time is known
  const seenToday = (w: T) => !!seenAt(w) && localDay(seenAt(w)!) === day;
  const wrongToday = (w: T) => !!w.last_wrong_at && localDay(w.last_wrong_at) === day;
  const jitter = () => r() * 0.5;
  const all = words.filter(w => w.term && !ex.has(w.id) && !resting(w, now)).map(w => ({w, s: wordState(w, now), due: dueAt(w, dir)}));
  // shown today and answered right → wait until tomorrow (unless nothing else is left); wrong today → comes back first
  const rest = (x: {w: T}) => seenToday(x.w) && !wrongToday(x.w);
  const score = (x: {w: T; due: number}) => (x.due <= now ? 3 : 0) + (wrongToday(x.w) ? 4 : 0) + Math.min(3, x.w.wrong_count || 0) * 0.5 + (x.w.difficult ? 1 : 0) - (rest(x) ? 10 : 0) + jitter();
  const difficult = all.filter(x => x.s === 'difficult').map(x => ({...x, k: score(x)})).sort((a, b) => b.k - a.k);
  // new: suitable for the level (a B2 word is not practised at A1), the latest lessons first
  const fresh = all.filter(x => x.s === 'new' && (!x.w.level || lv(x.w.level) <= L)).map(x => ({...x, j: jitter()}))
    .sort((a, b) => String(b.w.lesson_date || b.w.created_at || '').localeCompare(String(a.w.lesson_date || a.w.created_at || '')) || a.j - b.j);
  // varied own words: due first, then the least recently seen; a mastered word only when it is due (or rarely)
  // v117: words in their learning phase come back the next day (three days in a row), right after the difficult ones
  const learnIds = new Set(all.filter(x => x.s === 'known' && dir === 'passive' && inLearning(x.w, day) && !rest(x)).map(x => x.w.id));
  const learn = all.filter(x => learnIds.has(x.w.id)).map(x => ({...x, j: jitter()})).sort((a, b) => a.j - b.j);
  const personal = all.filter(x => !learnIds.has(x.w.id)).filter(x => o.strict ? (x.s === 'known' || x.s === 'mastered') && x.due <= now : x.s === 'known' || (x.s === 'mastered' && x.due <= now))
    .map(x => ({...x, j: jitter()}))
    .sort((a, b) => Number(b.due <= now) - Number(a.due <= now) || Number(rest(a)) - Number(rest(b)) || (ms(a.w.last_seen_at) || 0) - (ms(b.w.last_seen_at) || 0) || a.j - b.j);
  const usable = (xs: typeof all) => xs.filter(x => !rest(x));
  const own = [...learn, ...personal]; // the learning words lead the own words
  const have: Mix = {personal: usable(own).length, difficult: usable(difficult).length, fresh: usable(fresh).length};
  const mix = splitMix(o.n, have, o.mix);
  // v117: room for every learning word, taken from the new and difficult shares — but a quarter stays new and the
  // difficult share stays as planned (when there are such words)
  const fMin = Math.min(have.fresh, Math.ceil(o.n * 0.25)), dMin = Math.min(have.difficult, Math.round(o.n * (o.mix || DAY_MIX).difficult));
  let need = Math.min(learn.length, o.n - fMin - dMin) - mix.personal;
  if (need > 0) { const f = Math.min(need, Math.max(0, mix.fresh - fMin)); mix.fresh -= f; need -= f; const d = Math.min(need, Math.max(0, mix.difficult - dMin)); mix.difficult -= d; need -= d; mix.personal += f + d; }
  const take = [...usable(difficult).slice(0, mix.difficult), ...usable(own).slice(0, mix.personal), ...usable(fresh).slice(0, mix.fresh)];
  // still short (small word bank, or everything practised today): words that rest today fill up, never repeated within the set
  if (take.length < o.n && !o.strict) { const ids = new Set(take.map(x => x.w.id)); for (const x of [...difficult, ...learn, ...personal, ...fresh, ...all]) { if (take.length >= o.n) break; if (!ids.has(x.w.id)) { ids.add(x.w.id); take.push(x); } } }
  // spread the difficult ones through the set (not all at the start)
  const hard = take.filter(x => x.s === 'difficult'), other = take.filter(x => x.s !== 'difficult'), out: typeof take = [];
  const gap = hard.length ? Math.max(1, Math.floor((other.length + hard.length) / hard.length)) : 0;
  let h = 0; for (let i = 0; out.length < take.length; i++) { if (h < hard.length && (gap && i % gap === 0 || !other.length)) out.push(hard[h++]); else if (other.length) out.push(other.shift()!); else out.push(hard[h++]); }
  return {list: out.slice(0, o.n).map(x => ({...x.w, state: x.s})), mix, have};
}

/** Whole word bank (manual practice, mastered words included): least recently seen first, in pages of n. */
export function wholeBank<T extends SrsWord>(words: T[], page: number, n: number, now = Date.now()): Picked<T>[] {
  return words.filter(w => w.term).slice().sort((a, b) => (ms(a.last_seen_at) || 0) - (ms(b.last_seen_at) || 0) || a.term.localeCompare(b.term))
    .slice(page * n, page * n + n).map(w => ({...w, state: wordState(w, now)}));
}

/* ---------------- flashcard round (no endless rounds) ---------------- */
/** A card answered "Nog oefenen" returns later in the same round (after `gap` cards), at most `max` extra times. */
export type FlashRound = {queue: string[]; again: Record<string, number>; known: string[]; left: string[]; firstKnown: string[]};
export function flashStart(keys: string[]): FlashRound { return {queue: keys.slice(), again: {}, known: [], left: [], firstKnown: []}; }
export function flashAnswer(r: FlashRound, key: string, known: boolean, gap = 3, max = 2): FlashRound {
  const queue = r.queue.filter((k, i) => !(k === key && i === r.queue.indexOf(key)));
  const seenBefore = (r.again[key] || 0) > 0;
  if (known) return {...r, queue, known: [...r.known, key], firstKnown: seenBefore ? r.firstKnown : [...r.firstKnown, key]};
  const n = (r.again[key] || 0) + 1;
  if (n > max) return {...r, queue, again: {...r.again, [key]: n}, left: [...r.left, key]}; // still practising: next round / tomorrow
  const at = Math.min(queue.length, gap);
  return {...r, queue: [...queue.slice(0, at), key, ...queue.slice(at)], again: {...r.again, [key]: n}};
}
