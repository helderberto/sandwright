// A brief the project runs on a schedule. every is daily, weekly or a cron expression.
export interface Chore {
  readonly every: string;
  // Relative to the repo.
  readonly brief: string;
}

export interface NextChore {
  readonly brief: string;
  // An ISO instant: when it is due, past when it waits for a free slot.
  readonly at: string;
}
