import { parseTheme } from './parse-theme.ts';

describe('parseTheme', () => {
  it('reads the source, the variant and every colour', () => {
    const theme = parseTheme(
      ['# A comment.', 'source = "https://x.test"', 'variant = "light"', '', 'bg = "#FFFFFF"'].join(
        '\n',
      ),
    );
    expect(theme).toEqual({
      source: 'https://x.test',
      variant: 'light',
      colours: { bg: '#ffffff' },
    });
  });

  it('refuses a file with no variant', () => {
    expect(() => parseTheme('source = "x"\nbg = "#000000"')).toThrow(/variant/);
  });
});
