import { findSecret } from './find-secret.js';

describe('findSecret', () => {
  it.each([
    ['a Claude token', 'token = sk-ant-oat01-abcdef'],
    ['a GitHub token', 'ghp_abcdefghijklmnop'],
    ['a fine-grained GitHub token', 'github_pat_11ABCDEF'],
    ['an AWS access key', 'AKIAIOSFODNN7EXAMPLE'],
    ['a private key', '-----BEGIN OPENSSH PRIVATE KEY-----'],
  ])('finds %s', (_, text) => {
    expect(findSecret({ text, secrets: [] })).toBe(true);
  });

  it('finds a secret it was given, whatever its shape', () => {
    expect(
      findSecret({ text: 'x = "plain-looking-value-123"', secrets: ['plain-looking-value-123'] }),
    ).toBe(true);
  });

  it('ignores ordinary text and short secrets that would match by chance', () => {
    expect(findSecret({ text: 'const risk = task-runner; id = 1', secrets: ['1', ''] })).toBe(
      false,
    );
  });
});
