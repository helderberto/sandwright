import { useEffect, useEffectEvent } from 'react';

import { actionFor, type ShortcutAction } from '@/lib/shortcuts';

export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('input, textarea, select'));

const isControl = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  target.closest('button, a[href], [role="button"], [role="menuitem"], [role="tab"]') !== null;

// One window listener for every shortcut; `onAction` returns false to let the key through.
export const useShortcuts = (onAction: (action: ShortcutAction) => boolean): void => {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented) {
      return;
    }
    const action = actionFor({
      key: event.key,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      typing: isTyping(event.target),
      onControl: isControl(event.target),
    });
    if (action !== null && onAction(action)) {
      event.preventDefault();
    }
  });

  useEffect(() => {
    window.addEventListener('keydown', handle);
    return () => {
      window.removeEventListener('keydown', handle);
    };
  }, []);
};
