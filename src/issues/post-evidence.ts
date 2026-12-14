import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Exec } from '#/exec';
import type { EvidenceImage, EvidenceLink } from '#/shared';

const EVIDENCE_BRANCH = 'sandwright-evidence';

const API = 'repos/{owner}/{repo}';

const ensureBranch = async ({ gh, pr }: { gh: Exec; pr: string }) => {
  try {
    await gh(['api', `${API}/git/ref/heads/${EVIDENCE_BRANCH}`]);
  } catch {
    const sha = (
      await gh(['pr', 'view', pr, '--json', 'headRefOid', '--jq', '.headRefOid'])
    ).trim();
    await gh([
      'api',
      '--method',
      'POST',
      `${API}/git/refs`,
      '-f',
      `ref=refs/heads/${EVIDENCE_BRANCH}`,
      '-f',
      `sha=${sha}`,
    ]);
  }
};

// The contents API takes base64. A file holds it, since an image can outgrow an argument.
const upload = async ({ gh, image, to }: { gh: Exec; image: EvidenceImage; to: string }) => {
  const dir = await mkdtemp(join(tmpdir(), 'sandwright-evidence-'));
  try {
    const encoded = join(dir, 'content');
    await writeFile(encoded, (await readFile(image.path)).toString('base64'));
    await gh([
      'api',
      '--method',
      'PUT',
      `${API}/contents/${to}`,
      '-f',
      `message=evidence: ${image.name}`,
      '-f',
      `branch=${EVIDENCE_BRANCH}`,
      '-F',
      `content=@${encoded}`,
    ]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

// Puts the run's screenshots on a branch of their own, so none lands in the pull request's diff,
// and comments them on the pull request. An image GitHub refuses is left out.
export const postEvidence = async ({
  gh,
  run,
}: {
  gh: Exec;
  run: { pr: string; runId: string; images: readonly EvidenceImage[] };
}): Promise<readonly EvidenceLink[]> => {
  if (run.images.length === 0) {
    return [];
  }
  const repoUrl = (await gh(['repo', 'view', '--json', 'url', '--jq', '.url'])).trim();
  await ensureBranch({ gh, pr: run.pr });
  const number = run.pr.trim().split('/').at(-1) ?? '';
  // One at a time: GitHub refuses two commits to a branch at once.
  const links = await run.images.reduce<Promise<readonly EvidenceLink[]>>(async (done, image) => {
    const earlier = await done;
    const to = `${number}/${run.runId}/${image.name}`;
    try {
      await upload({ gh, image, to });
    } catch {
      return earlier;
    }
    return [
      ...earlier,
      { name: image.name, url: `${repoUrl}/blob/${EVIDENCE_BRANCH}/${to}?raw=true` },
    ];
  }, Promise.resolve([]));
  if (links.length > 0) {
    await gh([
      'pr',
      'comment',
      run.pr,
      '--body',
      [
        'Screenshots of the changed pages, taken by sandwright after the checks passed.',
        ...links.map(({ name, url }) => `### ${name}\n\n![${name}](${url})`),
      ].join('\n\n'),
    ]);
  }
  return links;
};
