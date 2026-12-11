export type SetupStep = 'add' | 'label' | 'triage' | 'status';

export type SetupRequest =
  | { readonly step: 'add'; readonly target: string; readonly dryRun: boolean }
  | { readonly step: 'label'; readonly repo: string; readonly number: number }
  | { readonly step: 'triage' | 'status'; readonly repo: string };

export interface SetupIssue {
  readonly number: number;
  readonly title: string;
  readonly url: string;
}

export interface SetupCheck {
  readonly label: string;
  readonly status: 'ok' | 'warn' | 'fail';
  readonly detail: string;
  readonly fix: string | null;
}

// Where a newly added repo stands: what doctor found, and its first tasks.
export interface SetupStatus {
  readonly repo: string;
  readonly watched: boolean;
  readonly checks: readonly SetupCheck[];
  readonly ready: readonly SetupIssue[];
  readonly unlabelled: readonly SetupIssue[];
}

export interface SetupOutput {
  readonly ok: boolean;
  readonly output: string;
}

// What the dashboard asks of the CLI to add a repo. The adapters are in dashboard-command.
export interface ProjectSetup {
  readonly add: (request: {
    target: string;
    dryRun: boolean;
  }) => Promise<SetupOutput & { readonly repo: string }>;
  readonly status: (repo: string) => Promise<SetupStatus>;
  readonly label: (request: { repo: string; number: number }) => Promise<void>;
  readonly triage: (repo: string) => Promise<SetupOutput>;
}

const TARGET_MAX = 500;

const parseJson = (text: string): Readonly<Record<string, unknown>> | null => {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '' && value.length <= TARGET_MAX;

// A target starting with a dash would read as a flag to sandwright add.
const parseAdd = (body: Readonly<Record<string, unknown>>): SetupRequest | null =>
  isText(body.target) && !body.target.startsWith('-') && typeof body.dryRun === 'boolean'
    ? { step: 'add', target: body.target, dryRun: body.dryRun }
    : null;

export const parseSetupBody = ({
  step,
  text,
}: {
  step: SetupStep;
  text: string;
}): SetupRequest | null => {
  const body = parseJson(text);
  if (body === null) {
    return null;
  }
  if (step === 'add') {
    return parseAdd(body);
  }
  if (!isText(body.repo)) {
    return null;
  }
  if (step !== 'label') {
    return { step, repo: body.repo };
  }
  return Number.isInteger(body.number) && Number(body.number) > 0
    ? { step, repo: body.repo, number: Number(body.number) }
    : null;
};
