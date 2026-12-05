import { useEffect, useState } from 'react';

// The current time, ticking every second while `active`, for live elapsed times.
export const useNow = (active: boolean): number => {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [active]);

  return now;
};
