import { runLabel } from './run-label';

describe('runLabel', () => {
  it('names an issue run by its issue number', () => {
    expect(runLabel('sandwright-33-more-agents-opencode-gemini-20261211-1727')).toBe('#33');
  });

  it('names a retried issue run by its issue number', () => {
    expect(runLabel('sandwright-698-ci-secret-scan-20261211-1740-retry')).toBe('#698');
  });

  it('names a brief run by its brief, without the prefix and stamp', () => {
    expect(runLabel('sandwright-fix-login-20261211-1727-2')).toBe('fix-login');
  });

  it('keeps an id it cannot read', () => {
    expect(runLabel('20261211-1727-5')).toBe('20261211-1727-5');
  });
});
