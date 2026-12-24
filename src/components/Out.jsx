/** A link that leaves the page, in a new window. */
export default function Out({ href, children, label, className }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label && `${label} (opens in a new window)`}>
      {children}
    </a>
  );
}
