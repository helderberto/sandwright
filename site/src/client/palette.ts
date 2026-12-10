import { CHANGELOG_URL, INSTALL_COMMANDS } from '@/config';
import { THEMES } from '@/theme/theme-script';
import { type SearchEntry, searchEntries } from './search';
import { setTheme } from './theme';

interface Action {
  readonly title: string;
  readonly hint: string;
  readonly group: string;
  readonly run: () => void;
}

type Item = SearchEntry | (Action & { readonly url?: undefined });

const ACTIONS: readonly Action[] = [
  {
    title: 'Copy install command',
    hint: 'git clone …',
    group: 'Actions',
    run: () => void navigator.clipboard.writeText(INSTALL_COMMANDS),
  },
  {
    title: 'Changelog',
    hint: 'Page',
    group: 'Pages',
    run: () => window.location.assign(CHANGELOG_URL),
  },
  ...THEMES.map((theme) => ({
    title: `Appearance: ${theme[0]?.toUpperCase()}${theme.slice(1)}`,
    hint: '',
    group: 'Actions',
    run: () => setTheme(theme),
  })),
];

const asItem = (entry: SearchEntry | Action): Item => entry;

export const initPalette = (): void => {
  const dialog = document.querySelector<HTMLDialogElement>('#palette');
  const input = document.querySelector<HTMLInputElement>('#palette-input');
  const list = document.querySelector<HTMLUListElement>('#palette-list');
  if (dialog === null || input === null || list === null) {
    return;
  }
  const state: {
    entries: readonly SearchEntry[];
    shown: readonly Item[];
    at: number;
    loaded: boolean;
  } = {
    entries: [],
    shown: [],
    at: 0,
    loaded: false,
  };

  const choose = (item: Item | undefined): void => {
    if (item === undefined) {
      return;
    }
    dialog.close();
    if (item.url === undefined) {
      item.run();
      return;
    }
    window.location.assign(item.url);
  };

  const paintSelection = (): void => {
    list.querySelectorAll('[role="option"]').forEach((option, index) => {
      option.setAttribute('aria-selected', String(index === state.at));
      if (index === state.at) {
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({ block: 'nearest' });
      }
    });
  };

  const render = (): void => {
    const query = input.value.trim();
    const found = searchEntries(
      [...state.entries, ...ACTIONS.map((action) => ({ ...action, url: '' }))],
      query,
    )
      .map((entry) => ACTIONS.find((action) => action.title === entry.title) ?? entry)
      .map(asItem);
    state.shown = found;
    state.at = 0;
    list.replaceChildren(
      ...(found.length === 0
        ? [
            Object.assign(document.createElement('li'), {
              className: 'palette__empty',
              textContent: 'Nothing matches',
            }),
          ]
        : found.map((item, index) => {
            const option = document.createElement('li');
            option.id = `palette-option-${index}`;
            option.setAttribute('role', 'option');
            option.style.setProperty('--i', String(index));
            option.append(
              Object.assign(document.createElement('span'), { textContent: item.title }),
            );
            option.append(
              Object.assign(document.createElement('small'), {
                textContent: `${item.group} ${item.hint}`.trim(),
              }),
            );
            option.addEventListener('click', () => choose(item));
            option.addEventListener('pointermove', () => {
              state.at = index;
              paintSelection();
            });
            return option;
          })),
    );
    paintSelection();
  };

  const load = async (): Promise<void> => {
    if (state.loaded) {
      return;
    }
    state.loaded = true;
    dialog.dataset.loading = '';
    try {
      const response = await fetch('/search.json');
      state.entries = await response.json();
    } catch {
      state.entries = [];
    }
    delete dialog.dataset.loading;
    render();
  };

  const open = (): void => {
    if (!dialog.open) {
      document.querySelector<HTMLDialogElement>('#sheet')?.close();
      dialog.showModal();
    }
    input.value = '';
    render();
    void load();
    input.focus();
  };

  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('[data-palette-open]') !== null) {
      open();
    }
    if (event.target === dialog) {
      dialog.close();
    }
  });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  });
  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    const last = state.shown.length - 1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      state.at = Math.min(last, Math.max(0, state.at + step));
      paintSelection();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      choose(state.shown[state.at]);
    }
  });
};
