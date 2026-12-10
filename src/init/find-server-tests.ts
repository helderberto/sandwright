import type { RepoFacts } from './types.ts';

const BY_FILE: readonly { readonly name: string; readonly pattern: RegExp }[] = [
  { name: 'Gradle', pattern: /(^|\/)(build|settings)\.gradle(\.kts)?$/ },
  { name: 'Maven', pattern: /(^|\/)pom\.xml$/ },
];

const BY_PACKAGE: readonly { readonly name: string; readonly dependency: string }[] = [
  { name: 'supertest', dependency: 'supertest' },
];

// The tools in a repo whose tests start a server on loopback: Gradle and Maven run test workers
// over it, and supertest starts the app. Seatbelt on macOS can't run them safely, so they need the VM mode.
export const findServerTests = ({ files, contents }: RepoFacts): readonly string[] => {
  const manifest = contents['package.json'] ?? '';
  return [
    ...BY_FILE.filter(({ pattern }) => files.some((file) => pattern.test(file))).map(
      ({ name }) => name,
    ),
    ...BY_PACKAGE.filter(({ dependency }) => manifest.includes(`"${dependency}"`)).map(
      ({ name }) => name,
    ),
  ];
};
