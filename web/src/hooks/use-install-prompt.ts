import { useEffect, useState } from 'react';

import { isIos } from '@/lib/install';

interface InstallOffer extends Event {
  readonly prompt: () => Promise<unknown>;
}

export interface InstallPrompt {
  readonly canInstall: boolean;
  readonly iosHint: boolean;
  readonly install: () => void;
}

const isInstallOffer = (event: Event): event is InstallOffer =>
  'prompt' in event && typeof event.prompt === 'function';

const isInstalled = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true);

const showsIosHint = (): boolean =>
  isIos({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints }) &&
  !isInstalled();

// The browser offers an install once per page, so App holds it for the header and Settings.
export const useInstallPrompt = (): InstallPrompt => {
  const [offer, setOffer] = useState<InstallOffer | null>(null);
  const [iosHint] = useState(showsIosHint);

  useEffect(() => {
    const onOffer = (event: Event) => {
      if (isInstallOffer(event)) {
        event.preventDefault();
        setOffer(event);
      }
    };
    const onInstalled = () => {
      setOffer(null);
    };
    window.addEventListener('beforeinstallprompt', onOffer);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onOffer);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  return {
    canInstall: offer !== null,
    iosHint,
    install: () => {
      if (offer !== null) {
        void offer.prompt();
        setOffer(null);
      }
    },
  };
};
