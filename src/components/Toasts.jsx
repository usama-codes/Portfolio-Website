import { useEffect, useState } from 'react';
import { dropToast, useToasts } from '../store';

function Toast({ item: { id, text, undo, gone }, at, wait }) {
  useEffect(() => {
    if (wait || gone) return undefined;
    const timer = setTimeout(() => dropToast(id), 4200);
    return () => clearTimeout(timer);
  }, [id, wait, gone]);
  return (
    <li className="toast" data-gone={gone} style={{ '--at': at }}>
      <span>{text}</span>
      {undo && <button type="button" disabled={gone} onClick={() => { undo(); dropToast(id); }}>Undo</button>}
    </li>
  );
}

/** Messages pile up behind the newest one. Pointing at the pile spreads it out and stops the clock. */
export default function Toasts() {
  const list = useToasts();
  const [over, setOver] = useState(false);
  const live = list.filter((t) => !t.gone);
  if (over && !list.length) setOver(false);
  return (
    <ul
      className="toasts" role="status" data-open={over} style={{ '--count': live.length }}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(true)} onPointerLeave={() => setOver(false)}
      onFocus={() => setOver(true)} onBlur={() => setOver(false)}
    >
      {list.map((t) => <Toast key={t.id} item={t} at={Math.max(0, live.indexOf(t))} wait={over} />)}
    </ul>
  );
}
