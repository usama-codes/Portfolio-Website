import { useEffect } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Header from './components/Header';
import Hero from './components/Hero';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Contact from './components/Contact';
import { startPager } from './pager';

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
        <Hero />
        <Projects />
        <Experience />
      </main>
      <Contact />
      <Analytics />
    </>
  );
}
