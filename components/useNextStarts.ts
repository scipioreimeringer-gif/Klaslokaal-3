'use client';
// v214: the first planned lesson per student row, for the cards on Klaslokaal and Mijn docenten. RLS decides what the viewer sees.
import {useEffect, useState} from 'react';
import {supabase} from '../lib/supabase';
import {LESSON_COLUMNS, type Lesson} from '../lib/lessons';
import {firstStart, perKid} from '../lib/family';
import {locale} from '../lib/i18n';
import type {StudentRecord} from '../lib/data';

export function useNextStarts(rows: StudentRecord[]): Map<string, string> {
  const [next, setNext] = useState<Map<string, string>>(new Map()), ids = rows.map(r => r.id).sort().join(',');
  useEffect(() => {
    if (!ids) { setNext(new Map()); return; }
    let off = false;
    void supabase()!.from('lessons').select(LESSON_COLUMNS).in('student_id', ids.split(',')).neq('status', 'cancelled').gte('ends_at', new Date().toISOString()).order('starts_at').limit(200)
      .then(r => { if (!off) setNext(firstStart(perKid((r.data || []) as Lesson[], rows))); });
    return () => { off = true; };
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  return next;
}
export const startText = (at: string) => new Date(at).toLocaleString(locale(), {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
