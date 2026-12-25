import { useState } from 'react';
import Fold from './Fold';
import Out from './Out';
import { Graph, Kernel, Packets } from './Snippets';
import { useInView } from './hooks';
import { certificates } from '../content';

function Role({ when, title, where, line, Snippet, children }) {
  const { ref, inView, seen } = useInView(0.3);
  return (
    <article ref={ref} className="role wrap" data-seen={seen}>
      <div>
        <h2>{title}</h2>
        <p className="when">{where}, {when}</p>
        <p className="line">{line}</p>
        {children}
      </div>
      <Snippet running={inView} />
    </article>
  );
}

export default function Experience() {
  const [open, setOpen] = useState(null); // one at a time
  const fold = (id) => ({ open: open === id, onToggle: () => setOpen(open === id ? null : id) });
  return (
    <section id="experience" aria-label="Experience and education">
      <Role
        title="Application Developer" where="Internship at Cognitive Healthcare International" when="Apr to Jun 2026"
        line="Flutter and Android apps that talk to pill boxes, watches and thermometers."
        Snippet={Packets}
      >
        <Fold label="What I worked on" {...fold('app')}>
          <ul>
            <li>Connected pill boxes, thermometers and smart watches, in Flutter and in native Android.</li>
            <li>Worked on payments with Stripe, Google Pay, Apple Pay and Square.</li>
            <li>Kept the apps in one MVVM structure, built on Stacked.</li>
          </ul>
        </Fold>
      </Role>
      <Role
        title="Deep Learning Intern" where="Murabbi" when="Jun to Aug 2024"
        line="Training and evaluation pipelines for models that read images."
        Snippet={Kernel}
      >
        <Fold label="What I worked on" {...fold('deep')}>
          <ul>
            <li>Built whole experiments on real-world data, from training to evaluation.</li>
            <li>Made charts and reports for people who are not technical.</li>
            <li>Worked mostly on my own, with little supervision.</li>
          </ul>
        </Fold>
      </Role>
      <Role
        title="Emotion from EEG" where="Unpublished manuscript" when="2026"
        line="A graph network that reads mood from 32 electrodes on the scalp."
        Snippet={Graph}
      />
      <div className="study wrap">
        <h2>Software Engineering at NUST</h2>
        <p className="when">Bachelor of Engineering, 2023 to 2027</p>
        <p className="links certs">
          {certificates.map(([name, href]) => <Out key={href} href={href}><span>{name}</span></Out>)}
        </p>
      </div>
    </section>
  );
}
