import { useEffect, useState } from 'react';
import { formatCountdown } from '../lib/format';

/** Live countdown to the next board (midnight UTC), ticking each second. */
export const Countdown = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span className="font-display text-base font-bold tabular-nums text-ink">
      {formatCountdown(now)}
    </span>
  );
};
