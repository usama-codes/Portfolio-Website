const STOPS = '.stop, #experience, .contact';
const QUIET = 140; // ms without wheel events that ends a gesture
const KEYS = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };

// The build also renders the page to HTML, where there is no window.
const media = (query) => (typeof window === 'undefined' ? { matches: false } : window.matchMedia(query));

const still = media('(prefers-reduced-motion: reduce)');
/** Too short to pin a scene. Matches the media query in index.css. */
export const short = media('(max-height: 559px) and (orientation: landscape), (max-height: 479px)');
let frame = 0;

function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  document.documentElement.style.scrollSnapType = '';
}

/** Scrolls to `top` at our own pace: a whole screen of camera movement takes longer than one row of the list. */
export function glide(top) {
  const from = window.scrollY;
  const distance = Math.abs(top - from);
  const jump = (y) => window.scrollTo({ top: y, behavior: 'instant' });
  stop();
  if (still.matches || distance < 2) {
    jump(top);
    return;
  }
  const journey = document.querySelector('.journey')?.offsetHeight ?? 0;
  const long = Math.max(top, from) < journey && distance > window.innerHeight * 0.75;
  const length = long ? 850 + 300 * (distance / window.innerHeight) : 650;
  const start = performance.now();
  // Snapping would pull every in-between position back to the nearest stop.
  document.documentElement.style.scrollSnapType = 'none';
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / length));
    jump(from + (top - from) * (t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) * 0.85));
    if (t < 1) frame = requestAnimationFrame(tick);
    else {
      jump(top);
      stop();
    }
  };
  frame = requestAnimationFrame(tick);
}

/** Where one step in that direction leads: the next stop, or further along a section taller than the screen. */
function next(down) {
  const here = window.scrollY;
  const view = window.innerHeight;
  const boxes = [...document.querySelectorAll(STOPS)].map((el) => {
    const { top, height } = el.getBoundingClientRect();
    return { top: Math.round(top + here), bottom: Math.round(top + here + height) };
  });
  const tall = boxes.find((b) => b.bottom - b.top > view + 4 && b.top <= here + 2 && b.bottom > here + 2);
  // Left to the browser, a small overflow scrolls a little and snaps straight back.
  const left = tall && (down ? tall.bottom - view - here : here - tall.top);
  if (left > 24) return here + (down ? 1 : -1) * Math.min(left, view * 0.8);
  const end = document.documentElement.scrollHeight - view;
  const tops = boxes.map((b) => Math.min(b.top, end));
  return (down ? tops.find((t) => t > here + 4) : tops.findLast((t) => t < here - 4)) ?? here;
}

let trip = 0;

/**
 * Takes a menu link to its section. The next stop along is a plain camera move. Anything
 * further would cross many projects, so the new section slides over the old one like a sheet
 * coming down, or up, and the old one sinks back. The section then plays its entrance.
 */
function travel(target, hash) {
  stop();
  const land = () => {
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
  };
  const by = target.getBoundingClientRect().top;
  const top = Math.min(window.scrollY + by, document.documentElement.scrollHeight - window.innerHeight);
  const journey = document.querySelector('.journey').offsetHeight;
  const close = Math.abs(by) < window.innerHeight * 1.1 && Math.max(top, window.scrollY) < journey - window.innerHeight / 2;
  if (Math.abs(top - window.scrollY) < 2 || (close && !short.matches)) {
    land();
    glide(top);
    return;
  }
  const go = () => {
    target.scrollIntoView({ behavior: 'instant' });
    land();
    window.dispatchEvent(new Event('arrive'));
  };
  if (!document.startViewTransition || still.matches) {
    go();
    return;
  }
  const root = document.documentElement;
  trip += 1;
  const mine = trip;
  root.dataset.travel = by > 0 ? 'down' : 'up';
  document.startViewTransition(go).finished.finally(() => {
    if (mine === trip) delete root.dataset.travel;
  });
}

/** One wheel gesture or key press moves one stop. Touch keeps the browser's own scrolling and snapping. */
export function startPager() {
  let lastAt = 0;
  let lastSize = 0;
  const off = () => short.matches || document.querySelector('dialog[open]');

  const onWheel = (e) => {
    if (e.ctrlKey || off() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const to = frame ? 0 : next(e.deltaY > 0);
    e.preventDefault();
    const now = performance.now();
    const size = Math.abs(e.deltaY);
    // Trackpads keep sending fading events after the fingers lift. A new gesture is a
    // pause, or a clear jump in strength, once the last step has settled.
    const fresh = now - lastAt > QUIET || size > lastSize * 1.6 + 8 || (e.deltaMode === 0 && size >= 100);
    lastAt = now;
    lastSize = size;
    if (fresh && !frame) glide(to);
  };

  const onKey = (e) => {
    const way = e.key === ' ' && e.shiftKey ? -1 : KEYS[e.key];
    if (!way || e.ctrlKey || e.metaKey || e.altKey || off()) return;
    if (e.target.closest('[data-keys]')) return;
    if (e.key === ' ' && e.target.closest('a, button')) return;
    const to = frame ? 0 : next(way > 0);
    e.preventDefault();
    if (!frame) glide(to);
  };

  const onClick = (e) => {
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    travel(target, link.hash);
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);
  window.addEventListener('touchstart', stop, { passive: true });
  document.addEventListener('click', onClick);
  return () => {
    stop();
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('touchstart', stop);
    document.removeEventListener('click', onClick);
  };
}
