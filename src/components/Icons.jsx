const PATHS = {
  copy: 'M7 6V4.500A1.500 1.500 0 0 1 8.500 3h7A1.500 1.500 0 0 1 17 4.500v7a1.500 1.500 0 0 1-1.500 1.500H14M4.500 7h7A1.500 1.500 0 0 1 13 8.500v7a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 3 15.500v-7A1.500 1.500 0 0 1 4.500 7Z',
  sun: 'M10 7a3 3 0 1 0 0 6a3 3 0 0 0 0-6ZM10 2.500v1.500M10 16v1.500M2.500 10H4M16 10h1.500M4.700 4.700l1 1M14.300 14.300l1 1M4.700 15.300l1-1M14.300 5.700l1-1',
  moon: 'M16 11.800A6.500 6.500 0 0 1 8.200 4a6.500 6.500 0 1 0 7.800 7.800Z',
};

/** A tick that draws itself when `on` turns true. */
export const Check = ({ on = true }) => (
  <svg className="icon check" data-on={on} viewBox="0 0 20 20" aria-hidden="true"><path pathLength="1" d="M4 10.500l4 4L16 6" /></svg>
);

/** Two icons in one place. The old one blurs away while the new one comes into focus. */
export function Swap({ from, to, on }) {
  return (
    <span className="swap" data-on={on} aria-hidden="true">
      {[from, to].map((name) => (name === 'check'
        ? <Check key={name} on={on} />
        : <svg key={name} className="icon" viewBox="0 0 20 20"><path d={PATHS[name]} /></svg>))}
    </span>
  );
}
