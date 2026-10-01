"use client";

import { useEffect, useState } from "react";
import AuthHeader from "@/components/AuthHeader";
import ModeNav from "@/components/ModeNav";
import PitchView from "@/components/PitchView";
import type { SquadPlayer } from "@/lib/fpl/api";

interface OptimizeResult {
  squad: SquadPlayer[];
  formation: string;
  totalCost: number;
  bank: number;
  projectedXI: number;
  reasoning: string[];
}

export default function BuildPage() {
  const [data, setData] = useState<OptimizeResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/optimize");
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Failed");
      setData(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    run();
  }, []);

  return (
    <>
      <AuthHeader email={null} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-8">
        <ModeNav />

        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-pl-cyan">
              AI Team Builder
            </div>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">
              Optimal <span className="text-pl-magenta">Squad</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted">
              The best 15 within £100m and all FPL rules (max 3 per club),
              maximising projected points — plus the best XI, formation and
              captain.
            </p>
          </div>
          <button
            onClick={run}
            disabled={loading}
            className="rounded-lg bg-pl-magenta px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Building…" : "Rebuild"}
          </button>
        </header>

        {error && (
          <p className="rounded-xl border border-pl-magenta/40 bg-surface p-4 text-sm text-pl-magenta">
            {error}
          </p>
        )}

        {loading && !data && (
          <p className="text-sm text-muted">Crunching the numbers…</p>
        )}

        {data && (
          <>
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Formation" value={data.formation} />
              <Stat label="Squad cost" value={`£${data.totalCost.toFixed(1)}m`} />
              <Stat label="In the bank" value={`£${data.bank.toFixed(1)}m`} />
              <Stat
                label="Projected XI"
                value={`${data.projectedXI.toFixed(1)} pts`}
              />
            </div>

            <div className="mb-6 rounded-2xl border border-pl-cyan/30 bg-[linear-gradient(180deg,rgba(4,245,255,0.05),transparent)] p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Why this squad
              </p>
              <ul className="space-y-1 text-sm">
                {data.reasoning.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-pl-cyan">›</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <PitchView squad={data.squad} />
          </>
        )}

        <footer className="mt-12 border-t border-border pt-4 text-xs text-muted">
          Projected points use FPL&apos;s expected points (ep_next), with a
          last-season proxy before the season starts. Unofficial.
        </footer>
      </main>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 truncate text-lg font-semibold">{value}</p>
    </div>
  );
}
