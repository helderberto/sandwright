import type { IconName } from './icon';
import { Icon, Term } from './parts';

interface Setting {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
  readonly snippet: string;
  readonly label: string;
}

const SETTINGS: readonly Setting[] = [
  {
    icon: 'agent',
    title: 'Pick the coding agent',
    text: 'Claude Code is the default. Codex runs with the same sandbox, per run or in your config.',
    snippet: '$ sandwright run \\\n    --agent codex',
    label: 'Run with the Codex agent',
  },
  {
    icon: 'limits',
    title: 'Set the agents’ budget',
    text: 'Cap the batch, the runs at once and each project’s agent time per day.',
    snippet: '$ sandwright run \\\n    --parallel 3 \\\n    --budget 2h',
    label: 'Run with a budget and a parallel limit',
  },
  {
    icon: 'running',
    title: 'Keep agents watching your issues',
    text: 'sandwright watch covers every project you list and starts the issues you label.',
    snippet: '$ sandwright watch add \\\n    ~/work/storefront',
    label: 'Add a project to the watch',
  },
  {
    icon: 'sandbox',
    title: 'Check your sandbox setup',
    text: 'doctor checks Node, the sandbox, the agent login and your config. Each problem comes with a fix.',
    snippet: '$ sandwright doctor',
    label: 'The doctor command',
  },
];

export function Setup() {
  return (
    <section className="section" id="setup" aria-labelledby="setup-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="setup-h">
            Pick the agents and the limits.{' '}
            <span className="muted">Set per machine or per project.</span>
          </h2>
        </div>
        <div className="grid setup">
          {SETTINGS.map((setting) => (
            <article className="card card--row card--open span-6" key={setting.title}>
              <h3>
                <Icon name={setting.icon} />
                {setting.title}
              </h3>
              <p>{setting.text}</p>
              <div className="panel panel--inset">
                <div className="stage">
                  <div className="at-rise fit">
                    <Term>{setting.snippet}</Term>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Install() {
  return (
    <section className="section" id="install" aria-labelledby="install-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="install-h">
            Install sandwright from a clone.{' '}
            <span className="muted">Four steps to a first run.</span>
          </h2>
        </div>
        <div className="grid install-grid">
          <div className="span-6 panel panel--inset install-panel">
            <Term>
              {
                '[dim:# 1. install]\ngit clone https://github.com/helderberto/sandwright.git\ncd sandwright && npm ci \\\n  && npm run dashboard:build && npm link\n\n[dim:# 2. give the agents a login]\nclaude setup-token\n\n[dim:# 3. check, then set up a repo]\nsandwright doctor\ncd my-app && sandwright init\n\n[dim:# 4. run]\nsandwright run --issues'
              }
            </Term>
          </div>
          <div className="span-6 start-7 stack-5">
            <p className="t-lead">
              You need Node 24.14 or later, Claude Code, and a sandbox. macOS 14 or later has one
              built in.
            </p>
            <Term>
              {
                '[ok:done]        dark-mode.md  sandwright/dark-mode-20261203-2210  3 commits\n[warn:incomplete]  search.md     sandwright/search-20261203-2210     1 commit\n[bad:failed]      fix-login.md  sandwright/fix-login-20261203-2210  budget exceeded'
              }
            </Term>
            <Term>
              {
                '[ok:✓] Sandbox: sandwright sandbox on bubblewrap 0.9.0\n[bad:✗] Agent login: no CLAUDE_CODE_OAUTH_TOKEN or ANTHROPIC_API_KEY found\n    Fix: run claude setup-token, then chmod 600 the env file\n[warn:!] gh: not signed in: needed only for --issues\n    Fix: gh auth login'
              }
            </Term>
            <a className="link" href="https://github.com/helderberto/sandwright#quick-start">
              Read the full quick start
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
