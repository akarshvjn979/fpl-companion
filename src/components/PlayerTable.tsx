"use client";

import { useMemo, useState } from "react";
import type { NormalPlayer } from "@/lib/fpl/api";
import type { Position } from "@/lib/fpl/types";

const POSITIONS: (Position | "ALL")[] = ["ALL", "GK", "DEF", "MID", "FWD"];
type SortKey = "totalPoints" | "form" | "price" | "selectedByPercent" | "epNext";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "totalPoints", label: "Points" },
  { key: "form", label: "Form" },
  { key: "epNext", label: "xPts" },
  { key: "price", label: "Price" },
  { key: "selectedByPercent", label: "Owned %" },
];

export default function PlayerTable({ players }: { players: NormalPlayer[] }) {
  const [q, setQ] = useState("");
  const [pos, setPos] = useState<Position | "ALL">("ALL");
  const [sort, setSort] = useState<SortKey>("totalPoints");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return players
      .filter((p) => (pos === "ALL" ? true : p.position === pos))
      .filter(
        (p) =>
          needle === "" ||
          p.name.toLowerCase().includes(needle) ||
          p.fullName.toLowerCase().includes(needle) ||
          p.teamShort.toLowerCase().includes(needle),
      )
      .sort((a, b) => b[sort] - a[sort])
      .slice(0, 60);
  }, [players, q, pos, sort]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search player or team…"
          className="min-w-[180px] flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-pl-cyan"
        />
        <div className="flex gap-1">
          {POSITIONS.map((p) => (
            <button
              key={p}
              onClick={() => setPos(p)}
              className={`rounded-lg px-2.5 py-2 text-xs font-semibold ${
                pos === p
                  ? "bg-pl-cyan text-black"
                  : "border border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Player</th>
              <th className="px-3 py-2">Team</th>
              <th className="px-3 py-2">Pos</th>
              {SORTS.map((s) => (
                <th
                  key={s.key}
                  onClick={() => setSort(s.key)}
                  className={`cursor-pointer px-3 py-2 text-right hover:text-foreground ${
                    sort === s.key ? "text-pl-cyan" : ""
                  }`}
                >
                  {s.label}
                  {sort === s.key ? " ↓" : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-border hover:bg-surface">
                <td className="px-3 py-2 font-medium">{p.name}</td>
                <td className="px-3 py-2 text-muted">{p.teamShort}</td>
                <td className="px-3 py-2 text-muted">{p.position}</td>
                <td className="px-3 py-2 text-right">{p.totalPoints}</td>
                <td className="px-3 py-2 text-right">{p.form.toFixed(1)}</td>
                <td className="px-3 py-2 text-right">{p.epNext.toFixed(1)}</td>
                <td className="px-3 py-2 text-right">£{p.price.toFixed(1)}</td>
                <td className="px-3 py-2 text-right text-muted">
                  {p.selectedByPercent.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">
        Showing top {rows.length} of {players.length} players.
      </p>
    </div>
  );
}
