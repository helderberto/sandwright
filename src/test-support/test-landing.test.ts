import { DEFAULT_SETTINGS } from '#/shared';
import { testLanding } from './test-landing.ts';

describe('testLanding', () => {
  it('lands with default settings and the tools it is given', () => {
    const tools = { gh: vi.fn(), git: vi.fn() };

    expect(testLanding({ tools, merge: true })).toMatchObject({
      tools,
      settings: DEFAULT_SETTINGS,
      secrets: [],
      merge: true,
    });
  });
});
