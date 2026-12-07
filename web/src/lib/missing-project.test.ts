import { makeRun } from '@/test-support/make-run';

import { missingProject } from './missing-project';
import { DEFAULT_VIEW } from './view-state';

const WEB = '/Users/me/code/web';

describe('missingProject', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { location: { pathname: '/dash' } });
  });

  it('names a chosen project with no runs, and links to all projects', () => {
    const onAll = vi.fn();

    expect(
      missingProject({ view: { ...DEFAULT_VIEW, project: WEB, tab: 'running' }, runs: [], onAll }),
    ).toEqual({ name: 'web', allHref: '/dash?tab=running', onAll });
  });

  it('is null for a project with runs, or with none chosen', () => {
    const onAll = vi.fn();

    expect(
      missingProject({ view: { ...DEFAULT_VIEW, project: WEB }, runs: [makeRun()], onAll }),
    ).toBeNull();
    expect(missingProject({ view: DEFAULT_VIEW, runs: [], onAll })).toBeNull();
  });

  it('is null while the runs load', () => {
    expect(
      missingProject({ view: { ...DEFAULT_VIEW, project: WEB }, runs: null, onAll: vi.fn() }),
    ).toBeNull();
  });
});
