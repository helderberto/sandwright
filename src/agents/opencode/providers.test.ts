import { hostsOf, keysOf, modelRefusal, SUPPORTED_PROVIDERS } from './providers.ts';

// Each row is pinned by hand from models.dev, so a change to the table can't pass by construction.
const ROWS = [
  ['deepseek/deepseek-v4-pro', ['api.deepseek.com'], 'DEEPSEEK_API_KEY'],
  ['alibaba/qwen3.7-plus', ['dashscope-intl.aliyuncs.com'], 'DASHSCOPE_API_KEY'],
  ['alibaba-cn/qwen3.7-plus', ['dashscope.aliyuncs.com'], 'DASHSCOPE_API_KEY'],
  ['moonshotai/kimi-k3', ['api.moonshot.ai'], 'MOONSHOT_API_KEY'],
  ['moonshotai-cn/kimi-k3', ['api.moonshot.cn'], 'MOONSHOT_API_KEY'],
  ['zai/glm-5.4', ['api.z.ai'], 'ZHIPU_API_KEY'],
  ['zhipuai/glm-5.4', ['open.bigmodel.cn'], 'ZHIPU_API_KEY'],
] as const;

describe('hostsOf', () => {
  it.each(ROWS)('opens %s to its own API host and no other', (model, hosts) => {
    expect(hostsOf(model)).toEqual(hosts);
  });

  it('opens no host of another provider, and never a wildcard', () => {
    const everyHost: readonly string[] = ROWS.flatMap(([, hosts]) => hosts);

    ROWS.forEach(([model, hosts]) => {
      const others = everyHost.filter((host) => !hosts.some((own) => own === host));

      expect(hostsOf(model).filter((host) => others.includes(host))).toEqual([]);
      expect(hostsOf(model).some((host) => host.includes('*'))).toBe(false);
    });
  });

  it('ignores a variant after the model id', () => {
    expect(hostsOf('deepseek/deepseek-v4-pro#high')).toEqual(['api.deepseek.com']);
  });

  it('refuses a provider it does not know, naming the supported ones', () => {
    expect(() => hostsOf('openai/gpt-5')).toThrow(/provider "openai".*deepseek.*zhipuai/);
  });
});

describe('keysOf', () => {
  it.each(ROWS)('logs %s in with its provider key alone', (model, _hosts, key) => {
    expect(keysOf(model)).toEqual([key]);
  });
});

describe('modelRefusal', () => {
  it.each(ROWS)('accepts %s', (model) => {
    expect(modelRefusal(model)).toBeNull();
  });

  it.each([
    '',
    'deepseek-v4-pro',
    'deepseek/',
    '/deepseek-v4-pro',
    'constructor/x',
    'openai/gpt-5',
  ])('refuses "%s", listing the supported providers', (model) => {
    expect(modelRefusal(model)).toContain('deepseek, alibaba, alibaba-cn');
    expect(modelRefusal(model)).toContain('provider/model');
  });
});

describe('SUPPORTED_PROVIDERS', () => {
  it('lists every provider once', () => {
    expect(SUPPORTED_PROVIDERS).toEqual([
      'deepseek',
      'alibaba',
      'alibaba-cn',
      'moonshotai',
      'moonshotai-cn',
      'zai',
      'zhipuai',
    ]);
  });
});
