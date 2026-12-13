export type AgentEvent =
  | {
      readonly type: 'text';
      readonly message: string;
      readonly iteration: number;
      readonly timestamp: Date;
    }
  | {
      readonly type: 'toolCall';
      readonly name: string;
      readonly formattedArgs: string;
      readonly iteration: number;
      readonly timestamp: Date;
    }
  | {
      readonly type: 'raw';
      readonly line: string;
      readonly iteration: number;
      readonly timestamp: Date;
    };

export interface AgentSettings {
  readonly extraArgs: readonly string[];
  readonly config: Readonly<Record<string, unknown>>;
}

// What one line of an agent's output stream says. Null for what the line leaves out.
export interface AgentLine {
  readonly activity: string | null;
  readonly contextSize: number | null;
  readonly costUsd: number | null;
  // Why the agent says its turn failed, whatever its exit code.
  readonly failure: string | null;
}

// A file the agent's own login writes under the home, such as a plan login.
export interface LoginFile {
  // Relative to the home.
  readonly path: string;
  readonly name: string;
  // Opts the file into write-back after a run. Gives when the content's login was last
  // refreshed, or null when it is no usable login. Without it, the file stays as staged.
  readonly refreshedAt?: (content: string) => Date | null;
  // Why the run's content may not replace the host's login, or null when it is the host's own
  // login, rotated. A refused write-back keeps the host file. Without it, any newer valid
  // content is accepted. The reason never holds a token.
  readonly loginRefusal?: (input: { host: string; run: string }) => string | null;
}

// The agent's own command-line tool, as `sandwright doctor` checks it.
export interface AgentCli {
  // The executable on PATH. `<bin> --version` must exit 0 when it is installed. It is also the doctor check's id.
  readonly bin: string;
  // How the doctor names the agent, such as in "Claude Code".
  readonly label: string;
  // What a person does to install it, as a full sentence fragment such as "install X: <link or command>".
  readonly installFix: string;
}

// The seam for one coding agent. An adapter in src/agents/<agent>/ fills every field, and no module
// outside an adapter names an agent, a vendor, a model or a login: they read these fields instead.
// A new agent is a new adapter registered in agent-named.ts, never a branch elsewhere.
export interface Agent {
  readonly name: string;
  readonly cli: AgentCli;
  // The model a run uses when none is chosen.
  readonly defaultModel: string;
  readonly headless: (input: { prompt: string; model: string; settings: AgentSettings }) => {
    readonly command: string;
    readonly stdin: string;
  };
  // The shell command that reads a review prompt on stdin and prints the verdict as plain text.
  // The reviewer reads only what its prompt holds, so it gets no tools to edit or commit with.
  readonly reviewCommand: (model: string) => string;
  readonly parseLine: (line: string) => AgentLine;
  // The hosts the agent's own calls need on this model, such as its API. A locked sandbox allows
  // these by default, and no others of the agent's: a model's provider is the only host it opens.
  readonly networkHosts: (model: string) => readonly string[];
  // Env the agent needs to run in a sandbox, given the run's private tmp. The sandbox adds none itself.
  readonly sandboxEnv: (tmp: string) => Readonly<Record<string, string>>;
  // Every env key that can log the agent in, whatever the model. A run's logs and diffs mask the values.
  readonly loginKeys: readonly string[];
  // The env keys that log a run on this model in, any one of them. A run stages these and no others.
  readonly loginKeysFor: (model: string) => readonly string[];
  // Why the agent can't run this model, naming what it can, or null when it can. Checked before a run starts.
  readonly modelRefusal: (model: string) => string | null;
  // The files an agent's own login leaves in the home. A run stages them into the sandbox home.
  readonly loginFiles: readonly LoginFile[];
  // What a person does to log in, given the env file to put the key in.
  readonly loginFix: (envFile: string) => string;
  // Copies a finished pass's session out of the sandbox's private home into the host's,
  // where the agent's own CLI resumes it from the worktree.
  readonly keepSession: (input: {
    sessionId: string;
    worktree: string;
    from: string;
    to: string;
  }) => Promise<void>;
  // Whether the env holds what the agent needs to log in.
  readonly hasLogin: (env: Readonly<Record<string, string | undefined>>) => boolean;
}
