import { formatJson, formatReport } from './format-report.ts';
import { fail, ok, warn } from './result.ts';

const passed = ok({ id: 'node', label: 'Node', detail: '24.22.3' });
const warned = warn({ id: 'gh', label: 'gh', detail: 'not signed in', fix: 'gh auth login' });
const results = [
  passed,
  fail({
    id: 'user',
    label: 'User',
    detail: 'running as root',
    fix: 'run sandwright as a regular user',
  }),
  warned,
];

describe('formatReport', () => {
  it('prints one line per check, with its fix indented below', () => {
    expect(formatReport({ results, color: false })).toBe(
      [
        '✓ Node: 24.22.3',
        '✗ User: running as root',
        '    Fix: run sandwright as a regular user',
        '! gh: not signed in',
        '    Fix: gh auth login',
        '',
        '1 problem to fix before sandwright run.',
      ].join('\n'),
    );
  });

  it('colors the symbols only when asked', () => {
    const plain = formatReport({ results, color: false });
    const colored = formatReport({ results, color: true });

    expect(plain).not.toContain('\u001b[');
    expect(colored).toContain('\u001b[32m✓\u001b[39m');
    expect(colored).toContain('\u001b[31m✗\u001b[39m');
    expect(colored).toContain('\u001b[33m!\u001b[39m');
  });

  it('says it is ready when nothing fails', () => {
    expect(formatReport({ results: [passed], color: false })).toMatch(
      /Ready for sandwright run\.$/,
    );
    expect(formatReport({ results: [passed, warned], color: false })).toMatch(
      /Ready for sandwright run, with 1 warning\.$/,
    );
  });
});

describe('formatJson', () => {
  it('prints ok and every check', () => {
    expect(JSON.parse(formatJson(results))).toEqual({ ok: false, checks: results });
    expect(JSON.parse(formatJson([warned]))).toMatchObject({ ok: true });
  });
});
