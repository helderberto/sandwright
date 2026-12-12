import { notificationTarget } from './notification-target';

export const TRIAGE_PARAM = 'triage';

// The grouped notice of runs needing you opens triage mode on the Needs attention tab.
export const TRIAGE_URL = `/?tab=attention&${TRIAGE_PARAM}=1`;

export const STEP_MESSAGE = 'sandwright:notification-step';

const STEPS = ['continue', 'retry'] as const;

export type NotificationStep = (typeof STEPS)[number];

// What the worker posts to the dashboard: the page takes the step with its own write token.
export interface StepMessage {
  readonly type: typeof STEP_MESSAGE;
  readonly step: NotificationStep;
  readonly runId: string;
}

export type NotificationClick =
  | { readonly kind: 'step'; readonly message: StepMessage; readonly url: string }
  | { readonly kind: 'open'; readonly url: string };

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null && key in value
    ? (value as Readonly<Record<string, unknown>>)[key]
    : undefined;

const isStep = (value: unknown): value is NotificationStep => STEPS.some((step) => step === value);

// Only the step the notification offered, for the run it named. Anything else opens its target.
export const notificationClick = ({
  action,
  data,
}: {
  readonly action: string;
  readonly data: unknown;
}): NotificationClick => {
  const url = notificationTarget(data);
  const runId = field(data, 'runId');
  return isStep(action) && field(data, 'step') === action && typeof runId === 'string'
    ? { kind: 'step', message: { type: STEP_MESSAGE, step: action, runId }, url }
    : { kind: 'open', url };
};

export const parseStepMessage = (data: unknown): StepMessage | null => {
  const step = field(data, 'step');
  const runId = field(data, 'runId');
  return field(data, 'type') === STEP_MESSAGE && isStep(step) && typeof runId === 'string'
    ? { type: STEP_MESSAGE, step, runId }
    : null;
};
