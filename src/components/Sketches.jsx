// One moving line drawing per smaller project, in the order of `moreProjects`.
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** MediAssist: a voice. */
const Voice = () => range(25).map((i) => {
  const h = 26 + 150 * Math.exp(-(((i - 12) / 6) ** 2)) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.9)));
  return <line key={i} className={i === 12 ? 'voice accent' : 'voice'} style={{ '--n': i }} x1={32 + i * 14} x2={32 + i * 14} y1={200 - h} y2={200 + h} />;
});

/** Inquire: results, with the best one climbing to the top. */
const Ranking = () => (
  <>
    {range(9).map((i) => (
      <line key={i} className="draw" style={{ '--n': i }} pathLength="1" x1="60" x2={330 - ((i * 67) % 150)} y1={100 + i * 28} y2={100 + i * 28} />
    ))}
    <line className="climber accent" x1="60" x2="350" y1="72" y2="72" />
  </>
);

/** Mobile Assistant: a phone that locks itself. */
const Lock = () => (
  <>
    <rect className="draw" pathLength="1" x="110" y="30" width="180" height="340" rx="26" />
    <line className="draw" pathLength="1" x1="180" x2="220" y1="50" y2="50" />
    <path className="shackle accent" d="M170 200V172a30 30 0 0 1 60 0v28" />
    <rect className="draw" pathLength="1" x="155" y="200" width="90" height="70" rx="8" />
    <line className="draw" pathLength="1" x1="200" x2="200" y1="226" y2="244" />
  </>
);

/** Lost & Found Hub: the key that proves it is yours. */
const Key = () => (
  <>
    <circle className="draw" pathLength="1" cx="290" cy="200" r="78" />
    <path className="draw" pathLength="1" d="M290 172a18 18 0 0 1 9 33.600L306 240H274L281 205.600A18 18 0 0 1 290 172Z" />
    <g className="key accent">
      <circle cx="62" cy="200" r="30" />
      <circle cx="62" cy="200" r="12" />
      <path d="M92 200H190V220M166 200V214" />
    </g>
  </>
);

/** Sentinel: a sweep that finds the one bad file. */
const Sweep = () => (
  <>
    {[150, 105, 60].map((r, i) => <circle key={r} className="draw" style={{ '--n': i * 2 }} pathLength="1" cx="200" cy="200" r={r} />)}
    <path className="sweep" d="M200 200V50" />
    <circle className="found accent" cx="274" cy="126" r="9" />
  </>
);

/** Medify: a capsule, and orders arriving. */
const Capsule = () => (
  <g transform="rotate(-32 200 200)">
    <path className="half" d="M190 140H130a60 60 0 0 0 0 120h60z" />
    <path className="half other" d="M210 140h60a60 60 0 0 1 0 120h-60z" />
    {range(5).map((i) => <circle key={i} className="order accent" style={{ '--n': i }} cx="200" cy={156 + i * 22} r="5" />)}
  </g>
);

const SKETCHES = [Voice, Ranking, Lock, Key, Sweep, Capsule];

export default function Sketches({ active }) {
  return (
    <div className="sketches" aria-hidden="true">
      {SKETCHES.map((Sketch, i) => (
        <svg key={i} viewBox="0 0 400 400" data-active={active === i}><Sketch /></svg>
      ))}
    </div>
  );
}
