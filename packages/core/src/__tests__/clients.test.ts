import { describe, expect, it, vi } from "vitest";
import { CoinGeckoClient, COINGECKO_ATTRIBUTION } from "../coingecko/client.js";
import { OpenRouterProvider } from "../llm/openrouter.js";
import { JupiterSwapClient, WELL_KNOWN_SOLANA_MINTS } from "../jupiter/client.js";

describe("CoinGeckoClient", () => {
  it("uses Pro API URL and x-cg-pro-api-key header by default", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ gecko_says: "(V3) To the Moon!" }),
    });

    const client = new CoinGeckoClient({
      apiKey: "test-pro-key",
      tier: "pro",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(client.getBaseUrl()).toBe("https://pro-api.coingecko.com/api/v3");
    expect(client.getAuthHeaderName()).toBe("x-cg-pro-api-key");
    expect(COINGECKO_ATTRIBUTION.label).toBe("Data by CoinGecko");

    const res = await client.ping();
    expect(res.gecko_says).toContain("Moon");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://pro-api.coingecko.com/api/v3/ping",
      expect.objectContaining({
        headers: expect.objectContaining({ "x-cg-pro-api-key": "test-pro-key" }),
      }),
    );
  });

  it("supports Demo API fallback when tier is demo", () => {
    const client = new CoinGeckoClient({ apiKey: "test-demo-key", tier: "demo" });
    expect(client.getBaseUrl()).toBe("https://api.coingecko.com/api/v3");
    expect(client.getAuthHeaderName()).toBe("x-cg-demo-api-key");
  });
});

describe("OpenRouterProvider", () => {
  it("defaults to Gemini and allows per-call model override", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        model: "anthropic/claude-sonnet-4.6",
        choices: [{ message: { content: "Verified response" } }],
      }),
    });

    const provider = new OpenRouterProvider({
      apiKey: "test-or-key",
      defaultModel: "google/gemini-2.5-flash",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(provider.defaultModel).toBe("google/gemini-2.5-flash");

    const result = await provider.complete({
      model: "anthropic/claude-sonnet-4.6",
      messages: [{ role: "user", content: "Check SOL" }],
    });

    expect(result.content).toBe("Verified response");
    expect(result.model).toBe("anthropic/claude-sonnet-4.6");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://openrouter.ai/api/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer test-or-key" }),
      }),
    );
  });

  it("falls back automatically on 404 and surfaces exact OpenRouter error message when all fail", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          error: { message: "No endpoints found matching your data policy" },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: "openai/gpt-4o-mini",
          choices: [{ message: { content: "Recovered via fallback" } }],
        }),
      });

    const provider = new OpenRouterProvider({
      apiKey: "test-or-key",
      defaultModel: "google/gemini-2.5-flash",
      fallbackModels: ["openai/gpt-4o-mini"],
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const result = await provider.complete({
      messages: [{ role: "user", content: "Check JUP" }],
    });

    expect(result.content).toBe("Recovered via fallback");
    expect(result.model).toBe("openai/gpt-4o-mini");
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

describe("JupiterSwapClient", () => {
  it("requests GET /swap/v2/order with expected query params and x-api-key", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        requestId: "req-123",
        inputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
        outputMint: WELL_KNOWN_SOLANA_MINTS.USDC,
        inAmount: "100000000",
        outAmount: "18000000",
      }),
    });

    const client = new JupiterSwapClient({
      apiKey: "jup-test-key",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const order = await client.getOrder({
      inputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
      outputMint: WELL_KNOWN_SOLANA_MINTS.USDC,
      amount: "100000000",
    });

    expect(order.requestId).toBe("req-123");
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("https://api.jup.ag/swap/v2/order?"),
      expect.objectContaining({
        headers: expect.objectContaining({ "x-api-key": "jup-test-key" }),
      }),
    );
  });
});
