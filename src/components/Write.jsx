import { useEffect, useRef, useState } from 'react';
import { EMAIL } from '../content';

const WAYS = [
  ['Your mail app', `mailto:${EMAIL}`],
  ['Gmail', `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}`],
  ['Outlook', `https://outlook.live.com/mail/0/deeplink/compose?to=${EMAIL}`],
];

/** Opens out of its own button, upwards or downwards, wherever there is room. */
export default function Write() {
  const box = useRef(null);
  const button = useRef(null);
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(true);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const toggle = () => {
    setUp(button.current.getBoundingClientRect().top > window.innerHeight / 2);
    setOpen(!open);
  };
  const onKeyDown = (e) => {
    const links = [...box.current.querySelectorAll('.menu a')];
    if (e.key === 'Escape' && open) {
      setOpen(false);
      button.current.focus();
    } else if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const at = links.indexOf(document.activeElement);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      links[at < 0 ? (step > 0 ? 0 : links.length - 1) : (at + step + links.length) % links.length].focus();
    }
  };

  return (
    <span ref={box} className="write" data-open={open} data-up={up} data-keys={open ? '' : undefined} onKeyDown={onKeyDown} onBlur={(e) => e.relatedTarget && !box.current.contains(e.relatedTarget) && setOpen(false)}>
      <button ref={button} type="button" className="copy" data-magnet aria-expanded={open} aria-controls="write-with" onClick={toggle}>
        Write to me
        <svg className="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 12.500l5-5l5 5" /></svg>
      </button>
      <span id="write-with" className="menu" inert={open ? undefined : ''}>
        {WAYS.map(([name, href], n) => (
          <a key={name} href={href} style={{ '--n': n }} onClick={() => setOpen(false)} {...(n ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{name}</a>
        ))}
      </span>
    </span>
  );
}
