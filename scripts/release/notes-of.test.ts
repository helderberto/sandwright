import { notesOf } from './notes-of.ts';

const CHANGELOG = `# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-04

### Added

- A flag.

### Fixed

- A crash.

## [0.1.0] - 2026-12-03

### Added

- A run command.

[unreleased]: https://example.com/compare/v0.2.0...HEAD
`;

describe('notesOf', () => {
  it('returns the section of a version', () => {
    expect(notesOf({ changelog: CHANGELOG, version: '0.2.0' })).toBe(
      '### Added\n\n- A flag.\n\n### Fixed\n\n- A crash.',
    );
  });

  it('stops at the link definitions after the last version', () => {
    expect(notesOf({ changelog: CHANGELOG, version: '0.1.0' })).toBe(
      '### Added\n\n- A run command.',
    );
  });

  it('returns null for a version with no section', () => {
    expect(notesOf({ changelog: CHANGELOG, version: '9.9.9' })).toBeNull();
  });
});
