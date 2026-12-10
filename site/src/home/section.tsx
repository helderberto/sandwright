import { type ReactNode } from 'react';

import { PauseIcon } from '@/layout/icons';
import { STRINGS } from '@/strings';

interface SectionProps {
  readonly id: string;
  readonly index: number;
  readonly label: string;
  readonly spec: string;
  readonly title: string;
  readonly aside?: string;
  readonly pausable?: boolean;
  readonly flip?: boolean;
  readonly children: ReactNode;
}

const TOTAL = 5;

export function Section({
  id,
  index,
  label,
  spec,
  title,
  aside,
  pausable,
  flip,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      className={flip ? 'sec sec--flip rv' : 'sec rv'}
      aria-labelledby={`${id}-title`}
    >
      <div className="sec__frame" aria-hidden="true">
        <svg className="reg" width="22" height="22" viewBox="0 0 22 22">
          <circle cx="11" cy="11" r="5" fill="none" stroke="currentColor" />
          <path d="M11 0v22M0 11h22" stroke="currentColor" />
        </svg>
        <div className="title-block hide-m">
          <span>{label}</span>
          <span>
            {index}/{TOTAL}
          </span>
          <span className="title-block__spec">motion: {spec}</span>
        </div>
      </div>
      <div className="pad sec__body">
        <div className="sec__head">
          <div>
            <span className="eyebrow">{label}</span>
            <h2 id={`${id}-title`}>{title}</h2>
          </div>
          {aside === undefined ? null : <p className="lede">{aside}</p>}
        </div>
        {pausable === true ? (
          <div className="pause-row">
            <button type="button" className="pill mo-pause" data-pause aria-pressed="false">
              <PauseIcon />
              <span className="l-pause">{STRINGS.pause}</span>
              <span className="l-play">{STRINGS.resume}</span>
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}
