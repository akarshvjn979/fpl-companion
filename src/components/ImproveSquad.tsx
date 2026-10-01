"use client";

import type { TransferSuggestion } from "@/lib/optimize/transfers";

export default function ImproveSquad({
  suggestions,
  bank,
}: {
  suggestions: TransferSuggestion[];
  bank: number;
}) {
  const top = suggestions.slice(0, 6);
  const best = top[0];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-sm">
          <span className="font-semibold">Transfer advisor.</span> Ranked by
          projected points added next gameweek, within your budget
          {` (£${bank.toFixed(1)}m in the bank)`} and the max-3-per-club rule.
        </p>
        {best && (
          <p className="mt-2 text-sm text-muted">
            Top pick with 1 free transfer:{" "}
            <span className="text-foreground">
              {best.out.name} → {best.in.name}
            </span>{" "}
            for <span className="text-pl-green">+{best.gain.toFixed(1)} pts</span>.
          </p>
        )}
      </div>

      {top.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          No projected upgrades found within budget — your squad already looks
          strong for next gameweek.
        </p>
      ) : (
        <ul className="space-y-2">
          {top.map((s, i) => (
            <li
              key={s.out.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted">
                {i + 1}
              </span>
              <div className="flex flex-1 flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-pl-magenta line-through decoration-pl-magenta/50">
                  {s.out.name}
                </span>
                <span className="text-muted">
                  {s.out.teamShort} · £{s.out.price.toFixed(1)}m
                </span>
                <span className="text-muted">→</span>
                <span className="font-semibold text-pl-green">{s.in.name}</span>
                <span className="text-muted">
                  {s.in.teamShort} · £{s.in.price.toFixed(1)}m
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-surface-2 px-2 py-1 font-semibold text-pl-green">
                  +{s.gain.toFixed(1)} pts
                </span>
                <span
                  className={`rounded-full px-2 py-1 font-semibold ${
                    s.costChange > 0
                      ? "bg-surface-2 text-pl-magenta"
                      : "bg-surface-2 text-muted"
                  }`}
                  title="Change in squad value"
                >
                  {s.costChange >= 0 ? "−" : "+"}£
                  {Math.abs(s.costChange).toFixed(1)}m
                </span>
                {s.worthAHit && (
                  <span className="rounded-full bg-pl-cyan/20 px-2 py-1 font-semibold text-pl-cyan">
                    beats a −4 hit
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted">
        Estimates use FPL projected points; selling price is approximated by
        current price. Commit transfers in the official FPL app.
      </p>
    </div>
  );
}
