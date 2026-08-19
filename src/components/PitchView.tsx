"use client";

import type { SquadPlayer } from "@/lib/fpl/api";
import type { Position } from "@/lib/fpl/types";

const ROWS: Position[] = ["GK", "DEF", "MID", "FWD"];

function PlayerChip({ p }: { p: SquadPlayer }) {
  const injured = p.status !== "a";
  return (
    <div className="flex w-16 flex-col items-center gap-1 sm:w-20" title={p.news || p.fullName}>
      <div className="relative">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-full border text-[10px] font-semibold sm:h-14 sm:w-14 ${
            injured
              ? "border-pl-magenta/60 bg-surface-2 text-muted"
              : "border-border bg-surface-2 text-foreground"
          }`}
        >
          {p.teamShort}
        </div>
        {p.isCaptain && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-pl-green text-[10px] font-bold text-black">
            C
          </span>
        )}
        {p.isViceCaptain && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-pl-cyan text-[10px] font-bold text-black">
            V
          </span>
        )}
        {injured && (
          <span className="absolute -left-1 -top-1 h-3 w-3 rounded-full bg-pl-magenta" />
        )}
      </div>
      <span className="max-w-full truncate text-[11px] font-medium">{p.name}</span>
      <span className="text-[10px] text-muted">
        £{p.price.toFixed(1)} · {p.epNext.toFixed(1)}xp
      </span>
    </div>
  );
}

export default function PitchView({ squad }: { squad: SquadPlayer[] }) {
  const starters = squad.filter((p) => p.isStarter);
  const bench = squad.filter((p) => !p.isStarter);

  const byRow = (pos: Position) => starters.filter((p) => p.position === pos);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-[linear-gradient(180deg,#0d2818,#0a1f13)] p-4 shadow-inner">
        <div className="flex flex-col gap-5 py-2">
          {ROWS.map((pos) => {
            const row = byRow(pos);
            if (row.length === 0) return null;
            return (
              <div key={pos} className="flex justify-center gap-2 sm:gap-4">
                {row.map((p) => (
                  <PlayerChip key={p.id} p={p} />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          Bench
        </p>
        <div className="flex justify-center gap-2 rounded-xl border border-border bg-surface p-3 sm:gap-4">
          {bench.map((p) => (
            <PlayerChip key={p.id} p={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
