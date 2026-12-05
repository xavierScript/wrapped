"use client";

import {
  WalletReadyGate,
  useConnect,
  useConnectedWallet,
  useDisconnect,
  useWallets,
} from "@solana/kit-plugin-wallet/react";
import { solanaClient } from "../app/providers";

function WalletControls() {
  const wallets = useWallets(solanaClient);
  const connected = useConnectedWallet(solanaClient);
  const { dispatch: connect, isRunning: isConnecting } = useConnect(solanaClient);
  const { dispatch: disconnect, isRunning: isDisconnecting } = useDisconnect(solanaClient);

  if (connected) {
    const addr = String(connected.account.address);
    const shortAddr = `${addr.slice(0, 4)}...${addr.slice(-4)}`;
    return (
      <div className="flex items-center gap-3">
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-300">
          {shortAddr}
        </span>
        <button
          type="button"
          disabled={isDisconnecting}
          onClick={() => void disconnect()}
          className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-50"
        >
          Disconnect
        </button>
      </div>
    );
  }

  if (wallets.length === 0) {
    return (
      <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-400">
        No Solana wallet detected (install Phantom or Solflare)
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {wallets.map((wallet) => (
        <button
          key={wallet.name}
          type="button"
          disabled={isConnecting}
          onClick={() => void connect(wallet)}
          className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          Connect {wallet.name}
        </button>
      ))}
    </div>
  );
}

export function WalletConnectButton() {
  return (
    <WalletReadyGate
      client={solanaClient}
      fallback={
        <span className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-400">
          Detecting wallets...
        </span>
      }
    >
      <WalletControls />
    </WalletReadyGate>
  );
}
