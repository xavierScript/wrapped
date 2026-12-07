"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { WalletConnectButton } from "./WalletConnectButton";

function WrappedBrandMark() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="24" height="22" rx="7" fill="#0F5C4D" />
      <path
        d="M8 10.5C8 9.67157 8.67157 9 9.5 9H18.5C19.3284 9 20 9.67157 20 10.5V15C20 15.8284 19.3284 16.5 18.5 16.5H13.4L10.2 19.3C9.68 19.75 8.88 19.38 8.88 18.7V16.5H9.5C8.67157 16.5 8 15.8284 8 15V10.5Z"
        stroke="#F8F7F4"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M11.75 12.8L13.35 14.35L16.5 11.2"
        stroke="#A7F3D0"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const chainEnv = process.env.NEXT_PUBLIC_SOLANA_CHAIN ?? "solana:mainnet";
  const networkLabel =
    chainEnv === "solana:devnet"
      ? "Solana Devnet"
      : chainEnv === "solana:testnet"
        ? "Solana Testnet"
        : "Solana Mainnet";
  const isMainnet = chainEnv === "solana:mainnet";

  const navItems = [
    {
      href: "/",
      label: "Inspect",
      active: pathname === "/" || pathname.startsWith("/token") || pathname.startsWith("/swap"),
    },
    { href: "/pay", label: "Pay", active: pathname.startsWith("/pay") },
    { href: "/wallet", label: "Wallet", active: pathname.startsWith("/wallet") },
    { href: "/telegram", label: "Telegram", active: pathname.startsWith("/telegram") },
  ];

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const navLinkClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      active
        ? "bg-white text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.05)] ring-1 ring-[#E7E5DE]"
        : "text-[#575A63] hover:text-[#141518]"
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#141518]">
      <header className="sticky top-0 z-40 border-b border-[#E7E5DE] bg-[#F8F7F4]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6 lg:gap-8">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <WrappedBrandMark />
              <span className="text-[17px] font-bold tracking-[-0.025em] text-[#141518]">
                Wrapped
              </span>
            </Link>

            <nav className="hidden items-center gap-1.5 md:flex" aria-label="Primary">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href} className={navLinkClass(item.active)}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className="hidden items-center gap-1.5 rounded-full border border-[#E7E5DE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#575A63] lg:inline-flex"
              title={`Connected to live ${networkLabel} data and execution`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isMainnet ? "bg-[#0F5C4D]" : "bg-[#B45309]"
                }`}
              />
              <span>Live on {isMainnet ? "Mainnet" : networkLabel.replace("Solana ", "")}</span>
            </span>

            <WalletConnectButton />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E5DE] bg-white text-[#141518] transition hover:border-[#D6D3C9] hover:bg-[#FAF9F6] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Hamburger Menu Panel */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E7E5DE] bg-[#F8F7F4] px-4 pb-4 pt-3 shadow-[0_12px_28px_rgba(20,21,24,0.08)] md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile Primary">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    item.active
                      ? "bg-white text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.05)] ring-1 ring-[#E7E5DE]"
                      : "text-[#575A63] hover:bg-white/70 hover:text-[#141518]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.active && <span className="h-1.5 w-1.5 rounded-full bg-[#0F5C4D]" />}
                </Link>
              ))}
            </nav>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#E7E5DE] bg-white px-3.5 py-2 text-xs text-[#575A63]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#141518]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isMainnet ? "bg-[#0F5C4D]" : "bg-[#B45309]"
                  }`}
                />
                Live on {networkLabel}
              </span>
              <span className="text-[11px] text-[#878A94]">Non-custodial</span>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-[#E7E5DE] bg-[#F8F7F4]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#878A94] sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#575A63]">Wrapped</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F5C4D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F5C4D]" />
              Live on {networkLabel}
            </span>
            <span>·</span>
            <span>
              Non-custodial · Risk checks are informational, not financial advice.
            </span>
          </div>
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-[#575A63] underline decoration-[#D6D3C9] underline-offset-4 transition hover:text-[#0F5C4D] hover:decoration-[#0F5C4D]"
          >
            Data powered by CoinGecko
          </a>
        </div>
      </footer>
    </div>
  );
}
