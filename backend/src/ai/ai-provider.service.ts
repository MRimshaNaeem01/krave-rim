import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AiUsageLog, AiUsageLogDocument } from './schemas/ai-usage-log.schema';

type FetchLike = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<any>;
}>;

export interface AiCompletionRequest {
  feature: string;
  system: string;
  user: string;
  userId?: string;
  maxTokens?: number;
  temperature?: number;
  json?: boolean;
}

export interface AiCompletionResult {
  text: string;
  usedProvider: boolean;
  provider: string;
  model: string;
  error?: string;
}

@Injectable()
export class AiProviderService {
  private readonly logger = new Logger(AiProviderService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectModel(AiUsageLog.name) private readonly usageModel: Model<AiUsageLogDocument>,
  ) {}

  get providerName(): string {
    return this.config.get<string>('AI_PROVIDER', 'none').trim().toLowerCase();
  }

  get modelName(): string {
    const configured = this.config.get<string>('AI_MODEL', '').trim();
    if (configured) return configured;
    if (this.providerName === 'groq') return 'llama-3.1-8b-instant';
    if (this.providerName === 'ollama') return 'llama3.1';
    return 'gpt-4o-mini';
  }

  get enabled(): boolean {
    const provider = this.providerName;
    if (!provider || provider === 'none' || provider === 'disabled') return false;
    const apiKey = this.config.get<string>('AI_API_KEY', '').trim();
    if (provider === 'ollama') return true;
    return Boolean(apiKey && this.baseUrl);
  }

  private get baseUrl(): string {
    const configured = this.config.get<string>('AI_BASE_URL', '').trim();
    if (configured) return configured.replace(/\/+$/, '');
    switch (this.providerName) {
      case 'groq':
        return 'https://api.groq.com/openai/v1';
      case 'openrouter':
        return 'https://openrouter.ai/api/v1';
      case 'together':
        return 'https://api.together.xyz/v1';
      case 'ollama':
        return 'http://localhost:11434/v1';
      case 'openai':
      default:
        return 'https://api.openai.com/v1';
    }
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResult> {
    if (!this.enabled) {
      return { text: '', usedProvider: false, provider: this.providerName, model: this.modelName, error: 'AI provider not configured' };
    }

    const fetchFn = (globalThis as unknown as { fetch?: FetchLike }).fetch;
    if (!fetchFn) {
      return { text: '', usedProvider: false, provider: this.providerName, model: this.modelName, error: 'Runtime does not support fetch' };
    }

    const timeout = Math.max(1000, Math.min(Number(this.config.get<string>('AI_REQUEST_TIMEOUT', '15000')) || 15000, 60000));
    const maxTokens = Math.max(64, Math.min(request.maxTokens ?? (Number(this.config.get<string>('AI_MAX_TOKENS', '500')) || 500), 2000));
    const apiKey = this.config.get<string>('AI_API_KEY', '').trim();
    const started = Date.now();
    let lastError = '';

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeout);
      try {
        const body: Record<string, unknown> = {
          model: this.modelName,
          messages: [
            { role: 'system', content: request.system },
            { role: 'user', content: request.user },
          ],
          temperature: request.temperature ?? 0.3,
          max_tokens: maxTokens,
        };
        if (request.json && attempt === 0) body.response_format = { type: 'json_object' };

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

        const response = await fetchFn(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorText = (await response.text()).slice(0, 300);
          lastError = `Provider HTTP ${response.status}: ${errorText}`;
          // Some OpenAI-compatible providers do not support response_format.
          if (request.json && attempt === 0 && [400, 404, 422].includes(response.status)) continue;
          break;
        }

        const data = (await response.json()) as any;
        const text = String(data?.choices?.[0]?.message?.content || '').trim();
        if (!text) {
          lastError = 'Provider returned an empty response';
          break;
        }
        await this.logUsage({
          feature: request.feature,
          userId: request.userId,
          success: true,
          durationMs: Date.now() - started,
          promptChars: request.system.length + request.user.length,
          responseChars: text.length,
        });
        return { text, usedProvider: true, provider: this.providerName, model: this.modelName };
      } catch (error) {
        lastError = error instanceof Error ? (error.name === 'AbortError' ? 'AI request timed out' : error.message) : 'AI request failed';
      } finally {
        clearTimeout(timer);
      }
    }

    this.logger.warn(`AI provider fallback: ${lastError}`);
    await this.logUsage({
      feature: request.feature,
      userId: request.userId,
      success: false,
      durationMs: Date.now() - started,
      promptChars: request.system.length + request.user.length,
      responseChars: 0,
      error: lastError.slice(0, 500),
    });
    return { text: '', usedProvider: false, provider: this.providerName, model: this.modelName, error: lastError };
  }

  async completeJson<T = Record<string, unknown>>(request: AiCompletionRequest): Promise<T | null> {
    const result = await this.complete({ ...request, json: true });
    if (!result.usedProvider || !result.text) return null;
    const parsed = this.parseJson(result.text);
    return parsed as T | null;
  }

  async logUsage(input: {
    feature: string;
    userId?: string;
    success: boolean;
    durationMs: number;
    promptChars: number;
    responseChars: number;
    error?: string;
    itemIds?: string[];
  }) {
    try {
      await this.usageModel.create({
        feature: input.feature,
        userId: input.userId && Types.ObjectId.isValid(input.userId) ? new Types.ObjectId(input.userId) : null,
        provider: this.providerName,
        model: this.modelName,
        success: input.success,
        durationMs: input.durationMs,
        promptChars: input.promptChars,
        responseChars: input.responseChars,
        error: input.error || '',
        itemIds: (input.itemIds || []).filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id)),
      });
    } catch (error) {
      this.logger.debug(`Could not write AI usage log: ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }

  private parseJson(text: string): unknown {
    const cleaned = text.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          return JSON.parse(cleaned.slice(start, end + 1));
        } catch {
          return null;
        }
      }
      return null;
    }
  }
}
