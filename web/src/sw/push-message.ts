export interface PushNotice {
  readonly title: string;
  readonly body: string;
  readonly url: string;
}

const FALLBACK: PushNotice = {
  title: 'sandwright',
  body: 'The morning report is ready.',
  url: '/report',
};

// A push carries JSON from this machine. Anything else still shows a notice that opens the report.
export const parsePushMessage = (text: string | null): PushNotice => {
  try {
    const value = JSON.parse(text ?? '') as Partial<Record<keyof PushNotice, unknown>> | null;
    return {
      title: typeof value?.title === 'string' ? value.title : FALLBACK.title,
      body: typeof value?.body === 'string' ? value.body : FALLBACK.body,
      url: typeof value?.url === 'string' ? value.url : FALLBACK.url,
    };
  } catch {
    return FALLBACK;
  }
};
