export type CoinGeckoTier = "pro" | "demo";

export interface CoinGeckoClientConfig {
  apiKey: string;
  tier?: CoinGeckoTier;
  fetchImpl?: typeof fetch;
}

export const COINGECKO_ATTRIBUTION = {
  label: "Data by CoinGecko",
  url: "https://www.coingecko.com/en/api",
} as const;

export const COINGECKO_WS_URL = "wss://stream.coingecko.com/v1";

export class CoinGeckoApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly endpoint: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "CoinGeckoApiError";
  }
}

export interface CoinGeckoSimplePrice {
  [coinId: string]: Record<string, number>;
}

export interface CoinGeckoSearchResponse {
  coins: Array<{
    id: string;
    name: string;
    api_symbol: string;
    symbol: string;
    market_cap_rank: number | null;
    thumb: string;
    large: string;
  }>;
}

export interface OnchainTokenResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      address: string;
      name: string;
      symbol: string;
      decimals?: number;
      image_url?: string | null;
      coingecko_coin_id?: string | null;
      price_usd?: string | null;
      fdv_usd?: string | null;
      market_cap_usd?: string | null;
      total_reserve_in_usd?: string | null;
      volume_usd?: {
        h24?: string | null;
      };
    };
    relationships?: {
      top_pools?: {
        data: Array<{ id: string; type: string }>;
      };
    };
  };
  included?: Array<{
    id: string;
    type: string;
    attributes: Record<string, unknown>;
  }>;
}

export interface OnchainTokenInfoResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      address: string;
      name: string;
      symbol: string;
      image_url?: string | null;
      coingecko_coin_id?: string | null;
      websites?: string[];
      description?: string | null;
      gt_score?: number | null;
      gt_score_details?: Record<string, number | null>;
      holders?: {
        count?: number | null;
        distribution_percentage?: {
          top_10?: string | null;
          "11_20"?: string | null;
          "21_40"?: string | null;
          rest?: string | null;
        };
      };
      mint_authority?: string | boolean | null;
      freeze_authority?: string | boolean | null;
      is_honeypot?: boolean | string | null;
      launchpad_details?: Record<string, unknown> | null;
    };
  };
}

export interface OnchainPoolAttributes {
  name: string;
  address: string;
  pool_created_at?: string | null;
  base_token_price_usd?: string | null;
  reserve_in_usd?: string | null;
  fdv_usd?: string | null;
  market_cap_usd?: string | null;
  price_change_percentage?: {
    m5?: string | null;
    h1?: string | null;
    h6?: string | null;
    h24?: string | null;
  };
  transactions?: {
    h1?: { buys: number; sells: number; buyers?: number; sellers?: number };
    h24?: { buys: number; sells: number; buyers?: number; sellers?: number };
  };
  volume_usd?: {
    h1?: string | null;
    h6?: string | null;
    h24?: string | null;
  };
}

export interface OnchainPoolsResponse {
  data: Array<{
    id: string;
    type: string;
    attributes: OnchainPoolAttributes;
    relationships?: {
      dex?: { data?: { id: string; type: string } };
      base_token?: { data?: { id: string; type: string } };
      quote_token?: { data?: { id: string; type: string } };
    };
  }>;
  included?: Array<{
    id: string;
    type: string;
    attributes: Record<string, unknown>;
  }>;
}

export interface MegafilterPoolsOptions {
  networks?: string;
  sort?: string;
  checks?: string;
  reserveUsdMin?: number;
  h24VolumeUsdMin?: number;
  poolCreatedHourMax?: number;
  page?: number;
}

export interface OnchainTopHoldersResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      last_updated_at: string;
      holders: Array<{
        rank: number;
        address: string;
        label: string | null;
        amount: string;
        percentage: string;
        value: string;
        average_buy_price_usd?: string | null;
        total_buy_count?: number | null;
        total_sell_count?: number | null;
        unrealized_pnl_usd?: string | null;
        unrealized_pnl_percentage?: string | null;
        realized_pnl_usd?: string | null;
        realized_pnl_percentage?: string | null;
        explorer_url?: string;
      }>;
    };
  };
}

export interface OnchainTradesResponse {
  data: Array<{
    id: string;
    type: string;
    attributes: {
      block_number: number;
      tx_hash: string;
      block_timestamp: string;
      kind: "buy" | "sell" | string;
      volume_in_usd: string;
      price_from_in_usd?: string | null;
      price_to_in_usd?: string | null;
      tx_from_address?: string;
    };
  }>;
}

export interface OnchainOhlcvResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      ohlcv_list: Array<[number, number, number, number, number, number]>;
    };
  };
}

export class CoinGeckoClient {
  private readonly baseUrl: string;
  private readonly authHeaderName: string;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;

  constructor(config: CoinGeckoClientConfig) {
    const tier = config.tier ?? "pro";
    this.apiKey = config.apiKey;
    this.baseUrl =
      tier === "pro"
        ? "https://pro-api.coingecko.com/api/v3"
        : "https://api.coingecko.com/api/v3";
    this.authHeaderName = tier === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key";
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  getAuthHeaderName(): string {
    return this.authHeaderName;
  }

  private async request<T>(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    const response = await this.fetchImpl(url.toString(), {
      method: "GET",
      headers: {
        accept: "application/json",
        [this.authHeaderName]: this.apiKey,
      },
    });

    if (!response.ok) {
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        body = await response.text().catch(() => undefined);
      }
      throw new CoinGeckoApiError(
        `CoinGecko API error ${response.status} on ${path}`,
        response.status,
        path,
        body,
      );
    }

    return (await response.json()) as T;
  }

  async ping(): Promise<{ gecko_says: string }> {
    return this.request("/ping");
  }

  async searchCoins(query: string): Promise<CoinGeckoSearchResponse> {
    return this.request("/search", { query });
  }

  async getSimplePrices(
    ids: string[],
    vsCurrencies: string[] = ["usd", "sol"],
  ): Promise<CoinGeckoSimplePrice> {
    return this.request("/simple/price", {
      ids: ids.join(","),
      vs_currencies: vsCurrencies.join(","),
      include_market_cap: true,
      include_24hr_vol: true,
      include_24hr_change: true,
    });
  }

  async getSolanaToken(address: string): Promise<OnchainTokenResponse> {
    return this.request(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}`, {
      include: "top_pools",
    });
  }

  async getSolanaTokenInfo(address: string): Promise<OnchainTokenInfoResponse> {
    return this.request(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/info`);
  }

  async getSolanaTokenTopPools(address: string, page = 1): Promise<OnchainPoolsResponse> {
    return this.request(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/pools`, {
      page,
    });
  }

  async searchSolanaPools(query: string, page = 1): Promise<OnchainPoolsResponse> {
    return this.request("/onchain/search/pools", {
      query,
      network: "solana",
      page,
    });
  }

  /**
   * CoinGecko Analyst-exclusive /onchain/pools/megafilter endpoint.
   * Screens live Solana pools by liquidity, 24h volume, and pool age.
   */
  async getSolanaMegafilterPools(
    options: MegafilterPoolsOptions = {},
  ): Promise<OnchainPoolsResponse> {
    return this.request("/onchain/pools/megafilter", {
      networks: options.networks ?? "solana",
      include: "base_token,dex",
      sort: options.sort ?? "h24_volume_usd_desc",
      checks: options.checks,
      reserve_usd_min: options.reserveUsdMin,
      h24_volume_usd_min: options.h24VolumeUsdMin,
      pool_created_hour_max: options.poolCreatedHourMax,
      page: options.page ?? 1,
    });
  }

  async getSolanaTokenTopHolders(
    address: string,
    options?: { holders?: number; includePnl?: boolean },
  ): Promise<OnchainTopHoldersResponse> {
    return this.request(
      `/onchain/networks/solana/tokens/${encodeURIComponent(address)}/top_holders`,
      {
        holders: options?.holders ?? 10,
        include_pnl_details: options?.includePnl ?? true,
      },
    );
  }

  async getSolanaPoolTrades(poolAddress: string): Promise<OnchainTradesResponse> {
    return this.request(
      `/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/trades`,
    );
  }

  async getSolanaTokenOhlcv(
    address: string,
    timeframe: "day" | "hour" | "minute" = "hour",
    limit = 48,
  ): Promise<OnchainOhlcvResponse> {
    return this.request(
      `/onchain/networks/solana/tokens/${encodeURIComponent(address)}/ohlcv/${timeframe}`,
      { limit },
    );
  }

  async getWalletBalances(address: string, networks = "solana"): Promise<unknown> {
    return this.request(`/onchain/wallets/${encodeURIComponent(address)}/balances`, {
      networks,
    });
  }

  async getWalletPnl(address: string, networks = "solana"): Promise<unknown> {
    return this.request(`/onchain/wallets/${encodeURIComponent(address)}/pnl`, {
      networks,
    });
  }

  async getSolanaWalletTrades(address: string): Promise<unknown> {
    return this.request(
      `/onchain/networks/solana/wallets/${encodeURIComponent(address)}/trades`,
    );
  }
}
