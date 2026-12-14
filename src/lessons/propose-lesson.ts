import { join } from 'node:path';
import type { Exec } from '#/exec';
import { createRedact, findSecret } from '#/shared';
import { lessonBranch } from './constants.ts';
import { isDuplicate } from './is-duplicate.ts';
import { lessonPrompt } from './lesson-prompt.ts';
import { parseLesson } from './parse-lesson.ts';
import type { LessonEvent } from './types.ts';

export type Proposed =
  | { readonly kind: 'opened'; readonly url: string }
  | { readonly kind: 'skipped'; readonly reason: 'no rule' | 'duplicate' | 'secret' };

interface Tools {
  readonly git: Exec;
  readonly gh: Exec;
  // One agent pass on a prompt: what it printed.
  readonly ask: (prompt: string) => Promise<string>;
  readonly write: (path: string, text: string) => Promise<void>;
  // The agent's own secret values, never shown in a rule or in the pull request.
  readonly secrets: readonly string[];
  readonly workDir: string;
  readonly base: string;
}

const body = ({
  event,
  rule,
  secrets,
}: {
  event: LessonEvent;
  rule: string;
  secrets: readonly string[];
}) =>
  [
    `Proposed by sandwright after run ${event.runId} (${event.kind}).`,
    `Rule: ${rule}`,
    `Pull request: ${event.pr}`,
    `Evidence:\n\`\`\`diff\n${createRedact(secrets)(event.excerpt).replaceAll('```', "'''")}\n\`\`\``,
  ].join('\n\n');

// Opens the pull request in a throwaway worktree, so the repo's own checkout is never touched.
const openPull = async ({
  event,
  file,
  rule,
  text,
  tools,
}: {
  event: LessonEvent;
  file: string;
  rule: string;
  text: string;
  tools: Tools;
}) => {
  const { git, gh, workDir, base } = tools;
  const branch = lessonBranch(event);
  await git(['worktree', 'add', '-b', branch, workDir, `refs/remotes/origin/${base}`]);
  try {
    const head = text === '' || text.endsWith('\n') ? text : `${text}\n`;
    await tools.write(join(workDir, file), `${head}- ${rule}\n`);
    await git(['-C', workDir, 'add', file]);
    await git(['-C', workDir, 'commit', '-m', `docs: lesson from ${event.kind} of ${event.runId}`]);
    await git(['-C', workDir, 'push', 'origin', branch]);
    const url = await gh([
      'pr',
      'create',
      '--head',
      branch,
      '--base',
      base,
      '--title',
      `docs: ${file} lesson from ${event.kind} of ${event.runId}`,
      '--body',
      body({ event, rule, secrets: tools.secrets }),
    ]).catch(async (error: unknown) => {
      await git(['push', 'origin', '--delete', branch]).catch(() => '');
      throw error;
    });
    return url.trim();
  } finally {
    await git(['worktree', 'remove', '--force', workDir]).catch(() => '');
    await git(['branch', '-D', branch]).catch(() => '');
  }
};

// Drafts at most one rule from the event and proposes it as a pull request, never a direct commit.
export const proposeLesson = async ({
  event,
  file,
  tools,
}: {
  event: LessonEvent;
  file: string;
  tools: Tools;
}): Promise<Proposed> => {
  const { git, base } = tools;
  const ref = `refs/remotes/origin/${base}`;
  await git(['fetch', 'origin', `+refs/heads/${base}:${ref}`]);
  const text = await git(['show', `${ref}:${file}`]).catch(() => '');
  const rule = parseLesson(await tools.ask(lessonPrompt({ event, instructions: text, file })));
  if (rule === null) {
    return { kind: 'skipped', reason: 'no rule' };
  }
  if (findSecret({ text: rule, secrets: tools.secrets })) {
    return { kind: 'skipped', reason: 'secret' };
  }
  if (isDuplicate({ rule, text })) {
    return { kind: 'skipped', reason: 'duplicate' };
  }
  return { kind: 'opened', url: await openPull({ event, file, rule, text, tools }) };
};
