import type { Review, RunHandoff } from '#/shared';
import { NOTES_END, NOTES_START } from './constants.ts';
import { noteSection } from './note-sections.ts';
import { safeText } from './safe-text.ts';

const SECTIONS = ['Decisions', 'Tried and dropped'] as const;

const block = ({ title, text }: { title: string; text: string }) =>
  text === '' ? [] : [`### ${title}`, '', '```text', text, '```', ''];

const verdicts = (reviews: readonly Review[]) =>
  reviews.length === 0
    ? []
    : [
        '### Review',
        '',
        ...reviews.map(
          (review, i) => `Round ${i + 1}: ${review.verdict}, ${review.findings.length} findings`,
        ),
        '',
      ];

// The pull request's Notes: the agents' decisions, what they dropped, and the reviewer's verdicts.
export const pullNotes = ({
  handoff,
  reviews,
  secrets,
}: {
  handoff: RunHandoff | null;
  reviews: readonly Review[];
  secrets: readonly string[];
}) => {
  const parts = [
    ...SECTIONS.flatMap((title) =>
      block({
        title,
        text: safeText({ text: noteSection({ note: handoff?.note ?? '', name: title }), secrets }),
      }),
    ),
    ...verdicts(reviews),
  ];
  return parts.length === 0 ? '' : [NOTES_START, '## Notes', '', ...parts, NOTES_END].join('\n');
};

// The body with its Notes section replaced, or added at the end.
export const withPullNotes = ({ body, section }: { body: string; section: string }) => {
  const start = body.indexOf(NOTES_START);
  const end = body.indexOf(NOTES_END);
  return start === -1 || end < start
    ? `${body.trimEnd()}\n\n${section}`
    : `${body.slice(0, start)}${section}${body.slice(end + NOTES_END.length)}`;
};
