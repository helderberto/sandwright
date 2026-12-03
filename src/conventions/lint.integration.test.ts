import { ESLint } from 'eslint';

const eslint = new ESLint({ cwd: process.cwd() });

const ruleIds = async ({ code, filePath }: { code: string; filePath: string }) => {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(({ ruleId }) => ruleId);
};

const inSource = (code: string) => ruleIds({ code, filePath: 'src/job/example.ts' });

describe('lint conventions', () => {
  it('accepts code that follows them', async () => {
    await expect(
      inSource("import { runPool } from '#/pool';\nexport const run = runPool;\n"),
    ).resolves.toEqual([]);
  });

  it('formats with Prettier: single quotes', async () => {
    await expect(inSource('export const a = "x";\n')).resolves.toContain('prettier/prettier');
  });

  it('formats with Prettier: semicolons at the end', async () => {
    await expect(inSource("export const a = 'x'\n")).resolves.toContain('prettier/prettier');
  });

  it('forbids reaching into another module past its barrel', async () => {
    await expect(
      inSource('import { runPool } from "../pool/run-pool.js";\nexport const run = runPool;\n'),
    ).resolves.toContain('no-restricted-imports');
  });

  it('forbids an if without braces', async () => {
    await expect(
      inSource('export const f = (a: boolean) => {\n  if (a) return 1;\n  return 2;\n};\n'),
    ).resolves.toContain('curly');
  });

  it('forbids more than two parameters', async () => {
    await expect(
      inSource('export const f = (a: number, b: number, c: number) => a + b + c;\n'),
    ).resolves.toContain('@typescript-eslint/max-params');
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
      'no-restricted-syntax',
    );
  });

  it('lets tests use let, for counters and fixtures', async () => {
    const code = 'let n = 0;\nn += 1;\nexport const v = n;\n';

    await expect(ruleIds({ code, filePath: 'src/job/example.test.ts' })).resolves.toEqual([]);
  });
});
