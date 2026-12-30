// v240: the word list at the top of the Canvas (wens eigenaar). It is the ONE central word list (vocab_items), so every word
// comes back in the daily exercises, flashcards and games. Typed here = chosen by the teacher (source 'teacher').
import type {SupabaseClient} from '@supabase/supabase-js';
import {otherWord} from './vocab/forms.ts';
import {needsReview, practisable, vocabUnit} from './vocab/unit.ts';

export type BoardWord = {id: string; term: string; tr: string; /** made today: may be taken away again in the lesson */ fresh?: boolean};
export type BoardWords = {today: BoardWord[]; again: BoardWord[]; /** language of the meanings */ target: string};
export type AddedWord = {word?: BoardWord; known?: boolean; sentence?: boolean};
type Row = {id: string; term: string; translation: string | null; gloss?: Record<string, string | undefined> | null; status?: string | null; source?: string | null; lesson_date?: string | null; created_at: string; due_at?: string | null; pos?: string | null; lang?: string | null; approved_at?: string | null};

/** How many words from earlier lessons stand ready to repeat. */
export const AGAIN = 15;
export const cleanTerm = (s: string) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 120);

/** The language the learner practises with (the meanings that are stored already); without any: English, as for words from the canvas. */
export function meaningLang(rows: Pick<Row, 'gloss'>[], subject: string, ui: string): string {
  const n = new Map<string, number>();
  for (const r of rows) for (const k of Object.keys(r.gloss || {})) if (/^tr_[a-z]{2}$/.test(k) && k.slice(3) !== subject) n.set(k.slice(3), (n.get(k.slice(3)) || 0) + 1);
  const best = [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
  return best || (subject !== 'en' ? 'en' : ui !== 'en' ? ui : 'nl');
}
/** The two lists: words of today's lesson (the newest first: right under the field), and the words of earlier lessons whose turn it is. */
export function boardWords(rows: Row[], linked: Set<string>, day: string, subject: string, ui: string, localDay: (iso: string) => string): BoardWords {
  const target = meaningLang(rows, subject, ui), use = practisable(rows, subject);
  const word = (r: Row): BoardWord => ({id: r.id, term: r.term, tr: r.translation?.trim() || r.gloss?.['tr_' + target] || '', ...(localDay(r.created_at) === day ? {fresh: true} : {})});
  const mine = (r: Row) => linked.has(r.id) || r.lesson_date === day && r.source !== 'level';
  return {target, today: use.filter(mine).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(word),
    again: use.filter(r => !mine(r) && r.source !== 'level' && r.status !== 'mastered').sort((a, b) => String(a.due_at || '').localeCompare(String(b.due_at || ''))).slice(0, AGAIN).map(word)};
}

export function wordBoard(db: SupabaseClient, o: {studentId: string; lessonId: string | null; subject: () => Promise<string>; ui: () => string; today: () => string}) {
  const localDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA'), now = () => new Date().toISOString();
  const find = async (term: string) => {
    const r = await db.from('vocab_items').select('*').eq('student_id', o.studentId).ilike('term', term.replace(/[%_\\]/g, '\\$&')).limit(1);
    if (r.error) throw new Error(r.error.message);
    return ((r.data || []) as Row[])[0] || null;
  };
  return {
    async list(): Promise<BoardWords> {
      const day = o.today(), subject = await o.subject();
      const [v, l] = await Promise.all([db.from('vocab_items').select('*').eq('student_id', o.studentId).order('created_at', {ascending: false}).limit(2000), db.from('vocab_lessons').select('vocab_id').eq('student_id', o.studentId).eq('lesson_date', day)]);
      if (v.error) throw new Error(v.error.message);
      return boardWords((v.data || []) as Row[], new Set(((l.error ? [] : l.data || []) as {vocab_id: string}[]).map(x => x.vocab_id)), day, subject, o.ui(), localDay);
    },
    /** A sentence is not added at once (it belongs in the notepad), unless the teacher says that it is an expression. */
    async add(raw: string, meaning: string, anyway: boolean): Promise<AddedWord> {
      const term = cleanTerm(raw), subject = await o.subject(); if (!term) return {};
      if (!anyway && vocabUnit(term, {lang: subject}) === 'phrase') return {sentence: true};
      const before = await find(term);
      const m = await db.rpc('vocab_merge', {p_student: o.studentId, p_source: 'teacher', p_lesson_date: o.today(), p_lesson_id: o.lessonId,
        p_items: [{term, translation: meaning.trim().slice(0, 300), kind: vocabUnit(term, {lang: subject}) === 'word' ? 'word' : 'expression', lang: subject.length === 2 ? subject : null}]});
      if (m.error) throw new Error(m.error.message);
      // it was waiting for the teacher, or came from the level list: typed by hand = chosen
      if (before && (before.source === 'level' || before.approved_at === null || needsReview(before, subject))) await db.from('vocab_items').update({source: 'teacher', approved_at: now(), updated_at: now()}).eq('id', before.id);
      const row = await find(term); if (!row) throw new Error('not saved');
      return {known: !!before, word: {id: row.id, term: row.term, tr: row.translation?.trim() || '', ...(localDay(row.created_at) === o.today() ? {fresh: true} : {})}};
    },
    /** onlyEmpty: a meaning that was found automatically never replaces one that was typed meanwhile. */
    async save(id: string, p: {term?: string; tr?: string; was?: string; onlyEmpty?: boolean}): Promise<void> {
      const term = p.term === undefined ? undefined : cleanTerm(p.term); if (term === '') return;
      const patch = {...(term !== undefined ? {term} : {}), ...(p.tr !== undefined ? {translation: p.tr.trim().slice(0, 300)} : {}),
        ...(term !== undefined && otherWord(term, p.was || '') ? {pos: null, grammar: null, gloss: {}} : {}), updated_at: now()};
      let q = db.from('vocab_items').update(patch).eq('id', id).eq('student_id', o.studentId); if (p.onlyEmpty) q = q.eq('translation', '');
      const r = await q; if (r.error) throw new Error(/duplicate|unique/i.test(r.error.message) ? 'exists' : r.error.message);
    },
    async remove(id: string): Promise<void> { const r = await db.from('vocab_items').delete().eq('id', id).eq('student_id', o.studentId); if (r.error) throw new Error(r.error.message); },
  };
}
