import { useState } from 'react';
import Scene from './Scene';
import Note from './Note';
import Out from './Out';
import Reshape from './Reshape';
import { useCycle, useSteps } from './hooks';
import { GITHUB, moreProjects } from '../content';
import words from '../words.json';

const PANELS = ['open', 'look', 'say', 'raqam'];
// One screen of scrolling per panel, half a screen per row of the list after them.
const STOPS = [...PANELS.map((_, i) => i), ...moreProjects.map((_, i) => PANELS.length + i / 2)];

const loadLens = () => import('../scenes/lens').then((m) => m.mountLens);

function Panel({ id, title, links, copy, active, onFocus, children }) {
  // Each arrival gets a new key, so the scene plays from its beginning.
  const [visits, setVisits] = useState(0);
  const [was, setWas] = useState(active);
  if (was !== active) {
    setWas(active);
    if (active) setVisits(visits + 1);
  }
  return (
    <article className={`panel panel-${id}`} data-active={active} onFocus={onFocus}>
      <div className="art">{children(active, visits)}</div>
      <div className="panel-foot">
        <h3>{title}</h3>
        <div className="panel-copy">{copy}</div>
        <p className="links">
          {links.map(([label, href]) => <Out key={label} href={href} label={`${title}: ${label}`}>{label}</Out>)}
        </p>
      </div>
    </article>
  );
}

function Say({ inView }) {
  const [i, next] = useCycle(words.length, 3800, inView);
  const { word, parts } = words[i];
  return (
    <button type="button" className="say" onClick={next} aria-label={`${word} is said ${parts.map((p) => p[0]).join(' ')}. Show another word`}>
      <span className="say-written" key={word}>{word}</span>
      <span className="say-parts" key={`${word}-parts`}>
        {parts.map(([text, stressed], n) => (
          <span key={text} data-stressed={stressed} style={{ '--n': n }}>{text}</span>
        ))}
      </span>
    </button>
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
    <button type="button" className="raqam" onClick={next} aria-label="The same question in Urdu, Roman Urdu and English. Show the next one">
      <span className="coin" style={{ '--turn': `${i * 360}deg` }}><span lang="ur">ر</span></span>
      <span className="question" key={i} lang={q.lang} dir={q.dir}>
        {q.text.split(' ').map((w, n) => <span key={n} style={{ '--n': n }}>{w}{' '}</span>)}
      </span>
    </button>
  );
}

function Row({ project: p, active, onPick }) {
  return (
    <li data-active={active} onFocus={onPick} onClick={onPick}>
      <h4>{p.name}</h4>
      <svg viewBox="0 0 120 60" aria-hidden="true"><path d={p.mark} pathLength="1" /></svg>
      <p className="what">{p.what}<span className="built">{p.built}</span></p>
      <p className="links">
        {p.links.map(([label, href]) => <Out key={label} href={href} label={`${p.name}: ${label}`}>{label}</Out>)}
      </p>
    </li>
  );
}

export default function Projects() {
  const { ref, step, near, goTo } = useSteps(STOPS);
  const open = step === null;
  const panel = (i) => ({ active: near && (open || step === i), onFocus: () => goTo(i) });
  const row = open ? -1 : step - PANELS.length;

  return (
    <section id="work" ref={ref} aria-label="Work" style={{ '--screens': STOPS[STOPS.length - 1] + 1 }}>
      {STOPS.map((at) => <i key={at} className="stop" style={{ '--at': at }} />)}
      <div className="stage" data-scene={open ? 'open' : PANELS[step] ?? 'more'}>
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
            <Note label="What the first version got wrong" title="It missed 72 of 79 cancers">
              <p>The first model scored an AUC of 0.87, which sounds good. At its cut-off it caught 7 of 79 cancers.</p>
              <p>
                Three mistakes sat underneath. The website fed it photos with red and blue swapped.
                Brightness was scaled down twice. And photos of the same patient could land in both
                training and testing.
              </p>
              <p>The cut-off was the last mistake: it was tuned for balance, when a screening tool should be tuned to miss less.</p>
            </Note>
          </>
        }
      >
        {(active) => <Scene load={loadLens} paused={!active} />}
      </Panel>

      <Panel
        id="say"
        {...panel(2)}
        title="SayRight"
        links={[['Site', 'https://sayright-app.vercel.app'], ['Code', `${GITHUB}/sayright`]]}
        copy={<p>Say a hard name out loud and see which sound went wrong. Native speakers score 95 out of 100 on average.</p>}
      >
        {(active, visit) => <Say key={visit} inView={active} />}
      </Panel>

      <Panel
        id="raqam"
        {...panel(3)}
        title="Raqam AI"
        links={[['Site', 'https://raqam-ai.vercel.app/'], ['Code', `${GITHUB}/raqam-ai`]]}
        copy={<p>Ask your money a question, in Urdu first. It answers from your own accounts and changes nothing until you say yes.</p>}
      >
        {(active, visit) => <Ask key={visit} inView={active} />}
      </Panel>

      <ul className="more" aria-label="More projects" data-active={open || row >= 0} style={{ '--row': Math.max(row, 0) }}>
        {moreProjects.map((p, i) => (
          <Row key={p.name} project={p} active={open || row === i} onPick={() => goTo(PANELS.length + i)} />
        ))}
      </ul>
      </div>
    </section>
  );
}
