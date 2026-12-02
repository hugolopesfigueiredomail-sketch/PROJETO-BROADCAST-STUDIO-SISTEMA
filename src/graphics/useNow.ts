import { useEffect, useState } from 'react';

/** Re-renders on an interval. Only ticks while `active` is true. */
export function useNow(interval = 1000, active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) {
      setNow(Date.now());
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), interval);
    return () => window.clearInterval(id);
  }, [interval, active]);
  return now;
}

export function useRealClock(): Date {
  const now = useNow(1000, true);
  return new Date(now);
}
