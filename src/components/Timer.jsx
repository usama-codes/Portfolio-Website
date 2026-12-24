/** A hairline that fills while an example is on show, and starts again with the next one. */
export default function Timer({ step, ms, running }) {
  return (
    <span className="timer" aria-hidden="true">
      {running && <i key={step} style={{ animationDuration: `${ms}ms` }} />}
    </span>
  );
}
