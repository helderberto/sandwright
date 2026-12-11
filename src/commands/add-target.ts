import { basename, resolve } from 'node:path';

export type AddTarget =
  | { readonly kind: 'clone'; readonly url: string; readonly repo: string }
  | { readonly kind: 'path'; readonly repo: string };

const isRemote = (target: string) => /^(https?:\/\/|git@|ssh:\/\/)/.test(target);

// A remote clones beside the folder it runs in, as git clone would. Anything else is a path.
export const addTarget = ({ target, cwd }: { target: string; cwd: string }): AddTarget => {
  if (!isRemote(target)) {
    return { kind: 'path', repo: resolve(cwd, target) };
  }
  const name = basename(target.replace(/\/$/, '').replace(/^.*:/, '/')).replace(/\.git$/, '');
  return { kind: 'clone', url: target, repo: resolve(cwd, name) };
};
