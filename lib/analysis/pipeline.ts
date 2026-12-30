// AI lesson analysis 2.0 — pipeline (steps, prompts, schemas). Database and AI are injected (Store, Ask),
// so the whole pipeline is testable without Supabase or OpenAI. One analysis = small bounded calls:
//   chunk analyses (fast model, compact) → deterministic merge → one synthesis → one homework draft.
import {z} from 'zod';
import {isForeign, spokenElsewhere} from '../vocab/language.ts';
import {EXPRESSION_RULE, VOCAB_RULE} from '../vocab/quality.ts';
import {dropRepeats} from '../exercise.ts';
import {chunkUtterances, chunkText, mergeChunks, homeworkCategories, carryDecisions, guardSuggestions, legacyCategory, levelIndex, studentOnly, ERROR_TYPES,
  type Utterance, type RawChunk, type Topic, type HistoryItem, type Category, type Suggestion, type ErrorItem} from './core.ts';

export const PIPELINE_VERSION = 2;
export type Stage = 'collect' | 'chunks' | 'merge' | 'synthesis' | 'homework' | 'done' | 'partial_failed' | 'failed';

/* ---------------- output schemas (bounded: no unbounded lists, no per-error explanations) ---------------- */
export const ChunkSchema = z.object({
  errors: z.array(z.object({
    utterance_id: z.string().describe('id of the STUDENT line, e.g. "u12"'),
    original: z.string().describe('the wrong words EXACTLY as they appear in that line (verbatim)'),
    corrected: z.string().describe('the same phrase, minimally corrected'),
    category: z.string().describe('short grammar/vocabulary category name in Dutch, e.g. "Inversie", "Verleden tijd", "Lidwoorden", "Woordkeuze"'),
    topic: z.string().nullable().describe('topic alias like "T7" from the topic list if it fits, else null'),
    kind: z.enum(['error', 'slip', 'self_correction', 'style', 'transcript']).describe('error = real mistake (grammar or wrong word); slip = one-off speech error; self_correction = student corrected it; style = grammatically correct but unnatural / could be phrased better (NOT an error); transcript = probably a transcription mistake, not the student'),
    certainty: z.enum(['certain', 'uncertain']),
    type: z.enum(ERROR_TYPES as [string, ...string[]]).describe('main category: grammar, conjugation (verb forms), word_order (word order/sentence structure), word_choice (wrong word), missing_word, article, preposition, pronunciation (only when the transcript makes it unmistakable), other'),
    why: z.string().describe('one short reason, max 15 words, in the explanation language'),
    word: z.string().describe('for word_choice/article/preposition/missing_word: the correct word or expression the student needed (with article for nouns; an expression complete with its preposition or negation), else empty'),
    word_en: z.string().describe('English meaning of \word\, else empty'),
    odd: z.boolean().describe('true when the student\'s sentence, even with the mistake corrected, is no good sentence to practise with: a native speaker would not say it like that, it makes no sense, or it is broken off; else false'), // v234
  })).describe('ALL reliably recognisable mistakes of the student in this part (max 60), each mistake once per line; style remarks max 10'),
  covered: z.array(z.object({topic: z.string().nullable(), label: z.string()})).describe('max 6: topics the teacher explained or practised in this part'),
  positives: z.array(z.object({utterance_id: z.string(), note: z.string()})).describe('max 3: strong or correct student utterances worth praising'),
  new_words: z.array(z.object({term: z.string().describe('dictionary form of one word, or a fixed expression; never a sentence or a piece of a sentence (v113); an expression complete with its prepositions, particles and negations (v106)'), translation: z.string(), kind: z.enum(['word', 'expression', 'phrase']).describe('word = one word in dictionary form; expression = a fixed expression as listed in a dictionary; phrase = a sentence or free combination (leave those out)'), status: z.enum(['introduced', 'practised', 'difficult']).describe('introduced = new word explained by the teacher; practised = a word used again; difficult = the student clearly struggled with it (asked, could not recall, used it wrongly)')}))
    .describe('max 12: words/expressions the teacher explained or introduced, the student asked about, used wrongly or struggled with, or that were practised again (lesson material only: NOT every word that was said). A word written down is NOT proof that the student knows it.'),
});
export const SynthesisSchema = z.object({
  report: z.object({
    summary: z.string().describe('max 80 words'),
    covered: z.array(z.string()).describe('max 6'), went_well: z.array(z.string()).describe('max 4'),
    focus: z.array(z.string()).describe('max 4, most relevant mistake categories'), next_lesson: z.string().describe('one or two sentences for the teacher'),
  }),
  explanations: z.array(z.object({key: z.string(), label: z.string(), explanation: z.string().describe('max 50 words, one rule')})),
  suggestions: z.array(z.object({topic: z.string(), to: z.enum(['covered', 'in_progress', 'mastered']), reason: z.string(), evidence_count: z.number()})).describe('max 8'),
  later_note: z.string().describe('one sentence about advanced mistakes kept for later, or empty'),
  source_quality: z.enum(['good', 'partial', 'poor']),
  quality_note: z.string(),
});
const ITEM_TYPES = ['multiple_choice', 'fill_in', 'translate', 'conjugate', 'correct_error', 'make_sentence', 'write', 'reading'] as const;
export const HomeworkSchema = z.object({
  title: z.string(),
  items: z.array(z.object({
    category_key: z.string(), type: z.enum(ITEM_TYPES), prompt: z.string(), passage: z.string(), options: z.array(z.string()),
    answer: z.string().describe('correct answer, or a model answer for open tasks'), accept: z.array(z.string()), explanation: z.string().describe('short feedback or assessment guideline'),
  })),
});

/* ---------------- the analysis document (v2), stored in lesson_analyses.draft / final ---------------- */
export type AnalysisV2 = {
  version: 2;
  /** v46: every verified error (teacher approves/corrects/removes); older reports only have category examples */
  errors?: ErrorItem[];
  report: z.infer<typeof SynthesisSchema>['report'] | null;
  categories: Category[];
  later_note: string;
  covered: {topic_id: string | null; label: string}[];
  positives: {utterance_id: string; text: string; note: string}[];
  vocabulary: {term: string; translation: string; kind?: 'word' | 'expression'; status?: 'introduced' | 'practised' | 'difficult'}[];
  checklist_suggestions: Suggestion[];
  homework: {assignment_id: string | null; items: number; skipped_reason: string | null} | null;
  speakers_separated: boolean; /** v200: the teacher was not recorded */ student_only?: boolean; student_utterances: number; chunks: number; dropped_unverified: number;
  source_quality: 'good' | 'partial' | 'poor'; quality_note: string; explanation_language: string;
  steps: {merged: boolean; synthesis: boolean; homework: boolean};
  /** v72: correct-but-unnatural phrasings (never errors), suspected transcription mistakes left out, method/run info */
  style?: {utterance_id: string; original: string; better: string; why: string; start: number | null}[]; transcript_doubts?: number;
  method?: string; analysed_parts?: number;
  // legacy fields so older screens/games keep working
  summary: string; corrections: {original: string; corrected: string; explanation: string; category: ReturnType<typeof legacyCategory>; certainty: 'certain' | 'uncertain'}[];
  homework_suggestion: string; exercises: {type: string; prompt: string}[];
};

export type Ask = <S extends z.ZodType>(step: 'chunk' | 'synthesis' | 'homework', schema: S, system: string, user: string, maxTokens: number) => Promise<z.infer<S>>;
export type PartState = {index: number; status: 'done' | 'failed'; result: RawChunk | null; attempts: number};
export type Store = {
  parts(): Promise<PartState[]>;
  savePart(index: number, status: 'done' | 'failed', result: RawChunk | null, error: string | null): Promise<void>;
  stage(stage: Stage, detail: Record<string, unknown>): Promise<void>;
  saveDraft(doc: AnalysisV2): Promise<void>;
  loadDraft(): Promise<AnalysisV2 | null>;
  /** idempotent: one homework draft per analysis; returns its id */
  saveHomework(set: {title: string; items: unknown[]}): Promise<string | null>;
  finish(doc: AnalysisV2): Promise<void>;
  fail(stage: Stage, message: string, partial: boolean): Promise<void>;
};
export type Context = {
  utterances: Utterance[]; lessonDate: string; targetLang: string; targetName: string; uiName: string; level: string;
  notes: string; board: string; lessonGoals: {topic_id: string | null; title: string}[]; topics: Topic[]; history: HistoryItem[];
  isTest: boolean; /** v163: no homework after a lesson (the daily exercises are the homework) */ noHomework?: boolean; guide: string; thinNote?: string; knownWords?: string[]; chunkWords?: number; concurrency?: number; maxAttempts?: number; deadline?: number;
  /** v72: errors of the previous analysis of this lesson (re-analysis keeps the teacher's decisions) */ previous?: ErrorItem[];
};

const now = () => Date.now();
/** Topic aliases (T1, T2…) keep prompts short and avoid the model copying long uuids. */
function aliases(topics: Topic[]) {
  const toAlias = new Map<string, string>(), toId = new Map<string, string>();
  topics.forEach((t, i) => { toAlias.set(t.id, 'T' + (i + 1)); toId.set('T' + (i + 1), t.id); });
  return {toAlias, toId};
}
const STATUS_NL: Record<Topic['status'], string> = {not_started: 'niet behandeld', covered: 'behandeld', in_progress: 'nog oefenen', mastered: 'beheerst'};
/** Topics given to the model: everything already on the checklist, plus untouched topics from one level below
 *  up to three levels above (so advanced mistakes can be recognised as "later" instead of as a weakness). */
export function promptTopics(topics: Topic[], level: string, max = 90) {
  const li = levelIndex(level);
  const d = (t: Topic) => levelIndex(t.level) - li;
  return topics.filter(t => t.status !== 'not_started' || (d(t) >= -1 && d(t) <= 3))
    .sort((a, b) => Number(a.status === 'not_started') - Number(b.status === 'not_started') || Math.abs(d(a)) - Math.abs(d(b))).slice(0, max);
}

export async function runPipeline(ctx: Context, ask: Ask, store: Store): Promise<{state: 'done' | 'paused' | 'failed' | 'partial_failed'; doc?: AnalysisV2}> {
  const utts = ctx.utterances; const byId = new Map(utts.map(u => [u.id, u]));
  if (!utts.length) { await store.fail('collect', 'Geen bruikbaar transcript gevonden.', false); return {state: 'failed'}; }
  const topics = promptTopics(ctx.topics, ctx.level); const {toAlias, toId} = aliases(topics);
  const topicList = topics.map(t => `${toAlias.get(t.id)} [${t.level}] ${t.title} — ${STATUS_NL[t.status]}`).join('\n');
  const chunks = chunkUtterances(utts, ctx.chunkWords || 900, 4); // v72: smaller parts, more context → complete and never cut off
  const explainIn = levelIndex(ctx.level) === 0 ? ctx.uiName : ctx.targetName; // A0: interface language, otherwise the target language
  const alone = studentOnly(utts); // v200
  let draft = await store.loadDraft();

  /* 1. chunk analyses — each stored separately; only missing/failed ones (under the attempt limit) run */
  if (!draft?.steps?.merged) {
    await store.stage('chunks', {total: chunks.length});
    const prev = new Map((await store.parts()).map(p => [p.index, p]));
    const todo = chunks.filter(c => prev.get(c.index)?.status !== 'done' && (prev.get(c.index)?.attempts || 0) < (ctx.maxAttempts || 3));
    const system = [
      `You analyse one part of a ${ctx.targetName} lesson transcript for a language teacher. ${ctx.guide}`,
      `Student level: ${ctx.level}. Lines are numbered (u1, u2…) and labelled DOCENT (teacher), LEERLING (student) or ONBEKEND (speaker unknown).`,
      'errors: ONLY mistakes in LEERLING lines (ONBEKEND only if you are sure it is the student; then certainty "uncertain"). Never use DOCENT lines.',
      '"original" must be copied EXACTLY from that line. Do not invent quotes. Do not flag correct, natural informal speech.',
      'kind: "slip" for an obvious one-off speech error, "self_correction" when the student immediately corrected it themselves, "style" when the sentence is grammatically correct but unnatural or could be phrased better (a preference, NOT an error), "transcript" when the odd words are most likely a transcription mistake, otherwise "error".',
      'Register EVERY reliably recognisable, didactically relevant mistake of the student in this part (not just a few striking ones), each mistake once per line; the same mistake in another line is registered again (that shows a pattern).',
      'Check systematically: verb conjugation, tenses, participles, auxiliaries, word order and inversion, subordinate clauses, articles, prepositions, singular/plural, agreement, wrong word, missing word, unnatural phrasing (style), register.',
      'Judge every line in the conversation context: a short or elliptic answer that is correct as a reply is NOT a mistake. Valid informal or regional speech is NOT a mistake. Never invent mistakes that are not in the transcript.',
      'The teacher (DOCENT) often says wrong sentences ON PURPOSE as an example, or corrects the student: never register those as student mistakes. When the teacher corrects a student line, use that correction as extra evidence for "corrected". When the student repeats the teacher\'s correction correctly, that is a positive, not a mistake.',
      ...(alone ? ['ONLY the student was recorded: the teacher\'s questions, corrections and explanations are missing. A line may answer a question you cannot see: when a short, elliptic or odd line could be correct as a reply, do NOT register it; when the intended meaning is unclear without the teacher, use certainty "uncertain". Never guess what the teacher said or taught.',
        'covered: only topics the student clearly practised in several lines. new_words: only words the student asked about, struggled with or used wrongly (status "difficult"), or clearly practised (status "practised"); never "introduced". A sentence the student repeats right after an own mistake in corrected form is a self_correction. A line may be the teacher\'s voice heard through the student\'s speakers: ignore lines that clearly are a teacher speaking.'] : []),
      `odd: read the student's whole sentence again with your correction in it, as a native speaker who was not in the lesson. odd=true when it still makes no sense or nobody would say it (e.g. "Quero me ver hoje": wanting to see yourself, while somebody else was meant), when it is broken off or a loose piece without meaning, or when it only works together with the previous line. Everyday, simple or informal sentences are fine: odd=false. A mistake in an odd sentence is still registered.`, // v234
      'Lines starting with [onduidelijk] were hard to hear: at most certainty "uncertain".',
      `"why": one short reason (max 15 words) in ${explainIn}. Keep everything else compact. Lines marked as context must not be analysed.`,
      'Pronunciation only when the transcript makes it unmistakable (e.g. the transcriber clearly wrote another word); never guess from spelling.',
      `Topic list (use the alias in "topic" when a mistake or covered topic belongs to it):\n${topicList || '(none)'}`,
      // v42: word translations are always English (the default flashcard back side), whatever the interface language
      'new_words: translations in English (natural meaning; for expressions the idiomatic English meaning, not word for word). status "difficult" only with evidence in the student lines.',
      `new_words and "word" of an error contain ONLY words of ${ctx.targetName}. When someone says a word in another language (English, Dutch, …) because the ${ctx.targetName} word is missing, never list that word: list the ${ctx.targetName} word for it when it is said in the lesson, else nothing.`, // v222
      EXPRESSION_RULE, // v106
      VOCAB_RULE + ' This holds for new_words and for "word" of an error.', // v113
    ].join('\n');
    let i = 0; const conc = ctx.concurrency || 4;
    const worker = async () => {
      while (i < todo.length) {
        if (ctx.deadline && now() > ctx.deadline) return;
        const c = todo[i++];
        try {
          // v72: an answer that is too long for one call is not lost: the part is analysed again in two halves
          const once = (cc: typeof c) => ask('chunk', ChunkSchema, system, `Part ${c.index + 1} of ${chunks.length}:\n${chunkText(cc, byId)}`, 9000);
          let r: z.infer<typeof ChunkSchema>;
          try { r = await once(c); } catch (e) {
            if (!/te lang|afgebroken|too long|length/i.test(e instanceof Error ? e.message : String(e)) || c.ids.length < 2) throw e;
            const h = Math.ceil(c.ids.length / 2);
            const a1 = await once({...c, ids: c.ids.slice(0, h)}), a2 = await once({...c, ids: c.ids.slice(h), contextIds: c.ids.slice(Math.max(0, h - 4), h)});
            r = {errors: [...a1.errors, ...a2.errors], covered: [...a1.covered, ...a2.covered], positives: [...a1.positives, ...a2.positives], new_words: [...a1.new_words, ...a2.new_words]};
          }
          const raw: RawChunk = {
            errors: r.errors.slice(0, 120).map(e => ({utterance_id: e.utterance_id, original: e.original, corrected: e.corrected, category: e.category, topic_id: e.topic ? toId.get(e.topic) || null : null, kind: e.kind, certainty: e.certainty,
              type: e.type as RawChunk['errors'][number]['type'], why: e.why, word: e.word, word_en: e.word_en, ...(e.odd ? {odd: true} : {})}))
              .filter(e => c.ids.includes(e.utterance_id)), // never count context lines twice
            covered: r.covered.slice(0, 6).map(x => ({topic_id: x.topic ? toId.get(x.topic) || null : null, label: x.label})),
            positives: r.positives.slice(0, 6).filter(p => c.ids.includes(p.utterance_id)), new_words: r.new_words.slice(0, 16),
          };
          await store.savePart(c.index, 'done', raw, null);
        } catch (e) { await store.savePart(c.index, 'failed', null, e instanceof Error ? e.message : String(e)); }
      }
    };
    await Promise.all(Array.from({length: Math.min(conc, todo.length)}, worker));
    const parts = await store.parts();
    const done = parts.filter(p => p.status === 'done' && chunks.some(c => c.index === p.index));
    if (done.length < chunks.length) {
      if (ctx.deadline && now() > ctx.deadline) return {state: 'paused'};
      await store.fail('chunks', `${chunks.length - done.length} van ${chunks.length} transcriptdelen mislukt.`, true);
      return {state: 'partial_failed'};
    }
    /* 2. merge (deterministic) */
    await store.stage('merge', {total: chunks.length});
    const merged = mergeChunks(done.sort((a, b) => a.index - b.index).map(p => p.result!), utts, {topics: ctx.topics, studentLevel: ctx.level, todayTopicIds: ctx.lessonGoals.map(g => g.topic_id).filter(Boolean) as string[], history: ctx.history, knownWords: ctx.knownWords, lang: ctx.targetLang, foreign: t => isForeign(t, ctx.targetLang || ''), elsewhere: (t, c) => spokenElsewhere(t, ctx.targetLang || '', c)});
    draft = {
      version: 2, report: null, categories: merged.categories, errors: ctx.previous?.length ? carryDecisions(merged.errors, ctx.previous) : merged.errors, later_note: '', covered: merged.covered,
      positives: merged.positives.map(p => ({utterance_id: p.utterance_id, text: byId.get(p.utterance_id)?.text || '', note: p.note})),
      vocabulary: merged.vocabulary, checklist_suggestions: [], homework: null,
      speakers_separated: merged.separated, ...(alone ? {student_only: true} : {}), student_utterances: merged.studentUtterances, chunks: chunks.length, dropped_unverified: merged.dropped,
      source_quality: merged.separated ? 'good' : 'partial', quality_note: '', explanation_language: explainIn,
      steps: {merged: true, synthesis: false, homework: false}, summary: '', corrections: [], homework_suggestion: '', exercises: [],
      style: merged.style, transcript_doubts: merged.transcriptDoubts, method: 'v72', analysed_parts: done.length,
    };
    await store.saveDraft(draft);
  }
  if (ctx.deadline && now() > ctx.deadline) return {state: 'paused'};

  /* 3. synthesis: short report + ONE explanation per category + checklist suggestions */
  if (!draft.steps.synthesis) {
    await store.stage('synthesis', {});
    const cats = draft.categories.filter(c => c.count > 0).slice(0, 16);
    const input = {
      level: ctx.level, lesson_date: ctx.lessonDate,
      categories: cats.map(c => ({key: c.key, label: c.label, count: c.count, relevance: c.relevance, recurring: c.recurring, trend: c.trend?.direction || null, self_corrections: c.self_corrections, examples: c.examples.map(e => `${e.original} → ${e.corrected}`)})),
      self_corrections_total: draft.categories.reduce((n, c) => n + c.self_corrections, 0),
      covered: draft.covered.map(c => c.label), positives: draft.positives.map(p => p.text).slice(0, 6),
      lesson_goals: ctx.lessonGoals.map(g => g.title), teacher_notes: ctx.notes.slice(0, 1500) || '(none)', board: ctx.board.slice(0, 2500) || '(none)',
      checklist: topics.map(t => `${toAlias.get(t.id)} [${t.level}] ${t.title}: ${STATUS_NL[t.status]}`),
      speakers_separated: draft.speakers_separated, ...(alone ? {only_student_recorded: true} : {}), student_lines: draft.student_utterances,
      vocabulary: {introduced: draft.vocabulary.filter(v => v.status === 'introduced').map(v => v.term).slice(0, 12), practised: draft.vocabulary.filter(v => v.status === 'practised').map(v => v.term).slice(0, 12), difficult: draft.vocabulary.filter(v => v.status === 'difficult').map(v => v.term).slice(0, 12)},
    };
    try {
      const s = await ask('synthesis', SynthesisSchema, [
        `You write the result of a ${ctx.targetName} lesson analysis for teacher and student. ${ctx.guide}`,
        `Write the report and every explanation in ${explainIn}, at the student's level (${ctx.level}: short, simple sentences for A0–A2).`,
        'The mistakes are already grouped and counted: do NOT add, remove or recount mistakes. Write exactly one short explanation per category key (one rule).',
        'covered = what was taught (from covered topics, lesson goals, notes and board) even if the student made few mistakes. went_well = concrete strengths. focus = most relevant categories (relevance current/known first; never "later").',
        'Never invent things the student said. Notes and board describe what was taught, not what the student said.',
        ...(alone ? ['Only the student was recorded, on purpose: this alone is no reason for source_quality partial or poor, and do not mention it as a shortcoming. Base covered on lesson goals, notes, board and what the student practised; never claim what the teacher said or explained.'] : []),
        'vocabulary: mention new and difficult words in covered/focus where useful. A word on the board or introduced by the teacher is NOT mastered by the student.',
        'suggestions: checklist changes (topic alias from the checklist, status covered / in_progress (= still practising) / mastered). Only with evidence from this lesson; "mastered" only when the student used it correctly several times (evidence_count = number of correct uses) and made no mistakes in it. Max 8.',
        'later_note: mention advanced mistakes (relevance "later") only as material for later, never as a weakness. Empty if none.',
        'source_quality: good when speakers were separated and the transcript is substantial; partial or poor otherwise, explained in quality_note.',
      ].join('\n'), JSON.stringify(input), 10000);
      const exp = new Map(s.explanations.map(e => [e.key, e]));
      draft.categories = draft.categories.map(c => ({...c, label: exp.get(c.key)?.label || c.label, explanation: exp.get(c.key)?.explanation || ''}));
      draft.report = {summary: s.report.summary, covered: s.report.covered.slice(0, 6), went_well: s.report.went_well.slice(0, 4), focus: s.report.focus.slice(0, 4), next_lesson: s.report.next_lesson};
      draft.later_note = s.later_note;
      draft.checklist_suggestions = ctx.isTest ? [] : guardSuggestions(s.suggestions.map(x => ({topic_id: toId.get(x.topic) || '', to: x.to, reason: x.reason, evidence_count: x.evidence_count})), new Map(ctx.topics.map(t => [t.id, t])), draft.categories);
      draft.source_quality = s.source_quality; draft.quality_note = s.quality_note;
      if (ctx.thinNote) { draft.source_quality = 'poor'; draft.quality_note = `${ctx.thinNote} ${s.quality_note}`.trim(); } // too little content: honest, no homework
      draft.steps.synthesis = true;
      // legacy fields for older screens and the practice games
      draft.summary = s.report.summary;
      const why = new Map(draft.categories.map(c => [c.key, c.explanation]));
      draft.corrections = draft.errors && draft.errors.length ? draft.errors.filter(e => !e.later).map(e => ({original: e.original, corrected: e.corrected, explanation: e.why || why.get(e.category_key) || '', category: legacyCategory(e.category_key), certainty: e.certainty}))
        : draft.categories.filter(c => c.relevance !== 'later').flatMap(c => c.examples.map(e => ({original: e.original, corrected: e.corrected, explanation: c.explanation, category: legacyCategory(c.key), certainty: e.certainty})));
      await store.saveDraft(draft);
    } catch (e) { await store.fail('synthesis', e instanceof Error ? e.message : String(e), true); return {state: 'partial_failed'}; }
  }
  if (ctx.deadline && now() > ctx.deadline) return {state: 'paused'};

  /* 4. homework draft: 3 exercises per relevant category, only known/current material; never for tests */
  if (!draft.steps.homework) {
    await store.stage('homework', {});
    const cats = homeworkCategories(draft.categories);
    if (ctx.isTest || ctx.noHomework || !cats.length || draft.source_quality === 'poor') {
      draft.homework = {assignment_id: null, items: 0, skipped_reason: ctx.isTest ? 'test' : ctx.noHomework ? 'off' : !cats.length ? 'no_relevant_mistakes' : 'too_little_content'};
    } else {
      try {
        const known = ctx.topics.filter(t => t.status !== 'not_started').map(t => t.title);
        const h = await ask('homework', HomeworkSchema, [
          `You write homework for a ${ctx.targetName} learner at level ${ctx.level}. ${ctx.guide}`,
          'Exactly 3 exercises per category key given. Mix the types (fill_in, correct_error, multiple_choice, make_sentence, translate, conjugate, write): not three of the same type for one category.',
          'Every exercise uses a DIFFERENT sentence and situation. The lesson examples show the mistake: write NEW everyday sentences with the same grammar point; never repeat or slightly change one sentence across exercises. Use the lesson_words (single words / fixed expressions) in the sentences where they fit.',
          'Use ONLY grammar and vocabulary the student already knows (listed topics, this lesson). Never require grammar that has not been taught. For A0/A1: very short, very simple, familiar words.',
          'Give the correct answer (and accepted variants) for auto-checkable items; for open tasks give a model answer and a short assessment guideline in "explanation".',
          `Instructions in ${explainIn}. options only for multiple_choice (else empty). passage empty unless needed.`,
        ].join('\n'), JSON.stringify({categories: cats.map(c => ({key: c.key, label: c.label, explanation: c.explanation, examples: c.examples.map(e => `${e.original} → ${e.corrected}`)})), known_topics: known.slice(0, 60), lesson_words: [...draft.vocabulary].sort((a, b) => Number(b.status === 'difficult') - Number(a.status === 'difficult')).map(v => v.term).slice(0, 20), lesson_goals: ctx.lessonGoals.map(g => g.title)}), 3500);
        const allowed = new Set(cats.map(c => c.key)); const per = new Map<string, number>();
        const items = dropRepeats(h.items).filter(it => allowed.has(it.category_key) && (per.set(it.category_key, (per.get(it.category_key) || 0) + 1).get(it.category_key)! <= 3))
          .map(it => ({type: it.type, prompt: it.prompt, passage: it.passage, options: it.type === 'multiple_choice' ? it.options : [], answer: it.answer, accept: it.accept, explanation: it.explanation}));
        const id = items.length ? await store.saveHomework({title: h.title.slice(0, 200), items}) : null;
        draft.homework = {assignment_id: id, items: items.length, skipped_reason: items.length ? null : 'no_items'};
        draft.homework_suggestion = h.title; draft.exercises = items.map(i => ({type: i.type, prompt: i.prompt}));
      } catch (e) { await store.saveDraft(draft); await store.fail('homework', e instanceof Error ? e.message : String(e), true); return {state: 'partial_failed'}; }
    }
    draft.steps.homework = true;
    await store.saveDraft(draft);
  }
  await store.finish(draft);
  return {state: 'done', doc: draft};
}
