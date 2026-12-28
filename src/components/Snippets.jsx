import { useStill, useCycle } from './hooks';

const PACKETS = [
  { bytes: 'A5 01 03 00 1C 01', value: '{ slot: 3, taken: true }' },
  { bytes: 'A5 02 72 10 00 52', value: '{ steps: 4210, battery: 82 }' },
  { bytes: 'A5 03 6E 01 00 01', value: '{ celsius: 36.6 }' },
];

/** What a device sends, and what the app makes of it. */
export function Packets({ running }) {
  const [tick] = useCycle(PACKETS.length * 10, 320, running);
  const quiet = useStill();
  const { bytes, value } = PACKETS[Math.floor(tick / 10)];
  const read = quiet ? 9 : tick % 10;
  return (
    <div className="code" aria-hidden="true">
      <span className="bytes">{bytes.split(' ').map((b, i) => <span key={i} data-read={i <= read}>{b}</span>)}</span>
      <span className="decoded">{read >= 6 ? value : ''}</span>
    </div>
  );
}

const COLS = 16;
const ROWS = 5;
// A dark spot on lighter skin, as the numbers a network sees.
const PIXELS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const d = Math.hypot((i % COLS) - 9, (Math.floor(i / COLS) - 2) * 1.6);
  return Math.round(212 - 150 * Math.exp(-((d / 2.6) ** 2)) + ((i * 37) % 17));
});

/** A 3 by 3 filter reading an image as numbers. */
export function Kernel({ running }) {
  const [at] = useCycle((COLS - 2) * (ROWS - 2), 330, running);
  const x = at % (COLS - 2);
  const y = Math.floor(at / (COLS - 2));
  return (
    <div className="code pixels" style={{ '--x': x, '--y': y }} aria-hidden="true">
      {PIXELS.map((v, i) => {
        const c = (i % COLS) - x;
        const r = Math.floor(i / COLS) - y;
        return <span key={i} data-on={c >= 0 && c < 3 && r >= 0 && r < 3}>{v}</span>;
      })}
    </div>
  );
}

// 32 nodes, one per electrode, joined to their near neighbours.
const NODES = Array.from({ length: 32 }, (_, i) => {
  const a = i * 2.39996;
  const r = Math.sqrt((i + 0.5) / 32);
  return [200 + Math.cos(a) * r * 190, 60 + Math.sin(a) * r * 54];
});
const EDGES = NODES.flatMap(([x, y], i) =>
  NODES.map(([u, v], j) => [i, j, Math.hypot(x - u, (y - v) * 2.4)]).filter(([, j, d]) => j > i && d < 98));

/** The graph network from the EEG paper: signals passing between nodes. */
export function Graph({ running }) {
  const [t] = useCycle(32, 900, running);
  const lit = new Set([t, (t + 11) % 32, (t + 21) % 32]);
  return (
    <svg className="graph" viewBox="0 0 400 120" aria-hidden="true">
      {EDGES.map(([i, j]) => (
        <line key={`${i}-${j}`} data-on={lit.has(i) || lit.has(j)} x1={NODES[i][0]} y1={NODES[i][1]} x2={NODES[j][0]} y2={NODES[j][1]} />
      ))}
      {NODES.map(([x, y], i) => <circle key={i} data-on={lit.has(i)} cx={x} cy={y} r="3.4" />)}
    </svg>
  );
}
