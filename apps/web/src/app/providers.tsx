"use client";

import React from "react";
import { createClient } from "@solana/kit";
import { solanaRpc } from "@solana/kit-plugin-rpc";
import { walletSigner } from "@solana/kit-plugin-wallet";
import { ClientProvider } from "@solana/react";

const rpcUrl =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";

const chain = (process.env.NEXT_PUBLIC_SOLANA_CHAIN ?? "solana:mainnet") as
  | "solana:mainnet"
  | "solana:devnet"
  | "solana:testnet";

export const solanaClient = createClient()
  .use(walletSigner({ chain }))
  .use(solanaRpc({ rpcUrl, transactionConfig: { version: 1 } }));

export type AppSolanaClient = Awaited<typeof solanaClient>;

export function Providers({ children }: { children: React.ReactNode }) {
  return <ClientProvider client={solanaClient}>{children}</ClientProvider>;
}
