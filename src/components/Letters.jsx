/** A line of display type whose letters climb into place one after another. */
export default function Letters({ text }) {
  return (
    <span className="letters">
      <span className="hidden">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w, all) => {
          const before = all.slice(0, w).join('').length;
          return (
            <span key={word} className="word">
              {[...word].map((c, i) => <span key={i} style={{ '--n': before + i }}>{c}</span>)}
            </span>
          );
        })}
      </span>
    </span>
  );
}
