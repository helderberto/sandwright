import { diffLink } from './diff-link';

const PR = 'https://github.com/me/app/pull/7';
// GitHub names a file's diff anchor by the sha256 of its path: this one is src/a.ts.
const FILE = `${PR}/files#diff-072fc23b941d05af2383888f292b78e406e0e82a4a3f8ee698113dd9bcc79e5f`;

describe('diffLink', () => {
  it("points at the line in the pull request's diff", async () => {
    expect(await diffLink({ prUrl: PR, finding: { file: 'src/a.ts', line: 12 } })).toBe(
      `${FILE}R12`,
    );
  });

  it('points at the file when the finding has no line', async () => {
    expect(await diffLink({ prUrl: PR, finding: { file: 'src/a.ts', line: null } })).toBe(FILE);
  });
});
