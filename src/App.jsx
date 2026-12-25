import { useEffect } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Header from './components/Header';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Contact from './components/Contact';
import Ruler from './components/Ruler';
import Toasts from './components/Toasts';
import { mainProjects, moreProjects } from './content';
import { startPager } from './pager';

// In page order, one per stop.
const MARKS = [
  { name: 'Osama Ayaz' },
  ...mainProjects.map((name) => ({ name })),
  ...moreProjects.map(({ name }) => ({ name, small: true })),
  { name: 'Experience' },
  { name: 'Contact' },
];

export default function App() {
  useEffect(() => {
    // The page is drawn after the browser has already looked for the #section.
    const { hash } = window.location;
    if (hash.length > 1) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    return startPager();
  }, []);

  return (
    <>
      <a className="skip" href="#work">Skip to work</a>
      <Header />
      <main>
        <Projects />
        <Experience />
      </main>
      <Contact />
      <Ruler marks={MARKS} />
      <Toasts />
      <Analytics />
    </>
  );
}
