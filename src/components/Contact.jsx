import { useEffect, useRef, useState } from 'react';
import Clock from './Clock';
import Letters from './Letters';
import Out from './Out';
import { Swap } from './Icons';
import Resume from './Resume';
import Write from './Write';
import { useInView } from './hooks';
import { useMagnets } from '../motion';
import { EMAIL, GITHUB, LINKEDIN } from '../content';

const [user, domain] = EMAIL.split('@');

export default function Contact() {
  const { ref, seen } = useInView(0.3);
  const address = useRef(null);
  const button = useRef(null);
  const [ticked, setTicked] = useState(false);
  useMagnets(ref);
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

  // The tick outlasts the flood, so it is still there when the button comes back into view.
  useEffect(() => {
    if (copied) {
      setTicked(true);
      return undefined;
    }
    const id = setTimeout(() => setTicked(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);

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
            <div className="contact-row">
              <Write />
              <button type="button" className="copy quiet" data-magnet ref={button} onClick={copy}>
                <Swap from="copy" to="check" on={ticked} />
                Copy address
              </button>
              <span role="status" className={copied ? 'hidden' : undefined}>{status}</span>
            </div>
          </div>
          <div className="links">
            <Out href={GITHUB}>GitHub</Out>
            <Out href={LINKEDIN}>LinkedIn</Out>
            <Resume />
          </div>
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
