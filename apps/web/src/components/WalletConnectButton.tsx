"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  LogOut,
  PieChart,
  Wallet,
} from "lucide-react";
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

  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentUrl, setCurrentUrl] = useState<string>("");
  const [originUrl, setOriginUrl] = useState<string>("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrentUrl(window.location.href);
      setOriginUrl(window.location.origin);
    }
  }, [open]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function handleCopyAddress(addr: string) {
    try {
      await navigator.clipboard.writeText(addr);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore if clipboard blocked
    }
  }

  if (connected) {
    const addr = String(connected.account.address);
    const shortAddr = `${addr.slice(0, 4)}…${addr.slice(-4)}`;

    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E7E5DE] bg-white px-3 py-2 text-xs font-medium text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.03)] transition hover:border-[#D6D3C9] hover:bg-[#FAF9F6]"
        >
          {connected.wallet.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={connected.wallet.icon}
              alt={connected.wallet.name}
              className="h-4 w-4 rounded-sm"
            />
          ) : (
            <span className="h-2 w-2 rounded-full bg-[#166534]" />
          )}
          <span className="font-mono tabular-nums">{shortAddr}</span>
          <ChevronDown className="h-3.5 w-3.5 text-[#878A94]" strokeWidth={1.5} />
        </button>

        {open && (
          <div className="surface-elevated absolute right-0 z-50 mt-2 w-64 rounded-xl p-2">
            <div className="border-b border-[#E7E5DE] px-2.5 py-2">
              <p className="text-[11px] font-medium text-[#878A94]">
                Connected via {connected.wallet.name}
              </p>
              <p className="mt-0.5 truncate font-mono text-xs text-[#141518] tabular-nums">
                {addr}
              </p>
            </div>

            <div className="mt-1 space-y-0.5 text-xs">
              <button
                type="button"
                onClick={() => void handleCopyAddress(addr)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-medium text-[#141518] transition hover:bg-[#F8F7F4]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#166534]" strokeWidth={1.75} />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#575A63]" strokeWidth={1.5} />
                )}
                <span>{copied ? "Address copied" : "Copy address"}</span>
              </button>

              <Link
                href="/wallet"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-[#141518] transition hover:bg-[#F8F7F4]"
              >
                <PieChart className="h-3.5 w-3.5 text-[#575A63]" strokeWidth={1.5} />
                <span>View Wallet PnL</span>
              </Link>

              <a
                href={`https://solscan.io/account/${addr}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-[#141518] transition hover:bg-[#F8F7F4]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#575A63]" strokeWidth={1.5} />
                <span>View on Solscan</span>
              </a>

              <div className="my-1 border-t border-[#E7E5DE]" />

              <button
                type="button"
                disabled={isDisconnecting}
                onClick={() => {
                  setOpen(false);
                  void disconnect();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-medium text-[#991B1B] transition hover:bg-[#FEE2E2]/60 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Disconnect</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={isConnecting}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F5C4D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0B463B] disabled:opacity-60 sm:gap-2 sm:px-3.5"
      >
        <Wallet className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span className="sm:hidden">{isConnecting ? "…" : "Connect"}</span>
        <span className="hidden sm:inline">
          {isConnecting ? "Connecting…" : "Connect Wallet"}
        </span>
        <ChevronDown className="h-3.5 w-3.5 opacity-80" strokeWidth={1.5} />
      </button>

      {open && (
        <div className="surface-elevated absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-[#141518]">Select a Solana wallet</p>
            <span className="text-[11px] text-[#878A94]">Non-custodial</span>
          </div>

          {wallets.length > 0 ? (
            <div className="space-y-1">
              {wallets.map((wallet) => (
                <button
                  key={wallet.name}
                  type="button"
                  disabled={isConnecting}
                  onClick={() => {
                    setOpen(false);
                    void connect(wallet);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-transparent px-2.5 py-2 text-left text-xs font-medium text-[#141518] transition hover:border-[#E7E5DE] hover:bg-[#F8F7F4] disabled:opacity-50"
                >
                  <span className="flex items-center gap-2.5">
                    {wallet.icon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={wallet.icon} alt={wallet.name} className="h-5 w-5 rounded" />
                    ) : (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#F1EFEA] text-[10px] font-semibold text-[#575A63]">
                        {wallet.name.slice(0, 1)}
                      </span>
                    )}
                    <span>{wallet.name}</span>
                  </span>
                  <span className="text-[11px] text-[#878A94]">Detected</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5 rounded-lg border border-[#E7E5DE] bg-[#F8F7F4] p-3 text-xs leading-relaxed text-[#575A63]">
              <div>
                <p className="font-medium text-[#141518]">No browser wallet detected</p>
                <p className="mt-1">
                  On mobile or Telegram&apos;s browser, open this page directly inside your wallet
                  app to connect:
                </p>
              </div>

              {currentUrl && (
                <div className="space-y-1.5">
                  <a
                    href={`https://phantom.app/ul/browse/${encodeURIComponent(currentUrl)}?ref=${encodeURIComponent(originUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-between rounded-lg border border-[#E7E5DE] bg-white px-2.5 py-2 font-medium text-[#141518] transition hover:border-[#0F5C4D]/40 hover:text-[#0F5C4D]"
                  >
                    <span>Open in Phantom</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#878A94]" strokeWidth={1.6} />
                  </a>
                  <a
                    href={`https://solflare.com/ul/v1/browse/${encodeURIComponent(currentUrl)}?ref=${encodeURIComponent(originUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-between rounded-lg border border-[#E7E5DE] bg-white px-2.5 py-2 font-medium text-[#141518] transition hover:border-[#0F5C4D]/40 hover:text-[#0F5C4D]"
                  >
                    <span>Open in Solflare</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#878A94]" strokeWidth={1.6} />
                  </a>
                </div>
              )}

              <p className="text-[11px] text-[#878A94]">
                On desktop, install{" "}
                <a
                  href="https://phantom.app"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#0F5C4D] underline underline-offset-2"
                >
                  Phantom
                </a>
                ,{" "}
                <a
                  href="https://solflare.com"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#0F5C4D] underline underline-offset-2"
                >
                  Solflare
                </a>
                , or{" "}
                <a
                  href="https://backpack.app"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#0F5C4D] underline underline-offset-2"
                >
                  Backpack
                </a>
                —or use <strong>Simulate</strong> with $0 required.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function WalletConnectButton() {
  return (
    <WalletReadyGate
      client={solanaClient}
      fallback={
        <div className="h-8 w-32 animate-pulse rounded-lg border border-[#E7E5DE] bg-[#F1EFEA]" />
      }
    >
      <WalletControls />
    </WalletReadyGate>
  );
}
