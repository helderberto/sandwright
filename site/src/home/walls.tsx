import { ArrowIcon } from '@/layout/icons';
import { vars } from '@/layout/css-vars';
import { Section } from './section';

const RULES = [
  ['✓', 'writes', 'its worktree, private home and tmp, own branch'],
  ['✓', 'network', 'your allowlist, plus named host ports such as Postgres'],
  ['✕', 'read-only', 'main and every other branch'],
  ['◆', 'limits', 'CPU and memory caps, enforced on Linux'],
] as const;

const OUTSIDE = [
  'your home folder, SSH keys, other repos',
  'shell variables, main and other branches',
  'GitHub: pushes and PRs run on your host',
] as const;

function Diagram() {
  return (
    <svg
      className="walls"
      viewBox="0 0 560 480"
      role="img"
      aria-label="Diagram of the sandbox: a rounded outline with one opening. Inside are the agent, its worktree and its private home. Traffic leaves only through the opening, to an allowlist. Outside and out of reach: your home folder, SSH keys, other repos, shell variables, main and other branches."
    >
      <defs>
        <marker
          id="wa"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path className="w-arrow" d="M0 0 10 5 0 10z" />
        </marker>
      </defs>
      <path
        className="drawp w-wall"
        pathLength="1"
        style={vars({ '--d': '0.2s' })}
        d="M330 70 H110 Q70 70 70 110 V350 Q70 390 110 390 H430 Q470 390 470 350 V170"
      />
      <rect className="w-box" x="104" y="108" width="170" height="52" rx="6" />
      <text className="w-text" x="189" y="130" textAnchor="middle">
        worktree
      </text>
      <text className="w-dim" x="189" y="148" textAnchor="middle">
        writes
      </text>
      <rect className="w-box" x="104" y="318" width="210" height="48" rx="6" />
      <text className="w-text" x="209" y="339" textAnchor="middle">
        private home and tmp
      </text>
      <text className="w-dim" x="209" y="356" textAnchor="middle">
        writes
      </text>
      <circle className="w-agent" cx="280" cy="236" r="13" />
      <circle className="pulse w-halo" cx="280" cy="236" r="18" />
      <text className="w-text" x="280" y="274" textAnchor="middle">
        agent
      </text>
      <path className="w-out" d="M296 226 C380 200 430 130 505 84" markerEnd="url(#wa)" />
      <text className="w-muted" x="400" y="52" textAnchor="middle">
        allowlist only after setup
      </text>
      {OUTSIDE.map((line, index) => (
        <text key={line} className="w-muted" x="70" y={428 + index * 20}>
          <tspan className="w-no">✕</tspan> {line}
        </text>
      ))}
    </svg>
  );
}

export function Walls() {
  return (
    <Section
      id="walls"
      index={3}
      label="The walls"
      title="The agent sees only what you hand it."
      flip
    >
      <div className="split split--walls">
        <Diagram />
        <div className="stack">
          <p className="lede">
            No permission prompts, because the sandbox is the boundary. Seatbelt on macOS,
            Bubblewrap on Linux. Setup reaches public hosts. After that, checks and the agent reach
            only an allowlist you set.
          </p>
          <dl className="rules">
            {RULES.map(([glyph, name, text]) => (
              <div key={name} className="rules__row">
                <dt>
                  <span aria-hidden="true">{glyph}</span> {name}
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <a className="row-link" href="/docs/sandbox-and-safety/">
            Read sandbox and safety
            <span className="arr" aria-hidden="true">
              <ArrowIcon />
            </span>
          </a>
        </div>
      </div>
    </Section>
  );
}
