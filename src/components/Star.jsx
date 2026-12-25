import { useId, useState } from 'react';

const SHAPE = 'M12 2.800l2.850 5.780 6.380.930-4.620 4.500 1.090 6.350L12 17.360l-5.700 3 1.090-6.350L2.770 9.510l6.380-.930Z';

/** Goes to the repository, where GitHub's own star button is. The star fills up on the way. */
export default function Star({ name, href }) {
  const [presses, setPresses] = useState(0);
  const clip = useId();
  return (
    <a className="star" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Star ${name} on GitHub (opens in a new window)`} onClick={() => setPresses(presses + 1)}>
      <span className="star-icon" key={presses} data-pressed={presses > 0} aria-hidden="true">
        {presses > 0 && <i className="pulse" />}
        <svg viewBox="0 0 24 24">
          <clipPath id={clip}><path d={SHAPE} /></clipPath>
          <g clipPath={`url(#${clip})`}>
            <g className="liquid"><path d="M-24 2q3-2.600 6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0V30H-24Z" /></g>
          </g>
          <path className="glass" d={SHAPE} />
        </svg>
      </span>
      Star
    </a>
  );
}
