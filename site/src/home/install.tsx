import { INSTALL_COMMANDS } from '@/config';
import { STRINGS } from '@/strings';
import { Section } from './section';

const NEEDS = [
  ['Node', '24.14 or later'],
  ['Agent', 'Any supported coding agent'],
  ['macOS', '14 or later'],
  ['Linux', 'with Bubblewrap'],
] as const;

const GROUPS = [
  ['Issue trackers', ['GitHub today']],
  ['Coding agents', ['Claude Code', 'Codex']],
  [
    'Stacks',
    [
      'Node',
      'Bun',
      'Deno',
      'Go',
      'Rust',
      'Python',
      'Ruby',
      'Gradle',
      'Maven',
      'PHP',
      '.NET',
      'Elixir',
    ],
  ],
  ['Sandboxes', ['Seatbelt', 'Bubblewrap']],
] as const;

export function Install() {
  return (
    <Section
      id="install"
      index={5}
      label="Install"
      spec="lines type in once; the copy button confirms with a polite status"
      title="Install from a clone. It is not on npm."
    >
      <div className="split split--install">
        <div className="code-block" data-lang="terminal">
          <button type="button" className="copy" data-copy aria-label="Copy install commands">
            <span className="copy__a">{STRINGS.copy}</span>
            <span className="copy__b" aria-hidden="true">
              {STRINGS.copied}
            </span>
          </button>
          <pre className="code">
            <code>
              <span className="c"># install</span>
              {'\n'}
              {INSTALL_COMMANDS}
              {'\n'}
              <span className="c"># check, set up, run</span>
              {'\n'}sandwright doctor{'\n'}cd my-app && sandwright init{'\n'}sandwright run --issues
            </code>
          </pre>
          <p className="sr-only" role="status" data-copy-status />
        </div>
        <div className="stack">
          <dl className="needs">
            {NEEDS.map(([name, text]) => (
              <div key={name}>
                <dt className="eyebrow">{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            <a className="btn btn-p" href="/docs/getting-started/">
              Get started
            </a>
            <a className="btn btn-s" href="/docs/">
              Read the docs
            </a>
          </div>
        </div>
      </div>
      <div className="integrations" aria-labelledby="integrations-title">
        <h3 id="integrations-title" className="eyebrow">
          Integrations
        </h3>
        <dl>
          {GROUPS.map(([name, items]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                {items.map((item) => (
                  <span key={item} className="chip">
                    {item}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
