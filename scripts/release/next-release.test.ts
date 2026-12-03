import { nextRelease } from "./next-release.js";

const HEADER = "# Changelog\n\nIntro.\n\n";
const REPO = "https://github.com/me/tool";

describe("nextRelease", () => {
  it("cuts the first release from the Unreleased entries", () => {
    const changelog = `${HEADER}## [Unreleased]\n\n### Added\n\n- A run command.\n\n[unreleased]: ${REPO}/commits/main\n`;

    expect(nextRelease({ changelog, current: "0.0.0", date: "2026-12-03" })).toEqual({
      version: "0.1.0",
      notes: "### Added\n\n- A run command.",
      changelog:
        `${HEADER}## [Unreleased]\n\n## [0.1.0] - 2026-12-03\n\n### Added\n\n- A run command.\n\n` +
        `[unreleased]: ${REPO}/compare/v0.1.0...HEAD\n[0.1.0]: ${REPO}/releases/tag/v0.1.0\n`,
    });
  });

  it("links a later release to a comparison with the one before", () => {
    const changelog =
      `${HEADER}## [Unreleased]\n\n### Fixed\n\n- A crash.\n\n## [0.1.0] - 2026-12-03\n\n### Added\n\n- A run command.\n\n` +
      `[unreleased]: ${REPO}/compare/v0.1.0...HEAD\n[0.1.0]: ${REPO}/releases/tag/v0.1.0\n`;

    const release = nextRelease({ changelog, current: "0.1.0", date: "2026-12-04" });

    expect(release?.version).toBe("0.1.1");
    expect(release?.notes).toBe("### Fixed\n\n- A crash.");
    expect(release?.changelog).toContain(
      `[unreleased]: ${REPO}/compare/v0.1.1...HEAD\n[0.1.1]: ${REPO}/compare/v0.1.0...v0.1.1\n[0.1.0]:`,
    );
    expect(release?.changelog).toContain("## [Unreleased]\n\n## [0.1.1] - 2026-12-04\n\n### Fixed");
  });

  it("releases nothing when Unreleased has no entries", () => {
    const changelog = `${HEADER}## [Unreleased]\n\n### Added\n\n## [0.1.0] - 2026-12-03\n\n[unreleased]: ${REPO}/compare/v0.1.0...HEAD\n`;

    expect(nextRelease({ changelog, current: "0.1.0", date: "2026-12-04" })).toBeNull();
  });

  it("refuses a changelog without an Unreleased section or its link", () => {
    expect(() => nextRelease({ changelog: HEADER, current: "0.1.0", date: "2026-12-04" })).toThrow(
      "CHANGELOG.md needs a ## [Unreleased] section and an [unreleased]: link",
    );
  });
});
