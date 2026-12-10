export interface JupiterClientConfig {
  apiKey?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export const WELL_KNOWN_SOLANA_MINTS = {
  SOL: "So11111111111111111111111111111111111111112",
  WSOL: "So11111111111111111111111111111111111111112",
  USDC: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  USDT: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  BONK: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  WIF: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  PYTH: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
} as const;

export interface JupiterOrderRequest {
  inputMint: string;
  outputMint: string;
  amount: string; // atomic units (lamports / smallest token unit)
  taker?: string; // user's Solana public key; omit for preview quote only
  receiver?: string; // optional distinct Solana wallet to receive output tokens (must differ from taker)
}

export interface JupiterOrderResponse {
  requestId: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct?: string | number;
  feeBps?: number;
  slippageBps?: number;
  router?: string;
  transaction?: string | null; // base64 serialized transaction when taker is provided
  errorCode?: number;
  errorMessage?: string;
}

export interface JupiterExecuteRequest {
  signedTransaction: string; // base64 signed serialized transaction
  requestId: string;
}

export interface JupiterExecuteResponse {
  status: "Success" | "Failed" | string;
  signature?: string;
  code?: number;
  error?: string;
  slot?: string;
  inputAmountResult?: string;
  outputAmountResult?: string;
}

export class JupiterApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "JupiterApiError";
  }
}

export class JupiterSwapClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly fetchImpl: typeof fetch;

  constructor(config: JupiterClientConfig = {}) {
    this.baseUrl = (config.baseUrl ?? "https://api.jup.ag").replace(/\/$/, "");
    this.apiKey = config.apiKey;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      accept: "application/json",
    };
    if (this.apiKey) {
      headers["x-api-key"] = this.apiKey;
    }
    return headers;
  }

  /**
   * Calls GET /swap/v2/order.
   * Safe & free ($0) — does not submit any transaction to Solana.
   */
  async getOrder(params: JupiterOrderRequest): Promise<JupiterOrderResponse> {
    const url = new URL(`${this.baseUrl}/swap/v2/order`);
    url.searchParams.set("inputMint", params.inputMint);
    url.searchParams.set("outputMint", params.outputMint);
    url.searchParams.set("amount", params.amount);
    if (params.taker) {
      url.searchParams.set("taker", params.taker);
      if (params.receiver && params.receiver !== params.taker) {
        url.searchParams.set("receiver", params.receiver);
      }
    }

    const response = await this.fetchImpl(url.toString(), {
      method: "GET",
      headers: this.buildHeaders(),
    });

    if (!response.ok) {
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        body = await response.text().catch(() => undefined);
      }
      throw new JupiterApiError(
        `Jupiter /swap/v2/order failed with status ${response.status}`,
        response.status,
        body,
      );
    }

    return (await response.json()) as JupiterOrderResponse;
  }

  /**
   * Calls POST /swap/v2/execute with a user-signed transaction.
   */
  async executeOrder(params: JupiterExecuteRequest): Promise<JupiterExecuteResponse> {
    const response = await this.fetchImpl(`${this.baseUrl}/swap/v2/execute`, {
      method: "POST",
      headers: {
        ...this.buildHeaders(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        body = await response.text().catch(() => undefined);
      }
      throw new JupiterApiError(
        `Jupiter /swap/v2/execute failed with status ${response.status}`,
        response.status,
        body,
      );
    }

    return (await response.json()) as JupiterExecuteResponse;
  }
}
