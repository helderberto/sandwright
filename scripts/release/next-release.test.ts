import { nextRelease } from './next-release.ts';

const HEADER = '# Changelog\n\nIntro.\n\n';
const REPO = 'https://github.com/me/tool';

describe('nextRelease', () => {
  it('cuts the first release from the Unreleased entries', () => {
    const changelog = `${HEADER}## [Unreleased]\n\n### Added\n\n- A run command.\n\n[unreleased]: ${REPO}/commits/main\n`;

    expect(nextRelease({ changelog, fragments: [], current: '0.0.0', date: '2026-12-03' })).toEqual(
      {
        version: '0.1.0',
        notes: '### Added\n\n- A run command.',
        changelog:
          `${HEADER}## [Unreleased]\n\n## [0.1.0] - 2026-12-03\n\n### Added\n\n- A run command.\n\n` +
          `[unreleased]: ${REPO}/compare/v0.1.0...HEAD\n[0.1.0]: ${REPO}/releases/tag/v0.1.0\n`,
      },
    );
  });

  it('links a later release to a comparison with the one before', () => {
    const changelog =
      `${HEADER}## [Unreleased]\n\n### Fixed\n\n- A crash.\n\n## [0.1.0] - 2026-12-03\n\n### Added\n\n- A run command.\n\n` +
      `[unreleased]: ${REPO}/compare/v0.1.0...HEAD\n[0.1.0]: ${REPO}/releases/tag/v0.1.0\n`;

    const release = nextRelease({ changelog, fragments: [], current: '0.1.0', date: '2026-12-04' });

    expect(release?.version).toBe('0.1.1');
    expect(release?.notes).toBe('### Fixed\n\n- A crash.');
    expect(release?.changelog).toContain(
      `[unreleased]: ${REPO}/compare/v0.1.1...HEAD\n[0.1.1]: ${REPO}/compare/v0.1.0...v0.1.1\n[0.1.0]:`,
    );
    expect(release?.changelog).toContain('## [Unreleased]\n\n## [0.1.1] - 2026-12-04\n\n### Fixed');
  });

  it('releases nothing when Unreleased has no entries', () => {
    const changelog = `${HEADER}## [Unreleased]\n\n### Added\n\n## [0.1.0] - 2026-12-03\n\n[unreleased]: ${REPO}/compare/v0.1.0...HEAD\n`;

    expect(
      nextRelease({ changelog, fragments: [], current: '0.1.0', date: '2026-12-04' }),
    ).toBeNull();
  });

  it('picks the bump from the fragments as from Unreleased sections', () => {
    const changelog = `${HEADER}## [Unreleased]\n\n## [1.0.0] - 2026-12-03\n\n[unreleased]: ${REPO}/compare/v1.0.0...HEAD\n`;
    const release = (section: 'Fixed' | 'Added' | 'Removed') =>
      nextRelease({
        changelog,
        fragments: [{ section, text: '- A change.' }],
        current: '1.0.0',
        date: '2026-12-04',
      });

    expect(release('Fixed')?.version).toBe('1.0.1');
    expect(release('Added')?.version).toBe('1.1.0');
    expect(release('Removed')?.version).toBe('2.0.0');
    expect(release('Fixed')?.notes).toBe('### Fixed\n\n- A change.');
  });

  it('combines the fragments with the entries under Unreleased', () => {
    const changelog = `${HEADER}## [Unreleased]\n\n### Fixed\n\n- A crash.\n\n## [0.1.0] - 2026-12-03\n\n[unreleased]: ${REPO}/compare/v0.1.0...HEAD\n`;

    const release = nextRelease({
      changelog,
      fragments: [
        { section: 'Fixed', text: '- A hang.' },
        { section: 'Added', text: '- A stop command.' },
      ],
      current: '0.1.0',
      date: '2026-12-04',
    });

    expect(release?.version).toBe('0.2.0');
    expect(release?.notes).toBe(
      '### Added\n\n- A stop command.\n\n### Fixed\n\n- A crash.\n- A hang.',
    );
    expect(release?.changelog).toContain(
      `## [Unreleased]\n\n## [0.2.0] - 2026-12-04\n\n${release?.notes}\n\n## [0.1.0]`,
    );
  });

  it('refuses a changelog without an Unreleased section or its link', () => {
    expect(() =>
      nextRelease({ changelog: HEADER, fragments: [], current: '0.1.0', date: '2026-12-04' }),
    ).toThrow('CHANGELOG.md needs a ## [Unreleased] section and an [unreleased]: link');
  });
});
