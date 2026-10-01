"use client";

import { useEffect, useMemo, useState } from "react";
import AuthHeader from "@/components/AuthHeader";
import ModeNav from "@/components/ModeNav";
import {
  CHALLENGE_URL,
  ChallengePlayer,
  ChallengeResponse,
  fetchChallenge,
} from "@/lib/challenge/api";
import { suggestSquad } from "@/lib/challenge/normalize";
import type { Position } from "@/lib/fpl/types";

function useCountdown(deadline: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - now;
  if (diff <= 0) return "Deadline passed";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${d}d ${h}h ${m}m ${s}s`;
}

export default function ChallengePage() {
  const [data, setData] = useState<ChallengeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchChallenge().then(setData).catch((e) => setError(String(e.message)));
  }, []);

  const twist = data?.twist;
  const countdown = useCountdown(twist?.deadline);

  const suggested = useMemo(
    () => (data ? suggestSquad(data.players, data.twist) : []),
    [data],
  );

  return (
    <>
      <AuthHeader email={null} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-8">
        <ModeNav />

        <header className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-widest text-pl-cyan">
            FPL Challenge
          </div>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">
            Weekly <span className="text-pl-magenta">Challenge</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            A standalone weekly game with a new twist every gameweek. Build a
            fresh 6-player team each week — we help you pick, you enter it in the
            official Challenge game.
          </p>
        </header>

        {error && (
          <p className="rounded-xl border border-pl-magenta/40 bg-surface p-4 text-sm text-pl-magenta">
            Couldn&apos;t load Challenge data: {error}
          </p>
        )}

        {!data && !error && (
          <p className="text-sm text-muted">Loading Challenge…</p>
        )}

        {twist && (
          <>
            {/* Twist card */}
            <section className="mb-6 rounded-2xl border border-pl-cyan/30 bg-[linear-gradient(180deg,rgba(4,245,255,0.06),transparent)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    {twist.name} · This week&apos;s twist
                  </p>
                  <p className="mt-1 text-lg font-semibold">{twist.summary}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-muted">
                    Deadline
                  </p>
                  <p className="font-mono text-sm font-semibold text-pl-green">
                    {countdown}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <Badge>Squad: {twist.squadSize}</Badge>
                <Badge>Max {twist.teamLimit} / club</Badge>
                {twist.playAll && <Badge>All players score</Badge>}
                <Badge>Positions: {twist.allowedPositions.join(", ")}</Badge>
              </div>
              <a
                href={CHALLENGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded-lg bg-pl-magenta px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                Enter in official Challenge →
              </a>
            </section>

            {/* Suggested squad respecting the twist */}
            <section className="mb-8">
              <div className="mb-2 flex items-center gap-2">
                <h2 className="text-lg font-semibold">Suggested {twist.squadSize}</h2>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase text-muted">
                  respects this week&apos;s rules
                </span>
              </div>
              <p className="mb-3 text-xs text-muted">
                Ranked by form, obeying max {twist.teamLimit} per club and the
                allowed positions. A preview of the full AI optimizer (Phase 2).
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
                {suggested.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-border bg-surface p-3 text-center"
                  >
                    <p className="truncate text-sm font-semibold">{p.name}</p>
                    <p className="text-xs text-muted">
                      {p.teamShort} · {p.position}
                    </p>
                    <p className="mt-1 text-xs">
                      <span className="text-pl-green">{p.form.toFixed(1)}</span>{" "}
                      form · {p.totalPoints}pt
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Player pool */}
            <ChallengePool players={data!.players} twist={twist} />
          </>
        )}

        <footer className="mt-12 border-t border-border pt-4 text-xs text-muted">
          Unofficial. Data from the public FPL Challenge API. Not affiliated with
          the Premier League.
        </footer>
      </main>
    </>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-border bg-surface px-2.5 py-1 font-semibold text-foreground">
      {children}
    </span>
  );
}

function ChallengePool({
  players,
  twist,
}: {
  players: ChallengePlayer[];
  twist: ChallengeResponse["twist"];
}) {
  const [pos, setPos] = useState<Position | "ALL">("ALL");
  const allowed = twist.allowedPositions;

  const rows = useMemo(() => {
    return players
      .filter((p) => allowed.includes(p.position))
      .filter((p) => (pos === "ALL" ? true : p.position === pos))
      .sort((a, b) => b.form - a.form || b.totalPoints - a.totalPoints)
      .slice(0, 40);
  }, [players, pos, allowed]);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Player pool</h2>
        <div className="flex gap-1">
          {(["ALL", ...allowed] as (Position | "ALL")[]).map((p) => (
            <button
              key={p}
              onClick={() => setPos(p)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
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
        <table className="w-full min-w-[440px] text-left text-sm">
          <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Player</th>
              <th className="px-3 py-2">Team</th>
              <th className="px-3 py-2">Pos</th>
              <th className="px-3 py-2 text-right">Form</th>
              <th className="px-3 py-2 text-right">Pts</th>
              <th className="px-3 py-2 text-right">Owned</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-border hover:bg-surface">
                <td className="px-3 py-2 font-medium">{p.name}</td>
                <td className="px-3 py-2 text-muted">{p.teamShort}</td>
                <td className="px-3 py-2 text-muted">{p.position}</td>
                <td className="px-3 py-2 text-right">{p.form.toFixed(1)}</td>
                <td className="px-3 py-2 text-right">{p.totalPoints}</td>
                <td className="px-3 py-2 text-right text-muted">
                  {p.selectedByPercent.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
