// Due from the configured local time on, until one is sent that day. Survives a restart
// because it reads the last send, not a timer.
export const isReportDue = ({
  at,
  now,
  lastSentAt,
}: {
  at: string;
  now: Date;
  lastSentAt: string | null;
}): boolean => {
  const [hours = 0, minutes = 0] = at.split(':').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
  return now >= today && (lastSentAt === null || Date.parse(lastSentAt) < today.getTime());
};
