import { existsSync } from 'node:fs';
import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { claudeCode } from '#/agents';
import { worktreeOf } from '#/shared';
import { it } from '#/test-support';
import { bedIn } from './sandbox-bed.ts';
import { sandwrightSandbox } from './sandwright-sandbox.ts';

// Stands in for claude: it saves a session under its home, as the real one does.
const FAKE_CLAUDE = `#!/bin/sh
cat > /dev/null
dir="$HOME/.claude/projects/$(pwd | sed 's/[^a-zA-Z0-9]/-/g')"
mkdir -p "$dir"
echo '{"type":"user"}' > "$dir/sess-0001.jsonl"
echo '{"type":"result","session_id":"sess-0001","usage":{"input_tokens":1,"output_tokens":1}}'
`;

describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'a session the agent saves in the sandbox',
  () => {
    it("is copied to the host's home, where claude --resume finds it from the worktree", async ({
      tempDir,
    }) => {
      const { job, home } = await bedIn(tempDir);
      const bin = join(tempDir, 'bin');
      await mkdir(bin);
      await writeFile(join(bin, 'claude'), FAKE_CLAUDE);
      await chmod(join(bin, 'claude'), 0o755);
      vi.stubEnv('PATH', `${bin}:${process.env.PATH}`);
      const session = await sandwrightSandbox.create({ job, secrets: {} });
      try {
        await session.run({
          agent: claudeCode,
          settings: { extraArgs: [], config: {} },
          prompt: 'x',
          maxIterations: 1,
          signal: new AbortController().signal,
          trackActivity: () => {},
        });
      } finally {
        await session.close();
      }

      const folder = worktreeOf(job).replaceAll(/[^a-zA-Z0-9]/g, '-');
      expect(existsSync(join(home, '.claude', 'projects', folder, 'sess-0001.jsonl'))).toBe(true);
    });
  },
);
