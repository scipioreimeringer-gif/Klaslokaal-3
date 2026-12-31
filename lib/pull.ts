import {useEffect, useRef, type RefObject} from 'react';
/** v245: how far the finger goes (px) before letting go refreshes the page, and how far the circle comes along. */
export const PULL = 110;
export const follow = (dy: number) => Math.min(84, Math.max(0, dy) * .55);
/** Scrolled down inside something, a window on top of the page, or something that is drawn or dragged: not for us. */
export function pullable(t: EventTarget | null): boolean {
  let e = t instanceof Element ? t : null;
  if (!e?.closest('.main') || e.closest('input,textarea,select,canvas,[contenteditable="true"],[draggable="true"],[role="slider"]')) return false;
  for (; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0 || getComputedStyle(e).position === 'fixed') return false;
  return true;
}
/** Phone and tablet: pull down at the top of the page. Text that was typed and is still there would be lost, so then nothing happens. */
export function usePull(mark: RefObject<HTMLElement | null>, off: boolean, run: () => void) {
  const go = useRef(run); go.current = run;
  useEffect(() => {
    if (off) return;
    let x = 0, y = 0, dy = 0, phase: 'off' | 'wait' | 'pull' = 'off'; const typed = new Set<HTMLInputElement | HTMLTextAreaElement>();
    const input = (e: Event) => { const f = e.target; if ((f instanceof HTMLTextAreaElement || (f instanceof HTMLInputElement && /^(text|email|number|url|tel|)$/.test(f.type))) && f.closest('.page')) typed.add(f); };
    const writing = () => [...typed].some(f => f.isConnected && f.value.trim() !== '');
    const back = () => { const m = mark.current; phase = 'off'; dy = 0; if (m) { m.classList.add('back'); m.classList.remove('on'); m.style.transform = m.style.opacity = ''; } };
    const start = (e: TouchEvent) => {
      if (phase !== 'off') back(); const t = e.touches[0];
      if (!t || e.touches.length > 1 || window.scrollY > 0 || !window.matchMedia('(max-width: 900px), (pointer: coarse)').matches || document.querySelector('dialog[open],[aria-modal="true"],.side.open') || !pullable(e.target) || writing()) return;
      x = t.clientX; y = t.clientY; phase = 'wait';
    };
    const move = (e: TouchEvent) => {
      const t = e.touches[0], m = mark.current; if (phase === 'off' || !t || !m) return; if (e.touches.length > 1) return back();
      dy = t.clientY - y;
      if (phase === 'wait') { const dx = Math.abs(t.clientX - x); if (dy < 0 || dx > Math.max(8, dy)) { phase = 'off'; return; } if (dy < 6) return; phase = 'pull'; m.classList.remove('back'); m.classList.add('on'); }
      if (e.cancelable) e.preventDefault();
      m.style.transform = `translateY(${follow(dy) - 60}px) rotate(${Math.round(dy * 2)}deg)`; m.style.opacity = String(Math.min(1, Math.max(0, dy) / PULL));
    };
    const end = () => { if (phase !== 'pull') { phase = 'off'; return; } const far = dy >= PULL; back(); if (far) go.current(); };
    document.addEventListener('input', input, true); window.addEventListener('touchstart', start, {passive: true}); window.addEventListener('touchmove', move, {passive: false}); window.addEventListener('touchend', end); window.addEventListener('touchcancel', back);
    return () => { back(); document.removeEventListener('input', input, true); window.removeEventListener('touchstart', start); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', end); window.removeEventListener('touchcancel', back); };
  }, [mark, off]);
}
