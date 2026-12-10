import { findPorts } from './find-ports.ts';

describe('findPorts', () => {
  it('reads explicit ports from local URLs in .env.example', () => {
    expect(
      findPorts({
        files: ['.env.example'],
        contents: {
          '.env.example':
            'DATABASE_URL=postgres://u:p@localhost:5433/app\nREDIS_URL=redis://127.0.0.1:6380\n',
        },
      }),
    ).toEqual([5433, 6380]);
  });

  it('uses the default port of the scheme when the URL names none', () => {
    expect(
      findPorts({
        files: ['.env.example'],
        contents: {
          '.env.example':
            'DATABASE_URL="postgresql://u:p@localhost/app"\nREDIS_URL=redis://localhost\nM=mysql://db/x\nMONGO=mongodb://localhost\n',
        },
      }),
    ).toEqual([3306, 5432, 6379, 27017]);
  });

  it('ignores web URLs, remote hosts and unknown schemes without a port', () => {
    expect(
      findPorts({
        files: ['.env.example'],
        contents: {
          '.env.example':
            'APP_URL=http://localhost:3000\nAPI=https://api.example.com\nDB=postgres://u:p@db.example.com:5432/x\nX=foo://localhost\n',
        },
      }),
    ).toEqual([]);
  });

  it('reads host ports from a compose file', () => {
    expect(
      findPorts({
        files: ['docker-compose.yml'],
        contents: {
          'docker-compose.yml': [
            'services:',
            '  db:',
            '    ports:',
            '      - "5432:5432"',
            '      - 127.0.0.1:6379:6379',
            '      - "8080:80/tcp"',
            '  app:',
            '    command: x',
          ].join('\n'),
        },
      }),
    ).toEqual([5432, 6379, 8080]);
  });

  it('reads compose.yaml too, and merges without duplicates', () => {
    expect(
      findPorts({
        files: ['compose.yaml', '.env.example'],
        contents: {
          'compose.yaml': 'services:\n  db:\n    ports:\n      - 5432:5432\n',
          '.env.example': 'DATABASE_URL=postgres://localhost/app\n',
        },
      }),
    ).toEqual([5432]);
  });

  it('finds nothing without those files', () => {
    expect(findPorts({ files: ['package.json'], contents: {} })).toEqual([]);
  });
});
