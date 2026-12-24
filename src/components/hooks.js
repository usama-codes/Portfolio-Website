import { useEffect, useRef, useState } from 'react';
import { glide } from '../pager';

/** `seen` turns true once and stays; `inView` follows the element. */
export function useInView(threshold = 0.35) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    }, { threshold });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView, seen };
}

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
 * Turns scrolling through a tall section into steps. `stops` are step positions in
 * screen heights; the page snaps to them (see `.stop` in index.css). On screens too
 * short to pin a full scene, `step` is null and everything is laid out in the open.
 */
export function useSteps(stops) {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const short = window.matchMedia('(max-height: 559px)');
    const read = () => {
      const { top, height } = ref.current.getBoundingClientRect();
      const screen = height / (stops[stops.length - 1] + 1);
      const at = -top / screen;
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
