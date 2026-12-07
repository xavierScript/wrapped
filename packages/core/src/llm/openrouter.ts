import type {
  LLMCompletionOptions,
  LLMCompletionResult,
  LLMProvider,
  LLMToolCall,
} from "./types.js";

export interface OpenRouterConfig {
  apiKey: string;
  defaultModel?: string;
  deepModel?: string;
  fallbackModels?: string[];
  siteUrl?: string;
  appName?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export class OpenRouterError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "OpenRouterError";
  }
}

interface OpenRouterResponsePayload {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: LLMToolCall[];
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

function extractOpenRouterErrorMessage(body: unknown): string | null {
  if (!body) return null;
  if (typeof body === "string") return body.slice(0, 240);
  if (typeof body === "object") {
    const rec = body as { error?: { message?: unknown; metadata?: { raw?: unknown } }; message?: unknown };
    if (typeof rec.error?.message === "string" && rec.error.message.trim()) {
      const raw =
        typeof rec.error.metadata?.raw === "string" ? ` (${rec.error.metadata.raw.slice(0, 160)})` : "";
      return `${rec.error.message.trim()}${raw}`;
    }
    if (typeof rec.message === "string" && rec.message.trim()) {
      return rec.message.trim();
    }
  }
  return null;
}

const DEFAULT_FALLBACK_MODELS = ["openai/gpt-4o-mini", "openrouter/auto"];

/**
 * Model-agnostic OpenRouter LLM client.
 * Switching models only requires changing OPENROUTER_MODEL / OPENROUTER_DEEP_MODEL in .env.
 * Automatically falls back on 404/503 routing errors so deprecated slugs or strict provider
 * policies don't break live Telegram chats.
 */
export class OpenRouterProvider implements LLMProvider {
  public readonly defaultModel: string;
  public readonly deepModel: string;
  private readonly fallbackModels: string[];
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly siteUrl: string;
  private readonly appName: string;
  private readonly fetchImpl: typeof fetch;

  constructor(config: OpenRouterConfig) {
    this.apiKey = config.apiKey;
    this.defaultModel = config.defaultModel ?? "google/gemini-2.5-flash";
    this.deepModel = config.deepModel ?? this.defaultModel;
    this.fallbackModels = config.fallbackModels ?? DEFAULT_FALLBACK_MODELS;
    this.baseUrl = (config.baseUrl ?? "https://openrouter.ai/api/v1").replace(/\/$/, "");
    this.siteUrl = config.siteUrl ?? "http://localhost:3000";
    this.appName = config.appName ?? "Wrapped";
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  private async requestModel(
    model: string,
    options: LLMCompletionOptions,
  ): Promise<LLMCompletionResult> {
    const payload: Record<string, unknown> = {
      model,
      messages: options.messages,
      temperature: options.temperature ?? 0.2,
    };

    if (options.maxTokens !== undefined) {
      payload.max_tokens = options.maxTokens;
    }
    if (options.tools && options.tools.length > 0) {
      payload.tools = options.tools;
      payload.tool_choice = options.toolChoice ?? "auto";
    }
    if (options.responseFormat) {
      payload.response_format = options.responseFormat;
    }

    const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": this.siteUrl,
        "X-Title": this.appName,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        body = await response.text().catch(() => undefined);
      }
      const detail = extractOpenRouterErrorMessage(body);
      throw new OpenRouterError(
        `OpenRouter API error ${response.status} for model ${model}${detail ? `: ${detail}` : ""}`,
        response.status,
        body,
      );
    }

    const data = (await response.json()) as OpenRouterResponsePayload;
    const message = data.choices?.[0]?.message;

    return {
      content: message?.content ?? null,
      toolCalls: message?.tool_calls ?? [],
      model: data.model ?? model,
      usage: data.usage
        ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined,
    };
  }

  async complete(options: LLMCompletionOptions): Promise<LLMCompletionResult> {
    const primary = options.model ?? this.defaultModel;
    const candidates = Array.from(new Set([primary, ...this.fallbackModels].filter(Boolean)));

    let lastError: unknown;
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i]!;
      try {
        return await this.requestModel(candidate, options);
      } catch (err) {
        lastError = err;
        const isRecoverableRoutingError =
          err instanceof OpenRouterError &&
          (err.status === 404 || err.status === 502 || err.status === 503);

        if (!isRecoverableRoutingError || i === candidates.length - 1) {
          throw err;
        }
      }
    }

    throw lastError;
  }
}
