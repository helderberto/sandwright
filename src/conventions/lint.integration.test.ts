import { ESLint } from 'eslint';
import { check, resolveConfig } from 'prettier';

// The snippets have no file on disk, so the type-aware rules read them in a default project.
const eslint = new ESLint({
  cwd: process.cwd(),
  overrideConfig: {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['src/job/example.ts', 'src/job/example.test.ts'] },
      },
    },
  },
});
// The first lint loads the presets and the import resolver, which takes seconds under load.
// Collection has no timeout, so pay that cost here.
await eslint.lintText("import { runPool } from '#/pool';\nexport const run = runPool;\n", {
  filePath: 'src/job/example.ts',
});

const ruleIds = async ({ code, filePath }: { code: string; filePath: string }) => {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(({ ruleId }) => ruleId);
};

const inSource = (code: string) => ruleIds({ code, filePath: 'src/job/example.ts' });

const isFormatted = async (code: string) => {
  const filepath = 'src/job/example.ts';
  return check(code, { ...(await resolveConfig(filepath)), filepath });
};

describe('lint conventions', () => {
  it('accepts code that follows them', async () => {
    await expect(
      inSource("import { runPool } from '#/pool';\nexport const run = runPool;\n"),
    ).resolves.toEqual([]);
  });

  it('formats with Prettier: single quotes', async () => {
    await expect(isFormatted('export const a = "x";\n')).resolves.toBe(false);
  });

  it('formats with Prettier: semicolons at the end', async () => {
    await expect(isFormatted("export const a = 'x'\n")).resolves.toBe(false);
  });

  it('forbids reaching into another module past its barrel', async () => {
    await expect(
      inSource('import { runPool } from "../pool/run-pool.js";\nexport const run = runPool;\n'),
    ).resolves.toContain('no-restricted-syntax');
  });

  it('forbids an if without braces', async () => {
    await expect(
      inSource('export const f = (a: boolean) => {\n  if (a) return 1;\n  return 2;\n};\n'),
    ).resolves.toContain('curly');
  });

  it('forbids more than two parameters', async () => {
    await expect(
      inSource('export const f = (a: number, b: number, c: number) => a + b + c;\n'),
    ).resolves.toContain('helderberto/max-params');
  });

  it('forbids let and push in source files', async () => {
    const ids = await inSource(
      'export const f = (xs: number[]) => {\n  let n = 0;\n  n = 1;\n  xs.push(n);\n};\n',
    );

    expect(ids.filter((id) => id === 'no-restricted-syntax')).toHaveLength(2);
  });

  it("forbids reassigning a parameter's fields", async () => {
    await expect(
      inSource('export const f = (o: { a: number }) => {\n  o.a = 1;\n};\n'),
    ).resolves.toContain('no-param-reassign');
  });

  it('forbids files over 200 lines', async () => {
    const code = Array.from({ length: 201 }, (_, i) => `export const v${i} = ${i};`).join('\n');

    await expect(inSource(`${code}\n`)).resolves.toContain('max-lines');
  });

  it('forbids export *, so a barrel names everything it exposes', async () => {
    await expect(inSource('export * from "./build-job.js";\n')).resolves.toContain(
      'no-restricted-syntax',
    );
  });

  it('forbids export default, so imports keep the exported name', async () => {
    await expect(inSource('const f = () => 1;\nexport default f;\n')).resolves.toContain(
      'import-x/no-default-export',
    );
  });

  it('lets tests use let, for counters and fixtures', async () => {
    const code = 'let n = 0;\nn += 1;\nexport const v = n;\n';

    await expect(ruleIds({ code, filePath: 'src/job/example.test.ts' })).resolves.toEqual([]);
  });
});
