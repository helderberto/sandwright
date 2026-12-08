// A pin whose project has no runs isn't shown. It stays stored, for when the project has runs again.
export const livePins = ({
  pins,
  repos,
}: {
  readonly pins: readonly string[];
  readonly repos: readonly string[];
}): readonly string[] => pins.filter((pin) => repos.includes(pin));
