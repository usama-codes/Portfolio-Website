import { useEffect, useRef, useState } from 'react';
import { Check } from './Icons';

const LONG = 700;

/** Nothing happens on a tap. The button fills while it is held, and only a full one counts. */
export default function Hold({ label, about, done, onDone }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  const pressed = useRef(false);
  const since = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const finish = () => {
    clearTimeout(timer.current);
    setHolding(false);
    onDone();
  };
  const start = (e) => {
    if (done || holding) return;
    since.current = e.timeStamp;
    pressed.current = true;
    setHolding(true);
    timer.current = setTimeout(finish, LONG);
  };
  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  // On a busy device the release can be handled before a timer that is already due.
  const release = (e) => {
    if (holding && e.timeStamp - since.current >= LONG) finish();
    else stop();
  };
  const isPress = (e) => e.key === ' ' || e.key === 'Enter';

  return (
    <button
      type="button" className="hold" data-holding={holding} data-done={done} style={{ '--long': `${LONG}ms` }} aria-label={`${label}: ${about}`}
      onPointerDown={(e) => { if (e.button === 0) start(e); }} onPointerUp={release} onPointerLeave={stop} onPointerCancel={stop} onBlur={stop}
      onKeyDown={(e) => { if (isPress(e)) { e.preventDefault(); if (!e.repeat) start(e); } }}
      onKeyUp={(e) => isPress(e) && release(e)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        // Screen readers and voice control click without a press, and cannot hold.
        if (!pressed.current && !done) onDone();
        pressed.current = false;
      }}
    >
      {done && <i className="pulse" />}
      <span className="hold-fill" aria-hidden="true" />
      <span className="hold-text">{done ? <><Check /> Added</> : holding ? 'Keep holding' : label}</span>
    </button>
  );
}
