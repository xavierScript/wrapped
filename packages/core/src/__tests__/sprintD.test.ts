import { describe, expect, it, vi } from "vitest";
import type { CoinGeckoClient } from "../coingecko/client.js";
import { WELL_KNOWN_SOLANA_MINTS, type JupiterSwapClient } from "../jupiter/client.js";
import {
  buildSolanaPayUsdcUri,
  convertFiatToUsdc,
  formatFiatAmount,
  quotePaymentInAnyToken,
} from "../payments/paymentEngine.js";

describe("Multi-currency payment engine (Sprint D)", () => {
  it("converts EUR to exact USDC using live CoinGecko fiat exchange rate", async () => {
    const coingecko = {
      getSimplePrices: vi.fn().mockResolvedValue({ "usd-coin": { eur: 0.92 } }),
    } as unknown as CoinGeckoClient;

    const conv = await convertFiatToUsdc(23, "EUR", coingecko);
    expect(conv.fiatCurrency).toBe("EUR");
    expect(conv.usdcAmount).toBeCloseTo(25, 2);
    expect(conv.usdcAmountAtomic).toBe("25000000");
    expect(formatFiatAmount(23, "EUR")).toBe("€23.00");
    expect(formatFiatAmount(50000, "NGN")).toBe("₦50,000.00");
  });

  it("quotes direct USDC Solana Pay URI without unnecessary swap", async () => {
    const coingecko = {} as unknown as CoinGeckoClient;
    const jupiter = {} as unknown as JupiterSwapClient;

    const quote = await quotePaymentInAnyToken(
      {
        payTokenMint: WELL_KNOWN_SOLANA_MINTS.USDC,
        targetUsdcAmount: 25,
        recipientWallet: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
        memo: "Dinner split",
      },
      { coingecko, jupiter },
    );

    expect(quote.directUsdcTransfer).toBe(true);
    expect(quote.liquiditySufficient).toBe(true);
    expect(quote.solanaPayUri).toContain("solana:vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg");
    expect(quote.solanaPayUri).toContain("spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
  });

  it("checks CoinGecko pool liquidity and quotes Jupiter V2 route when paying with JUP", async () => {
    const coingecko = {
      getSolanaToken: vi.fn().mockResolvedValue({
        data: {
          attributes: {
            price_usd: "0.5",
            total_reserve_in_usd: "4000000",
            decimals: 6,
          },
        },
      }),
    } as unknown as CoinGeckoClient;

    const jupiter = {
      getOrder: vi.fn().mockResolvedValue({
        requestId: "pay-req-1",
        inputMint: WELL_KNOWN_SOLANA_MINTS.JUP,
        outputMint: WELL_KNOWN_SOLANA_MINTS.USDC,
        inAmount: "50300000",
        outAmount: "25050000",
        priceImpactPct: "0.12",
        router: "Metis",
      }),
    } as unknown as JupiterSwapClient;

    const quote = await quotePaymentInAnyToken(
      {
        payTokenMint: WELL_KNOWN_SOLANA_MINTS.JUP,
        targetUsdcAmount: 25,
        recipientWallet: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
      },
      { coingecko, jupiter },
    );

    expect(quote.directUsdcTransfer).toBe(false);
    expect(quote.liquiditySufficient).toBe(true);
    expect(quote.estimatedUsdcOutput).toBeCloseTo(25.05, 2);
    expect(quote.requestId).toBe("pay-req-1");
    expect(buildSolanaPayUsdcUri({ recipientWallet: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg", usdcAmount: 25 })).toContain(
      "amount=25.000000",
    );
  });

  it("passes Jupiter V2 receiver param for direct recipient USDC settlement when taker differs from recipient", async () => {
    const coingecko = {
      getSimplePrices: vi.fn().mockResolvedValue({ solana: { usd: 150 } }),
    } as unknown as CoinGeckoClient;

    const getOrder = vi.fn().mockResolvedValue({
      requestId: "pay-req-receiver",
      inputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
      outputMint: WELL_KNOWN_SOLANA_MINTS.USDC,
      inAmount: "100000000",
      outAmount: "15000000",
      router: "Metis",
    });
    const jupiter = { getOrder } as unknown as JupiterSwapClient;

    await quotePaymentInAnyToken(
      {
        payTokenMint: WELL_KNOWN_SOLANA_MINTS.SOL,
        targetUsdcAmount: 15,
        recipientWallet: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
        takerWallet: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      },
      { coingecko, jupiter },
    );

    expect(getOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        taker: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        receiver: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
      }),
    );

    // If payer and recipient are identical, receiver must be omitted
    await quotePaymentInAnyToken(
      {
        payTokenMint: WELL_KNOWN_SOLANA_MINTS.SOL,
        targetUsdcAmount: 15,
        recipientWallet: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
        takerWallet: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
      },
      { coingecko, jupiter },
    );

    expect(getOrder).toHaveBeenLastCalledWith(
      expect.objectContaining({
        taker: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
        receiver: undefined,
      }),
    );
  });
});
