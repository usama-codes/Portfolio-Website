import Letters from './Letters';
import Out from './Out';
import { GITHUB, LINKEDIN, RESUME } from '../content';

/** The name, over a shelf of small live screens. The screens are the project panels, seen from afar. */
export default function Hero({ projects, onPick, active }) {
  return (
    <div className="hero" data-active={active}>
      <div className="hero-text wide">
        <h1><Letters text="Osama Ayaz" /></h1>
        <div className="intro">
          <p className="lede">Software engineer in AI, web and mobile.</p>
          <p className="links">
            <Out href={GITHUB}>GitHub</Out>
            <Out href={LINKEDIN}>LinkedIn</Out>
            <Out href={RESUME}>Résumé</Out>
          </p>
        </div>
      </div>
      <div className="shelf wide">
        {projects.map((name, i) => (
          <button type="button" key={name} onClick={() => onPick(i)} aria-label={`Go to ${name}`}>
            <span className="slot" />
            <span className="label">{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
