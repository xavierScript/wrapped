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
        d="M7.5 10.2C7.5 9.26 8.26 8.5 9.2 8.5H18.8C19.74 8.5 20.5 9.26 20.5 10.2V14.9C20.5 15.84 19.74 16.6 18.8 16.6H13.5L10.1 19.6C9.7 19.95 9.05 19.66 9.05 19.12V16.55C8.16 16.38 7.5 15.65 7.5 14.78V10.2Z"
        stroke="#F8F7F4"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M11.6 12.7L13.25 14.3L16.55 11.05"
        stroke="#A7F3D0"
        strokeWidth="1.8"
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

  const navItems = [
    {
      href: "/pay",
      label: "Pay Links",
      description: "Multi-currency Solana checkout",
      active: pathname.startsWith("/pay"),
    },
    {
      href: "/wallet",
      label: "Wallet PnL",
      description: "Holdings, realized & open gains",
      active: pathname.startsWith("/wallet"),
    },
    {
      href: "/telegram",
      label: "Telegram Bot",
      description: "Add Wrapped to DMs & groups",
      active: pathname.startsWith("/telegram"),
    },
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
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 transition ${
                    item.active
                      ? "bg-white text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.05)] ring-1 ring-[#E7E5DE]"
                      : "text-[#575A63] hover:bg-white/70 hover:text-[#141518]"
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-[#141518]">{item.label}</p>
                    <p className="text-xs text-[#878A94]">{item.description}</p>
                  </div>
                  {item.active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F5C4D]" />}
                </Link>
              ))}
            </nav>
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
