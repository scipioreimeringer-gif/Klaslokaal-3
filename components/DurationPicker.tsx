'use client';
// v131 (owner): the lesson length is typed (no fixed list); lengths used before are one click away under "Laatst gebruikt".
// Right click (or long press) on such a length → "Verwijderen"; touch screens without it get a small ✕.
import {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {t} from '../lib/i18n';
import {clock} from '../lib/lessons';
import {addRecent, readRecent, RECENT_KEY, seedRecent} from '../lib/durations';

const stored = () => { try { return readRecent(localStorage.getItem(RECENT_KEY)); } catch { return null; } };
const store = (l: number[]) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(l)); } catch { /* private mode */ } };
/** The lengths to offer: this device's own list, else the lengths of the lessons already in the agenda. */
export const recentDurations = (seed: number[] = []) => stored() ?? seedRecent(seed);
/** After a lesson was really planned or changed. */
export const rememberDuration = (m: number, seed: number[] = []) => store(addRecent(recentDurations(seed), m));

export function DurationPicker({value, onChange, min = 10, max = 480, startMs, tz, seed = []}: {value: number; onChange: (m: number) => void; min?: number; max?: number; startMs?: number; tz?: string; seed?: number[]}) {
  const [text, setText] = useState(String(value)), [recent, setRecent] = useState<number[]>(() => recentDurations(seed)), [menu, setMenu] = useState<number | null>(null);
  useEffect(() => { setText(x => (Number(x) === value ? x : String(value))); }, [value]);
  const ok = (n: number) => Number.isInteger(n) && n >= min && n <= max;
  // while typing ("2" on the way to "25") nothing jumps; leaving the field corrects a length that is not allowed
  const type = (v: string) => { const s = v.replace(/\D/g, '').slice(0, 3); setText(s); if (ok(Number(s))) onChange(Number(s)); };
  const leave = () => { const n = Math.max(min, Math.min(max, Number(text) || value)); setText(String(n)); if (n !== value) onChange(n); };
  const remove = (m: number) => { const l = recent.filter(x => x !== m); setRecent(l); store(l); setMenu(null); };
  const end = startMs != null && !Number.isNaN(startMs) && tz ? clock(startMs + value * 60e3, tz) : '';
  const shown = recent.filter(ok);
  return <span className="dur-pick">
    <input className="field dur-min" type="text" inputMode="numeric" value={text} aria-label={t('Aantal minuten')} onChange={e => type(e.target.value)} onBlur={leave} onFocus={e => e.target.select()}/>
    {end && <small className="muted dur-end">{t('tot {0}', end)}</small>}
    {shown.length > 0 && <span className="dur-recent"><small className="muted">{t('Laatst gebruikt')}</small><span className="dur-chips" role="group" aria-label={t('Laatst gebruikt')}>
      {shown.map(m => <span key={m} className="dur-chip"><button type="button" aria-pressed={value === m} title={m + ' ' + t('minuten') + ' — ' + t('rechtsklik om te verwijderen')} onClick={() => { setMenu(null); setText(String(m)); onChange(m); }}
          onContextMenu={e => { e.preventDefault(); setMenu(menu === m ? null : m); }} onKeyDown={e => { if (e.key === 'Delete') remove(m); }}>{m}</button>
        <button type="button" className="dur-x" aria-label={t('{0} minuten verwijderen', m)} tabIndex={-1} onClick={() => remove(m)}><X size={12}/></button>
        {menu === m && <button type="button" className="dur-del" autoFocus onClick={() => remove(m)} onBlur={() => setMenu(null)}>{t('Verwijderen')}</button>}</span>)}</span></span>}
  </span>;
}
