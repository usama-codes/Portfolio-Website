import { useRef } from 'react';

/** A story that opens over the page, so nothing around it moves. */
export default function Note({ label, title, children }) {
  const ref = useRef(null);
  return (
    <>
      <button type="button" className="note-open" onClick={() => ref.current.showModal()}>{label}</button>
      {/* A click on the backdrop lands on the dialog element itself. */}
      <dialog ref={ref} className="note" aria-label={title} onClick={(e) => e.target === ref.current && ref.current.close()}>
        <div>
          <h4>{title}</h4>
          {children}
          <button type="button" className="note-close" onClick={() => ref.current.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
