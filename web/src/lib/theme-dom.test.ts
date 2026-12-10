// @vitest-environment jsdom
import { PALETTE_STORAGE_KEY } from './palettes';
import {
  applyPalette,
  prepareStoredPalette,
  readChosenPalette,
  readStoredPalette,
  storePalette,
} from './theme-dom';

const root = document.documentElement;

const blockStorage = () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
};

afterEach(() => {
  window.localStorage.clear();
  root.removeAttribute('data-palette');
  document.head.replaceChildren();
});

describe('prepareStoredPalette', () => {
  it('puts the stored palette on the root, with its token styles', () => {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, 'graphite');

    prepareStoredPalette();

    expect(root.dataset.palette).toBe('graphite');
    expect(document.head.querySelector('style')?.textContent).toContain(
      ':root[data-palette="graphite"]',
    );
  });

  it('writes only the stored palette, and swaps it when another is applied', () => {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, 'graphite');

    prepareStoredPalette();
    applyPalette('nord');

    const styles = document.head.querySelectorAll('style');
    expect(styles).toHaveLength(1);
    expect(styles[0]?.textContent).toContain(':root[data-palette="nord"]');
    expect(styles[0]?.textContent).not.toContain('graphite');
  });

  it('moves a saved Perimeter choice to Sand', () => {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, 'perimeter');

    prepareStoredPalette();

    expect(root.dataset.palette).toBe('sand');
  });

  it('falls back to Sand for an unknown stored palette', () => {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, 'sepia');

    prepareStoredPalette();

    expect(root.dataset.palette).toBe('sand');
  });

  it('falls back to Sand when storage is blocked', () => {
    blockStorage();

    prepareStoredPalette();

    expect(root.dataset.palette).toBe('sand');
  });
});

describe('storePalette', () => {
  it('keeps the choice for the next load', () => {
    storePalette('graphite');

    expect(readStoredPalette()).toBe('graphite');
  });

  it('still applies a choice for the page when storage is blocked', () => {
    blockStorage();

    expect(() => {
      storePalette('graphite');
    }).not.toThrow();
    applyPalette('graphite');

    expect(root.dataset.palette).toBe('graphite');
  });
});

describe('readChosenPalette', () => {
  it('is null until the device picks a palette', () => {
    expect(readChosenPalette()).toBeNull();
    storePalette('nord');
    expect(readChosenPalette()).toBe('nord');
  });

  it('is null for an unknown stored value or blocked storage', () => {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, 'sepia');
    expect(readChosenPalette()).toBeNull();
    blockStorage();
    expect(readChosenPalette()).toBeNull();
  });
});
