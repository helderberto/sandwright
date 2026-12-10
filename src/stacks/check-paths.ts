// Home folders and files that hold logins and keys. No toolchain path may be one, or hold one.
const SECRET_PATHS = [
  '.ssh',
  '.aws',
  '.gnupg',
  '.kube',
  '.docker',
  '.netrc',
  '.npmrc',
  '.pypirc',
  '.git-credentials',
  '.claude',
  '.codex',
  '.config/gh',
  '.config/gcloud',
  '.config/sandwright',
  '.config/hub',
  '.local/share/keyrings',
  '.cargo/credentials',
  '.cargo/credentials.toml',
  '.gem/credentials',
  '.m2/settings.xml',
  '.gradle/gradle.properties',
  '.composer/auth.json',
  '.nuget',
] as const;

const segmentsOf = (path: string) => path.split('/').filter((part) => part !== '' && part !== '.');

const escapesUp = (path: string) => path.split('/').includes('..');

export const boxRelativeRefusal = (path: string): string | null =>
  path.startsWith('/') || path.startsWith('~') || escapesUp(path) || segmentsOf(path).length === 0
    ? `"${path}" must be a folder inside the box home, relative to it`
    : null;

const holdsSecret = (rel: string) =>
  SECRET_PATHS.some(
    (secret) => rel === secret || rel.startsWith(`${secret}/`) || secret.startsWith(`${rel}/`),
  );

const absoluteHoldsSecret = (path: string) =>
  SECRET_PATHS.some((secret) => `${path}/`.includes(`/${secret}/`));

// Why a path can't be a read-only toolchain folder, or null when it can.
export const toolchainPathRefusal = (path: string): string | null => {
  const rule = `"${path}" can't be a toolchain path`;
  if (escapesUp(path)) {
    return `${rule}: it climbs out with ..`;
  }
  if (path.startsWith('~/')) {
    const rel = segmentsOf(path.slice(2)).join('/');
    if (rel === '') {
      return `${rule}: it is the whole home`;
    }
    return holdsSecret(rel) ? `${rule}: it is or holds a secret folder of the home` : null;
  }
  if (path.startsWith('/')) {
    if (segmentsOf(path).length < 2) {
      return `${rule}: it is too broad`;
    }
    return absoluteHoldsSecret(path) ? `${rule}: it is or holds a secret folder` : null;
  }
  return `${rule}: use ~/folder or an absolute path`;
};
