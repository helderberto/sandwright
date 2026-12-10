import { buildArgs } from './build-args.ts';
import { ETC_ENTRIES, SYSTEM_ENTRIES } from './constants.ts';
import type { RunSpec, SystemLayout } from './types.ts';

const ENGINE_PATH = /docker|podman|containerd|containers|colima|lima|orbstack|\/run\b/i;

const spec: RunSpec = {
  worktree: '/w/a',
  env: {},
  network: { mode: 'observe', allow: [] },
  limits: {},
  argv: ['true'],
  readOnly: ['/opt/tool'],
  writable: ['/r/.git/objects'],
  protectedPaths: [],
  pathDirs: [],
};

// The layout a host gets when every allowlisted system path exists.
const layout: SystemLayout = {
  dirs: [...SYSTEM_ENTRIES],
  etc: [...ETC_ENTRIES],
  links: [],
  resolvConfTarget: null,
};

describe('buildArgs and container engines', () => {
  it('binds no Docker, Podman or other engine path from the host', () => {
    const args = buildArgs({
      spec,
      layout,
      box: { home: '/p/home', tmp: '/p/tmp', bin: '/p/bin' },
      socket: null,
    });
    const separator = args.indexOf('--');

    expect(args.slice(0, separator).filter((arg) => ENGINE_PATH.test(arg))).toEqual([]);
  });
});
