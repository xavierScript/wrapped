import { WalletConnectButton } from "@/components/WalletConnectButton";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-between px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <h1 className="text-xl font-bold tracking-tight text-white">Wrapped</h1>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            Crypto intelligence, right where conversations happen.
          </p>
        </div>
        <WalletConnectButton />
      </header>

      <section className="my-12 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Telegram Companion
          </p>
          <h2 className="mt-2 text-lg font-semibold text-white">
            Investigate, Remember &amp; Alert
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Drop a Solana contract address, voice note, or screenshot in your Telegram group.
            Wrapped checks market data, pool liquidity, top holders, and risk flags — and remembers
            what your community previously checked.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Solana Action Layer
          </p>
          <h2 className="mt-2 text-lg font-semibold text-white">
            Simulate &amp; Sign Safely
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Review live Jupiter Swap V2 routes, run a zero-cost dry-run simulation, or sign and
            execute directly from your own Solana wallet. Non-custodial by design.
          </p>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-zinc-500">
        <span>Built for Solana × CoinGecko Consumer Track</span>
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noreferrer"
          className="text-zinc-300 underline decoration-emerald-500/50 underline-offset-4 hover:text-emerald-300"
        >
          Market &amp; onchain data by CoinGecko
        </a>
      </footer>
    </main>
  );
}
