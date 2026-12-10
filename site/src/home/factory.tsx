import { vars } from '@/layout/css-vars';
import { Section } from './section';
import { Status } from './status';

const STATIONS = ['label', 'run', 'check', 'review', 'merge'] as const;

function Pipeline() {
  return (
    <svg
      className="pipeline"
      data-loop
      viewBox="0 0 1100 120"
      role="img"
      aria-label="Pipeline: label, run, check, review, merge."
    >
      <path
        className="drawp p-line"
        pathLength="1"
        style={vars({ '--d': '0.2s' })}
        d="M80 50 H1020"
      />
      {STATIONS.map((name, index) => (
        <g key={name}>
          <circle
            className="popin p-station"
            style={vars({ '--d': `${0.6 + index * 0.4}s` })}
            cx={80 + index * 235}
            cy="50"
            r="12"
          />
          <text className="p-text" x={80 + index * 235} y="95" textAnchor="middle">
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Attention() {
  return (
    <div className="win win--sm" role="group" aria-label="Dashboard">
      <div className="win__head" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>sandwright dashboard</span>
      </div>
      <div className="dash">
        <h3 className="eyebrow">Needs attention</h3>
        <div className="dash__card">
          <Status status="needs you" />
          <p>
            <span className="m-dim">#44</span> fix-login
          </p>
          <p className="m-dim">tests fail the same way on main</p>
          <div className="dash__actions">
            <span className="chip">Continue</span>
            <span className="chip">Retry</span>
          </div>
        </div>
        <h3 className="eyebrow">Running</h3>
        <ul className="dash__list">
          <li>
            <span>search</span>
            <Status status="running" />
          </li>
          <li>
            <span>export-csv</span>
            <Status status="running" />
          </li>
          <li>
            <span>dark-mode</span>
            <Status status="merged" />
          </li>
        </ul>
      </div>
    </div>
  );
}

export function Factory() {
  return (
    <Section
      id="loop"
      index={4}
      label="The factory loop"
      spec="line draws .6s, stations fill in turn; loops every 4.8s, pausable"
      title="Label an issue. It runs, gets checked, reviewed and merged."
      pausable
    >
      <div className="scroll-x">
        <Pipeline />
      </div>
      <div className="split split--loop">
        <Attention />
        <div className="stack">
          <h3 className="h3">Keep it going. Check it from your phone.</h3>
          <p className="lede">
            A watch keeps picking up issues across every project you add, and a login service
            resumes it after a restart. On your Wi-Fi, a paired phone can continue, retry or resolve
            a run. Through Cloudflare Access or Tailscale Serve, remote access stays read-only.
          </p>
          <pre className="code">
            <code>
              <span className="m-dim">$</span> sandwright watch add ~/code/my-app{'\n'}
              <span className="m-dim">$</span> sandwright service install{'\n'}
              <span className="m-dim">$</span> sandwright dashboard --lan
            </code>
          </pre>
        </div>
      </div>
    </Section>
  );
}
