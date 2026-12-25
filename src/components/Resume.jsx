import { useEffect, useRef, useState } from 'react';
import { Check } from './Icons';
import { RESUME } from '../content';

let file; // fetched once, as soon as someone reaches for the button

async function read(onPart) {
  const res = await fetch(RESUME);
  if (!res.ok || !res.body) throw new Error('No file');
  const size = Number(res.headers.get('content-length'));
  const parts = [];
  let got = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (size) onPart(Math.min(1, got / size));
  }
  return new Blob(parts, { type: 'application/pdf' });
}

/** The button closes into a ring that shows the real download, then a tick, then itself again. */
export default function Resume() {
  const [state, setState] = useState('idle');
  const [part, setPart] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const ready = () => {
    file ??= read(setPart).catch((e) => {
      file = undefined;
      throw e;
    });
    return file;
  };

  const save = async (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (state !== 'idle') return;
    setState('busy');
    try {
      const url = URL.createObjectURL(await ready());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'osama-ayaz-resume.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setPart(1);
      setState('done');
      timer.current = setTimeout(() => setState('idle'), 2200);
    } catch {
      setState('idle');
      window.location.assign(RESUME);
    }
  };

  return (
    <a className="resume" href={RESUME} download="osama-ayaz-resume.pdf" data-state={state} style={{ '--part': state === 'idle' ? 0 : part }} onPointerEnter={() => ready().catch(() => {})} onFocus={() => ready().catch(() => {})} onClick={save}>
      <span>Save résumé</span>
      <svg className="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" /><circle cx="22" cy="22" r="20" pathLength="1" /></svg>
      <Check on={state === 'done'} />
      <span className="hidden" role="status">{state === 'done' ? 'Résumé saved' : ''}</span>
    </a>
  );
}
