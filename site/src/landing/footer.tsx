import { Arrow, Logo, REPO } from './parts';

interface Column {
  readonly heading: string;
  readonly links: readonly (readonly [string, string])[];
}

const COLUMNS: readonly Column[] = [
  {
    heading: 'Product',
    links: [
      ['How it works', '#how'],
      ['The sandbox', '#sandbox'],
      ['The dashboard', '#dashboard'],
      ['The morning report', '#review'],
    ],
  },
  {
    heading: 'Docs',
    links: [
      ['Concepts', '/docs/concepts/'],
      ['Give it tasks', '/docs/tasks/'],
      ['Commands', '/docs/commands-and-runs/'],
      ['Configuration', '/docs/configuration/'],
    ],
  },
  {
    heading: 'Project',
    links: [
      ['GitHub', REPO],
      ['Changelog', `${REPO}/blob/main/CHANGELOG.md`],
      ['Security', `${REPO}/blob/main/SECURITY.md`],
      ['MIT licence', `${REPO}/blob/main/LICENSE`],
    ],
  },
];

export function Footer() {
  return (
    <footer className="footer closing footer--statement" id="contact" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--word">
          <div className="section-head--split">
            <div>
              <h2 id="close-h">Write the issues tonight.</h2>
              <p className="t-lead">Review what merged in the morning.</p>
            </div>
            <a className="btn btn--primary" href="#install">
              Install sandwright
              <Arrow />
            </a>
          </div>
          <p className="close__word" aria-hidden="true">
            sandwright
          </p>
        </div>
        <div className="closing__links">
          <div className="grid">
            <div className="span-5 stack-4">
              <Logo />
              <p className="footer__lede">
                Coding agents that work through your issues, each in its own sandbox.
              </p>
            </div>
            {COLUMNS.map((column, index) => (
              <div
                className={`span-2 footer__col${index === 0 ? ' start-7' : ''}`}
                key={column.heading}
              >
                <h3>{column.heading}</h3>
                <ul>
                  {column.links.map(([label, href]) => (
                    <li key={label}>
                      <a href={href}>{label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="footer__legal">
            <span>&copy; 2026 sandwright. MIT licensed.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
