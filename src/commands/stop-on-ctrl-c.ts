import { stopRecordsSync } from '#/run-state';

const CTRL_C_REASON = 'Stopped with Ctrl-C';

// Sandcastle's own SIGINT handler exits at once, so records are saved first, synchronously.
export const stopOnCtrlC = ({
  controller,
  records,
}: {
  controller: AbortController;
  records: { dir: string; ids: () => readonly string[] };
}) => {
  process.prependOnceListener('SIGINT', () => {
    stopRecordsSync({
      dir: records.dir,
      ids: records.ids(),
      reason: CTRL_C_REASON,
      now: new Date().toISOString(),
    });
    controller.abort(new Error(CTRL_C_REASON));
  });
};
