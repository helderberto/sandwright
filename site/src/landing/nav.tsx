import { Logo, REPO, Term } from './parts';

const CHEVRON = (
  <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
    <path
      d="M3 4.5l3 3 3-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function Nav() {
  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Skip to content
        </a>
        <Logo />
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <a className="nav__link" href="#how">
              Product {CHEVRON}
            </a>
            <div className="nav__menu">
              <div className="wrap grid">
                <a className="menu-card span-4" href="#sandbox">
                  <div className="panel">
                    <Term>{'"network": {\n  "mode": "enforce"\n}'}</Term>
                  </div>
                  <span className="t-card">The sandbox</span>
                  <span className="t-small muted">Seatbelt, Bubblewrap and an allowlist</span>
                </a>
                <a className="menu-card span-4" href="#dashboard">
                  <div className="panel">
                    <Term>{'$ sandwright dashboard --lan\n$ sandwright dashboard pair'}</Term>
                  </div>
                  <span className="t-card">The dashboard</span>
                  <span className="t-small muted">Every run, in a browser or on your phone</span>
                </a>
                <a className="menu-card span-4" href="#review">
                  <div className="panel">
                    <Term>{'"report": {\n  "at": "08:00"\n}'}</Term>
                  </div>
                  <span className="t-card">The morning report</span>
                  <span className="t-small muted">What merged and what needs you</span>
                </a>
              </div>
            </div>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="#setup">
              Setup
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="/docs/">
              Docs
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href={REPO}>
              GitHub
            </a>
          </div>
        </nav>
        <div className="nav__actions">
          <a className="btn btn--primary" href="#install">
            Install sandwright
          </a>
        </div>
        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </header>
  );
}
