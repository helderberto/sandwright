import { Step, Term } from './parts';

export function How() {
  return (
    <section className="section" id="how" aria-labelledby="how-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="how-h">
            Agents take an issue to a merged pull request.{' '}
            <span className="muted">No prompts in between.</span>
          </h2>
        </div>
        <div className="grid steps">
          <article className="card card--row card--open">
            <h3>Label issues for agents</h3>
            <p>
              Add <code>agent-ready</code> to an issue. sandwright reads it with <code>gh</code> on
              your machine and skips any issue with an open blocker.
            </p>
            <div
              className="panel panel--inset"
              role="img"
              aria-label="Three issues, two labelled agent-ready"
            >
              <div className="stage">
                <div className="at-rise fit">
                  <div className="sw-card" aria-hidden="true">
                    <div className="sw-card__row">
                      <span className="sw-card__title">#212 Cart totals round per line</span>
                      <span className="sw-label">agent-ready</span>
                    </div>
                    <div className="sw-step">
                      <span>
                        <b>#214</b> Expired coupons still apply
                      </span>
                      <span className="sw-label">agent-ready</span>
                    </div>
                    <div className="sw-step">
                      <span>
                        <b>#216</b> Redesign the account page
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
          <article className="card card--row card--open">
            <h3>Run agents side by side</h3>
            <p>
              Each run gets its own sandbox, worktree and branch. You set how many run at once and
              how long the batch may take.
            </p>
            <div
              className="panel panel--inset"
              role="img"
              aria-label="The run command with parallel and budget options"
            >
              <div className="stage">
                <div className="at-rise fit">
                  <Term>
                    {'$ sandwright run \\\n    --issues \\\n    --parallel 3 \\\n    --budget 2h'}
                  </Term>
                </div>
              </div>
            </div>
          </article>
          <article className="card card--row card--open">
            <h3>Land what agents finish</h3>
            <p>
              Your <code>typecheck</code> and <code>test</code> scripts run when the agent says it
              is done. A reviewer reads the diff, and approved runs merge.
            </p>
            <div
              className="panel panel--inset"
              role="img"
              aria-label="Checks passed, reviewer approved, pull request merged"
            >
              <div className="stage">
                <div className="at-rise fit">
                  <div className="sw-card" aria-hidden="true">
                    <div className="sw-card__row">
                      <span className="sw-card__title">#208 Search filters</span>
                      <span className="sw-chip sw-chip--done">Landed</span>
                    </div>
                    <Step>
                      <b>typecheck</b> and <b>npm test</b> pass
                    </Step>
                    <Step>
                      Reviewer <b>approves</b> the diff
                    </Step>
                    <Step>
                      Pull request <b>merged</b>, issue closed
                    </Step>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export function Statement() {
  return (
    <section className="section" data-moment="letters-assemble" aria-labelledby="walls-h">
      <div className="wrap">
        <h2 id="walls-h" className="mo-la__type">
          Walls, not prompts
        </h2>
        <p className="mo-la__sub">
          An agent that can run anything can read your SSH keys. In sandwright it cannot see them,
          so it never has to ask.
        </p>
        <p>
          <a className="link" href="#sandbox">
            See how the walls work
          </a>
        </p>
      </div>
    </section>
  );
}

export function Sandbox() {
  return (
    <section
      className="section ground-inverse"
      id="sandbox"
      data-moment="iris-opens"
      data-moment-opts='{"from": "base"}'
      aria-labelledby="sandbox-h"
    >
      <div className="wrap">
        <div className="grid grid--top fill">
          <div className="span-6">
            <div className="section-head">
              <h2 id="sandbox-h">
                Seatbelt on macOS, Bubblewrap on Linux.{' '}
                <span className="muted">Every agent runs inside the sandbox.</span>
              </h2>
            </div>
            <ul className="rows sandbox-rows">
              <li>
                <span className="rows__name">Its own worktree</span>
                <p>
                  The agent writes only there. Your home folder, SSH keys and logins stay hidden.
                </p>
              </li>
              <li>
                <span className="rows__name">A network allowlist</span>
                <p>
                  Setup runs with the network open. After it, a proxy lets through only the hosts
                  you list.
                </p>
              </li>
              <li>
                <span className="rows__name">CPU and memory limits</span>
                <p>
                  Linux enforces both. macOS lowers the run&rsquo;s priority and does not cap
                  memory.
                </p>
              </li>
              <li>
                <span className="rows__name">Observe, then enforce</span>
                <p>
                  Observe mode logs every host a run reached, so a few nights build the list. Switch
                  to enforce once it holds.
                </p>
              </li>
            </ul>
            <p>
              <a className="link" href="/docs/sandbox-and-safety/">
                Read what the sandbox stops
              </a>
            </p>
          </div>
          <div className="span-6 start-7 stack-5 sandbox-side">
            <div className="sw-card">
              <span className="sw-card__title">One run, three phases</span>
              <Step>
                <b>Setup</b> runs with the network open
              </Step>
              <Step>
                <b>Checks and agent</b> reach only the allowed hosts
              </Step>
              <Step wait>
                <b>Any other host</b> gets a 403 and lands in the run&rsquo;s log
              </Step>
            </div>
            <Term>
              {
                '{\n  "defaults": {\n    "cpuQuota": 200,\n    "memoryMax": "4G"\n  },\n  "network": {\n    "allow": [\n      "registry.npmjs.org"\n    ],\n    "mode": "enforce"\n  }\n}'
              }
            </Term>
          </div>
        </div>
      </div>
    </section>
  );
}
