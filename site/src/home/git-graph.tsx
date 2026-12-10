import { vars } from '@/layout/css-vars';
import { Section } from './section';

interface Branch {
  readonly tone: 'needs' | 'merged' | 'running' | 'queued';
  readonly path: string;
  readonly delay: number;
  readonly dots: readonly number[][];
}

const BRANCHES: readonly Branch[] = [
  {
    tone: 'needs',
    path: 'M100 50 C125 50 125 230 155 230 H560',
    delay: 0.4,
    dots: [
      [210, 230],
      [290, 230],
      [370, 230],
      [450, 230],
    ],
  },
  {
    tone: 'merged',
    path: 'M180 50 C205 50 205 170 235 170 H470 C500 170 495 50 525 50',
    delay: 0.7,
    dots: [
      [290, 170],
      [350, 170],
      [410, 170],
    ],
  },
  {
    tone: 'merged',
    path: 'M250 50 C270 50 270 110 300 110 H370 C395 110 390 50 410 50',
    delay: 0.9,
    dots: [[330, 110]],
  },
  { tone: 'queued', path: 'M620 50 C645 50 645 170 675 170 H760', delay: 1.6, dots: [] },
  {
    tone: 'running',
    path: 'M700 50 C725 50 725 110 755 110 H940',
    delay: 1.8,
    dots: [
      [800, 110],
      [860, 110],
    ],
  },
];

const LABELS = [
  { x: 300, y: 132, name: 'dark-mode', tone: 'merged', text: 'merged' },
  { x: 250, y: 192, name: 'search', tone: 'merged', text: 'merged' },
  {
    x: 166,
    y: 266,
    name: 'fix-login',
    tone: 'needs',
    text: 'needs you: tests fail the same way on main',
  },
  { x: 770, y: 132, name: 'export-csv', tone: 'running', text: 'running' },
  { x: 688, y: 198, name: 'rate-limit', tone: 'queued', text: 'queued' },
] as const;

export function GitGraph() {
  return (
    <Section
      id="how"
      index={2}
      label="How a run works"
      spec="branches draw from main in sequence, .6s each; dots fill as checks pass; loops every 4.8s, pausable"
      title="Each task gets its own branch. Only proven work reaches main."
      aside="A run starts clean in its own sandbox, worktree and branch. The agent works in passes until your checks and a reviewer agree."
      pausable
    >
      <p className="dim-line" aria-hidden="true">
        <span className="ln" />
        <span>one run, one branch</span>
        <span className="ln" />
      </p>
      <div className="scroll-x">
        <svg
          className="graph"
          data-loop
          viewBox="0 0 1100 290"
          role="img"
          aria-label="Git graph: main with five runs branching off. dark-mode and search merge back, fix-login stops and needs you, export-csv is running, rate-limit is queued."
        >
          <path className="drawp g-main" pathLength="1" d="M30 50 H1070" />
          {BRANCHES.map(({ tone, path, delay, dots }) => (
            <g key={path} className={`g-${tone}`}>
              <path
                className="drawp g-line"
                pathLength="1"
                style={vars({ '--d': `${delay}s` })}
                d={path}
              />
              {dots.map(([x, y], index) => (
                <circle
                  key={`${x}`}
                  className="popin g-dot"
                  style={vars({ '--d': `${delay + 0.7 + index * 0.25}s` })}
                  cx={x}
                  cy={y}
                  r="5.5"
                />
              ))}
            </g>
          ))}
          <path
            className="popin g-needs g-fill"
            style={vars({ '--d': '2s' })}
            d="M560 218 572 230 560 242 548 230Z"
          />
          <circle className="g-queued g-ring" cx="772" cy="170" r="7" />
          <circle className="g-running g-fill" cx="940" cy="110" r="7" />
          <circle className="pulse g-running g-halo" cx="940" cy="110" r="12" />
          <circle
            className="popin g-merged g-fill"
            style={vars({ '--d': '2.2s' })}
            cx="410"
            cy="50"
            r="7"
          />
          <circle
            className="popin g-merged g-fill"
            style={vars({ '--d': '2.7s' })}
            cx="525"
            cy="50"
            r="7"
          />
          <circle className="g-head" cx="1070" cy="50" r="5" />
          <text className="g-text g-dim" x="30" y="28">
            main
          </text>
          {LABELS.map(({ x, y, name, tone, text }) => (
            <text key={name} className="g-text" x={x} y={y}>
              {name} <tspan className={`g-${tone}-text`}>{text}</tspan>
            </text>
          ))}
        </svg>
      </div>
      <div className="trio">
        {[
          [
            'Start clean',
            'Every run gets a sandbox, a worktree and a branch named sandwright/task-time. Runs never share files.',
          ],
          [
            'Prove it',
            'Your checks run in the sandbox. A failure goes back to the agent with another pass.',
          ],
          [
            'Get a second read',
            'A read-only agent reviews the diff against the task. After 2 rounds without approval, the run stops and asks you.',
          ],
        ].map(([title, text]) => (
          <div key={title} className="dc">
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
