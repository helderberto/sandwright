export interface EditInput {
  readonly file_path?: string;
  readonly content?: string;
  readonly old_string?: string;
  readonly new_string?: string;
  readonly replace_all?: boolean;
  readonly edits?: readonly {
    readonly old_string?: string;
    readonly new_string?: string;
    readonly replace_all?: boolean;
  }[];
}

export interface GuardContext {
  readonly cwd: string;
  // Globs, relative to cwd, of the files that define the checks. See checkGuard in #/shared.
  readonly checkPaths?: readonly string[];
  // The text of the file an edit targets, read before the edit. Only a write to
  // eslint-suppressions.json needs it, to tell a change that tightens from one that loosens.
  readonly current?: string;
}

export interface PathInput extends GuardContext {
  readonly path: string;
  // The write only tightens eslint-suppressions.json, so that file's own rule lets it through.
  readonly tightening?: boolean;
}

// The fields of Claude Code's PreToolUse hook input that the guards read.
export interface HookInput {
  readonly tool_name: string;
  readonly cwd: string;
  readonly tool_input: EditInput & { readonly command?: string };
}
