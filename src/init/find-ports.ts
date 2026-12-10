import type { RepoFacts } from './types.ts';

const ENV_FILE = '.env.example';
const COMPOSE_FILES = ['compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml'];

const DEFAULT_PORTS: Readonly<Record<string, number>> = {
  postgres: 5432,
  postgresql: 5432,
  redis: 6379,
  rediss: 6379,
  mysql: 3306,
  mongodb: 27017,
  amqp: 5672,
};

const WEB_SCHEMES = new Set(['http', 'https', 'ws', 'wss']);
const URL_PATTERN = /\b([a-z][a-z0-9+.-]*):\/\/(?:[^\s@/'"]*@)?([^\s:/'"?#]+)(?::(\d+))?/gi;
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|[^.]+)$/;
const COMPOSE_PORT = /^\s*-\s*["']?(?:[\d.]+:)?(\d+):\d+(?:\/\w+)?["']?\s*$/;

const envPorts = (text: string) =>
  [...text.matchAll(URL_PATTERN)].flatMap(([, scheme = '', host = '', port]) => {
    const name = scheme.toLowerCase();
    if (WEB_SCHEMES.has(name) || !LOCAL_HOST.test(host)) {
      return [];
    }
    const found = port === undefined ? DEFAULT_PORTS[name] : Number(port);
    return found === undefined ? [] : [found];
  });

const composePorts = (text: string) => {
  const lines = text.split('\n');
  return lines.flatMap((line, i) => {
    const match = COMPOSE_PORT.exec(line);
    const inPorts = lines
      .slice(0, i)
      .toReversed()
      .find((previous) => !/^\s*-/.test(previous));
    return match?.[1] !== undefined && /^\s*ports\s*:/.test(inPorts ?? '')
      ? [Number(match[1])]
      : [];
  });
};

// Local service ports the repo's tests likely need, sorted without duplicates.
export const findPorts = ({ files, contents }: RepoFacts): readonly number[] => {
  const fromEnv = files.includes(ENV_FILE) ? envPorts(contents[ENV_FILE] ?? '') : [];
  const fromCompose = COMPOSE_FILES.filter((file) => files.includes(file)).flatMap((file) =>
    composePorts(contents[file] ?? ''),
  );
  return [...new Set([...fromEnv, ...fromCompose])].toSorted((a, b) => a - b);
};
