import { useLayoutEffect, useState } from 'react';
import Hero from './Hero';
import Ledger from './Ledger';
import Scene from './Scene';
import Note from './Note';
import Out from './Out';
import Reshape from './Reshape';
import Sketches from './Sketches';
import Star from './Star';
import Timer from './Timer';
import { screensInto, useCycle, useSteps } from './hooks';
import { GITHUB, mainProjects, moreProjects } from '../content';
import { aim } from '../camera';
import words from '../words.json';

const PANELS = ['open', 'look', 'raqam', 'say'];
// The opening, then one screen of scrolling per panel, then half a screen per smaller project.
const FIRST_ROW = PANELS.length + 1;
const STOPS = [0, ...PANELS.map((_, i) => i + 1), ...moreProjects.map((_, i) => FIRST_ROW + i / 2)];
const LAST = STOPS[STOPS.length - 1];

// The 3D code is heavy, so it waits until the page itself has loaded.
const loaded = () => new Promise((done) => {
  if (document.readyState === 'complete') done();
  else window.addEventListener('load', done, { once: true });
});
const loadLens = () => loaded().then(() => import('../scenes/lens')).then((m) => m.mountLens);

function Panel({ id, title, links, copy, active, near, onFocus, children }) {
  // Each arrival gets a new key, so the scene plays from its beginning.
  const [visits, setVisits] = useState(0);
  const [was, setWas] = useState(active);
  if (was !== active) {
    setWas(active);
    if (active) setVisits(visits + 1);
  }
  return (
    <article className={`panel panel-${id}`} data-active={near} inert={near ? undefined : ''} onFocus={onFocus}>
      <div className="art">{children(active, visits)}</div>
      <div className="panel-foot">
        <h2>{title}</h2>
        <div className="panel-copy">{copy}</div>
        <p className="links">
          {links.map(([label, href]) => <Out key={label} href={href} label={`${title}: ${label}`}>{label}</Out>)}
          <Star name={title} href={links.find(([label]) => label === 'Code')[1]} />
        </p>
      </div>
    </article>
  );
}

function Say({ inView }) {
  const [i, next] = useCycle(words.length, 3800, inView);
  const { word, parts } = words[i];
  return (
    <>
    <button type="button" className="say" onClick={next} aria-label={`${word} is said ${parts.map((p) => p[0]).join(' ')}. Show another word`}>
      <span className="say-written" key={word}>{word}</span>
      <span className="say-parts" key={`${word}-parts`}>
        {parts.map(([text, stressed], n) => (
          <span key={text} data-stressed={stressed} style={{ '--n': n }}>{text}</span>
        ))}
      </span>
    </button>
    <Timer step={i} ms={3800} running={inView} />
    </>
  );
}

const QUESTIONS = [
  { lang: 'ur', dir: 'rtl', text: 'اس مہینے کھانے پر کتنا خرچ ہوا؟' },
  { lang: 'ur-Latn', dir: 'ltr', text: 'Is mahine khane par kitna kharch hua?' },
  { lang: 'en', dir: 'ltr', text: 'How much did I spend on food this month?' },
];

function Ask({ inView }) {
  const [i, next] = useCycle(QUESTIONS.length, 4200, inView);
  const q = QUESTIONS[i];
  return (
    <>
    <div className="raqam">
    <button type="button" className="raqam-ask" onClick={next} aria-label="The same question in Urdu, Roman Urdu and English. Show the next one">
      <span className="coin" style={{ '--turn': `${i * 360}deg` }}><span lang="ur">ر</span></span>
      <span className="question" key={i} lang={q.lang} dir={q.dir}>
        {q.text.split(' ').map((w, n) => <span key={n} style={{ '--n': n }}>{w}{' '}</span>)}
      </span>
    </button>
    <Ledger />
    </div>
    <Timer step={i} ms={4200} running={inView} />
    </>
  );
}

function Row({ project: p, active, onPick }) {
  const code = p.links.find(([label]) => label === 'Code');
  return (
    <li data-active={active} onFocus={onPick} onClick={onPick}>
      <h3>{p.name}</h3>
      <div className="detail">
      <p className="what">{p.what}<span className="built">{p.built}</span></p>
      <p className="links">
        {p.links.map(([label, href]) => <Out key={label} href={href} label={`${p.name}: ${label}`}>{label}</Out>)}
        {code && <Star name={p.name} href={code[1]} />}
      </p>
      </div>
    </li>
  );
}

export default function Projects() {
  const { ref, step, near, goTo } = useSteps(STOPS);
  const open = step === null;
  // On the opening screen all four run as small live screens; after that only the one in front.
  const panel = (i) => ({
    active: near && (open || step === 0 || step === i + 1),
    near: open || step === i + 1,
    onFocus: () => goTo(i + 1),
  });
  const row = open ? -1 : step - FIRST_ROW;

  useLayoutEffect(() => {
    const section = ref.current;
    const stage = section.querySelector('.stage');
    if (open) return undefined;
    let frame = 0;
    let live = true;
    const draw = () => {
      frame = 0;
      aim(stage, Math.max(0, screensInto(section)), PANELS.length);
    };
    const ask = () => { if (live) frame ||= requestAnimationFrame(draw); };
    draw();
    document.fonts?.ready.then(ask);
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
      stage.querySelectorAll('.track, .panel, .hero, .hero-text').forEach((el) => el.removeAttribute('style'));
    };
  }, [open, ref]);

  return (
    <section ref={ref} className="journey" aria-label="Introduction and work" style={{ '--last': LAST }}>
      {STOPS.map((at) => <i key={at} id={at === 1 ? 'work' : undefined} className="stop" style={{ '--at': at }} />)}
      <div className="stage">
      <Hero projects={mainProjects} active={open || step === 0} onPick={(i) => goTo(i + 1)} />
      <div className="track">
      <Panel
        id="open"
        {...panel(0)}
        title="OpenProject, but it listens"
        links={[['Code', `${GITHUB}/adaptive-user-interfaces`]]}
        copy={
          <>
            <p>Say what you need and the software rearranges itself, but never past what you are allowed to do.</p>
            <Note label="The bug every test missed" title="Everyone was the admin">
              <p>All the tests passed. In the browser, every user was acting as the admin.</p>
              <p>
                The page never told the service who was signed in, so it fell back to its own
                account. The tests sent a real user’s token, so they never saw it.
              </p>
              <p>Now OpenProject signs each user’s identity into the page, and the service checks it.</p>
            </Note>
          </>
        }
      >
        {(active) => <Reshape inView={active} />}
      </Panel>

      <Panel
        id="look"
        {...panel(1)}
        title="Second Look"
        links={[['Site', 'https://isic-2024.vercel.app/'], ['Code', `${GITHUB}/isic-2024`]]}
        copy={
          <>
            <p>Checks a photo of a skin spot without the photo ever leaving your device.</p>
            <Note label="What the first version got wrong" title="It missed 73 of 79 cancers">
              <p>The first model scored an AUC of 0.87, which sounds good. At its cut-off it caught 6 of 79 cancers.</p>
              <p>
                Three mistakes sat underneath. The website fed it photos with red and blue swapped.
                Brightness was scaled down twice. And photos of the same patient could land in both
                training and testing.
              </p>
              <p>The cut-off was the last mistake: it was tuned for balance, when a screening tool should be tuned to miss less.</p>
              <p>I fixed all of it and trained it again.</p>
            </Note>
          </>
        }
      >
        {(active) => <Scene load={loadLens} paused={!active}><span className="skeleton" /></Scene>}
      </Panel>

      <Panel
        id="raqam"
        {...panel(2)}
        title="Raqam AI"
        links={[['Site', 'https://raqamai.tech/'], ['Code', `${GITHUB}/raqam-ai`]]}
        copy={<p>Ask your money a question, in Urdu first. It answers from your own accounts and changes nothing until you say yes.</p>}
      >
        {(active, visit) => <Ask key={visit} inView={active} />}
      </Panel>

      <Panel
        id="say"
        {...panel(3)}
        title="SayRight"
        links={[['Site', 'https://sayright-app.vercel.app'], ['Code', `${GITHUB}/sayright`]]}
        copy={<p>Say a hard name out loud and see which sound went wrong. Native speakers score 95 out of 100 on average.</p>}
      >
        {(active, visit) => <Say key={visit} inView={active} />}
      </Panel>
      </div>

      <ul className="more" aria-label="More projects" data-active={open || row >= 0} style={{ '--row': Math.max(row, 0) }}>
        {moreProjects.map((p, i) => (
          <Row key={p.name} project={p} active={open || row === i} onPick={() => goTo(FIRST_ROW + i)} />
        ))}
        {!open && <li className="sketch-slot" role="presentation"><Sketches active={row} /></li>}
      </ul>
      </div>
    </section>
  );
}
