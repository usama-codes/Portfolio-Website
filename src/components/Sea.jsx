import { useEffect, useRef } from 'react';
import mountSea from '../scenes/sea';
import Scout from './Scout';
import { still } from './hooks';

// Where things sit in the pictures: the horizon and the shore, then the scout's box in percent.
const WATER = { l: { top: 0.651, bottom: 0.815 }, p: { top: 0.65, bottom: 0.73 } };
const SCOUT = { l: [69.86, 63.777, 14.798, 25.794], p: [54.361, 64.65, 23.676, 14.509] };

export default function Sea({ src, shape }) {
  const canvas = useRef(null);
  const picture = useRef(null);
  const { top, bottom } = WATER[shape];

  useEffect(() => {
    if (still()) return undefined;
    const image = picture.current;
    let unmount = () => {};
    const start = () => { unmount = mountSea(canvas.current, image, { top, bottom }); };
    if (image.complete && image.naturalWidth) start();
    else image.addEventListener('load', start, { once: true });
    return () => {
      image.removeEventListener('load', start);
      unmount();
    };
  }, [top, bottom]);

  return (
    <div className="plate" aria-hidden="true">
      <img ref={picture} src={src('sea')} alt="" loading="lazy" />
      <canvas ref={canvas} style={{ top: `${top * 100}%`, height: `${(bottom - top) * 100}%` }} />
      <Scout src={src('scout')} box={SCOUT[shape]} />
    </div>
  );
}
