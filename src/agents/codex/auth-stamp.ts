interface AuthFile {
  readonly tokens?: { readonly refresh_token?: unknown };
  readonly last_refresh?: unknown;
}

const parse = (content: string): AuthFile | null => {
  try {
    return JSON.parse(content) as AuthFile | null;
  } catch {
    return null;
  }
};

// When Codex last refreshed the login in auth.json, or null when the file holds no usable login.
export const authStamp = (content: string): Date | null => {
  const file = parse(content);
  const refresh = file?.tokens?.refresh_token;
  if (typeof refresh !== 'string' || refresh === '' || typeof file?.last_refresh !== 'string') {
    return null;
  }
  const stamp = new Date(file.last_refresh);
  return Number.isNaN(stamp.getTime()) ? null : stamp;
};
