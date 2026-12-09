import type { Profile } from './seatbelt-types.ts';

// The sandbox-exec argument list. The profile text holds no path: each rides as a -D parameter.
export const seatbeltArgs = ({
  profile,
  argv,
}: {
  profile: Profile;
  argv: readonly string[];
}): readonly string[] => [
  '-p',
  profile.text,
  ...Object.entries(profile.params).flatMap(([key, value]) => ['-D', `${key}=${value}`]),
  ...argv,
];
