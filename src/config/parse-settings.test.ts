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

const resolvedWithBoth = (raw: Record<string, unknown>) => {
  const layer = parseSettings({ file: FILE, raw });
  return resolveSettings({ machine: layer, project: layer });
};

describe('sandbox.mach', () => {
  it('registers and looks up nothing by default', () => {
    expect(resolved({}).sandbox).toEqual({ mach: { register: [], lookup: [] } });
  });

  it('takes the Mach names to register and look up', () => {
    expect(
      resolvedWithBoth({
        sandbox: {
          mach: {
            register: ['org.chromium.Chromium.rendezvous.*'],
            lookup: ['com.apple.FSEvents'],
          },
        },
      }).sandbox,
    ).toEqual({
      mach: { register: ['org.chromium.Chromium.rendezvous.*'], lookup: ['com.apple.FSEvents'] },
    });
  });

  it('opens nothing from the machine file alone', () => {
    expect(
      resolved({ sandbox: { mach: { lookup: ['com.apple.FSEvents'] } } }).sandbox.mach.lookup,
    ).toEqual([]);
  });

  it.each(['*', 'a"b', 'a(b', 'a)b', 'a b', 'a*b', ''])('refuses the name %j', (name) => {
    const parse = (key: 'register' | 'lookup') => () =>
      parseSettings({ file: FILE, raw: { sandbox: { mach: { [key]: [name] } } } });

    expect(parse('register')).toThrow(/sandbox.mach.register\[0\] must be/);
    expect(parse('lookup')).toThrow(/sandbox.mach.lookup\[0\] must be/);
  });

  it('refuses a name that is not text', () => {
    expect(() =>
      parseSettings({ file: FILE, raw: { sandbox: { mach: { lookup: [5] } } } }),
    ).toThrow(/sandbox.mach.lookup\[0\] must be/);
  });
});
