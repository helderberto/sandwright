import { createRedact, type Review, type ReviewFinding } from '#/shared';

// Findings are agent text: in a code block, GitHub renders no mention, link or markup from them.
const inert = (text: string) => text.replaceAll('`', 'ʼ');

const findingLine = ({ file, line, problem }: ReviewFinding) => {
  const where = file === '' ? '' : `${file}${line === null ? '' : `:${line}`}: `;
  return `${where}${problem}`;
};

const findingsBlock = ({
  findings,
  redact,
}: {
  findings: readonly ReviewFinding[];
  redact: (text: string) => string;
}) =>
  findings.length === 0
    ? []
    : ['```text', ...findings.map((finding) => inert(redact(findingLine(finding)))), '```', ''];

// Each review round for a pull request's body: its verdict, then its findings, masked.
export const reviewSection = ({
  reviews,
  secrets,
}: {
  reviews: readonly Review[];
  secrets: readonly string[];
}) => {
  if (reviews.length === 0) {
    return '';
  }
  const redact = createRedact(secrets);
  return [
    '## Review',
    '',
    ...reviews.flatMap((review, i) => [
      `Round ${i + 1}: ${review.verdict}`,
      '',
      ...findingsBlock({ findings: review.findings, redact }),
    ]),
  ].join('\n');
};
