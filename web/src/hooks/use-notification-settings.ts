import { useCallback, useEffect, useRef, useState } from 'react';

import { isSoundOn, parseSwitch } from '@/lib/notify';
import { readStored, store } from '@/lib/storage';

export type Permission = NotificationPermission | 'unsupported';

// What a notification is about: a run needing attention, or runs and batches finishing.
export type NotifyKind = 'attention' | 'batches';

const KEYS = {
  notify: 'sandwright:notifications',
  attention: 'sandwright:notify-attention',
  batches: 'sandwright:notify-batches',
  sound: 'sandwright:sound',
  prompt: 'sandwright:notify-prompt',
} as const;

type Kinds = Readonly<Record<NotifyKind, boolean>>;

const BOTH: readonly NotifyKind[] = ['attention', 'batches'];

const readPermission = (): Permission =>
  'Notification' in window ? Notification.permission : 'unsupported';

// Before kinds, one switch turned both on: it still counts until a kind is set on its own.
const readKinds = (): Kinds => {
  const both = parseSwitch(readStored(KEYS.notify)) === true;
  return {
    attention: parseSwitch(readStored(KEYS.attention)) ?? both,
    batches: parseSwitch(readStored(KEYS.batches)) ?? both,
  };
};

export interface NotificationSettings {
  readonly permission: Permission;
  // Any kind on, with the browser's permission.
  readonly notificationsOn: boolean;
  readonly attentionOn: boolean;
  readonly batchesOn: boolean;
  readonly soundOn: boolean;
  readonly promptDismissed: boolean;
  readonly audio: () => AudioContext | null;
  // Every kind on, or off.
  readonly enable: () => void;
  readonly disable: () => void;
  readonly setKind: (kind: NotifyKind, on: boolean) => void;
  readonly setSound: (on: boolean) => void;
  readonly dismissPrompt: () => void;
}

export const useNotificationSettings = (): NotificationSettings => {
  const [permission, setPermission] = useState<Permission>(readPermission);
  const [kinds, setKinds] = useState<Kinds>(readKinds);
  const [storedSound, setStoredSound] = useState(() => parseSwitch(readStored(KEYS.sound)));
  const [promptDismissed, setPromptDismissed] = useState(
    () => readStored(KEYS.prompt) === 'dismissed',
  );
  const audioRef = useRef<AudioContext | null>(null);
  const granted = permission === 'granted';
  const attentionOn = granted && kinds.attention;
  const batchesOn = granted && kinds.batches;
  const notificationsOn = attentionOn || batchesOn;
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

  const saveKinds = (names: readonly NotifyKind[], on: boolean) => {
    names.forEach((kind) => {
      store({ key: KEYS[kind], value: on ? 'on' : 'off' });
    });
    setKinds((current) => ({ ...current, ...Object.fromEntries(names.map((kind) => [kind, on])) }));
  };

  // Asks the browser only when it hasn't granted permission yet.
  const turnOn = (names: readonly NotifyKind[]) => {
    unlockAudio();
    if (!('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    if (Notification.permission === 'granted') {
      setPermission('granted');
      saveKinds(names, true);
      return;
    }
    Notification.requestPermission().then(
      (result) => {
        setPermission(result);
        saveKinds(names, result === 'granted');
      },
      () => {
        setPermission(readPermission());
      },
    );
  };

  return {
    permission,
    notificationsOn,
    attentionOn,
    batchesOn,
    soundOn,
    promptDismissed,
    audio: () => audioRef.current,
    enable: () => {
      turnOn(BOTH);
    },
    disable: () => {
      saveKinds(BOTH, false);
    },
    setKind: (kind, on) => {
      if (on) {
        turnOn([kind]);
      } else {
        saveKinds([kind], false);
      }
    },
    setSound: (on) => {
      unlockAudio();
      store({ key: KEYS.sound, value: on ? 'on' : 'off' });
      setStoredSound(on);
    },
    dismissPrompt: () => {
      store({ key: KEYS.prompt, value: 'dismissed' });
      setPromptDismissed(true);
    },
  };
};
