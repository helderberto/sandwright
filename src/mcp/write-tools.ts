import {
  continueRunTool,
  discardRunTool,
  retryRunTool,
  stopBatchTool,
  stopRunTool,
} from './action-tools.ts';
import { DELETES, STARTS, STOPS } from './constants.ts';
import { BATCH_ID_INPUT, CONTINUE_INPUT, DISCARD_INPUT, RUN_ID_INPUT } from './schemas.ts';

const ASK_FIRST = 'Only when the user asks for it.';

// Served only with --allow-actions. Each calls the action the CLI and dashboard call.
export const WRITE_TOOLS = {
  stop_run: {
    title: 'Stop a sandwright run',
    description: `Stop one queued or running run, as sandwright stop does. It ends as stopped and keeps its branch. A run that already ended is refused. ${ASK_FIRST}`,
    inputSchema: RUN_ID_INPUT,
    annotations: STOPS,
    handler: stopRunTool,
  },
  stop_batch: {
    title: 'Stop a sandwright batch',
    description: `Stop every live run of a batch, as sandwright stop --batch does. Each ends as stopped and keeps its branch. ${ASK_FIRST}`,
    inputSchema: BATCH_ID_INPUT,
    annotations: STOPS,
    handler: stopBatchTool,
  },
  retry_run: {
    title: 'Retry a sandwright run',
    description: `Start the run's task again from scratch, on a fresh branch, as sandwright retry does. Refused while the run is live or when it has a pull request. ${ASK_FIRST}`,
    inputSchema: RUN_ID_INPUT,
    annotations: STARTS,
    handler: retryRunTool,
  },
  continue_run: {
    title: 'Continue a sandwright run',
    description: `Start a new run on the run's own branch, so the agent builds on its commits, as sandwright continue does. Optionally with more iterations and a note from the user for the agent. Refused while the run is live or when it is done. ${ASK_FIRST}`,
    inputSchema: CONTINUE_INPUT,
    annotations: STARTS,
    handler: continueRunTool,
  },
  discard_run: {
    title: 'Discard a sandwright run',
    description: `Delete a run's local branch, unmerged commits and all, and its record, as sandwright discard does. Takes two calls: without confirm it only returns what would be lost. Show that to the user, and call again with confirm: true only once they agree. Remote branches and pull requests are untouched. ${ASK_FIRST}`,
    inputSchema: DISCARD_INPUT,
    annotations: DELETES,
    handler: discardRunTool,
  },
} as const;
