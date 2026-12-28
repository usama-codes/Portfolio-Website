import { useEffect, useRef, useState } from 'react';
import { glide, short } from '../pager';

/** `seen` turns true once and stays, until a menu link arrives and plays the entrances again. `inView` follows the element. */
export function useInView(threshold = 0.35) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  const [arrivals, setArrivals] = useState(0);
  useEffect(() => {
    const again = () => {
      setSeen(false);
      setArrivals((n) => n + 1);
    };
    window.addEventListener('arrive', again);
    return () => window.removeEventListener('arrive', again);
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    }, { threshold });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold, arrivals]);
  return { ref, inView, seen };
}

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `still`, for use while rendering: false in the prerendered page, then the visitor's real setting. */
export function useStill() {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => setQuiet(still()), []);
  return quiet;
}

/** Steps through `length` items while `running`; call `next` to skip ahead. */
export function useCycle(length, ms, running) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!running || still()) return undefined;
    const id = setTimeout(() => setIndex((i) => (i + 1) % length), ms);
    return () => clearTimeout(id);
  }, [index, length, ms, running]);
  return [index, () => setIndex((i) => (i + 1) % length), setIndex];
}

/**
 * How far `section` has scrolled, in the screens its stops are spaced by. The window height
 * is no use for this: on phones it grows when the address bar hides, and the stops do not move.
 */
export function screensInto(section) {
  const screen = section.querySelector('.stop').offsetHeight || window.innerHeight;
  return -section.getBoundingClientRect().top / screen;
}

/**
 * Turns scrolling through a tall section into steps. `stops` are step positions in
 * screen heights; the page snaps to them (see `.stop` in index.css). On screens too
 * short to pin a full scene, `step` is null and everything is laid out in the open.
 */
export function useSteps(stops) {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const read = () => {
      const at = screensInto(ref.current);
      setNear(at > -0.6 && at < stops[stops.length - 1] + 0.8);
      if (short.matches) {
        setStep(null);
        return;
      }
      let best = 0;
      stops.forEach((s, i) => { if (Math.abs(s - at) < Math.abs(stops[best] - at)) best = i; });
      setStep(best);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
    };
  }, [stops]);

  const goTo = (i) => {
    if (step === null || i === step) return;
    glide(window.scrollY + ref.current.querySelectorAll('.stop')[i].getBoundingClientRect().top);
  };
  return { ref, step, near, goTo };
}
