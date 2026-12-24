const STOPS = '.hero, .stop, #experience, .contact';
const SETTLE = 650; // ms a step needs before the next can start
const QUIET = 140; // ms without wheel events that ends a gesture

/**
 * One wheel gesture moves one stop. CSS scroll snapping handles touch and keys, but
 * springs back after a single mouse-wheel notch, which is too short to reach the next stop.
 */
export function startPager() {
  const short = window.matchMedia('(max-height: 559px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let movedAt = 0;
  let lastAt = 0;
  let lastSize = 0;

  const onWheel = (e) => {
    if (e.ctrlKey || short.matches || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('dialog[open]')) return;
    const down = e.deltaY > 0;
    const here = window.scrollY;
    const view = window.innerHeight;

    const boxes = [...document.querySelectorAll(STOPS)].map((el) => {
      const { top, height } = el.getBoundingClientRect();
      return { top: Math.round(top + here), bottom: Math.round(top + here + height) };
    });
    // A section taller than the screen scrolls normally until its end is reached.
    const tall = boxes.find((b) => b.bottom - b.top > view + 4 && b.top <= here + 2 && b.bottom > here + 2);
    if (tall && (down ? here + view < tall.bottom - 2 : here > tall.top + 2)) return;

    e.preventDefault();
    const now = performance.now();
    const size = Math.abs(e.deltaY);
    // Trackpads keep sending fading events after the fingers lift. A new gesture is a
    // pause, or a clear jump in strength, once the last step has settled.
    const fresh = now - lastAt > QUIET || size > lastSize * 1.6 + 8 || (e.deltaMode === 0 && size >= 100);
    lastAt = now;
    lastSize = size;
    if (!fresh || now - movedAt < SETTLE) return;

    const end = document.documentElement.scrollHeight - view;
    const tops = boxes.map((b) => Math.min(b.top, end));
    const next = down ? tops.find((t) => t > here + 4) : tops.findLast((t) => t < here - 4);
    if (next === undefined) return;
    movedAt = now;
    window.scrollTo({ top: next, behavior: still.matches ? 'instant' : 'smooth' });
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  return () => window.removeEventListener('wheel', onWheel);
}
