import { landingFor } from './landing-for.ts';

const tools = { gh: vi.fn(), git: vi.fn() };

describe('landingFor', () => {
  it('lands with the secret values and the held paths', () => {
    expect(
      landingFor({
        tools,
        secrets: { TOKEN: 'abc' },
        merge: true,
        project: { holdPaths: ['src/auth'] },
      }),
    ).toEqual({ tools, secrets: ['abc'], merge: true, holdPaths: ['src/auth'] });
  });

  it('holds nothing without held paths', () => {
    expect(landingFor({ tools, secrets: {}, merge: false, project: {} }).holdPaths).toEqual([]);
  });
});
