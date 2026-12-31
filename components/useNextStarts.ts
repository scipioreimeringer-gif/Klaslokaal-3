'use client';
// v214: the first planned lesson per student row, for the cards on Klaslokaal and Mijn docenten. RLS decides what the viewer sees.
import {useEffect, useState} from 'react';
import {supabase} from '../lib/supabase';
import {LESSON_COLUMNS, type Lesson} from '../lib/lessons';
import {firstStart, perKid} from '../lib/family';
import {locale} from '../lib/i18n';
import type {StudentRecord} from '../lib/data';

/** One query, also used by the student menu in the classroom (v250). */
export const nextStarts = async (rows: StudentRecord[]): Promise<Map<string, string>> => rows.length ? firstStart(perKid(((await supabase()!.from('lessons').select(LESSON_COLUMNS).in('student_id', rows.map(r => r.id)).neq('status', 'cancelled').gte('ends_at', new Date().toISOString()).order('starts_at').limit(200)).data || []) as Lesson[], rows)) : new Map();
export function useNextStarts(rows: StudentRecord[]): Map<string, string> {
  const [next, setNext] = useState<Map<string, string>>(new Map()), ids = rows.map(r => r.id).sort().join(',');
  useEffect(() => {
    if (!ids) { setNext(new Map()); return; }
    let off = false;
    void nextStarts(rows).then(m => { if (!off) setNext(m); });
    return () => { off = true; };
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  return next;
}
export const startText = (at: string) => new Date(at).toLocaleString(locale(), {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
