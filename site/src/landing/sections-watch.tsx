import { RunList } from './run-list';
import { RUNS } from './runs';
import { Step, Term } from './parts';

export function Dashboard() {
  return (
    <section className="section g2m" id="dashboard" aria-labelledby="dash-h">
      <div className="wrap">
        <div className="grid grid--top">
          <div className="section-head span-5">
            <h2 id="dash-h">
              See every agent run in the dashboard.{' '}
              <span className="muted">On your laptop or your phone.</span>
            </h2>
          </div>
          <div className="span-6 start-7 stack-4">
            <p>
              Pair a phone with a one-time code. Reach the dashboard from anywhere through
              Cloudflare Tunnel or Tailscale, read-only.
            </p>
            <a className="link" href="/docs/dashboard/">
              Read the dashboard guide
            </a>
          </div>
        </div>
        <div
          className="ui app"
          role="img"
          aria-label="The dashboard: the batch's runs on the left, and the open run on the right with its phase, the check running and its log"
        >
          <div className="app__pane app__pane--list" aria-hidden="true">
            <div className="sw-win">
              <div className="sw-win__bar">
                <img src="/brand/mark-dark.svg" alt="" />
                <b>SANDWRIGHT</b>
                <span>Runs</span>
              </div>
              <div className="sw-body">
                <RunList runs={RUNS} />
              </div>
            </div>
          </div>
          <div className="app__pane" aria-hidden="true">
            <div className="sw-card__row">
              <span className="sw-card__title">#212 Cart totals round per line, not per order</span>
              <span className="sw-chip sw-chip--running">Running</span>
            </div>
            <div className="sw-phase">
              <span data-on>Setting up</span>
              <span data-on>Working</span>
              <span data-now>Checking</span>
              <span>Reviewing</span>
            </div>
            <Term>
              {
                '[dim:checking · npm test, 2 of 3]\n[ok:✓] typecheck\n[ok:✓] lint\n[warn:…] npm test\n[dim:3 commits on sandwright/212-cart-totals-20261207-1400]'
              }
            </Term>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Review() {
  return (
    <section className="section" id="review" aria-labelledby="review-h">
      <div className="wrap">
        <div className="grid grid--top fill">
          <div className="span-6">
            <div className="section-head">
              <h2 id="review-h">
                Review what the agents merged. <span className="muted">In the morning.</span>
              </h2>
            </div>
            <ul className="rows review-rows">
              <li>
                <span className="rows__name">A review on the pull request</span>
                <p>
                  The reviewer agent comments on the lines it questions. The author agent answers
                  each comment and resolves the ones it fixed.
                </p>
              </li>
              <li>
                <span className="rows__name">A report at the hour you pick</span>
                <p>
                  <code>sandwright watch</code> sends one report a day to the dashboard, your phone
                  and a pinned issue.
                </p>
              </li>
              <li>
                <span className="rows__name">Questions land on the issue</span>
                <p>
                  A blocked run posts the agent&rsquo;s question on its issue. Reply there, from any
                  device, and the run continues with your answer.
                </p>
              </li>
            </ul>
            <p>
              <a className="link" href="/docs/human-in-the-loop/#the-morning-report">
                Read about the morning report
              </a>
            </p>
          </div>
          <div className="span-6 start-7 stack-5 review-cards">
            <div
              className="sw-card"
              role="img"
              aria-label="A morning report, in order: needs you, merged, reverted, flaky tests, estimated cost, first-try rate"
            >
              <div className="sw-card__row">
                <span className="sw-card__title">Morning report</span>
                <span className="sw-chip">Last 24 hours</span>
              </div>
              <Step wait>
                <b>Needs you</b>: runs that ended short
              </Step>
              <Step>
                <b>Merged</b>, with each pull request&rsquo;s link
              </Step>
              <Step>
                <b>Reverted</b>: merges that turned main red
              </Step>
              <Step>
                <b>Flaky tests</b>, <b>estimated cost</b> and the <b>first-try rate</b>
              </Step>
            </div>
            <div
              className="sw-card"
              role="img"
              aria-label="A review comment from the reviewer agent and the author agent's answer"
            >
              <div className="sw-card__row">
                <span className="sw-card__title">Reviewer (agent)</span>
                <span className="sw-chip sw-chip--incomplete">Changes requested</span>
              </div>
              <div className="sw-step">
                <span>src/cart/totals.ts: the empty cart has no test.</span>
              </div>
              <div className="sw-step">
                <span>
                  <b>Author (agent)</b>: fixed, test added in the next push.
                </span>
              </div>
            </div>
            <div className="sw-card">
              <div className="sw-card__row">
                <span className="sw-card__title">#214 Expired coupons still apply</span>
                <span className="sw-label">sandwright-blocked</span>
              </div>
              <div className="sw-step">
                <span>
                  <b>Agent question</b>: should gift cards keep working past their expiry?
                </span>
              </div>
              <div className="sw-step">
                <span>Reply on the issue to continue the run.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
