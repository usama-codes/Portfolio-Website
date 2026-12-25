import { useEffect, useRef, useState } from 'react';
import Clock from './Clock';
import Letters from './Letters';
import Out from './Out';
import { useInView } from './hooks';
import { EMAIL, GITHUB, LINKEDIN, RESUME } from '../content';

const [user, domain] = EMAIL.split('@');

export default function Contact() {
  const { ref, seen } = useInView(0.3);
  const address = useRef(null);
  const button = useRef(null);
  const [from, setFrom] = useState({});
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!status) return undefined;
    const id = setTimeout(() => {
      setCopied(false);
      setStatus('');
    }, 2600);
    return () => clearTimeout(id);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      const page = ref.current.getBoundingClientRect();
      const { left, top, width, height } = button.current.getBoundingClientRect();
      setFrom({ '--x': `${left + width / 2 - page.left}px`, '--y': `${top + height / 2 - page.top}px` });
      setCopied(true);
      setStatus('Address copied');
    } catch {
      window.getSelection().selectAllChildren(address.current);
      setStatus('Selected. Copy it with your keyboard or menu.');
    }
  };

  // A copy floods the page from the button and shows the address that is now on the clipboard.
  return (
    <footer id="contact" className="contact" ref={ref} data-seen={seen} data-copied={copied}>
      <div className="wide">
        <h2 className="closing"><Letters text="Let’s talk." /></h2>
        <div className="contact-foot">
          <div>
            <p>I am looking for software and AI roles, in Islamabad or remote. It is <Clock /> here.</p>
            <p className="address"><span ref={address}><Out href={`mailto:${EMAIL}`}>{EMAIL}</Out></span></p>
            <p className="contact-row">
              <button type="button" className="copy" ref={button} onClick={copy}>
                <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                  <path d="M7 6V4.500A1.500 1.500 0 0 1 8.500 3h7A1.500 1.500 0 0 1 17 4.500v7a1.500 1.500 0 0 1-1.500 1.500H14M4.500 7h7A1.500 1.500 0 0 1 13 8.500v7a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 3 15.500v-7A1.500 1.500 0 0 1 4.500 7Z" />
                </svg>
                Copy address
              </button>
              <span role="status" className={copied ? 'hidden' : undefined}>{status}</span>
            </p>
          </div>
          <p className="links">
            <Out href={GITHUB}>GitHub</Out>
            <Out href={LINKEDIN}>LinkedIn</Out>
            <Out href={RESUME}>Résumé</Out>
          </p>
        </div>
      </div>
      <div className="flood" style={from} aria-hidden="true" onClick={() => setCopied(false)}>
        <div>
          {[user, `@${domain}`].map((line) => <Letters key={line} text={line} />)}
          <p>It’s on your clipboard.</p>
        </div>
      </div>
    </footer>
  );
}
