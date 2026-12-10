import { ArrowIcon } from '@/layout/icons';
import { vars } from '@/layout/css-vars';
import { Section } from './section';

const RULES = [
  ['✓', 'writes', 'its worktree, private home and tmp, own branch'],
  ['✓', 'network', 'your allowlist, plus named host ports such as Postgres'],
  ['✕', 'read-only', 'main and every other branch'],
  ['◆', 'limits', 'CPU and memory caps, enforced on Linux'],
] as const;

const OUTSIDE = ['your home folder', 'SSH keys', 'other repos', 'shell variables'] as const;

function Diagram() {
  return (
    <svg
      className="walls"
      viewBox="0 0 680 480"
      role="img"
      aria-label="Diagram of the sandbox: a rounded outline with one opening. Inside are the agent, its worktree and its private home. Traffic leaves only through the opening, to an allowlist. Outside and out of reach: your home folder, SSH keys, other repos, shell variables, main and other branches."
    >
      <path
        className="drawp w-wall"
        pathLength="1"
        style={vars({ '--d': '0.2s' })}
        d="M330 40 H110 Q60 40 60 90 V390 Q60 440 110 440 H370 Q420 440 420 390 V150"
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
      <circle className="w-agent" cx="250" cy="236" r="13" />
      <circle className="pulse w-halo" cx="250" cy="236" r="18" />
      <text className="w-text" x="250" y="274" textAnchor="middle">
        agent
      </text>
      <path className="w-out" d="M270 226 C340 190 400 110 440 70 L500 56" />
      <rect className="w-box w-allow" x="500" y="30" width="150" height="52" rx="6" />
      <text className="w-text" x="575" y="52" textAnchor="middle">
        allowlist
      </text>
      <text className="w-dim" x="575" y="70" textAnchor="middle">
        the only way out
      </text>
      {OUTSIDE.map((item, index) => (
        <text key={item} className="w-dim" x="450" y={230 + index * 26}>
          ✕ {item}
        </text>
      ))}
      <text className="w-dim" x="450" y="350">
        ✕ main, other branches
      </text>
    </svg>
  );
}

export function Walls() {
  return (
    <Section
      id="walls"
      index={3}
      label="The walls"
      spec="outline draws once, .6s; the dot pulses slowly"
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
