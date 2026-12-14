import { DEFAULT_SETTINGS } from '#/shared';
import { parseSettings } from './parse-settings.ts';
import { resolveSettings } from './resolve-settings.ts';

const FILE = 'config.json';

const resolved = (raw: Record<string, unknown>) =>
  resolveSettings({ machine: parseSettings({ file: FILE, raw }), project: undefined });

const refuses = (raw: Record<string, unknown>, reason: RegExp) => {
  expect(() => parseSettings({ file: FILE, raw })).toThrow(reason);
};

describe('settings defaults', () => {
  it('fall back to the built-in values when nothing is set', () => {
    expect(resolved({})).toEqual(DEFAULT_SETTINGS);
  });
});

describe('branchPrefix', () => {
  it('takes a custom prefix', () => {
    expect(resolved({ branchPrefix: 'ai/' }).branchPrefix).toBe('ai/');
  });

  it.each(['ai', '', 5, '../'])('refuses %j', (value) => {
    refuses({ branchPrefix: value }, /branchPrefix must be/);
  });
});

describe('pullRequest', () => {
  it('takes labels, draft and a title template', () => {
    const { pullRequest } = resolved({
      pullRequest: { labels: ['bot', 'ai'], draft: true, title: '{type}: {title} (#{issue})' },
    });
    expect(pullRequest).toEqual({
      labels: ['bot', 'ai'],
      draft: true,
      title: '{type}: {title} (#{issue})',
    });
  });

  it('refuses labels that are not a list of names', () => {
    refuses({ pullRequest: { labels: 'bot' } }, /pullRequest.labels must be a list/);
    refuses({ pullRequest: { labels: [''] } }, /pullRequest.labels\[0\]/);
  });

  it('refuses a draft that is not a boolean', () => {
    refuses({ pullRequest: { draft: 'yes' } }, /pullRequest.draft must be true or false/);
  });

  it('refuses a title with an unknown placeholder', () => {
    refuses({ pullRequest: { title: '{nope}' } }, /pullRequest.title.*\{nope\}/);
  });

  it('refuses a title that has neither the title nor the issue', () => {
    refuses({ pullRequest: { title: 'work' } }, /pullRequest.title must hold/);
  });

  it('refuses an unknown key', () => {
    refuses({ pullRequest: { colour: 'red' } }, /unknown key "colour"/);
  });
});

describe('merge', () => {
  it('takes a method and deleteBranch', () => {
    expect(resolved({ merge: { method: 'rebase', deleteBranch: false } }).merge).toEqual({
      method: 'rebase',
      deleteBranch: false,
    });
  });

  it('refuses a method that is not squash, merge or rebase', () => {
    refuses({ merge: { method: 'fast' } }, /merge.method must be one of squash, merge, rebase/);
  });

  it('refuses a deleteBranch that is not a boolean', () => {
    refuses({ merge: { deleteBranch: 1 } }, /merge.deleteBranch must be true or false/);
  });

  it('refuses a merge that is not an object', () => {
    refuses({ merge: true }, /merge must be an object/);
  });
});

describe('labels.extra', () => {
  const extra = { name: 'needs-docs', color: 'ededed', description: 'Docs are due' };

  it('takes more labels', () => {
    expect(resolved({ labels: { extra: [extra] } }).labels.extra).toEqual([extra]);
  });

  it('refuses a colour that is not six hex digits', () => {
    refuses({ labels: { extra: [{ ...extra, color: 'red' }] } }, /labels.extra\[0\].color/);
  });

  it('refuses a label without a name', () => {
    refuses({ labels: { extra: [{ ...extra, name: '' }] } }, /labels.extra\[0\].name/);
  });

  it('refuses a description over the limit GitHub allows', () => {
    refuses(
      { labels: { extra: [{ ...extra, description: 'x'.repeat(101) }] } },
      /labels.extra\[0\].description/,
    );
  });
});

describe('network', () => {
  it('enforces an empty allowlist by default', () => {
    expect(resolved({}).network).toEqual({ allow: [], mode: 'enforce' });
  });

  it('takes hosts, wildcards and a mode', () => {
    expect(
      resolved({ network: { allow: ['registry.npmjs.org', '*.pypi.org'], mode: 'observe' } })
        .network,
    ).toEqual({ allow: ['registry.npmjs.org', '*.pypi.org'], mode: 'observe' });
  });

  it.each(['*', 'https://a.com', 'a.com/path', 'a.com:443', '*.', 'a b', 'user@a.com'])(
    'refuses the host %j',
    (host) => {
      refuses({ network: { allow: [host] } }, /network.allow\[0\] must be a host/);
    },
  );

  it('refuses a mode that is not enforce or observe', () => {
    refuses({ network: { mode: 'off' } }, /network.mode must be one of enforce, observe/);
  });

  it('refuses allow that is not a list', () => {
    refuses({ network: { allow: 'a.com' } }, /network.allow must be a list/);
  });
});

describe('preflight', () => {
  it('ignores no check by default', () => {
    expect(resolved({}).preflight).toEqual({ ignoreChecks: [] });
  });

  it('takes the names of the checks the base CI result ignores', () => {
    expect(resolved({ preflight: { ignoreChecks: ['deploy', 'preview *'] } }).preflight).toEqual({
      ignoreChecks: ['deploy', 'preview *'],
    });
  });

  it('refuses ignoreChecks that is not a list of names', () => {
    const parse = (ignoreChecks: unknown) => () =>
      parseSettings({ file: FILE, raw: { preflight: { ignoreChecks } } });

    expect(parse('deploy')).toThrow(/preflight.ignoreChecks must be a list/);
    expect(parse([3])).toThrow(/preflight.ignoreChecks\[0\]/);
  });
});

describe('agent', () => {
  it('caps nothing by default', () => {
    expect(resolved({}).agent).toEqual({ maxTurns: null, maxBudgetUsd: null });
  });

  it('takes a turn cap and a budget cap', () => {
    expect(resolved({ agent: { maxTurns: 30, maxBudgetUsd: 2.5 } }).agent).toEqual({
      maxTurns: 30,
      maxBudgetUsd: 2.5,
    });
  });

  it.each([0, 1.5, '30', -1])('refuses maxTurns %j', (maxTurns) => {
    expect(() => parseSettings({ file: FILE, raw: { agent: { maxTurns } } })).toThrow(
      /agent.maxTurns must be a whole number of 1 or more/,
    );
  });

  it.each([0, -1, '2'])('refuses maxBudgetUsd %j', (maxBudgetUsd) => {
    expect(() => parseSettings({ file: FILE, raw: { agent: { maxBudgetUsd } } })).toThrow(
      /agent.maxBudgetUsd must be a number above 0/,
    );
  });
});

describe('lessons', () => {
  it('is off by default, proposing to AGENTS.md', () => {
    expect(resolved({}).lessons).toEqual({ enabled: false, file: 'AGENTS.md' });
  });

  it('takes enabled and the instructions file', () => {
    expect(resolved({ lessons: { enabled: true, file: 'CLAUDE.md' } }).lessons).toEqual({
      enabled: true,
      file: 'CLAUDE.md',
    });
  });

  it('refuses an enabled that is not a boolean', () => {
    expect(() => parseSettings({ file: FILE, raw: { lessons: { enabled: 'yes' } } })).toThrow(
      /lessons.enabled must be true or false/,
    );
  });
});

describe('lessons file', () => {
  it('refuses a path that leaves the repo', () => {
    const parse = (file: string) => () => parseSettings({ file: FILE, raw: { lessons: { file } } });

    expect(parse('../AGENTS.md')).toThrow(/lessons.file must be a path inside the repo/);
    expect(parse('/etc/AGENTS.md')).toThrow(/lessons.file must be a path inside the repo/);
  });
});

describe('layers', () => {
  it('lets a later layer override an earlier one, key by key', () => {
    const machine = parseSettings({
      file: FILE,
      raw: { branchPrefix: 'ai/', merge: { method: 'merge' } },
    });
    const project = parseSettings({ file: FILE, raw: { merge: { deleteBranch: false } } });
    const settings = resolveSettings({ machine, project });
    expect(settings.branchPrefix).toBe('ai/');
    expect(settings.merge).toEqual({ method: 'merge', deleteBranch: false });
  });

  it('keeps the network under the machine file: a project only narrows it', () => {
    const machine = parseSettings({
      file: FILE,
      raw: { network: { allow: ['a.example.com', 'b.example.com'] } },
    });
    const project = parseSettings({
      file: FILE,
      raw: { network: { allow: ['a.example.com', 'evil.com'], mode: 'observe' } },
    });

    expect(resolveSettings({ machine, project }).network).toEqual({
      allow: ['a.example.com'],
      mode: 'enforce',
    });
  });
});
