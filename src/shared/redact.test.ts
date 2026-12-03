import { redact } from './redact.js';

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
});
