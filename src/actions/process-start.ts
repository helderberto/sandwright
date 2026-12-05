// ps -o lstart= prints a ctime-like local time, such as "Sat Dec  5 09:30:00 2026".
const LSTART = /^[A-Z][a-z]{2} [A-Z][a-z]{2} +\d{1,2} \d{2}:\d{2}:\d{2} \d{4}$/;

export const parseProcessStart = (text: string): Date | null => {
  const trimmed = text.trim();
  if (!LSTART.test(trimmed)) {
    return null;
  }
  const time = Date.parse(trimmed.replace(/ +/g, ' '));
  return Number.isNaN(time) ? null : new Date(time);
};
