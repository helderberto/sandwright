// Only a path on this dashboard: a notification never opens another site.
export const notificationTarget = (data: unknown): string => {
  const url =
    typeof data === 'object' && data !== null && 'url' in data && typeof data.url === 'string'
      ? data.url
      : '/';
  return url.startsWith('/') && !url.startsWith('//') ? url : '/';
};
