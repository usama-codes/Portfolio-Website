/** The cloaked figure: twenty rendered frames in one strip, played in a loop. */
export default function Scout({ src, box: [x, y, w, h] }) {
  return (
    <span
      className="scout"
      style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, backgroundImage: `url(${src})` }}
    />
  );
}
