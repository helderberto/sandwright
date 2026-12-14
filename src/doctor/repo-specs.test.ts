import { repoSpecs } from './repo-specs.ts';
import type { DoctorDeps } from './types.ts';

describe('repoSpecs', () => {
  it('lists the repo checks in order, each optional', () => {
    const specs = repoSpecs({
      deps: {} as DoctorDeps,
      repo: '/r',
      runsDir: '/runs',
      machine: null,
    });

    expect(specs.map(({ id, optional }) => `${id}:${optional}`)).toEqual([
      'stacks:true',
      'leftover-worktrees:true',
      'labels:true',
      'policy:false',
    ]);
  });
});
