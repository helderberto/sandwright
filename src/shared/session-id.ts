export const isSessionId = (value: string) => /^[A-Za-z0-9-]{8,64}$/.test(value);
