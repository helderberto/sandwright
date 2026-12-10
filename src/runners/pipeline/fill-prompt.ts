const PLACEHOLDER = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/gu;

// promptArgs fill the brief's placeholders. A run with checks sends an inline prompt.
export const fillPrompt = ({
  text,
  args,
}: {
  text: string;
  args: Readonly<Record<string, string>>;
}) => text.replace(PLACEHOLDER, (match, key: string) => args[key] ?? match);
