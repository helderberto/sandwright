import { findSecret } from './find-secret.ts';

// Fake tokens, joined at runtime so no token-shaped literal sits in this public repo.
const FAKE = {
  githubUser: ['ghu', 'x'.repeat(36)].join('_'),
  githubRefresh: ['ghr', 'y'.repeat(36)].join('_'),
  npm: ['npm', 'z'.repeat(36)].join('_'),
  stripeSecret: ['sk', 'live', 'f'.repeat(24)].join('_'),
  stripeRestricted: ['rk', 'live', 'f'.repeat(24)].join('_'),
  google: ['AI', 'za', 'f'.repeat(35)].join(''),
  slackBot: ['xoxb', '1'.repeat(12), '2'.repeat(13), 'f'.repeat(16)].join('-'),
  slackApp: ['xoxa', '2', '1'.repeat(12), 'fake'].join('-'),
  slackRefresh: ['xoxr', '1'.repeat(12), 'fake'].join('-'),
  jwt: ['eyJ' + 'f'.repeat(8), 'eyJ' + 'g'.repeat(8), 'h'.repeat(8)].join('.'),
};

describe('findSecret', () => {
  it.each([
    ['a Claude token', 'token = sk-ant-oat01-abcdef'],
    ['a GitHub token', 'ghp_abcdefghijklmnop'],
    ['a fine-grained GitHub token', 'github_pat_11ABCDEF'],
    ['an AWS access key', 'AKIAIOSFODNN7EXAMPLE'],
    ['a private key', '-----BEGIN OPENSSH PRIVATE KEY-----'],
    ['a GitHub user-to-server token', FAKE.githubUser],
    ['a GitHub refresh token', FAKE.githubRefresh],
    ['an npm token', `NPM_TOKEN=${FAKE.npm}`],
    ['a Stripe secret key', FAKE.stripeSecret],
    ['a Stripe restricted key', FAKE.stripeRestricted],
    ['a Google API key', `key=${FAKE.google}`],
    ['a Slack bot token', FAKE.slackBot],
    ['a Slack app-level token', FAKE.slackApp],
    ['a Slack refresh token', FAKE.slackRefresh],
    ['a JWT', `Authorization: Bearer ${FAKE.jwt}`],
  ])('finds %s', (_, text) => {
    expect(findSecret({ text, secrets: [] })).toBe(true);
  });

  it.each([
    ['words with sk- inside', 'const risk = task-runner; desk-lamp'],
    ['an npm config variable', 'npm_config_cache=/tmp/npm'],
    ['a short npm_ name', 'npm_package_name'],
    ['a Stripe test key name', 'STRIPE_KEY=sk_test_value'],
    ['a word starting AIza, too short', 'AIzawhatever'],
    ['a hug', 'see you soon xoxo-love'],
    ['a word starting eyJ', 'eyJust kidding'],
    ['a dotted name', 'see config.yaml.example and v1.2.3'],
    ['a GitHub prefix in prose', 'the ghu prefix and ghr files'],
  ])('ignores %s', (_, text) => {
    expect(findSecret({ text, secrets: [] })).toBe(false);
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
