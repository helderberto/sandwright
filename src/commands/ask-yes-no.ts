import { createInterface } from 'node:readline/promises';

export type Ask = (question: string) => Promise<boolean>;

export const askYesNo: Ask = async (question) => {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return /^y(es)?$/i.test((await prompt.question(`${question} [y/N] `)).trim());
  } finally {
    prompt.close();
  }
};

// null when nobody can answer: no terminal, and no --yes.
export const makeAsk = ({ yes, isTTY }: { yes: boolean; isTTY: boolean }): Ask | null => {
  if (yes) {
    return async () => true;
  }
  return isTTY ? askYesNo : null;
};
