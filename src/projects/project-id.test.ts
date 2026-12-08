import { PROJECT_ID_PATTERN, projectId } from './project-id.ts';

describe('projectId', () => {
  it('is short, the same for the same repo, and differs between repos', () => {
    expect(projectId('/me/app')).toMatch(PROJECT_ID_PATTERN);
    expect(projectId('/me/app')).toBe(projectId('/me/app'));
    expect(projectId('/me/app')).not.toBe(projectId('/me/api'));
  });
});
