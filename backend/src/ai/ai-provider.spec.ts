import { AiProviderService } from './ai-provider.service';

const originalFetch = globalThis.fetch;

function config(values: Record<string, string>) {
  return {
    get: jest.fn((key: string, fallback?: string) => values[key] ?? fallback),
  } as any;
}

function usageModel() {
  return { create: jest.fn().mockResolvedValue({}) };
}

function serviceWith(values: Record<string, string>) {
  const usage = usageModel();
  return { service: new AiProviderService(config(values), usage as any), usage };
}

const request = { feature: 'chat', system: 'system', user: 'hello', userId: undefined };

describe('AiProviderService', () => {
  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('stays disabled when no provider is configured', async () => {
    const { service, usage } = serviceWith({ AI_PROVIDER: 'none' });
    const result = await service.complete(request);
    expect(service.enabled).toBe(false);
    expect(result.usedProvider).toBe(false);
    expect(result.error).toBe('AI provider not configured');
    expect(usage.create).not.toHaveBeenCalled();
  });

  it('requires an API key for hosted providers', () => {
    expect(serviceWith({ AI_PROVIDER: 'openai' }).service.enabled).toBe(false);
    expect(serviceWith({ AI_PROVIDER: 'openai', AI_API_KEY: 'test-key' }).service.enabled).toBe(true);
    expect(serviceWith({ AI_PROVIDER: 'ollama' }).service.enabled).toBe(true);
  });

  it('returns provider text and logs successful usage', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'hello there' } }] }),
      text: async () => '',
    });
    globalThis.fetch = fetchMock as any;
    const { service, usage } = serviceWith({
      AI_PROVIDER: 'openai',
      AI_API_KEY: 'test-key',
      AI_MODEL: 'test-model',
      AI_REQUEST_TIMEOUT: '2000',
    });
    const result = await service.complete(request);
    expect(result.usedProvider).toBe(true);
    expect(result.text).toBe('hello there');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.openai.com/v1/chat/completions');
    expect(usage.create).toHaveBeenCalledWith(expect.objectContaining({ success: true, feature: 'chat' }));
  });

  it('falls back safely when the provider returns an error', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'upstream exploded',
      json: async () => ({}),
    }) as any;
    const { service, usage } = serviceWith({ AI_PROVIDER: 'openai', AI_API_KEY: 'test-key' });
    const result = await service.complete(request);
    expect(result.usedProvider).toBe(false);
    expect(result.text).toBe('');
    expect(result.error).toContain('500');
    expect(usage.create).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('falls back safely on a network failure or timeout', async () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    globalThis.fetch = jest.fn().mockRejectedValue(abort) as any;
    const { service } = serviceWith({ AI_PROVIDER: 'openai', AI_API_KEY: 'test-key' });
    const result = await service.complete(request);
    expect(result.usedProvider).toBe(false);
    expect(result.error).toBe('AI request timed out');
  });

  it('parses JSON responses, including fenced JSON', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: '```json\n{"budget": 700}\n```' } }] }),
      text: async () => '',
    }) as any;
    const { service } = serviceWith({ AI_PROVIDER: 'openai', AI_API_KEY: 'test-key' });
    await expect(service.completeJson<{ budget: number }>(request)).resolves.toEqual({ budget: 700 });
  });
});
