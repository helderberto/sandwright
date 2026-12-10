import { CHANGELOG_URL, REPO_URL } from '@/config';
import { STRINGS } from '@/strings';
import { Appearance } from './appearance';
import { CloseIcon, SearchIcon } from './icons';
import { Mark } from './mark';

interface NavLink {
  readonly page: string;
  readonly label: string;
}

interface SheetProps {
  readonly nav: readonly { readonly heading: string; readonly links: readonly NavLink[] }[];
}

export function Sheet({ nav }: SheetProps) {
  return (
    <dialog className="sheet" id="sheet" aria-label={STRINGS.menu}>
      <div className="sheet__panel">
        <div className="sheet__top">
          <button type="button" className="search-btn sheet__search" data-palette-open>
            <SearchIcon />
            {STRINGS.searchDocs}
          </button>
          <button type="button" className="menu-btn" data-sheet-close aria-label={STRINGS.close}>
            <CloseIcon />
          </button>
        </div>
        <Appearance />
        <nav aria-label="Site" className="sheet__links">
          <a href="/docs/">{STRINGS.docs}</a>
          <a href={CHANGELOG_URL}>{STRINGS.changelog}</a>
          <a href={REPO_URL}>{STRINGS.github}</a>
        </nav>
        {nav.map(({ heading, links }) => (
          <section key={heading} className="sheet__group">
            <h2 className="eyebrow">{heading}</h2>
            <ul>
              {links.map(({ page, label }) => (
                <li key={page}>
                  <a href={`/docs/${page}/`}>{label}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </dialog>
  );
}

export function Palette() {
  return (
    <dialog className="palette" id="palette" aria-label={STRINGS.searchDocs}>
      <div className="palette__bar">
        <SearchIcon />
        <input
          id="palette-input"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-autocomplete="list"
          aria-label={STRINGS.searchDocs}
          placeholder={STRINGS.searchDocs}
          autoComplete="off"
          spellCheck={false}
        />
        <span className="palette__loading" role="status">
          <Mark size={22} motion="loading" />
          <span className="sr-only">Loading the index</span>
        </span>
        <kbd className="kbd">esc</kbd>
      </div>
      <ul id="palette-list" role="listbox" aria-label="Results" />
      <p className="palette__hints">
        <kbd className="kbd">↑</kbd>
        <kbd className="kbd">↓</kbd> move <kbd className="kbd">↵</kbd> open{' '}
        <kbd className="kbd">esc</kbd> close, focus returns to the page
      </p>
    </dialog>
  );
}
