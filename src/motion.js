import { useEffect } from 'react';
import { still } from './components/hooks';

/** How far something moves when it is pulled `d` pixels past its edge: less and less, never beyond `max`. */
export const rubber = (d, max = 56) => Math.sign(d) * max * (1 - 1 / ((Math.abs(d) * 0.55) / max + 1));

const REACH = 56; // px around a button where it starts to lean

/** Every `[data-magnet]` inside `ref` leans towards a nearby mouse, and springs back when it leaves. */
export function useMagnets(ref) {
  useEffect(() => {
    const area = ref.current;
    if (still() || !window.matchMedia('(hover: hover)').matches) return undefined;
    const leans = new WeakMap();
    const move = (e) => {
      area.querySelectorAll('[data-magnet]').forEach((el) => {
        const [x, y] = leans.get(el) ?? [0, 0];
        const box = el.getBoundingClientRect();
        // Measured where the button rests, or it would chase its own movement.
        const left = box.left - x;
        const top = box.top - y;
        const outX = Math.max(left - e.clientX, 0, e.clientX - left - box.width);
        const outY = Math.max(top - e.clientY, 0, e.clientY - top - box.height);
        const pull = Math.max(0, 1 - Math.hypot(outX, outY) / REACH);
        const lean = [
          (e.clientX - left - box.width / 2) * 0.22 * pull,
          (e.clientY - top - box.height / 2) * 0.35 * pull,
        ];
        leans.set(el, lean);
        el.style.translate = pull ? `${lean[0]}px ${lean[1]}px` : '';
      });
    };
    const leave = () => area.querySelectorAll('[data-magnet]').forEach((el) => {
      leans.delete(el);
      el.style.translate = '';
    });
    area.addEventListener('pointermove', move, { passive: true });
    area.addEventListener('pointerleave', leave);
    return () => {
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
    };
  }, [ref]);
}
