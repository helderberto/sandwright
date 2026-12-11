import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';

export type AddTarget =
  | { readonly kind: 'clone'; readonly url: string; readonly repo: string }
  | { readonly kind: 'path'; readonly repo: string };

const isRemote = (target: string) => /^(https?:\/\/|git@|ssh:\/\/)/.test(target);

// A remote clones beside the folder it runs in, as git clone would. Anything else is a path.
export const addTarget = ({
  target,
  cwd,
  home = homedir(),
}: {
  target: string;
  cwd: string;
  home?: string;
}): AddTarget => {
  if (!isRemote(target)) {
    const path = target === '~' || target.startsWith('~/') ? join(home, target.slice(1)) : target;
    return { kind: 'path', repo: resolve(cwd, path) };
  }
  const name = basename(target.replace(/\/$/, '').replace(/^.*:/, '/')).replace(/\.git$/, '');
  return { kind: 'clone', url: target, repo: resolve(cwd, name) };
};
