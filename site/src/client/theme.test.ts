import { initTheme, setTheme } from './theme';

const markup = `<div data-appearance>
  <span class="seg__ind"></span>
  <button role="radio" aria-checked="true" aria-label="System" data-theme-choice="system"></button>
  <button role="radio" aria-checked="false" aria-label="Light" data-theme-choice="light"></button>
  <button role="radio" aria-checked="false" aria-label="Dark" data-theme-choice="dark"></button>
</div>`;

describe('theme switch', () => {
  beforeEach(() => {
    document.body.innerHTML = markup;
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn() }));
  });

  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.choice;
  });

  it('applies and stores a choice', () => {
    setTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('sandwright-theme')).toBe('dark');
  });

  it('checks the matching radio and moves the indicator', () => {
    setTheme('light');
    expect(document.querySelector('[aria-label="Light"]')?.getAttribute('aria-checked')).toBe(
      'true',
    );
    expect(document.querySelector('[aria-label="System"]')?.getAttribute('aria-checked')).toBe(
      'false',
    );
    expect(document.querySelector<HTMLElement>('.seg__ind')?.style.getPropertyValue('--i')).toBe(
      '1',
    );
  });

  it('switches when a radio is clicked', () => {
    initTheme();
    document.querySelector<HTMLButtonElement>('[aria-label="Dark"]')?.click();
    expect(document.documentElement.dataset.choice).toBe('dark');
  });

  it('resolves system from the OS', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn() }));
    setTheme('system');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
