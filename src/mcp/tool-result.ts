import { UNTRUSTED_BEGIN, UNTRUSTED_END, UNTRUSTED_NOTICE } from './constants.ts';
import type { ToolResult } from './types.ts';

const MARKER_REMOVED = '[marker removed]';

// Agent output can carry prompt injection: fence it, and say what it is.
export const untrusted = (body: string) =>
  [
    UNTRUSTED_NOTICE,
    UNTRUSTED_BEGIN,
    body.replaceAll(UNTRUSTED_END, MARKER_REMOVED).replaceAll(UNTRUSTED_BEGIN, MARKER_REMOVED),
    UNTRUSTED_END,
  ].join('\n');

export const textResult = ({
  parts,
  structured,
}: {
  parts: readonly string[];
  structured: Readonly<Record<string, unknown>>;
}): ToolResult => ({
  content: [{ type: 'text', text: parts.join('\n\n') }],
  structuredContent: structured,
});

export const errorResult = (message: string): ToolResult => ({
  content: [{ type: 'text', text: message }],
  isError: true,
});
