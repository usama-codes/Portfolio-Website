/** A number on wheels: only the digits that change roll. */
export default function Odometer({ value }) {
  const text = value.toLocaleString('en');
  return (
    <span className="odometer">
      <span className="hidden">{text}</span>
      <span aria-hidden="true">
        {[...text].map((c, i) => {
          const place = text.length - i;
          return c === ',' ? <span key={`c${place}`}>,</span> : (
            <span key={place} className="wheel"><span style={{ '--digit': Number(c) }}>{[...'0123456789'].map((d) => <i key={d}>{d}</i>)}</span></span>
          );
        })}
      </span>
    </span>
  );
}
