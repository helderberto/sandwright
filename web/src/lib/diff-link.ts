import type { ReviewFinding } from './types';

const sha256 = async (text: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

// A finding's place in its pull request's diff: GitHub anchors a file by the sha256 of its path.
export const diffLink = async ({
  prUrl,
  finding,
}: {
  readonly prUrl: string;
  readonly finding: Pick<ReviewFinding, 'file' | 'line'>;
}): Promise<string> =>
  `${prUrl}/files#diff-${await sha256(finding.file)}${finding.line === null ? '' : `R${finding.line}`}`;
