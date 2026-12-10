import { CHANGELOG_URL, REPO_URL } from '@/config';
import { STRINGS } from '@/strings';
import { Appearance } from './appearance';
import { MenuIcon, SearchIcon } from './icons';
import { Mark } from './mark';

export function SearchButton() {
  return (
    <button
      type="button"
      className="search-btn"
      data-palette-open
      aria-haspopup="dialog"
      aria-keyshortcuts="Meta+K Control+K"
    >
      <SearchIcon />
      <span className="vh-m">{STRINGS.search}</span>
      <kbd className="kbd hide-m" aria-hidden="true">
        ⌘K
      </kbd>
    </button>
  );
}

export function Header() {
  return (
    <header className="site-header">
      <a className="skip" href="#main">
        {STRINGS.skip}
      </a>
      <nav className="site-nav pad" aria-label="Main">
        <a className="brand" href="/" aria-label="sandwright, home">
          <Mark size={26} />
          {STRINGS.brand}
        </a>
        <div className="site-nav__right">
          <a className="u hide-m" href="/docs/">
            {STRINGS.docs}
          </a>
          <a className="u hide-m" href={CHANGELOG_URL}>
            {STRINGS.changelog}
          </a>
          <a className="u hide-m" href={REPO_URL}>
            {STRINGS.github}
          </a>
          <SearchButton />
          <span className="hide-m">
            <Appearance />
          </span>
          <button
            type="button"
            className="menu-btn show-m"
            data-sheet-open
            aria-label={STRINGS.menu}
            aria-haspopup="dialog"
            aria-expanded="false"
          >
            <MenuIcon />
          </button>
        </div>
      </nav>
    </header>
  );
}
