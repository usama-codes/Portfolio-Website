import Note from './Note';
import Out from './Out';
import { Graph, Kernel, Packets } from './Snippets';
import { useInView } from './hooks';
import { certificates } from '../content';

function Role({ when, title, where, line, Snippet, children }) {
  const { ref, inView, seen } = useInView(0.3);
  return (
    <article ref={ref} className="role wrap" data-seen={seen}>
      <div>
        <h3>{title}</h3>
        <p className="when">{where}, {when}</p>
        <p className="line">{line}</p>
        {children}
      </div>
      <Snippet running={inView} />
    </article>
  );
}

export default function Experience() {
  return (
    <section id="experience" aria-label="Experience and education">
      <Role
        title="Application Developer" where="Internship at Cognitive Healthcare International" when="Apr to Jun 2026"
        line="Flutter and Android apps that talk to pill boxes, watches and thermometers."
        Snippet={Packets}
      />
      <Role
        title="Deep Learning Intern" where="Murabbi" when="Jun to Aug 2024"
        line="Training and evaluation pipelines for models that read images."
        Snippet={Kernel}
      />
      <Role
        title="Emotion from EEG" where="Unpublished manuscript" when="2026"
        line="A graph network that reads mood from 32 electrodes on the scalp."
        Snippet={Graph}
      >
        <Note label="How well it works" title="85.4%, with a catch">
          <p>
            Muhammad Amjad and I tested it on recordings from 32 people, holding out one person
            each time. It got 85.4% right. Always giving the most common answer gets 79%.
          </p>
          <p>
            The catch: before that test, the model had already trained on some recordings from
            everyone, and we kept its best round on the person being tested. On someone truly new,
            expect less. A test from a cold start comes next.
          </p>
          <p><Out href="https://github.com/devvMuhammad/eeg-project">Code</Out></p>
        </Note>
      </Role>
      <div className="study wrap">
        <h3>Software Engineering at NUST</h3>
        <p className="when">Bachelor of Engineering, 2023 to 2027</p>
        <p className="links certs">
          {certificates.map(([name, href]) => <Out key={href} href={href}>{name}</Out>)}
        </p>
      </div>
    </section>
  );
}
