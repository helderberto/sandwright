// The labels step of init and watch add: asked on a terminal, otherwise only named.
export const offerLabels = async ({
  confirm,
  sync,
  log,
}: {
  confirm: (() => Promise<boolean>) | null;
  sync: () => Promise<readonly string[]>;
  log: (line: string) => void;
}) => {
  if (confirm === null) {
    log('Run sandwright labels to create them.');
    return;
  }
  if (!(await confirm())) {
    log('Run sandwright labels to create them later.');
    return;
  }
  try {
    (await sync()).forEach((line) => log(line));
  } catch (error) {
    log(
      `Couldn't create the labels: ${error instanceof Error ? error.message : String(error)}. Run sandwright labels to retry.`,
    );
  }
};
