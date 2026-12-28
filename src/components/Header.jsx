import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Swap } from './Icons';
import { still } from './hooks';

const initial = () =>
  document.documentElement.dataset.theme ||
  (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

const LINKS = [['work', 'Work'], ['experience', 'Experience'], ['contact', 'Contact']];

/** A switch whose knob stretches as it travels. On large screens the new theme spreads over the page from it. */
function Theme() {
  const [theme, setTheme] = useState('light');
  const [used, setUsed] = useState(false);
  const button = useRef(null);
  const fading = useRef(0);
  const next = theme === 'dark' ? 'light' : 'dark';

  // The prerendered page cannot know the theme, so it is read once the page is live.
  useLayoutEffect(() => setTheme(initial()), []);

  const toggle = async () => {
    const root = document.documentElement;
    const change = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem('theme', next);
      } catch {
        // Private windows can refuse storage; the choice then lasts for this visit.
      }
      window.dispatchEvent(new Event('themechange'));
      flushSync(() => {
        setTheme(next);
        setUsed(true);
      });
    };
    // The wipe lays a picture of the page over the page. On phones the address bar can move one
    // against the other, so there the colours fade where they are; see `data-fade` in index.css.
    const wide = window.matchMedia('(hover: hover) and (min-width: 861px)').matches;
    if (!wide || !document.startViewTransition || still()) {
      root.dataset.fade = '';
      change();
      clearTimeout(fading.current);
      fading.current = setTimeout(() => delete root.dataset.fade, 450);
      return;
    }
    const { left, top, width, height } = button.current.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.dataset.wipe = '';
    const wipe = document.startViewTransition(change);
    try {
      await wipe.ready;
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 620, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
      );
      await wipe.finished;
    } catch {
      // A second press cuts the first wipe short.
    }
    delete root.dataset.wipe;
  };

  return (
    <button ref={button} type="button" className="theme" role="switch" aria-checked={theme === 'dark'} aria-label="Dark theme" data-used={used} onClick={toggle}>
      <span className="knob"><Swap from="sun" to="moon" on={theme === 'dark'} /></span>
    </button>
  );
}

export default function Header() {
  const ref = useRef(null);
  const nav = useRef(null);
  const [small, setSmall] = useState(false);
  const [here, setHere] = useState(null);
  const [over, setOver] = useState(null);

  // Past the opening the bar shrinks to a small pill, and the pill in it marks where you are.
  useEffect(() => {
    const read = () => {
      const half = window.innerHeight / 2;
      const past = (sel) => document.querySelector(sel).getBoundingClientRect().top < half;
      const away = window.scrollY > window.innerHeight * 0.4;
      // Early enough that the name never slides under bare header text.
      setSmall(window.scrollY > 12);
      setHere(past('.contact') ? 'contact' : past('#experience') ? 'experience' : away ? 'work' : null);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
    };
  }, []);

  // How far the links travel to sit next to the switch.
  useLayoutEffect(() => {
    const bar = ref.current;
    const measure = () => {
      const free = bar.clientWidth - nav.current.offsetWidth - bar.querySelector('.theme').offsetWidth;
      bar.style.setProperty('--shift', `${Math.max(0, free - 8)}px`);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(bar);
    watch.observe(nav.current);
    return () => watch.disconnect();
  }, []);

  const marked = over ?? here;
  useLayoutEffect(() => {
    const place = () => {
      const link = marked && nav.current.querySelector(`[href="#${marked}"]`);
      if (!link) return;
      nav.current.style.setProperty('--left', `${link.offsetLeft}px`);
      nav.current.style.setProperty('--wide', `${link.offsetWidth}px`);
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(nav.current);
    return () => watch.disconnect();
  }, [marked]);

  return (
    <header ref={ref} className="header wide" data-small={small}>
      <nav ref={nav} aria-label="Main" data-marked={Boolean(marked)} onPointerLeave={() => setOver(null)}>
        <i className="glider" aria-hidden="true" />
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={here === id ? 'location' : undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(id)}>{label}</a>
        ))}
      </nav>
      <Theme />
    </header>
  );
}
