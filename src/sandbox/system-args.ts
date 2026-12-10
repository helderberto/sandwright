import type { SystemLayout } from './types.ts';

const roBind = (path: string) => ['--ro-bind', path, path];

// bwrap can't ro-bind a symlink such as /bin on a merged-/usr distro, so it is recreated.
export const systemArgs = ({
  dirs,
  etc,
  links,
  resolvConfTarget,
}: SystemLayout): readonly string[] => [
  ...dirs.flatMap(roBind),
  ...etc.flatMap(roBind),
  ...links.flatMap(({ path, target }) => ['--symlink', target, path]),
  ...(resolvConfTarget === null ? [] : roBind(resolvConfTarget)),
];
