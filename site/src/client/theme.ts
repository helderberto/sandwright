import { THEME_KEY, THEMES, type Theme, isTheme, resolveTheme } from '@/theme/theme-script';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export const currentChoice = (root: HTMLElement = document.documentElement): Theme => {
  const { choice } = root.dataset;
  return isTheme(choice) ? choice : 'system';
};

const paint = (root: HTMLElement, choice: Theme): void => {
  root.dataset.choice = choice;
  root.dataset.theme = resolveTheme(choice, window.matchMedia(DARK_QUERY).matches);
  root.querySelectorAll<HTMLElement>('[data-appearance]').forEach((group) => {
    group.querySelectorAll<HTMLButtonElement>('[data-theme-choice]').forEach((button) => {
      button.setAttribute('aria-checked', String(button.dataset.themeChoice === choice));
    });
    group
      .querySelector<HTMLElement>('.seg__ind')
      ?.style.setProperty('--i', String(THEMES.indexOf(choice)));
  });
};

export const setTheme = (choice: Theme, root: HTMLElement = document.documentElement): void => {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Storage can be blocked; the choice still holds for this page.
  }
  paint(root, choice);
};

export const initTheme = (root: HTMLElement = document.documentElement): void => {
  paint(root, currentChoice(root));
  root.addEventListener('click', (event) => {
    const button =
      event.target instanceof Element ? event.target.closest('[data-theme-choice]') : null;
    const choice = button instanceof HTMLElement ? button.dataset.themeChoice : undefined;
    if (isTheme(choice)) {
      setTheme(choice, root);
    }
  });
  window.matchMedia(DARK_QUERY).addEventListener('change', () => {
    if (currentChoice(root) === 'system') {
      paint(root, 'system');
    }
  });
};
