'use client';
// v175: one notification: who, what and when, with the icon of its kind. Used in the bell and on /meldingen.
import {useEffect, useState, type MouseEvent} from 'react';
import Link from 'next/link';
import {BookOpenCheck, CalendarClock, CalendarPlus, CalendarX2, Languages, MessageCircle, MessageSquareText} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale} from '../lib/i18n';
import {browserTimeZone} from '../lib/lessons';
import {agoText, noteLink, noteText, workKindOf, type Notification} from '../lib/notifications';
import {useAuth} from './Auth';
import {openChat} from './Chat';
import {KIND_ICON} from './WorkBits';

const ICON = {lesson_planned: CalendarPlus, lesson_moved: CalendarClock, lesson_cancelled: CalendarX2, lesson_request: CalendarClock, lesson_request_declined: CalendarX2, homework_new: KIND_ICON.homework, homework_feedback: MessageSquareText, feedback_lesson: MessageSquareText, message_new: MessageCircle, words_added: Languages,
  daily_done: KIND_ICON.daily, homework_done: BookOpenCheck, practice_done: KIND_ICON.self};
const names = new Map<string, string>();
/** Teacher: the student; learner: the teacher. Names are asked once. */
export function useWho(notes: Notification[]) {
  const {mode, studentLinks} = useAuth(), [, setN] = useState(0);
  const ids = mode === 'teacher' ? [...new Set(notes.map(n => n.student_id).filter((x): x is string => !!x && !names.has(x)))].sort().join() : '';
  useEffect(() => { if (!ids) return; let on = true; void supabase()!.from('students').select('id,name').in('id', ids.split(',')).then(r => { for (const s of (r.data || []) as {id: string; name: string}[]) names.set(s.id, s.name); if (on && r.data?.length) setN(x => x + 1); }); return () => { on = false; }; }, [ids]);
  return (n: Notification) => (!n.student_id ? '' : mode === 'teacher' ? names.get(n.student_id) || '' : studentLinks.find(l => l.id === n.student_id)?.teacher_name || '');
}

export function NoteRow({n, who, now, onGo}: {n: Notification; who: string; now: number; onGo?: () => void}) {
  const I = ICON[n.kind], w = workKindOf(n.kind), [k, ...v] = noteText(n, who, x => t(x)), tz = browserTimeZone(), fresh = !n.read_at;
  const at = (d: string) => new Date(d).toLocaleString(locale(), {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: tz});
  const lesson = !n.kind.startsWith('lesson') || !n.data.starts_at ? '' : n.data.from && !((n.data.count || 1) > 1) ? at(n.data.from) + ' → ' + at(n.data.starts_at) : at(n.data.starts_at);
  const day = n.kind === 'feedback_lesson' && n.data.day ? new Date(n.data.day + 'T12:00:00').toLocaleDateString(locale(), {weekday: 'short', day: 'numeric', month: 'short'}) : '';
  const detail = [!w && n.kind !== 'message_new' && who, lesson, day, n.data.gone && t('Niet meer beschikbaar')].filter(Boolean).join(' · ');
  const cls = 'bell-row n-' + n.kind + (w || n.kind === 'homework_new' ? ' k-' + (w || 'homework') : '') + (fresh ? ' fresh' : '');
  const body = <><span className="bell-ic"><I size={17} aria-hidden/></span><span className="grow"><strong>{t(k, ...v)}</strong>{detail && <small>{detail}</small>}<small className="bell-ago"><time dateTime={n.created_at} title={at(n.created_at)}>{agoText(n.created_at, now, locale()) || t('zojuist')}</time></small></span>{fresh && <i className="bell-dot" role="img" aria-label={t('Ongelezen')} title={t('Ongelezen')}/>}</>;
  if (n.data.gone) return <div className={cls + ' gone'}>{body}</div>;
  // a conversation opens over the page you are on; a new tab uses the address
  const click = (e: MouseEvent) => { if (n.kind === 'message_new' && n.student_id && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openChat(n.student_id); } onGo?.(); };
  return <Link href={noteLink(n)} className={cls} onClick={click}>{body}</Link>;
}
