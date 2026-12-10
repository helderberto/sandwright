import { CHANGELOG_URL, REPO_URL } from '@/config';
import { STRINGS } from '@/strings';
import { Mark } from './mark';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="pad site-footer__row">
        <span className="brand">
          <Mark size={22} />
          {STRINGS.brand}
        </span>
        <nav aria-label="Footer">
          <a className="u" href="/docs/">
            {STRINGS.docs}
          </a>
          <a className="u" href={CHANGELOG_URL}>
            {STRINGS.changelog}
          </a>
          <a className="u" href={REPO_URL}>
            {STRINGS.github}
          </a>
          <a className="u" href={`${REPO_URL}/blob/main/SECURITY.md`}>
            Security
          </a>
        </nav>
        <span className="m-spec">MIT</span>
      </div>
    </footer>
  );
}
