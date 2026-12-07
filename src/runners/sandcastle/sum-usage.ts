import type { Usage } from '#/shared';

interface IterationUsage {
  readonly inputTokens: number;
  readonly cacheCreationInputTokens: number;
  readonly cacheReadInputTokens: number;
  readonly outputTokens: number;
}

export const addUsage = (a: Usage | undefined, b: Usage | undefined): Usage | undefined => {
  if (a === undefined || b === undefined) {
    return a ?? b;
  }
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
  };
};

const toUsage = (usage: IterationUsage): Usage => ({
  inputTokens: usage.inputTokens + usage.cacheCreationInputTokens + usage.cacheReadInputTokens,
  outputTokens: usage.outputTokens,
});

// Sandcastle reports usage per iteration, and only for agents it can parse.
export const sumUsage = (
  iterations: readonly { readonly usage?: IterationUsage }[],
): Usage | undefined =>
  iterations.reduce<Usage | undefined>(
    (total, { usage }) => addUsage(total, usage === undefined ? undefined : toUsage(usage)),
    undefined,
  );

// The pass's final context size: Sandcastle records each iteration's last model call.
export const lastContextSize = (
  iterations: readonly { readonly contextWindow?: { readonly tokens: number } }[],
): number | null => iterations.at(-1)?.contextWindow?.tokens ?? null;
