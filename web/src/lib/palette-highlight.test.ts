import { highlightTop, revealScrollTop } from './palette-highlight';

describe('highlightTop', () => {
  it('places the highlight at the row, counted from the top of the list content', () => {
    expect(highlightTop({ rowTop: 340, listTop: 300, scrollTop: 120 })).toBe(160);
  });
});

describe('revealScrollTop', () => {
  const list = { scrollTop: 100, clientHeight: 200 };

  it('keeps the scroll when the row is in view', () => {
    expect(revealScrollTop({ top: 150, height: 40 }, list)).toBe(100);
  });

  it('scrolls up to a row above the view', () => {
    expect(revealScrollTop({ top: 60, height: 40 }, list)).toBe(60);
  });

  it('scrolls down just enough to show a row below the view', () => {
    expect(revealScrollTop({ top: 290, height: 40 }, list)).toBe(130);
  });
});
