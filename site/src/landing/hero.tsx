import { RunList } from './run-list';
import { RUNS } from './runs';
import { Arrow, Step } from './parts';

export function Hero() {
  return (
    <section className="hero hero--collage" data-enter aria-labelledby="hero-h">
      <div className="wrap">
        <div className="hero-text grid hero__grid">
          <div className="hero__text span-5">
            <h1 id="hero-h">Coding agents that clear your backlog overnight</h1>
            <p className="hero__lead">
              sandwright runs Claude Code or Codex on your GitHub issues, several at a time, each in
              its own sandbox and branch. Your checks decide what lands.
            </p>
            <div className="btn-row">
              <a className="btn btn--primary" href="#install">
                Install sandwright
                <Arrow />
              </a>
              <a className="btn btn--secondary" href="/docs/">
                Read the docs
              </a>
            </div>
            <code className="hero__term">$ sandwright doctor</code>
            <p className="hero__proof">Open source, MIT licensed. macOS 14 or later, or Linux.</p>
          </div>
          <div
            className="hero__art span-6 start-7"
            role="img"
            aria-label="The sandwright dashboard: five runs in one batch, two running, one done, one failed and one queued, with a card showing the checks of the run that is running"
          >
            <div className="ly-piece ly-piece--main sw-win" aria-hidden="true">
              <div className="sw-win__bar">
                <img src="/brand/mark-dark.svg" alt="" />
                <b>sandwright</b>
                <span>Runs</span>
              </div>
              <div className="sw-body">
                <div className="sw-tiles">
                  <div className="sw-tile">
                    <span className="sw-tile__label">
                      <i />
                      Running
                    </span>
                    <b>2</b>
                    <small>longest 58m 00s</small>
                  </div>
                  <div className="sw-tile">
                    <span className="sw-tile__label">Queued</span>
                    <b>1</b>
                    <small>waiting for a slot</small>
                  </div>
                  <div className="sw-tile sw-tile--alert">
                    <span className="sw-tile__label">Needs attention</span>
                    <b>1</b>
                    <small>1 failed</small>
                  </div>
                </div>
                <RunList runs={RUNS} />
              </div>
            </div>
            <div className="ly-piece ly-piece--note sw-card" aria-hidden="true" data-ly-steps="700">
              <div className="sw-card__row">
                <span className="sw-card__title">#208 Search filters</span>
                <span className="sw-chip sw-chip--done" data-step data-step-at="4">
                  Landed
                </span>
              </div>
              <div data-step>
                <Step>
                  <b>typecheck</b> passed
                </Step>
              </div>
              <div data-step>
                <Step>
                  <b>npm test</b> passed
                </Step>
              </div>
              <div data-step>
                <Step>
                  Reviewer <b>approved</b>
                </Step>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
