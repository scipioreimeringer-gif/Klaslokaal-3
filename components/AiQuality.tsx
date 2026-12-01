'use client';
// v86: teacher only — how reliable the AI's error analysis is for THIS teacher, measured from the teacher's own decisions
// (approved / edited / rejected). Loaded only when the statistics are opened; RLS limits it to the own students.
import {useEffect,useState} from 'react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {aiReliability} from '../lib/analysis/quality';
import {ERROR_TYPE_LABEL} from '../lib/analysis/core';
import {ChartCard,HBars,CHART} from './Charts';

export function AiQuality({studentIds}: {studentIds: string[]}) {
  const [r, setR] = useState<ReturnType<typeof aiReliability> | null>(null); const key = studentIds.join(',');
  useEffect(() => { if (!studentIds.length) { setR(aiReliability([])); return; } let off = false;
    void supabase()!.from('lesson_analyses').select('final,is_test').in('student_id', studentIds).in('status', ['ready', 'approved']).order('created_at', {ascending: false}).limit(40)
      .then(x => { if (!off) setR(aiReliability(((x.data || []) as {final: unknown; is_test?: boolean}[]).filter(a => !a.is_test).map(a => a.final))); });
    return () => { off = true; }; }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!r) return null;
  const data = r.byType.map(x => ({key: x.type, label: t(ERROR_TYPE_LABEL[x.type]) + ' (' + x.n + ')', value: x.pct}));
  return <ChartCard className="span2" title={t('Betrouwbaarheid AI-foutanalyse')} subtitle={t('Hoe vaak jij een door AI gevonden fout goedkeurt · laatste 40 verslagen')}
    empty={r.decided < 5} emptyText={t('Nog te weinig beoordeelde fouten. Keur fouten goed of af in de lesverslagen; dan verschijnt hier hoe betrouwbaar de AI is.')} table={data}>
    <p className="small" style={{margin: '0 0 8px'}}>{t('{0}% klopt ({1}% direct, {2}% na aanpassing) · {3}% afgewezen · {4} beoordeeld', r.correctPct, r.exactPct, r.editedPct, r.rejectedPct, r.decided)}</p>
    {r.uncertainN >= 3 && <p className="muted small" style={{margin: '0 0 8px'}}>{t('"Zeker" gemarkeerd: {0}% klopt · "onzeker": {1}% klopt', r.certainPct, r.uncertainPct)}</p>}
    {data.length > 0 && <HBars data={data} color={CHART.teal} unit="%"/>}
  </ChartCard>;
}
