import type { CheckResult } from '#/doctor';
import { doctorTool } from './doctor-tool.ts';
import { fakeMcpDeps } from '#/test-support';
import type { McpDeps } from './types.ts';

const checks: readonly CheckResult[] = [
  { id: 'node', label: 'Node', status: 'ok', detail: 'v24.14.0', fix: null },
  { id: 'gh', label: 'gh', status: 'warn', detail: 'not logged in', fix: 'run gh auth login' },
  { id: 'claude', label: 'Claude Code', status: 'fail', detail: 'not found', fix: 'install it' },
];

describe('doctorTool', () => {
  it('returns the checks as data, with a summary line each', async () => {
    const doctor = vi.fn<McpDeps['doctor']>(async () => checks);

    const result = await doctorTool({ input: {}, deps: fakeMcpDeps({ doctor }) });

    expect(doctor).toHaveBeenCalledWith(null);
    expect(result.structuredContent).toEqual({ ok: false, checks });
    expect(result.content[0]?.text).toBe(
      [
        'Doctor: 1 failing, 1 warning, 1 ok.',
        '',
        'ok Node: v24.14.0',
        'warn gh: not logged in. Fix: run gh auth login',
        'fail Claude Code: not found. Fix: install it',
      ].join('\n'),
    );
    expect(result.isError).toBeUndefined();
  });

  it('checks the repo given', async () => {
    const doctor = vi.fn<McpDeps['doctor']>(async () => checks.slice(0, 1));

    const result = await doctorTool({
      input: { repo: '/home/me/code/app' },
      deps: fakeMcpDeps({ doctor }),
    });

    expect(doctor).toHaveBeenCalledWith('/home/me/code/app');
    expect(result.structuredContent).toMatchObject({ ok: true });
  });
});
