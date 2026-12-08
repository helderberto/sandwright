import { withoutProject, withProject } from './edit-projects.ts';

const home = '/Users/me';

describe('withProject', () => {
  it('adds the repo to the list, keeping the rest of the file', () => {
    expect(withProject({ raw: { maxAgents: 2 }, repo: '/me/app', home })).toEqual({
      maxAgents: 2,
      projects: [{ repo: '/me/app' }],
    });
  });

  it('leaves a repo already listed, even under ~', () => {
    const raw = { projects: [{ repo: '~/app', parallel: 3 }] };

    expect(withProject({ raw, repo: '/Users/me/app', home })).toBe(raw);
  });
});

describe('withoutProject', () => {
  it('removes the repo, matched under ~ too', () => {
    const raw = { projects: [{ repo: '~/app' }, { repo: '/me/api' }] };

    expect(withoutProject({ raw, repo: '/Users/me/app', home })).toEqual({
      projects: [{ repo: '/me/api' }],
    });
  });

  it('is null when the repo is not listed', () => {
    expect(withoutProject({ raw: {}, repo: '/me/app', home })).toBeNull();
  });
});
