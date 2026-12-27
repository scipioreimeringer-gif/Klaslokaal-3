// v131: several learners on one account (Lars and Valerie with their mother's e-mail). Derived from the rows themselves: two
// profiles at the same teacher in the same language = brother/sister. Pure, unit-tested.
import {relationLanguage} from './languages.ts';

export type FamilyRow = {id: string; name: string; teacher_id: string; curriculum_subject?: string | null; subject?: string | null; lesson_language?: string | null};
export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The child of each row; rows that belong to nobody in particular (no brother/sister involved) are not in the map. */
export function childOf(rows: FamilyRow[]): Map<string, string> {
  const groups = new Map<string, FamilyRow[]>();
  for (const r of rows) { const k = r.teacher_id + '|' + relationLanguage(r); groups.set(k, [...(groups.get(k) || []), r]); }
  const names: string[] = [];
  for (const g of groups.values()) if (g.length > 1) for (const r of g) if (!names.some(n => sameName(n, r.name))) names.push(r.name.trim());
  const m = new Map<string, string>();
  if (names.length > 1) for (const r of rows) { const n = names.find(x => sameName(x, r.name)); if (n) m.set(r.id, n); }
  return m;
}
export const childNames = (links: {child?: string}[]) => [...new Set(links.map(l => l.child).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b));
/** What belongs to the chosen child (nothing chosen yet, or no family: everything). */
export const forChild = <T extends {child?: string}>(links: T[], child: string) => links.filter(l => !child || !l.child || l.child === child);
/** "Valerie · Esther" for a family, otherwise just the teacher. */
export const linkName = (l?: {child?: string; teacher_name: string}) => [l?.child, l?.teacher_name].filter(Boolean).join(' · ');

/** Teacher's side: the other profiles on this e-mail address, split in brothers/sisters and other languages of the same person. */
export function relatives<R extends FamilyRow & {email: string; archived_at?: string | null}>(s: R, all: R[]) {
  const same = all.filter(x => x.id !== s.id && !x.archived_at && x.teacher_id === s.teacher_id && x.email.toLowerCase() === s.email.toLowerCase());
  const kids = childOf([s, ...same]), me = kids.get(s.id);
  const lang = relationLanguage(s);
  return {
    languages: same.filter(x => relationLanguage(x) !== lang && (!me || !kids.get(x.id) || kids.get(x.id) === me)),
    siblings: same.filter(x => !!me && !!kids.get(x.id) && kids.get(x.id) !== me && relationLanguage(x) === lang),
  };
}

/* ---------- v183: one lesson for brothers/sisters together (the normal case), or for one of them ---------- */
type LessonOf = {student_id: string; only_student?: string | null};
type Child = FamilyRow & {email: string; archived_at?: string | null};
/** The children this lesson can be for: the child it was planned with first. One entry = no brother or sister. */
export function lessonKids<R extends Child>(l: LessonOf, rows: Iterable<R>): R[] {
  const all = [...rows], own = all.find(r => r.id === l.student_id);
  return own ? [own, ...relatives(own, all).siblings] : [];
}
/** "Valerie & Lars", or only the child that was chosen. */
export function lessonName<R extends Child>(l: LessonOf, rows: Iterable<R>): string {
  const kids = lessonKids(l, rows), one = kids.find(k => k.id === l.only_student);
  return one ? one.name : kids.map(k => k.name.trim()).join(' & ');
}
/** For the parent: "Valerie · Esther" becomes "Valerie & Lars · Esther". */
export function lessonTeacher<R extends Child>(l: LessonOf, rows: Iterable<R>, label: string): string {
  const kids = lessonKids(l, rows), p = kids[0]?.name.trim() + ' · ';
  return kids.length > 1 && label.startsWith(p) ? lessonName(l, rows) + ' · ' + label.slice(p.length) : label;
}
/** Is this lesson (also) for this child? */
export const isForKid = <R extends Child>(l: LessonOf, id: string, rows: Iterable<R>) => l.only_student ? l.only_student === id : l.student_id === id || lessonKids(l, rows).some(k => k.id === id);
/** A lesson for both counts for each child; the same lesson never twice for one child. Used for "next lesson" and reminders. */
export function perKid<L extends LessonOf, R extends Child>(lessons: L[], rows: R[]): L[] {
  return lessons.flatMap(l => { const kids = lessonKids(l, rows).map(k => k.id), one = l.only_student && kids.includes(l.only_student) ? [l.only_student] : kids;
    return one.length ? one.map(id => id === l.student_id ? l : {...l, student_id: id}) : [l]; });
}
/** The first start per student (lessons sorted by start). */
export function firstStart(lessons: {student_id: string; starts_at: string}[]): Map<string, string> {
  const m = new Map<string, string>(); for (const l of lessons) if (!m.has(l.student_id)) m.set(l.student_id, l.starts_at); return m;
}
