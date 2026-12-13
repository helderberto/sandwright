import type { Job } from '#/shared';
import { BUILT_IN_STACKS } from '#/stacks';
import { baseSpec, pathMounts } from './run-spec.ts';

const job = {
  skillsDir: '/skills',
  claudeHome: '/state/claude-home',
  toolchainMounts: ['/home/me/.asdf'],
  stacks: BUILT_IN_STACKS.filter(({ name }) => name === 'go'),
  checks: [],
  env: { FROM_JOB: 'j' },
  agent: 'claude-code',
  branch: 'b',
} as unknown as Job;

const git = {
  readOnly: ['/r/.git'],
  writable: ['/r/.git/objects'],
  writableFiles: ['/r/.git/refs/heads/b'],
  protectedPaths: ['/w/.git'],
};

const spec = (overrides: Partial<Job> = {}) =>
  baseSpec({
    job: { ...job, ...overrides },
    secrets: { TOKEN: 't' },
    worktree: '/w',
    git,
    tools: { readOnly: ['/opt/node'], pathDirs: ['/opt/node/bin'] },
    identity: { GIT_AUTHOR_NAME: 'n' },
    home: '/box/home',
  });

describe('baseSpec, repo files', () => {
  it('mounts the repo files read-only, as cargo reads a parent manifest while it looks for a workspace', () => {
    const withFiles = baseSpec({
      job,
      secrets: {},
      worktree: '/w',
      git,
      tools: { readOnly: [], pathDirs: [] },
      identity: {},
      home: '/box/home',
      repoFiles: ['/r/Cargo.toml'],
    });

    expect(withFiles.readOnly).toContain('/r/Cargo.toml');
    expect(withFiles.writable).not.toContain('/r/Cargo.toml');
  });
});

describe('baseSpec', () => {
  it('builds the env from the job, the secrets, the marker, the git identity and the Go cache in the box home', () => {
    expect(spec().env).toEqual({
      GOPATH: '/box/home/go',
      GOFLAGS: '-modcacherw',
      FROM_JOB: 'j',
      TOKEN: 't',
      SANDWRIGHT_SANDBOX: '1',
      GIT_AUTHOR_NAME: 'n',
    });
  });

  it('places the cache of every stack the job carries in the box home', () => {
    expect(
      spec({ stacks: BUILT_IN_STACKS.filter(({ name }) => ['rust', 'ruby'].includes(name)) }).env,
    ).toMatchObject({
      CARGO_HOME: '/box/home/.cargo',
      GEM_HOME: '/box/home/.gem',
      BUNDLE_PATH: '/box/home/.bundle/gems',
    });
  });

  it('places the built-in caches when the job carries no stacks', () => {
    expect(spec({ stacks: undefined }).env).toMatchObject({
      GOPATH: '/box/home/go',
      CARGO_HOME: '/box/home/.cargo',
      UV_CACHE_DIR: '/box/home/.cache/uv',
    });
  });

  it('lets the job env choose its own GOPATH', () => {
    expect(spec({ env: { GOPATH: '/mine' } }).env.GOPATH).toBe('/mine');
  });

  it('lets a secret win over a job env of the same name', () => {
    expect(spec({ env: { TOKEN: 'job' } }).env.TOKEN).toBe('t');
  });

  it('mounts the staged homes, skills, toolchain and git folder read-only', () => {
    expect(spec().readOnly).toEqual([
      '/r/.git',
      '/skills',
      '/state/claude-home',
      '/state/claude-home-login-b',
      '/home/me/.asdf',
      '/opt/node',
      expect.stringContaining('session-hook'),
    ]);
  });

  it('mounts no skills folder or Claude home for an OpenCode run', () => {
    const { readOnly } = spec({ agent: 'opencode' });

    expect(readOnly).not.toContain('/skills');
    expect(readOnly).not.toContain('/state/claude-home');
    expect(readOnly).toContain('/state/claude-home-login-b');
    expect(readOnly).toContain('/home/me/.asdf');
  });

  it('adds the stop hook folder only when the job has checks', () => {
    expect(spec({ checks: ['npm test'] }).readOnly).toContainEqual(
      expect.stringContaining('stop-hook'),
    );
  });

  it('carries the git writable and protected paths, and the path dirs', () => {
    const built = spec();

    expect(built.writable).toEqual(['/r/.git/objects']);
    expect(built.writableFiles).toEqual(['/r/.git/refs/heads/b']);
    expect(built.protectedPaths).toEqual(['/w/.git']);
    expect(built.pathDirs).toEqual(['/opt/node/bin']);
    expect(built.worktree).toBe('/w');
  });

  it('leaves the network to the phase that runs it', () => {
    expect(spec()).not.toHaveProperty('network');
  });

  it('sets no limits for a job with none', () => {
    expect(spec().limits).toEqual({});
  });

  it("takes the job's limits", () => {
    expect(spec({ cpuQuota: 200, memoryMb: 4096 }).limits).toEqual({
      cpuQuota: 200,
      memoryMb: 4096,
    });
  });
});

describe('pathMounts', () => {
  const refused = (path: string) => (path === '/home/me' ? 'is the home' : null);

  it('keeps PATH folders outside the system, drops refused ones and system ones', () => {
    const mounts = pathMounts({
      entries: ['/usr/bin', '/bin', '/opt/node/bin', '/home/me', '/home/me/.local/bin'],
      refusal: refused,
    });

    expect(mounts).toEqual({
      readOnly: ['/opt/node/bin', '/home/me/.local/bin'],
      pathDirs: ['/opt/node/bin', '/home/me/.local/bin'],
    });
  });

  it('drops an empty entry', () => {
    expect(pathMounts({ entries: ['', '/opt/x'], refusal: refused }).pathDirs).toEqual(['/opt/x']);
  });
});
