import { redact } from './redact.ts';

describe('redact', () => {
  it('hides credentials in URLs and token-shaped strings', () => {
    expect(
      redact(
        'fatal: could not push to https://me:ghp_secret123@github.com/me/app.git (ghp_other456)',
      ),
    ).toBe('fatal: could not push to https://***@github.com/me/app.git (***)');
  });

  it('leaves other text as it is', () => {
    expect(redact('remote: Permission denied')).toBe('remote: Permission denied');
  });

  it('hides the whole of a token with dashes in it, not only its prefix', () => {
    expect(redact('token sk-ant-oat01-AbC_dEf-123 end')).toBe('token *** end');
    const slack = ['xoxb', '1'.repeat(12), '2'.repeat(13), 'fake'].join('-');
    expect(redact(`${slack} end`)).toBe('*** end');
  });

  it('hides every token-shaped string on a line', () => {
    expect(
      redact(
        `${['npm', 'z'.repeat(36)].join('_')} and ${['eyJf', 'eyJg', 'h'].join('.')} and ghu_x`,
      ),
    ).toBe('*** and *** and ***');
  });
});
