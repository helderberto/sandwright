import { reviewHold } from './review-hold.ts';

const REF = 'refs/remotes/origin/main';

// A git that knows the default branch, the policy file on it, and the branch's diff.
const fakeGit = ({ policy, changed }: { policy?: string | Error; changed: string }) =>
  vi.fn(async (args: readonly string[]) => {
    const key = args.join(' ');
    if (key === 'symbolic-ref -q refs/remotes/origin/HEAD') {
      return 'refs/remotes/origin/main\n';
    }
    if (args[0] === 'ls-tree') {
      return policy === undefined ? '' : '100644 blob abc\t.sandwright/policy.json\n';
    }
    if (args[0] === 'show') {
      if (policy instanceof Error || policy === undefined) {
        throw policy ?? new Error('no file');
      }
      return policy;
    }
    return args[0] === 'diff' ? changed : '';
  });

describe('reviewHold', () => {
  it('is null with no policy file on the default branch', async () => {
    const git = fakeGit({ changed: 'src/auth/a.ts\n' });

    await expect(reviewHold({ git, branch: 'b' })).resolves.toBeNull();
  });

  it('holds a branch that touches a review path', async () => {
    const git = fakeGit({
      policy: '{"paths":{"src/auth/**":"review"}}',
      changed: 'src/auth/a.ts\n',
    });

    await expect(reviewHold({ git, branch: 'b' })).resolves.toContain('src/auth/a.ts');
  });

  it('lets a branch with only auto paths land', async () => {
    const git = fakeGit({
      policy: '{"paths":{"src/auth/**":"review"}}',
      changed: 'src/ui/a.ts\ndocs/a.md\n',
    });

    await expect(reviewHold({ git, branch: 'b' })).resolves.toBeNull();
  });

  it('reads the policy from the default branch, not from the branch', async () => {
    const git = fakeGit({ policy: '{"paths":{}}', changed: 'a.ts\n' });

    await reviewHold({ git, branch: 'sandwright/1' });

    expect(git).toHaveBeenCalledWith(['show', `${REF}:.sandwright/policy.json`]);
  });

  it('holds everything when the policy file is invalid', async () => {
    const git = fakeGit({ policy: '{"paths":{"src/**":"yolo"}}', changed: 'docs/a.md\n' });

    await expect(reviewHold({ git, branch: 'b' })).resolves.toContain('invalid');
  });

  it('holds everything when the policy file exists but cannot be read', async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'ls-tree') {
        return '100644 blob abc\t.sandwright/policy.json\n';
      }
      if (args[0] === 'show') {
        throw new Error('boom');
      }
      return args[0] === 'diff' ? 'docs/a.md\n' : 'refs/remotes/origin/main\n';
    });

    await expect(reviewHold({ git, branch: 'b' })).resolves.toContain('boom');
  });

  it('holds when git cannot say what changed', async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'diff') {
        throw new Error('bad ref');
      }
      return 'refs/remotes/origin/main\n';
    });

    await expect(reviewHold({ git, branch: 'b' })).resolves.toContain('bad ref');
  });
});
