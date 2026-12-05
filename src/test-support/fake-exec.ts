import type { Exec } from '#/issues';

// A command, such as git, that answers the arguments it knows and fails on any other.
export const fakeExec = (answers: Readonly<Record<string, string>>) =>
  vi.fn<Exec>(async (args) => {
    const key = args.join(' ');
    const answer = answers[key];
    if (answer === undefined) {
      throw new Error(`${key} failed`);
    }
    return answer;
  });
