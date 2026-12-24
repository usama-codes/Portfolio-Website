import { useState } from 'react';
import Out from './Out';
import Sea from './Sea';
import useArt from './useArt';
import { EMAIL, GITHUB, LINKEDIN, RESUME } from '../content';

export default function Contact() {
  const [status, setStatus] = useState('');
  const { src, time, shape } = useArt();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setStatus('Address copied');
    } catch {
      setStatus('Could not copy. Select the address instead.');
    }
    setTimeout(() => setStatus(''), 2500);
  };

  return (
    <footer id="contact" className="contact" data-time={time}>
      <Sea key={time + shape} src={src} shape={shape} />
      <div className="wrap">
        <h2>Let’s talk.</h2>
        <p>I am looking for software and AI roles, in Islamabad or remote.</p>
        <p className="address"><Out href={`mailto:${EMAIL}`}>{EMAIL}</Out></p>
        <p className="contact-row">
          <button type="button" className="copy" onClick={copy}>Copy address</button>
          <span role="status">{status}</span>
        </p>
        <p className="links">
          <Out href={GITHUB}>GitHub</Out>
          <Out href={LINKEDIN}>LinkedIn</Out>
          <Out href={RESUME}>Résumé</Out>
        </p>
      </div>
    </footer>
  );
}
