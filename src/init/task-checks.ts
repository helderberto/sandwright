const TARGETS = ['typecheck', 'lint', 'test'] as const;

const targetsOf = (text: string) =>
  text.split('\n').flatMap((line) => {
    const match = /^([A-Za-z0-9_-][A-Za-z0-9_.-]*)[^:=\n]*:(?![:=])/.exec(line);
    return match?.[1] === undefined ? [] : [match[1]];
  });

const checksOf = ({ text, run }: { text: string | undefined; run: string }) => {
  const targets = targetsOf(text ?? '');
  const wanted = TARGETS.filter((name) => targets.includes(name));
  const found = wanted.length === 0 && targets.includes('check') ? ['check'] : wanted;
  return found.map((name) => `${run} ${name}`);
};

// The checks a Makefile or a justfile names, a Makefile first.
export const taskChecks = (contents: Readonly<Record<string, string>>) => {
  const make = checksOf({ text: contents.Makefile, run: 'make' });
  return make.length > 0
    ? make
    : checksOf({ text: contents.justfile ?? contents.Justfile, run: 'just' });
};
