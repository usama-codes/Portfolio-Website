import { useCallback, useRef, useState } from 'react';
import Scene from './Scene';
import Out from './Out';
import { GITHUB, LINKEDIN, RESUME } from '../content';

const loadChess = () => import('../scenes/chess').then((m) => m.mountChess);

export default function Hero() {
  const scene = useRef(null);
  const [live, setLive] = useState(false);
  const [move, setMove] = useState(null);
  const onReady = useCallback((s) => {
    scene.current = s;
    setLive(Boolean(s));
  }, []);

  let caption = 'White to play and win';
  if (move?.mate) caption = 'Checkmate. Play the whole game';
  else if (move) caption = `${move.number}${move.white ? '.' : '…'} ${move.san}`;

  return (
    <section className="hero">
      <Scene load={loadChess} onReady={onReady} options={{ onMove: setMove }} />
      <div className="hero-text wrap">
        <h1><span>Osama</span> <span>Ayaz</span></h1>
        <p className="lede">Software engineer. I like hard positions.</p>
        <p className="links">
          <Out href={GITHUB}>GitHub</Out>
          <Out href={LINKEDIN}>LinkedIn</Out>
          <Out href={RESUME}>Résumé</Out>
        </p>
      </div>
      <button type="button" className="board" disabled={!live} onClick={() => scene.current?.play()} aria-label="Play the end of the chess game">
        <span className="caption" key={caption} aria-live="polite">{caption}</span>
      </button>
    </section>
  );
}
