import { resolveIokit } from './resolve-iokit.ts';

describe('resolveIokit', () => {
  it('opens the names the machine lists, and drops the rest', () => {
    const result = resolveIokit({
      machine: { 'sandbox.iokit': ['RootDomainUserClient'] },
      project: { 'sandbox.iokit': ['RootDomainUserClient', 'IOSurfaceRootUserClient'] },
    });

    expect(result.iokit).toEqual(['RootDomainUserClient']);
    expect(result.dropped).toEqual(['IOSurfaceRootUserClient']);
  });

  it('opens nothing when the project lists none', () => {
    const result = resolveIokit({
      machine: { 'sandbox.iokit': ['RootDomainUserClient'] },
      project: undefined,
    });

    expect(result).toEqual({ iokit: [], dropped: [] });
  });

  it('opens nothing when the machine lists none', () => {
    const result = resolveIokit({
      machine: undefined,
      project: { 'sandbox.iokit': ['RootDomainUserClient'] },
    });

    expect(result.iokit).toEqual([]);
    expect(result.dropped).toEqual(['RootDomainUserClient']);
  });

  it('matches names exactly, never by prefix', () => {
    const result = resolveIokit({
      machine: { 'sandbox.iokit': ['RootDomain'] },
      project: { 'sandbox.iokit': ['RootDomainUserClient'] },
    });

    expect(result.iokit).toEqual([]);
  });
});
