// An empty pushInsteadOf prefix rewrites every push URL to a scheme git has no helper for.
// Agents can unset it: a guardrail for any agent, not a boundary (ADR 0007).
export const NO_PUSH_GIT_ENV = {
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: 'url.push-disabled-by-sandwright://.pushInsteadOf',
  GIT_CONFIG_VALUE_0: '',
} as const;
