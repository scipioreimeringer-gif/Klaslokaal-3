'use client';
// v223: the practice screen of the daily exercises. It fills the whole screen (no menu, no top bar), stays in place when the
// keyboard of a phone opens, has one arrow back that asks first, and lets the learner look at the previous answer once more.
import {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowLeft, Check, History, RotateCcw, X} from 'lucide-react';
import {t} from '../lib/i18n';
import type {Note} from '../lib/grammar';
import type {RoundKind} from '../lib/route';
import {Gapped} from './ExerciseBits';
import {NoteList} from './ExplainLang';
import {Listen} from './Listen';
import {WaitBar} from './PrepLoader';

/** One answered question, as the learner sees it back. `given` empty = no answer typed (a card, or "Weet ik niet"). */
export type Seen = {prompt: string; given?: string; right: string; ok: boolean; /** a flashcard: the learner judged it */ card?: boolean; notes?: Note[]; explain?: string | null; ex: string; /** text to read aloud, in this language */ say?: string; lang: string};
type Store = {prev: Seen | null; /** now = the next question comes at once, without feedback in between */ shown: (a: Seen, now?: boolean) => void; moved: () => void};
const Ctx = createContext<Store>({prev: null, shown: () => undefined, moved: () => undefined});
export const useSeen = () => useContext(Ctx);
/** The question on the screen is another one now: what was answered last has become the previous answer. */
export function useMoved(question: string | number) { const {moved} = useSeen(); useEffect(() => { moved(); }, [question, moved]); }
export function SeenProvider({children}: {children: ReactNode}) {
  const [prev, setPrev] = useState<Seen | null>(null), wait = useRef<Seen | null>(null);
  const moved = useCallback(() => { if (wait.current) { setPrev(wait.current); wait.current = null; } }, []);
  const shown = useCallback((a: Seen, now = false) => { wait.current = a; if (now) moved(); }, [moved]);
  return <Ctx.Provider value={useMemo(() => ({prev, shown, moved}), [prev, shown, moved])}>{children}</Ctx.Provider>;
}

export type Tone = 'violet' | 'teal' | 'blue' | 'gold' | 'coral' | 'green';
const TONES: Partial<Record<RoundKind, Tone>> = {flashcards: 'violet', match: 'gold', errors: 'coral', typing: 'green', quiz: 'violet', conjugate: 'blue', sentence: 'green'};
/** Every round has its own colour; the grammar rounds take turns. */
export const toneOf = (kind: RoundKind | undefined, topic: string | undefined, n: number): Tone => (topic ? (['blue', 'green', 'coral'] as const)[n % 3] : (kind && TONES[kind]) || 'teal');

/** The page itself does not move: only the part under the bar scrolls. With the keyboard open the screen is as high as what is left. */
export function useStill(tone: Tone) {
  useEffect(() => { const h = document.documentElement; h.dataset.oef = tone; return () => { delete h.dataset.oef; }; }, [tone]);
  useKeys();
}
/** The keyboard on a phone: --oef-h and --oef-t say which part of the screen is left (also for the chat, v229). */
export function useKeys() {
  useEffect(() => {
    const h = document.documentElement, v = window.visualViewport; if (!v) return;
    const fit = () => {
      if (v.scale > 1.01) return; // zoomed in by the learner: leave it alone
      const open = v.height < window.innerHeight - 120; h.classList.toggle('oef-keys', open);
      if (!open) return;
      if (window.scrollY) window.scrollTo(0, 0);
      h.style.setProperty('--oef-h', Math.round(v.height) + 'px'); h.style.setProperty('--oef-t', Math.round(v.offsetTop) + 'px');
    };
    fit(); v.addEventListener('resize', fit); v.addEventListener('scroll', fit);
    return () => { v.removeEventListener('resize', fit); v.removeEventListener('scroll', fit); h.classList.remove('oef-keys'); h.style.removeProperty('--oef-h'); h.style.removeProperty('--oef-t'); };
  }, []);
}

function Ask({title, onClose, children}: {title: string; onClose: () => void; children: ReactNode}) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current; if (d && !d.open) d.showModal(); }, []);
  // a click next to the card closes it too
  return <dialog ref={box} className="oef-ask" aria-label={title} onClose={onClose} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}><div className="oef-ask-in"><h2>{title}</h2>{children}</div></dialog>;
}

/** ask: '' = go back at once (nothing is going on); otherwise the line under the question. */
export function PracticeScreen({title, sub, ask = '', tone = 'teal', extra, bar, children}: {title: string; sub?: string; ask?: string; tone?: Tone; extra?: ReactNode; bar?: ReactNode; children: ReactNode}) {
  const router = useRouter(), {prev} = useSeen(), [open, setOpen] = useState<'' | 'back' | 'prev'>(''); useStill(tone);
  const back = () => router.push('/oefenen');
  // back in the exercise the cursor stands where it was
  const close = () => { setOpen(''); document.querySelector<HTMLElement>('.route-body input.field:not([readonly]),.route-body textarea.field:not([readonly])')?.focus({preventScroll: true}); };
  return <div className="route">
    <div className="route-head">
      <button type="button" className="iconbtn route-back" title={t('Terug')} aria-label={t('Terug')} onClick={() => (ask ? setOpen('back') : back())}><ArrowLeft size={22}/></button>
      <div className="route-title"><b>{title}</b>{sub && <span>{sub}</span>}</div>
      {extra}
      {bar}
      {ask && <button type="button" className="route-prev" disabled={!prev} onClick={() => setOpen('prev')}><History size={16} aria-hidden/> {t('Vorig antwoord')}</button>}
    </div>
    <div className="route-body"><div className="route-in">{children}</div></div>
    {open === 'back' && <Ask title={t('Wil je echt teruggaan?')} onClose={close}><p>{ask}</p>
      <div className="oef-ask-btns"><button type="button" className="button secondary" onClick={back}>{t('Ja, ga terug')}</button><button type="button" className="button" autoFocus onClick={e => e.currentTarget.closest('dialog')?.close()}>{t('Nee, verder oefenen')}</button></div></Ask>}
    {open === 'prev' && prev && <Ask title={t('Vorig antwoord')} onClose={close}><Look a={prev}/>
      <div className="oef-ask-btns one"><button type="button" className="button" autoFocus onClick={e => e.currentTarget.closest('dialog')?.close()}>{t('Verder oefenen')}</button></div></Ask>}
  </div>;
}

/** v232: the exercises are on their way. Is it taking long or did it go wrong, then the learner can try again (what was answered is stored). */
export function Waiting({failed = false}: {failed?: boolean}) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const id = setTimeout(() => setSlow(true), 10_000); return () => clearTimeout(id); }, []);
  const again = <button type="button" className="button" onClick={() => window.location.reload()}><RotateCcw size={16} aria-hidden/> {t('Opnieuw proberen')}</button>;
  if (failed) return <div className="route-wait" role="alert"><p>{t('Je oefeningen laden lukte niet.')}</p><p className="small">{t('Kijk of je internet hebt. Wat je al gedaan hebt, blijft bewaard.')}</p>{again}</div>;
  return <div className="route-wait" role="status"><p>{t('Je oefeningen van vandaag worden klaargezet…')}</p><WaitBar fast={3}/>{slow && <><p className="small">{t('Dit duurt langer dan normaal.')}</p>{again}</>}</div>;
}

/** Only to look at: nothing here changes the answer or the score. */
function Look({a}: {a: Seen}) {
  return <div className="oef-look">
    <p className={'oef-mark ' + (a.ok ? 'ok' : 'bad')}>{a.ok ? <Check size={16} aria-hidden/> : a.card ? <History size={16} aria-hidden/> : <X size={16} aria-hidden/>} {a.card ? t(a.ok ? 'Ken ik' : 'Nog oefenen') : t(a.ok ? 'Goed!' : 'Nog niet helemaal.')}</p>
    <p className="oef-q"><Gapped text={a.prompt}/></p>
    {!a.card && <p><small>{t('Jouw antwoord')}</small><span>{a.given?.trim() || t('Weet ik niet')}</span></p>}
    {(a.card || !a.ok || a.given?.trim() !== a.right) && <p><small>{a.card ? t('Antwoord') : t('Goed is:')}</small><b>{a.right}</b></p>}
    {a.say && <Listen text={a.say} lang={a.lang}/>}
    {!!a.notes?.length && <NoteList className="dp-notes" notes={a.notes} ex={a.ex}/>}
    {a.explain && <p className="small">{a.explain}</p>}
  </div>;
}
