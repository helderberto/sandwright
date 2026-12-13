interface Provider {
  readonly hosts: readonly string[];
  readonly key: string;
}

// Provider ids, API hosts and key env vars, as models.dev lists them: https://models.dev/api.json
// OpenCode picks a provider's key from these env vars: https://opencode.ai/docs/providers/
// A model opens its provider's hosts and nothing else, so each entry names exact hosts, never a wildcard.
const PROVIDERS: Readonly<Record<string, Provider>> = {
  deepseek: { hosts: ['api.deepseek.com'], key: 'DEEPSEEK_API_KEY' },
  alibaba: { hosts: ['dashscope-intl.aliyuncs.com'], key: 'DASHSCOPE_API_KEY' },
  'alibaba-cn': { hosts: ['dashscope.aliyuncs.com'], key: 'DASHSCOPE_API_KEY' },
  moonshotai: { hosts: ['api.moonshot.ai'], key: 'MOONSHOT_API_KEY' },
  'moonshotai-cn': { hosts: ['api.moonshot.cn'], key: 'MOONSHOT_API_KEY' },
  zai: { hosts: ['api.z.ai'], key: 'ZHIPU_API_KEY' },
  zhipuai: { hosts: ['open.bigmodel.cn'], key: 'ZHIPU_API_KEY' },
};

export const SUPPORTED_PROVIDERS = Object.keys(PROVIDERS);

// Every key any provider logs in with, once each.
export const PROVIDER_KEYS = [...new Set(Object.values(PROVIDERS).map(({ key }) => key))];

// Which providers each key serves, such as "DEEPSEEK_API_KEY for deepseek", for the doctor's fix.
export const PROVIDER_LABELS = PROVIDER_KEYS.map(
  (key) =>
    `${key} for ${Object.entries(PROVIDERS)
      .filter(([, provider]) => provider.key === key)
      .map(([id]) => id)
      .join(' and ')}`,
).join(', ');

// The provider of a model written provider/model, such as deepseek/deepseek-v4-pro.
const providerOf = (model: string) => {
  const [id = '', ...rest] = model.split('/');
  const name = rest.join('/');
  return Object.hasOwn(PROVIDERS, id) && name !== '' ? PROVIDERS[id] : undefined;
};

export const modelRefusal = (model: string): string | null =>
  providerOf(model) === undefined
    ? `OpenCode model "${model}" must be provider/model, with a provider of: ${SUPPORTED_PROVIDERS.join(', ')}`
    : null;

const providerOrThrow = (model: string): Provider => {
  const provider = providerOf(model);
  if (provider === undefined) {
    const id = model.split('/')[0] ?? '';
    throw new Error(
      `OpenCode provider "${id}" is not supported: use one of ${SUPPORTED_PROVIDERS.join(', ')}, as provider/model`,
    );
  }
  return provider;
};

export const hostsOf = (model: string) => providerOrThrow(model).hosts;

export const keysOf = (model: string) => [providerOrThrow(model).key];
