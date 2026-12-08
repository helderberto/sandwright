import { initialState } from './select.ts';
import { actionsText, footerText, helpLines } from './footer.ts';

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

  it('shows the prompt keys for the note and the confirm', () => {
    expect(footerText({ ...state, overlay: 'note' })).toBe(
      'enter continue  backspace erase  esc cancel',
    );
    expect(footerText({ ...state, overlay: 'confirm' })).toBe('y discard  esc cancel  n cancel');
  });
});

describe('actionsText', () => {
  it('shows the run actions on their own line, in the runs pane only', () => {
    expect(actionsText(state)).toBe(
      'c continue  r retry  e resolve  s stop  x discard  n next that needs you',
    );
    expect(actionsText({ ...state, focus: 'projects' })).toBe('');
  });
});

describe('helpLines', () => {
  it('lists each key once, from the same key map', () => {
    expect(helpLines()).toContain('p           projects');
    expect(new Set(helpLines()).size).toBe(helpLines().length);
  });
});
