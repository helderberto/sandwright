# Release on demand, not on every push to main

sandwright is an app run from a clone, not a package on npm: `sandwright update` pulls main, so main is what people run. Cutting a release on every push made each merge wait for a second CI run on a release pull request, a macOS runner, an approval GitHub asks for before the bot's run, and a tag: 15 to 40 minutes, by hand, for a version nobody installs.

So a release is cut when someone asks for one:

- **`gh workflow run release.yml`** runs CI, then cuts the release as before: a release pull request with what `changes/` lists, its dispatched CI run, the merge, the tag and the GitHub Release.
- **A push to main runs nothing,** except publishing a release commit merged by hand.
- **`changes/` keeps piling up** between releases, one file per change, and one release takes them all.

Main no longer gets a CI run of its own after a merge. The pull request's run is the check before a merge, with the platform and escape jobs when their paths change, and the release run's full CI is the check before a release.

Considered:

| We go with | Instead of | Because |
|---|---|---|
| A release on demand | A release on every push to main | Every merge waited on a second CI run and an approval, for a version nobody installs |
| A version bump in `package.json` | Tag-only releases, with the version read from the tag | The server panel shows the `package.json` version, and the update check compares it |
| On demand | A weekly scheduled release | Simpler to start; a schedule can call the same workflow later |
