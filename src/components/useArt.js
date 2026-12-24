import { useEffect, useState } from 'react';

const DARK = '(prefers-color-scheme: dark)';
const PORTRAIT = '(max-aspect-ratio: 7/5)';

const read = () => ({
  time: (document.documentElement.dataset.theme || (window.matchMedia(DARK).matches ? 'dark' : 'light')) === 'dark' ? 'night' : 'day',
  shape: window.matchMedia(PORTRAIT).matches ? 'p' : 'l',
});

/** The sea is rendered four times: day and night, for wide and for tall screens. */
export default function useArt() {
  const [art, setArt] = useState(read);
  useEffect(() => {
    const update = () => setArt(read());
    const queries = [DARK, PORTRAIT].map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener('change', update));
    window.addEventListener('themechange', update);
    return () => {
      queries.forEach((q) => q.removeEventListener('change', update));
      window.removeEventListener('themechange', update);
    };
  }, []);
  return { ...art, src: (name) => `/sea/${name}-${art.time}-${art.shape}.webp` };
}
