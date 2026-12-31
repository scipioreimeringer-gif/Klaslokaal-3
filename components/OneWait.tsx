'use client';
// v257 (owner): opening the daily exercises showed the waiting screen three times, because every step of the loading (the card on Oefenen,
// the page, the plan, the questions) had its own. Now there is one, around the whole page: the steps only say that they are waiting, and it
// stays in place until none of them is. The bar starts fast, goes on slowly at the end and never goes back.
import {createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useState, type ReactNode} from 'react';
import {RotateCcw} from 'lucide-react';
import {t} from '../lib/i18n';
import {Buddy} from './Buddy';
import {waitPct} from '../lib/waitbar';

type Step = {failed: boolean; /** seconds before the learner can try again */ patience: number};
const Ctx = createContext<((id: string, step: Step | null) => void) | null>(null);
/** This part is waiting (for as long as it is on the screen). False = there is no shared waiting screen here: show your own. */
export function useOneWait(failed = false, patience = 10): boolean {
  const set = useContext(Ctx), id = useId();
  useLayoutEffect(() => { set?.(id, {failed, patience}); return () => set?.(id, null); }, [set, id, failed, patience]);
  return !!set;
}

export const TryAgain = () => <button type="button" className="button" onClick={() => window.location.reload()}><RotateCcw size={16} aria-hidden/> {t('Opnieuw proberen')}</button>;
/** The bar is full for a moment before the exercise appears; a next step that starts within this time goes on in the same screen. */
const END = 260;
const TILES = [['a', 'a'], ['b', 'é'], ['c', '?'], ['d', 'ij']];

export function OneWait({children}: {children: ReactNode}) {
  const [steps, setSteps] = useState<Record<string, Step>>({}), [open, setOpen] = useState(false), [before, setBefore] = useState(false);
  const set = useCallback((id: string, step: Step | null) => setSteps(old => { const next = {...old}; if (step) next[id] = step; else delete next[id]; return next; }), []);
  const list = Object.values(steps), waiting = list.length > 0;
  useLayoutEffect(() => { if (waiting) setOpen(true); }, [waiting]);
  useEffect(() => { if (waiting || !open) return; const id = setTimeout(() => { setOpen(false); setBefore(true); }, END); return () => clearTimeout(id); }, [waiting, open]);
  const show = waiting || open;
  return <Ctx.Provider value={set}><div className={'one-wait-in' + (show ? ' hide' : '')} aria-busy={waiting}>{children}</div>
    {show && <Screen done={!waiting} failed={list.some(s => s.failed)} patience={Math.max(10, ...list.map(s => s.patience))} later={before}/>}</Ctx.Provider>;
}

function Screen({done, failed, patience, later}: {done: boolean; failed: boolean; patience: number; /** not the first time: a short wait between two rounds is not shown */ later: boolean}) {
  const [sec, setSec] = useState(0);
  useEffect(() => { const from = performance.now(), id = setInterval(() => setSec((performance.now() - from) / 1000), 80); return () => clearInterval(id); }, []);
  const p = done ? 100 : Math.round(waitPct(sec, 1.6));
  if (failed) return <div className="one-wait"><div className="route-wait" role="alert"><p>{t('Je oefeningen laden lukte niet.')}</p><p className="small">{t('Kijk of je internet hebt. Wat je al gedaan hebt, blijft bewaard.')}</p><TryAgain/></div></div>;
  return <div className={'one-wait' + (later ? ' later' : '')} role="status">
    <div className="ow-stage" aria-hidden>
      {TILES.map(([k, x]) => <span key={k} className={'ow-tile ' + k}>{x}</span>)}
      <div className="ow-pal"><Buddy happy={done}/></div>
      <i className="ow-shadow"/></div>
    <p>{t('Je oefeningen van vandaag worden klaargezet…')}</p>
    <div className="ow-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={t('Voortgang')}><span style={{width: p + '%'}}/></div>
    {!done && sec > patience && <div className="ow-slow"><p className="small">{t('Dit duurt langer dan normaal.')}</p><TryAgain/></div>}
  </div>;
}
