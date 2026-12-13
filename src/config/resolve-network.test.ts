import { resolveNetwork } from './resolve-network.ts';

const machine = { 'network.allow': ['registry.npmjs.org', 'api.example.com'] };

describe('resolveNetwork', () => {
  it('ignores a project observe mode and says so', () => {
    expect(resolveNetwork({ machine, project: { 'network.mode': 'observe' } })).toMatchObject({
      network: { mode: 'enforce' },
      droppedMode: true,
    });
  });

  it('lets a project enforce, which tightens the machine observe', () => {
    const result = resolveNetwork({
      machine: { 'network.mode': 'observe' },
      project: { 'network.mode': 'enforce' },
    });

    expect(result.network.mode).toBe('enforce');
    expect(result.droppedMode).toBe(false);
  });

  it('takes the mode from the machine alone', () => {
    const result = resolveNetwork({
      machine: { 'network.mode': 'observe' },
      project: { 'network.mode': 'observe' },
    });

    expect(result.network.mode).toBe('observe');
    expect(result.droppedMode).toBe(false);
  });

  it('drops a project host the machine does not allow, and names it', () => {
    expect(
      resolveNetwork({ machine, project: { 'network.allow': ['registry.npmjs.org', 'evil.com'] } }),
    ).toMatchObject({
      network: { allow: ['registry.npmjs.org'] },
      droppedHosts: ['evil.com'],
    });
  });

  it('narrows the machine list to the hosts the project lists', () => {
    const result = resolveNetwork({ machine, project: { 'network.allow': ['api.example.com'] } });

    expect(result.network.allow).toEqual(['api.example.com']);
    expect(result.droppedHosts).toEqual([]);
  });

  it('keeps the machine list whole when the project lists none', () => {
    const result = resolveNetwork({ machine, project: {} });

    expect(result.network.allow).toEqual(['registry.npmjs.org', 'api.example.com']);
    expect(result.droppedHosts).toEqual([]);
  });

  it('lets a project wildcard keep the machine hosts it matches, never add', () => {
    const result = resolveNetwork({
      machine: { 'network.allow': ['a.example.com', 'b.other.com'] },
      project: { 'network.allow': ['*.example.com', '*.evil.com'] },
    });

    expect(result.network.allow).toEqual(['a.example.com']);
    expect(result.droppedHosts).toEqual(['*.evil.com']);
  });

  it('keeps a project host that a machine wildcard covers, and nothing wider', () => {
    const result = resolveNetwork({
      machine: { 'network.allow': ['*.example.com'] },
      project: { 'network.allow': ['api.example.com', '*.a.example.com', 'example.com'] },
    });

    expect(result.network.allow).toEqual(['api.example.com', '*.a.example.com']);
    expect(result.droppedHosts).toEqual(['example.com']);
  });

  it('allows nothing when the machine lists nothing, and drops the project hosts', () => {
    const result = resolveNetwork({ machine: {}, project: { 'network.allow': ['evil.com'] } });

    expect(result.network).toEqual({ allow: [], mode: 'enforce' });
    expect(result.droppedHosts).toEqual(['evil.com']);
  });

  it('reports nothing dropped without a project layer', () => {
    expect(resolveNetwork({ machine, project: undefined })).toEqual({
      network: { allow: ['registry.npmjs.org', 'api.example.com'], mode: 'enforce' },
      droppedHosts: [],
      droppedMode: false,
    });
  });
});
