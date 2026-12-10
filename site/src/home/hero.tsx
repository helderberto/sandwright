import { ArrowIcon } from '@/layout/icons';
import { vars } from '@/layout/css-vars';
import { Mark } from '@/layout/mark';
import { STRINGS } from '@/strings';
import { PauseButton } from './pause-button';
import { type RunStatus, Status } from './status';

interface TerminalRun {
  readonly status: RunStatus;
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly then?: RunStatus;
}

const RUNS: readonly TerminalRun[] = [
  { status: 'merged', id: '#41', name: 'dark-mode', note: '3 commits' },
  { status: 'running', id: '#42', name: 'search', note: 'checks: pnpm test', then: 'merged' },
  { status: 'running', id: '#43', name: 'export-csv', note: 'reviewer reading the diff' },
  { status: 'needs you', id: '#44', name: 'fix-login', note: 'tests fail the same way on main' },
  { status: 'queued', id: '#45', name: 'rate-limit', note: 'waiting for a slot' },
];

const WORDS = STRINGS.heroTitle
  .split(' ')
  .map((word, index) => ({ word, key: `w${index}`, delay: `${index * 0.08}s` }));

function Terminal() {
  return (
    <div className="win" role="group" aria-label="Terminal: sandwright run --issues">
      <div className="win__head" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>my-app · sandwright run --issues</span>
      </div>
      <div className="win__body">
        <p className="win__cmd">
          <span className="type">
            <span className="m-dim">$</span> sandwright run --issues --parallel 3 --budget 2h
          </span>
        </p>
        <ul className="runs">
          {RUNS.map(({ status, id, name, note, then }, index) => (
            <li
              key={id}
              className="runs__row rowin"
              style={vars({ '--d': `${1.5 + index * 0.4}s` })}
            >
              {then === undefined ? (
                <Status status={status} />
              ) : (
                <span className="swap">
                  <span className="swap__a">
                    <Status status={status} />
                  </span>
                  <span className="swap__b">
                    <Status status={then} />
                  </span>
                </span>
              )}
              <span className="m-dim">{id}</span>
              <span className="runs__name">
                {name} <span className="m-dim">{note}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="win__foot" aria-hidden="true">
        <span>2 of 3 agents active · 1 queued</span>
        <span className="caret" />
      </p>
    </div>
  );
}

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="pad hero__grid">
        <div className="hero__copy">
          <Mark size={88} motion="intro" />
          <a className="pill" href="/docs/getting-started/">
            <span className="pill__dot" aria-hidden="true" />
            New: sandwright init sets up a whole project
            <span className="arr" aria-hidden="true">
              <ArrowIcon />
            </span>
          </a>
          <h1 id="hero-title">
            {WORDS.map(({ word, key, delay }) => (
              <span key={key}>
                <span className="hl" style={vars({ '--d': delay })}>
                  {word}
                </span>{' '}
              </span>
            ))}
          </h1>
          <p className="lede">{STRINGS.heroLine}</p>
          <div className="actions">
            <a className="btn btn-p" href="/docs/getting-started/">
              Get started
            </a>
            <a className="btn btn-s" href="/docs/">
              Read the docs
            </a>
          </div>
          <p className="m-spec">macOS and Linux · Seatbelt and Bubblewrap · MIT</p>
        </div>
        <div className="hero__card">
          <p className="dim-line" aria-hidden="true">
            <span className="ln" />
            <span>3 agents · 1 batch</span>
            <span className="ln" />
          </p>
          <Terminal />
          <div className="hero__pause">
            <PauseButton />
          </div>
        </div>
      </div>
    </section>
  );
}
