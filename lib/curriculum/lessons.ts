// v179: which ready-made library lesson belongs to which topic of the learning line. Pure data, no database and no upload step: a lesson is
// recognised by language, level and number (the file name "PT A1-03 …"), so everything that is uploaded appears at its topic by itself.
// Portuguese, English, Spanish, French and German: lesson number = topic number. Dutch has its own, longer series (143 lessons): the list below.
import {BY_CODE} from './registry.ts';

const NL: Record<string, string> = {
  'nt2-a1-01': 'A1-01 A0-04', 'nt2-a1-02': 'A1-02 A0-02', 'nt2-a1-03': 'A1-04 A1-05', 'nt2-a1-04': 'A1-03', 'nt2-a1-05': 'A1-10 A1-11', 'nt2-a1-06': 'A1-12 A1-13',
  'nt2-a1-07': 'A1-06 A1-07', 'nt2-a1-08': 'A1-08 A1-09 A0-06', 'nt2-a1-09': 'A1-14 A1-15', 'nt2-a1-10': 'A1-16 A1-17', 'nt2-a1-11': 'A1-18', 'nt2-a1-12': 'A1-22 A1-23',
  'nt2-a1-13': 'A1-19 A0-03', 'nt2-a1-14': 'A1-21', 'nt2-a1-15': 'A1-20 A2-01', 'nt2-a1-16': 'A1-25', 'nt2-a1-17': 'A1-24', 'nt2-a1-18': 'A1-27 A2-20',
  'nt2-a2-01': 'A2-09 A2-10 A2-11', 'nt2-a2-02': 'A2-04 A2-12', 'nt2-a2-03': 'A2-13 A2-14', 'nt2-a2-04': 'A2-21', 'nt2-a2-05': 'A2-05 A2-06', 'nt2-a2-06': 'A2-22',
  'nt2-a2-07': 'A2-02 A2-03', 'nt2-a2-08': 'A2-23 A1-26', 'nt2-a2-09': 'A2-18 A2-19', 'nt2-a2-10': 'A2-16 A2-17', 'nt2-a2-11': 'A2-24', 'nt2-a2-12': 'A2-08',
  'nt2-a2-13': 'A2-15', 'nt2-a2-14': 'A2-25', 'nt2-a2-15': 'A2-07',
  'nt2-b1-01': 'B1-01 B1-02', 'nt2-b1-02': 'B1-13 B1-14', 'nt2-b1-03': 'B1-18 B1-19', 'nt2-b1-04': 'B1-16 B1-17', 'nt2-b1-05': 'B1-07 B1-08', 'nt2-b1-06': 'B1-05 B1-06',
  'nt2-b1-07': 'B1-09 B1-10', 'nt2-b1-08': 'B1-12', 'nt2-b1-09': 'B1-11', 'nt2-b1-10': 'B1-03 B1-04', 'nt2-b1-11': 'B1-15', 'nt2-b1-12': 'B1-24', 'nt2-b1-13': 'B1-20 B1-22',
  'nt2-b1-14': 'B1-25', 'nt2-b1-15': 'B1-21', 'nt2-b1-16': 'B1-23',
  'nt2-b2-01': 'B2-01 B2-02', 'nt2-b2-02': 'B2-06', 'nt2-b2-03': 'B2-07 C1-01', 'nt2-b2-04': 'B2-15', 'nt2-b2-05': 'B2-16 B2-17', 'nt2-b2-06': 'B2-03 B2-04',
  'nt2-b2-07': 'B2-11 B2-12', 'nt2-b2-08': 'B2-18 B2-19', 'nt2-b2-09': 'B2-08', 'nt2-b2-10': 'B2-13', 'nt2-b2-11': 'B2-21', 'nt2-b2-12': 'B2-05', 'nt2-b2-13': 'B2-10',
  'nt2-b2-14': 'B2-09', 'nt2-b2-15': 'B2-14',
  'nt2-c1-01': 'C1-09 C1-10', 'nt2-c1-02': 'C1-02', 'nt2-c1-03': 'C1-11', 'nt2-c1-04': 'C1-12', 'nt2-c1-05': 'C1-13', 'nt2-c1-06': 'C1-08', 'nt2-c1-07': 'C1-05',
  'nt2-c1-08': 'C1-06 C1-07', 'nt2-c1-09': 'C1-03', 'nt2-c1-10': 'C1-04',
  'nt2-c2-01': 'C2-01', 'nt2-c2-02': 'C2-02', 'nt2-c2-03': 'C2-03', 'nt2-c2-04': 'C2-04', 'nt2-c2-05': 'C2-05', 'nt2-c2-06': 'C2-06', 'nt2-c2-07': 'C2-07',
  'nt2-dl-01': 'A1-10 A1-11 C1-08', 'nt2-dl-02': 'B1-15 B2-20', 'nt2-dl-04': 'A1-01 A2-26', 'nt2-dl-05': 'A1-06 A2-18 B1-20 B2-13', 'nt2-dl-06': 'A1-21 A2-25 B1-16 B1-17',
};
/** The ongoing Portuguese lines have no lesson of their own: they point at the lessons where the subject is explained. */
const PT_ONGOING: Record<string, string> = {
  'ptbr-dl-01': 'A1-01', 'ptbr-dl-02': 'A1-06', 'ptbr-dl-03': 'A1-03', 'ptbr-dl-04': 'A1-08 B2-10', 'ptbr-dl-05': 'A1-10 B1-12', 'ptbr-dl-06': 'A2-10',
  'ptbr-dl-07': 'A2-04', 'ptbr-dl-08': 'B2-13', 'ptbr-dl-09': 'C1-12', 'ptbr-dl-10': 'B1-15',
};
/** "pt A1-03" */
export const lessonKey = (subject: string, level: string, no: number) => `${subject} ${level}-${String(no).padStart(2, '0')}`;
/** Lessons of one topic, the most important one first. */
export function lessonKeysOf(code: string | null | undefined): string[] {
  const t = code ? BY_CODE.get(code) : undefined; if (!t) return [];
  const list = NL[t.code] || PT_ONGOING[t.code];
  if (list) return list.split(' ').map(x => `${t.subject} ${x}`);
  return t.subject === 'nl' || t.level === '-' ? [] : [lessonKey(t.subject, t.level, t.n)];
}
const FIRST = new Map<string, string>();
for (const t of BY_CODE.values()) if (t.level !== '-') for (const k of lessonKeysOf(t.code)) if (!FIRST.has(k)) FIRST.set(k, t.code);
/** The topic of a lesson, or '' for a lesson without a grammar topic (for example "Een kort bericht schrijven"). */
export const topicOfLesson = (subject: string, level: string, no: number) => FIRST.get(lessonKey(subject, level, no)) || '';

type Item = {subject: string; level: string; lesson_no: number; shared: boolean; pdf_path: string | null};
/** Only shared lessons belong to the series: the number of a teacher's own lesson says nothing about the topic. */
export function lessonIndex<T extends Item>(items: T[]) {
  const by = new Map(items.filter(i => i.shared && i.pdf_path).map(i => [lessonKey(i.subject, i.level, i.lesson_no), i] as const));
  return {
    of: (code: string | null | undefined): T[] => lessonKeysOf(code).map(k => by.get(k)).filter((x): x is T => !!x),
    /** lessons of this language and level that are at no topic: own lessons, and reading, speaking and writing. A0 has no topics of its own: the whole series */
    rest: (subject: string, level: string): T[] => items.filter(i => i.pdf_path && i.subject === subject && i.level === level && (level === 'A0' || !(i.shared && topicOfLesson(subject, level, i.lesson_no)))),
  };
}
