import { useState } from 'react';

const initial = () =>
  document.documentElement.dataset.theme ||
  (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export default function Header() {
  const [theme, setTheme] = useState(initial);
  const next = theme === 'dark' ? 'light' : 'dark';

  const toggle = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Private windows can refuse storage; the choice then lasts for this visit.
    }
    window.dispatchEvent(new Event('themechange'));
    setTheme(next);
  };

  return (
    <header className="header wide">
      <nav aria-label="Main">
        <a href="#work">Work</a>
        <a href="#experience">Experience</a>
        <a href="#contact">Contact</a>
      </nav>
      <button type="button" className="theme" onClick={toggle} aria-label={`Switch to ${next} theme`}>
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" />
        </svg>
      </button>
    </header>
  );
}
