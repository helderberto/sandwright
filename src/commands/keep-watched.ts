interface Repo {
  readonly repo: string;
}

// Repos left to another watch, such as one resume restarted, come back here once it is gone.
// It ends when wait says to stop, and waits on the batches it took back.
export const keepWatched = async <Project extends Repo>({
  deferred,
  liveRepos,
  start,
  log,
  wait,
}: {
  deferred: readonly Project[];
  liveRepos: () => Promise<readonly string[]>;
  start: (project: Project) => Promise<unknown>;
  log: (line: string) => void;
  wait: () => Promise<boolean>;
}) => {
  const loop = async (
    left: readonly Project[],
    taken: readonly Promise<unknown>[],
  ): Promise<unknown> => {
    if (left.length === 0 || !(await wait())) {
      return Promise.all(taken);
    }
    const live = await liveRepos();
    const gone = left.filter(({ repo }) => !live.includes(repo));
    gone.forEach(({ repo }) => log(`${repo}: its watch stopped. Watching it here.`));
    return loop(
      left.filter(({ repo }) => live.includes(repo)),
      [...taken, ...gone.map((project) => start(project))],
    );
  };
  await loop(deferred, []);
};
