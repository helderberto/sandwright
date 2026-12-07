export const PINS_KEY = 'sandwright:pinned-projects';

export type PinStorage = Pick<Storage, 'getItem' | 'setItem'>;

// A getter, since reading `localStorage` itself throws where storage is blocked.
type StorageGetter = () => PinStorage;

const parse = (value: string | null): readonly string[] => {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((pin): pin is string => typeof pin === 'string')
      : [];
  } catch {
    return [];
  }
};

// The pinned repo paths this browser keeps, in the order they were pinned.
export const readPins = (storage: StorageGetter): readonly string[] => {
  try {
    return parse(storage().getItem(PINS_KEY));
  } catch {
    return [];
  }
};

export const writePins = (storage: StorageGetter, pins: readonly string[]): void => {
  try {
    storage().setItem(PINS_KEY, JSON.stringify(pins));
  } catch {
    // Storage can be off (private mode); pins then last for this page only.
  }
};

export const togglePin = (pins: readonly string[], repo: string): readonly string[] =>
  pins.includes(repo) ? pins.filter((pin) => pin !== repo) : [...pins, repo];

// A pin whose project has no runs isn't shown. It stays stored, for when the project has runs again.
export const livePins = ({
  pins,
  repos,
}: {
  readonly pins: readonly string[];
  readonly repos: readonly string[];
}): readonly string[] => pins.filter((pin) => repos.includes(pin));
