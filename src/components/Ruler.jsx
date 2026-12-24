import { useEffect, useRef, useState } from 'react';
import { glide } from '../pager';

/**
 * Progress along the right edge: one tick per stop, short ones for the smaller projects.
 * The ticks swell around the current place, so scrolling sends a wave along them. With a
 * mouse the wave follows the pointer, names appear, and a click goes there. The menu and
 * the headings offer the same to keyboards and screen readers, so this stays out of their way.
 */
export default function Ruler({ marks }) {
  const ref = useRef(null);
  const redraw = useRef(() => {});
  const pointer = useRef(null);
  const [named, setNamed] = useState(null);

  const tops = () => {
    const end = document.documentElement.scrollHeight - window.innerHeight;
    return [...document.querySelectorAll('.stop, #experience, .contact')]
      .map((el) => Math.min(end, el.getBoundingClientRect().top + window.scrollY));
  };

  useEffect(() => {
    const ticks = [...ref.current.querySelectorAll('i')];
    let frame = 0;
    const draw = () => {
      frame = 0;
      let at = pointer.current;
      if (at === null) {
        const here = window.scrollY;
        const all = tops();
        const next = all.findIndex((t) => t > here + 1);
        at = next === -1 ? all.length - 1 : Math.max(0, next - 1 + (here - all[next - 1]) / (all[next] - all[next - 1]) || 0);
      }
      ticks.forEach((tick, i) => {
        const near = Math.exp(-(((i - at) / 1.15) ** 2));
        const rest = marks[i].small ? 0.22 : 0.42;
        tick.style.transform = `scaleX(${rest + (1 - rest) * near})`;
        tick.style.opacity = 0.42 + 0.58 * near;
      });
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    redraw.current = ask;
    draw();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
    };
  }, [marks]);

  const point = (at) => {
    pointer.current = at;
    setNamed(at === null ? null : Math.min(marks.length - 1, Math.max(0, Math.round(at))));
    redraw.current();
  };
  const follow = (e) => {
    const { top, height } = e.currentTarget.getBoundingClientRect();
    point(((e.clientY - top) / height) * marks.length - 0.5);
  };

  return (
    <div className="ruler-area" aria-hidden="true" onPointerMove={follow} onPointerLeave={() => point(null)} onClick={() => glide(tops()[named ?? 0])}>
      <div ref={ref} className="ruler">{marks.map((m) => <span key={m.name}><i /></span>)}</div>
      <span className="ruler-name" data-on={named !== null} style={{ '--at': named ?? 0, '--count': marks.length }}>{marks[named ?? 0].name}</span>
    </div>
  );
}
