import { useEffect, useRef, useState } from 'react';
import Hold from './Hold';
import Odometer from './Odometer';
import { rubber } from '../motion';
import { toast } from '../store';

const SPENT = [['Groceries', 6200], ['Dinner out', 2450], ['Lunch', 950], ['Birthday cake', 1100]]
  .map(([name, rupees], id) => ({ id, name, rupees }));
const rs = (n) => `Rs ${n.toLocaleString('en')}`;
const ROOM = 92; // px, the width of the Remove button

/** Slides aside to show Remove. Pulled past halfway it goes at once; the other way it only stretches. */
function Entry({ item, going, onRemove }) {
  const row = useRef(null);
  const drag = useRef(null);
  const [open, setOpen] = useState(false);
  const rest = open ? -ROOM : 0;

  const grab = (e) => {
    if (e.button !== 0) return;
    drag.current = { from: e.clientX, by: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pull = (e) => {
    if (!drag.current) return;
    const x = rest + e.clientX - drag.current.from;
    drag.current.by = x;
    row.current.dataset.held = '';
    row.current.style.translate = `${x > 0 ? rubber(x) : x}px`;
  };
  const drop = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    delete row.current.dataset.held;
    row.current.style.translate = '';
    if (e.type === 'pointercancel' || e.clientX === d.from) return;
    if (d.by < -row.current.offsetWidth / 2) onRemove();
    else setOpen(d.by < -ROOM / 2);
  };

  return (
    <li data-going={going} inert={going ? '' : undefined}>
      <div>
        <div className="swipe">
          <button type="button" aria-label={`Remove ${item.name}`} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={onRemove}>Remove</button>
          <div ref={row} className="entry" data-open={open} onPointerDown={grab} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop}>
            <span>{item.name}</span><span>{rs(item.rupees)}</span>
          </div>
        </div>
      </div>
    </li>
  );
}

/** The answer to the question above it. It adds nothing until you hold the button to say yes. */
export default function Ledger() {
  const [state, setState] = useState({ 0: 'in', 1: 'in' });
  const [justAdded, setJustAdded] = useState(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const shown = SPENT.filter(({ id }) => state[id]);
  const total = shown.reduce((sum, { id, rupees }) => sum + (state[id] === 'in' ? rupees : 0), 0);
  const offer = justAdded ?? SPENT.find(({ id }) => !state[id]);
  const put = (id) => setState((s) => ({ ...s, [id]: 'in' }));

  const add = () => {
    put(offer.id);
    setJustAdded(offer);
    later(() => setJustAdded(null), 1100);
  };
  const remove = ({ id, name }) => {
    setState((s) => ({ ...s, [id]: 'going' }));
    later(() => setState((s) => (s[id] === 'going' ? { ...s, [id]: undefined } : s)), 340);
    toast(`${name} removed`, () => put(id));
  };

  return (
    <div className="ledger">
      <p className="total"><span>Food this month</span><strong>Rs <Odometer value={total} /></strong></p>
      <div className="slip">
        <ul aria-label="Food this month">
          {shown.map((item) => <Entry key={item.id} item={item} going={state[item.id] === 'going'} onRemove={() => remove(item)} />)}
        </ul>
        {offer && (
          <p className="offer" key={offer.id}>
            <span>Add {offer.name.toLowerCase()}, {rs(offer.rupees)}?</span>
            <Hold label="Hold to say yes" about={`${offer.name}, ${rs(offer.rupees)}`} done={justAdded !== null} onDone={add} />
          </p>
        )}
      </div>
    </div>
  );
}
