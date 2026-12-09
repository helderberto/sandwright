import { postReport } from './post-report.ts';

const MARKER = '<!-- sandwright-morning-report -->';

// A fake gh: answers by the subcommand, and records every call.
const fakeGh = ({ issues = '[]', comments = '[]' }: { issues?: string; comments?: string }) => {
  const calls: (readonly string[])[] = [];
  const gh = vi.fn(async (args: readonly string[]) => {
    calls.push(args);
    if (args[0] === 'issue' && args[1] === 'list') {
      return issues;
    }
    if (args[0] === 'issue' && args[1] === 'create') {
      return 'https://github.com/o/r/issues/12\n';
    }
    if (args[0] === 'api' && args.includes('GET')) {
      return comments;
    }
    return '';
  });
  return { gh, calls };
};

const verbs = (calls: readonly (readonly string[])[]) =>
  calls.map((args) =>
    args
      .filter((arg) => !arg.startsWith('--'))
      .slice(0, 2)
      .join(' '),
  );

describe('postReport', () => {
  it('opens the report issue once, pins it and comments the report', async () => {
    const { gh, calls } = fakeGh({});

    await postReport({ gh, text: 'Needs you: nothing', redact: (text) => text });

    expect(verbs(calls)).toEqual([
      'issue list',
      'issue create',
      'issue pin',
      'api repos/{owner}/{repo}/issues/12/comments?per_page=100',
      'api repos/{owner}/{repo}/issues/12/comments',
    ]);
    const comment = calls.at(-1)?.join(' ') ?? '';
    expect(comment).toContain(MARKER);
    expect(comment).toContain('Needs you: nothing');
  });

  it('updates the day before comment on the same issue rather than opening another', async () => {
    const { gh, calls } = fakeGh({
      issues: JSON.stringify([{ number: 12 }]),
      comments: JSON.stringify([{ id: 99, body: `${MARKER}\nold` }]),
    });

    await postReport({ gh, text: 'new', redact: (text) => text });

    expect(verbs(calls)).toEqual([
      'issue list',
      'api repos/{owner}/{repo}/issues/12/comments?per_page=100',
      'api repos/{owner}/{repo}/issues/comments/99',
    ]);
    expect(calls.at(-1)).toContain('PATCH');
  });

  it('comments anew when the issue has no report comment yet', async () => {
    const { gh, calls } = fakeGh({
      issues: JSON.stringify([{ number: 12 }]),
      comments: JSON.stringify([{ id: 5, body: 'a person wrote this' }]),
    });

    await postReport({ gh, text: 'new', redact: (text) => text });

    expect(calls.at(-1)).toContain('POST');
  });

  it('masks secrets before posting', async () => {
    const { gh, calls } = fakeGh({ issues: JSON.stringify([{ number: 12 }]) });

    await postReport({ gh, text: 'token abc', redact: (text) => text.replaceAll('abc', '***') });

    expect(calls.at(-1)?.join(' ')).toContain('token ***');
  });

  it('still comments when pinning fails', async () => {
    const { gh, calls } = fakeGh({});
    gh.mockImplementation(async (args) => {
      calls.push(args);
      if (args[1] === 'pin') {
        throw new Error('3 pinned already');
      }
      return args[1] === 'create' ? 'https://github.com/o/r/issues/12' : '[]';
    });

    await postReport({ gh, text: 't', redact: (text) => text });

    expect(calls.at(-1)).toContain('POST');
  });
});
