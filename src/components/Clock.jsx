import { useEffect, useState } from 'react';

const format = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });

export default function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(id);
  }, []);
  const [hour, rest] = format.format(now).split(':');
  return <span className="clock">{hour}<i>:</i>{rest}</span>;
}
