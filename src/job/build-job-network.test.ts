import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { buildJob } from './build-job.ts';

describe('buildJob, network', () => {
  it('carries the network settings into the job', () => {
    const network = { allow: ['registry.npmjs.org'], mode: 'observe' } as const;
    const job = buildJob({
      plan: {
        repo: '/w/repo',
        maxIterations: 1,
        agent: 'claude-code',
        model: 'm',
        budgetMs: null,
        parallel: 1,
        merge: false,
        review: true,
        reviewModel: null,
        briefs: [],
        setup: [],
        beforeRun: [],
        afterRun: [],
        checks: [],
        copyToWorktree: [],
        env: {},
        sandbox: 'sandwright',
        failFirst: null,
        labels: DEFAULT_LABEL_NAMES,
        settings: { ...DEFAULT_SETTINGS, network },
      },
      brief: '/w/repo/.sandwright/briefs/a.md',
      stamp: 's1',
      paths: {
        logsDir: '/logs',
        skillsDir: '/s',
        claudeHome: '/h',
        toolchain: { mounts: [], env: {} },
      },
    });

    expect(job.network).toEqual(network);
  });
});

describe('buildJob, host ports', () => {
  const plan = {
    repo: '/w/repo',
    maxIterations: 1,
    agent: 'claude-code',
    model: 'm',
    budgetMs: null,
    parallel: 1,
    merge: false,
    review: true,
    reviewModel: null,
    briefs: [],
    setup: [],
    beforeRun: [],
    afterRun: [],
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: 'sandwright',
    failFirst: null,
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
  } as const;
  const input = {
    brief: '/w/repo/.sandwright/briefs/a.md',
    stamp: 's1',
    paths: {
      logsDir: '/logs',
      skillsDir: '/s',
      claudeHome: '/h',
      toolchain: { mounts: [], env: {} },
    },
  };

  it('carries the plan host ports into the job, and none when unset', () => {
    expect(buildJob({ ...input, plan: { ...plan, hostPorts: [5432] } }).hostPorts).toEqual([5432]);
    expect(buildJob({ ...input, plan })).not.toHaveProperty('hostPorts');
  });

  it('carries the Mach names of the settings into the job, and none when empty', () => {
    const mach = { register: ['org.a.*'], lookup: ['com.apple.FSEvents'] };
    const settings = { ...DEFAULT_SETTINGS, sandbox: { ...DEFAULT_SETTINGS.sandbox, mach } };

    expect(buildJob({ ...input, plan: { ...plan, settings } }).mach).toEqual(mach);
    expect(buildJob({ ...input, plan })).not.toHaveProperty('mach');
  });

  it('carries the IOKit names of the settings into the job, and none when empty', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      sandbox: { ...DEFAULT_SETTINGS.sandbox, iokit: ['RootDomainUserClient'] },
    };

    expect(buildJob({ ...input, plan: { ...plan, settings } }).iokit).toEqual([
      'RootDomainUserClient',
    ]);
    expect(buildJob({ ...input, plan })).not.toHaveProperty('iokit');
  });

  it('carries the dropped IOKit names, to be logged', () => {
    expect(
      buildJob({ ...input, plan: { ...plan, droppedIokit: ['EvilUserClient'] } }).droppedIokit,
    ).toEqual(['EvilUserClient']);
    expect(buildJob({ ...input, plan })).not.toHaveProperty('droppedIokit');
  });

  it('carries the dropped host ports, to be logged', () => {
    expect(
      buildJob({ ...input, plan: { ...plan, droppedHostPorts: [6379] } }).droppedHostPorts,
    ).toEqual([6379]);
    expect(buildJob({ ...input, plan })).not.toHaveProperty('droppedHostPorts');
  });

  it('carries the dropped Mach names, to be logged', () => {
    const droppedMach = { register: ['com.evil.B'], lookup: [] };

    expect(buildJob({ ...input, plan: { ...plan, droppedMach } }).droppedMach).toEqual(droppedMach);
    expect(buildJob({ ...input, plan })).not.toHaveProperty('droppedMach');
  });

  it('carries what the network ceiling dropped, to be logged', () => {
    const job = buildJob({
      ...input,
      plan: { ...plan, droppedNetworkHosts: ['evil.com'], droppedNetworkMode: true },
    });

    expect(job.droppedNetworkHosts).toEqual(['evil.com']);
    expect(job.droppedNetworkMode).toBe(true);
    expect(buildJob({ ...input, plan })).not.toHaveProperty('droppedNetworkHosts');
    expect(buildJob({ ...input, plan })).not.toHaveProperty('droppedNetworkMode');
  });
});
