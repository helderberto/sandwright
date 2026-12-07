import { createHash } from 'node:crypto';
import { join } from 'node:path';

// One pause per agent and login: a hash names the login without writing the token down.
export const pausePath = ({ dir, agent, login }: { dir: string; agent: string; login: string }) =>
  join(dir, `${agent}-${createHash('sha256').update(login).digest('hex').slice(0, 12)}.json`);
