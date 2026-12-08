import { createHash } from 'node:crypto';

export const PROJECT_ID_PATTERN = /^[0-9a-f]{12}$/;

// Names a repo in a URL or a file name, without its path.
export const projectId = (repo: string) =>
  createHash('sha256').update(repo).digest('hex').slice(0, 12);
