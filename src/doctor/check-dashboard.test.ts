import { checkDashboard } from './check-dashboard.ts';

describe('checkDashboard', () => {
  it('passes when the built page is there', async () => {
    const exists = vi.fn(async () => true);

    await expect(
      checkDashboard({ distDir: '/opt/sandwright/web/dist', exists }),
    ).resolves.toMatchObject({ id: 'dashboard', status: 'ok' });
    expect(exists).toHaveBeenCalledWith('/opt/sandwright/web/dist/index.html');
  });

  it('warns with the build command when it is not', async () => {
    await expect(
      checkDashboard({ distDir: '/opt/sandwright/web/dist', exists: async () => false }),
    ).resolves.toMatchObject({
      status: 'warn',
      fix: 'npm run dashboard:build, in the sandwright folder',
    });
  });
});
