import { useCallback, useEffect, useRef, useState } from 'react';

import { isSoundOn, parseSwitch } from '@/lib/notify';

export type Permission = NotificationPermission | 'unsupported';

const KEYS = {
  notify: 'sandwright:notifications',
  sound: 'sandwright:sound',
  prompt: 'sandwright:notify-prompt',
} as const;

const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (options: { readonly key: string; readonly value: string }): void => {
  try {
    window.localStorage.setItem(options.key, options.value);
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
};

const readPermission = (): Permission =>
  'Notification' in window ? Notification.permission : 'unsupported';

export interface NotificationSettings {
  readonly permission: Permission;
  readonly notificationsOn: boolean;
  readonly soundOn: boolean;
  readonly promptDismissed: boolean;
  readonly audio: () => AudioContext | null;
  readonly enable: () => void;
  readonly disable: () => void;
  readonly setSound: (on: boolean) => void;
  readonly dismissPrompt: () => void;
}

export const useNotificationSettings = (): NotificationSettings => {
  const [permission, setPermission] = useState<Permission>(readPermission);
  const [storedNotify, setStoredNotify] = useState(() => parseSwitch(read(KEYS.notify)));
  const [storedSound, setStoredSound] = useState(() => parseSwitch(read(KEYS.sound)));
  const [promptDismissed, setPromptDismissed] = useState(() => read(KEYS.prompt) === 'dismissed');
  const audioRef = useRef<AudioContext | null>(null);
  const notificationsOn = storedNotify === true && permission === 'granted';
  const soundOn = isSoundOn({ stored: storedSound, notificationsOn });

  // Browsers start audio only from a user gesture: make or wake the context inside one.
  const unlockAudio = useCallback(() => {
    if (audioRef.current === null && 'AudioContext' in window) {
      audioRef.current = new AudioContext();
    }
    audioRef.current?.resume().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!soundOn) {
      return undefined;
    }
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [soundOn, unlockAudio]);

  const setNotify = (on: boolean) => {
    write({ key: KEYS.notify, value: on ? 'on' : 'off' });
    setStoredNotify(on);
  };

  return {
    permission,
    notificationsOn,
    soundOn,
    promptDismissed,
    audio: () => audioRef.current,
    enable: () => {
      unlockAudio();
      if (!('Notification' in window)) {
        setPermission('unsupported');
        return;
      }
      Notification.requestPermission().then(
        (result) => {
          setPermission(result);
          setNotify(result === 'granted');
        },
        () => {
          setPermission(readPermission());
        },
      );
    },
    disable: () => {
      setNotify(false);
    },
    setSound: (on) => {
      unlockAudio();
      write({ key: KEYS.sound, value: on ? 'on' : 'off' });
      setStoredSound(on);
    },
    dismissPrompt: () => {
      write({ key: KEYS.prompt, value: 'dismissed' });
      setPromptDismissed(true);
    },
  };
};
