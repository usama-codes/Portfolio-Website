import { useRef, useState } from 'react';
import { still } from './hooks';
import { rubber } from '../motion';

const OPEN = { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
const SHUT = { duration: 240, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)', fill: 'forwards' };
const SPRING = { duration: 420, easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)' };
const phone = () => window.matchMedia('(max-width: 640px)').matches;

/**
 * A story that opens over the page, so nothing around it moves. The line you press grows into
 * it. On phones it comes up from the bottom edge as a sheet, and a pull down puts it away.
 */
export default function Note({ label, title, children }) {
  const ref = useRef(null);
  const opener = useRef(null);
  const drag = useRef(null);
  const [closing, setClosing] = useState(false);

  /** The dialog, cut down to the size and place of the line that opens it. */
  const small = () => {
    const a = opener.current.getBoundingClientRect();
    const b = ref.current.getBoundingClientRect();
    const x = Math.max(0, (b.width - a.width) / 2);
    const y = Math.max(0, (b.height - a.height) / 2);
    return {
      transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px)`,
      clipPath: `inset(${y}px ${x}px round 6px)`,
      opacity: 0.3,
    };
  };
  const full = { transform: 'none', clipPath: 'inset(0 round 6px)', opacity: 1 };

  const open = () => {
    ref.current.showModal();
    if (still()) return;
    if (phone()) ref.current.animate({ transform: ['translateY(100%)', 'none'] }, { ...SPRING, duration: 520, easing: 'cubic-bezier(0.25, 1.2, 0.4, 1)' });
    else ref.current.animate([small(), full], OPEN);
  };

  const close = async (from = 0) => {
    if (closing) return;
    const dialog = ref.current;
    if (!still()) {
      setClosing(true);
      const leave = dialog.animate(phone() ? { transform: [`translateY(${from}px)`, 'translateY(100%)'] } : [full, small()], SHUT);
      await leave.finished.catch(() => {});
      dialog.close();
      leave.cancel();
      setClosing(false);
    } else dialog.close();
    dialog.style.transform = '';
  };

  const grab = (e) => {
    if (!phone() || closing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { from: e.clientY, y: e.clientY, at: e.timeStamp, speed: 0 };
  };
  const pull = (e) => {
    const d = drag.current;
    if (!d) return;
    d.speed = (e.clientY - d.y) / Math.max(1, e.timeStamp - d.at);
    d.y = e.clientY;
    d.at = e.timeStamp;
    const by = d.y - d.from;
    d.by = by > 0 ? by : rubber(by);
    ref.current.style.transform = `translateY(${d.by}px)`;
  };
  const drop = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.by) return;
    if (d.by > 110 || (d.by > 20 && d.speed > 0.5)) {
      close(d.by);
      return;
    }
    ref.current.style.transform = '';
    if (!still()) ref.current.animate({ transform: [`translateY(${d.by}px)`, 'none'] }, SPRING);
  };

  return (
    <>
      <button ref={opener} type="button" className="note-open" onClick={open}>{label}</button>
      {/* A click on the backdrop lands on the dialog element itself. */}
      <dialog
        ref={ref} className="note" aria-label={title} data-closing={closing}
        onClick={(e) => e.target === ref.current && close()}
        onCancel={(e) => { e.preventDefault(); close(); }}
      >
        <div>
          <div className="grip" onPointerDown={grab} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop}>
            <h4>{title}</h4>
          </div>
          {children}
          <button type="button" className="note-close" onClick={() => close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
