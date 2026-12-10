import { type ReactNode } from 'react';

export { Icon } from './icon';

export const REPO = 'https://github.com/helderberto/sandwright';

export function Arrow() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  );
}

export function Logo() {
  return (
    <a className="nav__logo" href="#top">
      <img src="/brand/mark.svg" alt="" width="28" height="28" />
      <span className="wordmark">sandwright</span>
    </a>
  );
}

interface TermProps {
  readonly children: string;
}

const TONE = /\[(dim|ok|warn|bad):([^\]]*)\]/;

const tones = (text: string): readonly ReactNode[] => {
  const parts = text.split(/(\[(?:dim|ok|warn|bad):[^\]]*\])/);
  const starts = parts.map((_, index) => parts.slice(0, index).join('').length);
  return parts.map((part, index) => {
    const match = TONE.exec(part);
    return match ? (
      <span className={match[1]} key={starts[index]}>
        {match[2]}
      </span>
    ) : (
      part
    );
  });
};

export function Term({ children }: TermProps) {
  return <pre className="sw-term">{tones(children)}</pre>;
}

interface StepProps {
  readonly children: ReactNode;
  readonly wait?: boolean;
}

export function Step({ children, wait }: StepProps) {
  return (
    <div className="sw-step">
      <i data-wait={wait ? '' : undefined}>{wait ? '!' : '✓'}</i>
      <span>{children}</span>
    </div>
  );
}
