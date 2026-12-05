import { useEffect, useState } from 'react';

const SHOW_MS = 2000;

// A short status line, such as "Copied …", that clears itself.
export const useAnnouncement = (): readonly [string | null, (message: string) => void] => {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (message === null) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setMessage(null);
    }, SHOW_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [message]);

  return [message, setMessage];
};
