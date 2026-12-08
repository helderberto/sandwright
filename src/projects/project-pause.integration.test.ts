import { join } from 'node:path';
import { it } from '#/test-support';
import { isProjectPaused, pauseProject, resumeProject } from './project-pause.ts';

describe('project pause', () => {
  it('is paused from a pause until a resume, for that project only', async ({ tempDir }) => {
    const dir = join(tempDir, 'control');
    const now = new Date('2026-12-08T10:00:00Z');

    expect(await isProjectPaused({ dir, repo: '/me/app' })).toBe(false);
    await pauseProject({ dir, repo: '/me/app', now });
    expect(await isProjectPaused({ dir, repo: '/me/app' })).toBe(true);
    expect(await isProjectPaused({ dir, repo: '/me/api' })).toBe(false);
    await resumeProject({ dir, repo: '/me/app' });
    expect(await isProjectPaused({ dir, repo: '/me/app' })).toBe(false);
  });

  it('resumes a project that was never paused without a fuss', async ({ tempDir }) => {
    await expect(resumeProject({ dir: tempDir, repo: '/me/app' })).resolves.toBeUndefined();
  });
});
