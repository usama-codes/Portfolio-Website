import { useEffect, useState } from 'react';
import Timer from './Timer';
import { useCycle } from './hooks';

const TASKS = [
  ['Review budget', 0, 11], ['Book the venue', 1, 2], ['Send invitations', 2, 4],
  ['Order badges', 0, 9], ['Print posters', 1, 1], ['Confirm speakers', 2, 0],
  ['Test the stream', 0, 5], ['Hire a van', 1, 8], ['Write the agenda', 0, 3],
].map(([name, status, due], id) => ({ id, name, status, due }));

const STATUS = ['New', 'In progress', 'Done'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const byDue = [...TASKS].sort((a, b) => a.due - b.due);

const pct = (n) => `${n}%`;
const LAYOUTS = {
  list: (t, order) => ({ left: 0, top: pct(8 + order.indexOf(t) * 10.2), width: '100%', height: '8.6%' }),
  board: (t) => {
    const row = TASKS.filter((o) => o.status === t.status).indexOf(t);
    return { left: pct(t.status * 34), top: pct(12 + row * 22), width: '32%', height: '19%' };
  },
  week: (t) => (t.due < 7
    ? { left: pct(t.due * 14.35), top: pct(12 + (t.due % 3) * 17), width: '13.6%', height: '38%' }
    : { left: pct(20 + (t.id % 4) * 16), top: '104%', width: '13.6%', height: '20%', opacity: 0 }),
};

const REQUESTS = [
  { say: 'Group these by status', view: 'board', heads: STATUS },
  { say: 'What’s due this week, on a calendar', view: 'week', heads: DAYS },
  { say: 'Back to a list, soonest first', view: 'list', order: byDue, heads: ['Soonest first'] },
  { say: 'Move the members widget', view: 'list', order: byDue, heads: ['Soonest first'], refused: 'Refused. A viewer can’t rearrange the dashboard.' },
];

/** One set of tasks that physically rearranges itself to match a typed request. */
export default function Reshape({ inView }) {
  const [step, next] = useCycle(REQUESTS.length, 5200, inView);
  const request = REQUESTS[step];
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(request.say.length);
      return undefined;
    }
    setTyped(0);
    const id = setInterval(() => {
      setTyped((n) => {
        if (n >= request.say.length) clearInterval(id);
        return Math.min(n + 1, request.say.length);
      });
    }, 34);
    return () => clearInterval(id);
  }, [request, inView]);

  const done = typed === request.say.length;
  const shown = done ? request : REQUESTS[(step + REQUESTS.length - 1) % REQUESTS.length];

  return (
    <>
    <button type="button" className="reshape" onClick={next} aria-label={`Example request: ${request.say}. Show the next one`}>
      <span className="ask" aria-hidden="true">
        {request.say.slice(0, typed)}<i />
        <span className="ghost">{request.say.slice(typed)}</span>
      </span>
      <span className="tasks" data-view={shown.view} data-refused={Boolean(done && request.refused)} aria-hidden="true">
        <span className="heads" key={shown.view}>{shown.heads.map((h) => <b key={h}>{h}</b>)}</span>
        {TASKS.map((t) => (
          <span
            key={t.id}
            className="task"
            data-status={t.status}
            style={{ ...LAYOUTS[shown.view](t, shown.order ?? TASKS), transitionDelay: `${t.id * 28}ms` }}
          >
            {t.name}
          </span>
        ))}
        <span className="refusal">{request.refused}</span>
      </span>
    </button>
    <Timer step={step} ms={5200} running={inView} />
    </>
  );
}
