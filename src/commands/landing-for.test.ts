import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { landingFor } from './landing-for.ts';

const tools = { gh: vi.fn(), git: vi.fn() };

describe('landingFor', () => {
  it('lands with the secret values and the held paths', () => {
    expect(
      landingFor({
        tools,
        secrets: { TOKEN: 'abc' },
        plan: { settings: DEFAULT_SETTINGS, merge: true },
        project: { holdPaths: ['src/auth'], labels: DEFAULT_LABEL_NAMES },
      }),
    ).toEqual({
      tools,
      secrets: ['abc'],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      holdPaths: ['src/auth'],
    });
  });

  it('holds nothing without held paths', () => {
    expect(
      landingFor({
        tools,
        secrets: {},
        plan: { settings: DEFAULT_SETTINGS, merge: false },
        project: { labels: DEFAULT_LABEL_NAMES },
      }).holdPaths,
    ).toEqual([]);
  });
});
