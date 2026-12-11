import { Fragment } from 'react';

import { Kbd } from './kbd';

const HINTS = [
  { keys: ['j', 'k'], label: 'move' },
  { keys: ['enter'], label: 'open' },
  { keys: ['/'], label: 'search' },
] as const;

interface KeyHintsProps {
  readonly message: string | null;
  readonly onHelp: () => void;
}

// Desktop with a fine pointer only: phones and tablets have no keyboard to hint at.
export const KeyHints = ({ message, onHelp }: KeyHintsProps) => (
  <div className="fixed inset-x-0 bottom-0 z-30 hidden border-t bg-background/90 backdrop-blur-sm md:block pointer-coarse:hidden">
    <div className="mx-auto flex h-9 max-w-page items-center gap-4 px-6 text-xs text-muted-foreground">
      {HINTS.map((hint) => (
        <span key={hint.label} className="flex items-center gap-1.5">
          {hint.keys.map((key, index) => (
            <Fragment key={key}>
              {index > 0 ? '/' : null}
              <Kbd>{key}</Kbd>
            </Fragment>
          ))}
          {hint.label}
        </span>
      ))}
      <button
        type="button"
        className="flex items-center gap-1.5 rounded-sm hover:text-foreground"
        aria-keyshortcuts="?"
        onClick={onHelp}
      >
        <Kbd>?</Kbd>
        help
      </button>
      <span role="status" className="ml-auto text-foreground">
        {message}
      </span>
    </div>
  </div>
);
