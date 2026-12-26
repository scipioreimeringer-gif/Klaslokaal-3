'use client';
// v164: the chart in the "Verdiend" card. Week and year: a bar per day or month (solid = earned, striped = planned). Month: a climbing
// line of the total, dashed towards what is planned. Point, tap or use the arrow keys to read one day or month.
import {useState} from 'react';
import {Crown} from 'lucide-react';
import {ticks} from '../lib/earnChart';
import {t} from '../lib/i18n';

export type Point = {label: string; full: string; done: number; todo: number; note: string; past: boolean};
export function EarnChart({points, climb, unit, fmt, title}: {points: Point[]; climb: boolean; /** cents in a euro, minutes in an hour: the axis has round values of these */ unit: number; fmt: (v: number) => string; title: string}) {
  const [sel, setSel] = useState<number | null>(null), n = points.length;
  const cum = points.reduce<{done: number; all: number}[]>((a, p) => { const l = a[a.length - 1] || {done: 0, all: 0}; a.push({done: l.done + p.done, all: l.all + p.done + p.todo}); return a; }, []);
  const values = climb ? cum.map(c => c.all) : points.map(p => p.done + p.todo), tk = ticks(Math.max(0, ...values) / unit).map(v => v * unit), top = tk[tk.length - 1] || 1;
  const x = (i: number) => (i + .5) / n * 100, y = (v: number) => 100 - v / top * 100;
  const last = points.reduce((a, p, i) => p.past ? i : a, -1), most = Math.max(0, ...points.map(p => p.done)), best = most && points.filter(p => p.done === most).length === 1 ? points.findIndex(p => p.done === most) : -1;
  const path = (from: number, to: number, f: (i: number) => number) => Array.from({length: Math.max(0, to - from + 1)}, (_, k) => `${k ? 'L' : 'M'}${x(from + k)} ${y(f(from + k))}`).join('');
  const pick = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); setSel(Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * n)))); };
  const key = (e: React.KeyboardEvent) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (e.key === 'Escape') setSel(null); if (d) { e.preventDefault(); setSel(s => Math.min(n - 1, Math.max(0, s == null ? Math.max(0, last) : s + d))); } };
  const p = sel == null ? null : points[sel], every = n > 14 ? 5 : 1;
  return <div className={'ec' + (climb ? ' climb' : '') + (n > 7 && !climb ? ' many' : '')}>
    <div className="ec-axis" aria-hidden>{tk.map(v => <span key={v} style={{top: y(v) + '%'}}>{fmt(v)}</span>)}</div>
    <div className="ec-plot" role="img" tabIndex={0} aria-label={title} onPointerMove={pick} onPointerDown={pick} onPointerLeave={e => { if (e.pointerType === 'mouse') setSel(null); }} onKeyDown={key} onBlur={() => setSel(null)}>
      {tk.map(v => <i key={v} className="ec-grid" style={{top: y(v) + '%'}}/>)}
      {climb ? <>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs><linearGradient id="ecFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#17b890" stopOpacity=".38"/><stop offset="1" stopColor="#17b890" stopOpacity=".04"/></linearGradient></defs>
          {last >= 0 && <><path className="ec-area" d={`${path(0, last, i => cum[i].done)}L${x(last)} 100L${x(0)} 100Z`}/><path className="ec-line" d={path(0, last, i => cum[i].done)}/></>}
          {last < n - 1 && cum[n - 1].all > (last < 0 ? 0 : cum[last].done) && <path className="ec-todo" d={(last < 0 ? '' : `M${x(last)} ${y(cum[last].done)}`) + path(Math.max(0, last), n - 1, i => cum[i].all).replace(/^M/, last < 0 ? 'M' : 'L')}/>}
        </svg>
        {last >= 0 && <i className="ec-dot" style={{left: x(last) + '%', top: y(cum[last].done) + '%'}}/>}
        {p && <i className="ec-dot on" style={{left: x(sel!) + '%', top: y(p.past ? cum[sel!].done : cum[sel!].all) + '%'}}/>}
      </> : <div className="ec-bars" aria-hidden>{points.map((q, i) => <div key={i} className={sel === i ? 'on' : ''} style={{'--n': i} as React.CSSProperties}>
        {q.done + q.todo > 0 && (n <= 7 || i === best) && <em>{i === best && <Crown size={13}/>} {fmt(q.done || q.todo)}</em>}
        {q.todo > 0 && <i className="todo" style={{height: q.todo / top * 100 + '%'}}/>}{q.done > 0 && <i className={i === best ? 'best' : ''} style={{height: q.done / top * 100 + '%'}}/>}
      </div>)}</div>}
      {p && <><i className="ec-cross" style={{left: x(sel!) + '%'}}/><div className={'ec-tip' + (sel! > n / 2 ? ' left' : '')} style={{left: x(sel!) + '%'}} role="status"><small>{p.full}</small>
        {(p.done > 0 || !p.todo) && <b>{fmt(p.done)}</b>}{p.todo > 0 && <span>{t('Gepland')}: {fmt(p.todo)}</span>}{p.note && <span>{p.note}</span>}
        {climb && <span>{t('Totaal tot dan')}: {fmt(p.past ? cum[sel!].done : cum[sel!].all)}</span>}</div></>}
    </div>
    <div className="ec-x" aria-hidden>{points.map((q, i) => <span key={i} className={i === last ? 'now' : ''}>{every === 1 || i === 0 || (i + 1) % every === 0 && i + 1 < n + 1 ? q.label : ''}</span>)}</div>
    <table className="sr-only"><caption>{title}</caption><tbody>{points.filter(q => q.done || q.todo).map((q, i) => <tr key={i}><th scope="row">{q.full}</th><td>{fmt(q.done)}</td><td>{t('Gepland')}: {fmt(q.todo)}</td></tr>)}</tbody></table>
  </div>;
}
