// v168: the back button returns to the same place on the dashboard. The page is filled in steps (data from the database), so the
// browser's own scroll position is too early; the box that was tapped is put back at the same height on the screen instead.
const KEY = 'teachy-dash-spot';
let backAt = 0;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { backAt = Date.now(); });

/** Call on a click inside the page: remembers the box ([data-spot]) and where it was on the screen. */
export function rememberSpot(target: EventTarget | null) {
  const el = target instanceof Element ? target.closest<HTMLElement>('[data-spot]') : null; if (!el) return;
  try { sessionStorage.setItem(KEY, JSON.stringify({id: el.dataset.spot, top: Math.round(el.getBoundingClientRect().top)})); } catch { /* private mode */ }
}
/** On arrival: only after the back button. Keeps the box in place while the page fills; stops as soon as the person scrolls. */
export function restoreSpot(): () => void {
  let spot: {id: string; top: number} | null = null;
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  const back = Date.now() - backAt < 4000 || performance.now() < 8000 && nav?.type === 'back_forward';
  try { spot = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch { /* private mode */ }
  if (!spot || !back) return () => {};
  const {id, top} = spot, until = Date.now() + 6000; let timer = 0;
  const stop = () => { clearInterval(timer); for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) removeEventListener(e, stop); };
  const step = () => {
    if (Date.now() > until) { stop(); return; }
    const el = document.querySelector(`[data-spot="${CSS.escape(id)}"]`); if (!el) return;
    const off = el.getBoundingClientRect().top - top; if (Math.abs(off) > 1) window.scrollBy({top: off, behavior: 'instant'});
  };
  timer = window.setInterval(step, 60); step();
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, stop, {passive: true});
  return stop;
}
