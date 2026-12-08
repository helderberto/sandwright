import { initialState } from './select.ts';
import { footerText, helpLines } from './footer.ts';

const state = initialState({ snapshot: { runs: [], maxAgents: null, now: 0 }, width: 120 });

describe('footerText', () => {
  it('shows the keys for where the focus is', () => {
    expect(footerText(state)).toBe(
      'j/k move  enter open  tab switch pane  1-4 tabs  / search  esc close  ? help  q quit',
    );
  });

  it('shows the search keys while searching', () => {
    expect(footerText({ ...state, overlay: 'search' })).toBe(
      'enter done  backspace erase  esc clear',
    );
  });
});

describe('helpLines', () => {
  it('lists each key once, from the same key map', () => {
    expect(helpLines()).toContain('p           projects');
    expect(new Set(helpLines()).size).toBe(helpLines().length);
  });
});
