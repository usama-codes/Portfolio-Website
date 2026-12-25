import { useId } from 'react';

/** One row of an accordion. The space opens at the same pace as the text arrives. */
export default function Fold({ label, open, onToggle, children }) {
  const id = useId();
  return (
    <div className="fold" data-open={open}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span>{label}</span>
        <svg className="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /><path d="M10 4v12" /></svg>
      </button>
      <div id={id} className="fold-body" inert={open ? undefined : ''}><div>{children}</div></div>
    </div>
  );
}
