"use client";

import { useState } from "react";
import Link from "next/link";
import { createLeague, joinLeague } from "@/app/predict/actions";
import type { LeaderboardData } from "@/lib/predict/server";

export default function Leaderboards({ data }: { data: LeaderboardData }) {
  const [newName, setNewName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onCreate() {
    setBusy(true);
    setMsg(null);
    const res = await createLeague(newName);
    setBusy(false);
    if ("error" in res) setMsg(res.error);
    else {
      setMsg(`League created! Share code ${res.code} with friends.`);
      setNewName("");
    }
  }
  async function onJoin() {
    setBusy(true);
    setMsg(null);
    const res = await joinLeague(joinCode);
    setBusy(false);
    if ("error" in res) setMsg(res.error);
    else {
      setMsg("Joined! Leaderboard updated below.");
      setJoinCode("");
    }
  }

  if (!data.configured) {
    return (
      <section className="mt-10 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-lg font-semibold">Leaderboards & leagues</h2>
        <p className="mt-2 text-sm text-muted">
          Prediction leagues let you compete with friends. They need the
          database configured — add your Supabase keys (see AUTH_SETUP.md) to
          turn this on.
        </p>
      </section>
    );
  }

  if (!data.signedIn) {
    return (
      <section className="mt-10 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-lg font-semibold">Leaderboards & leagues</h2>
        <p className="mt-2 text-sm text-muted">
          <Link href="/login" className="text-pl-cyan hover:underline">
            Sign in
          </Link>{" "}
          to save your predictions and create or join private leagues with
          friends.
        </p>
      </section>
    );
  }

  return (
    <section className="mt-10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Leaderboards & leagues</h2>
        <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold">
          Your all-time score:{" "}
          <span className="text-pl-green">{data.myScore}</span>
        </span>
      </div>

      {/* Create / join */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="mb-2 text-sm font-semibold">Create a league</p>
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="League name"
              className="flex-1 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none focus:border-pl-cyan"
            />
            <button
              onClick={onCreate}
              disabled={busy}
              className="rounded-lg bg-pl-magenta px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              Create
            </button>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="mb-2 text-sm font-semibold">Join with a code</p>
          <div className="flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="e.g. AB3K9M"
              className="flex-1 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm uppercase outline-none focus:border-pl-cyan"
            />
            <button
              onClick={onJoin}
              disabled={busy}
              className="rounded-lg bg-pl-cyan px-3 py-2 text-sm font-semibold text-black hover:opacity-90 disabled:opacity-50"
            >
              Join
            </button>
          </div>
        </div>
      </div>

      {msg && <p className="text-sm text-pl-green">{msg}</p>}

      {/* League boards */}
      {data.leagues.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          You&apos;re not in any leagues yet. Create one and share the code, or
          join a friend&apos;s.
        </p>
      ) : (
        data.leagues.map((lg) => (
          <div
            key={lg.id}
            className="overflow-hidden rounded-2xl border border-border"
          >
            <div className="flex items-center justify-between bg-surface-2 px-4 py-3">
              <p className="font-semibold">{lg.name}</p>
              <span className="rounded-full bg-surface px-2.5 py-1 font-mono text-xs">
                code {lg.code}
              </span>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-2 w-10">#</th>
                  <th className="px-4 py-2">Player</th>
                  <th className="px-4 py-2 text-right">Correct picks</th>
                </tr>
              </thead>
              <tbody>
                {lg.rows.map((r, i) => (
                  <tr
                    key={i}
                    className={`border-t border-border ${
                      r.isMe ? "bg-pl-cyan/5" : ""
                    }`}
                  >
                    <td className="px-4 py-2 text-muted">{i + 1}</td>
                    <td className="px-4 py-2 font-medium">
                      {r.name}
                      {r.isMe && (
                        <span className="ml-2 text-xs text-pl-cyan">you</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold text-pl-green">
                      {r.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
      <p className="text-xs text-muted">
        Scores count correct predictions across settled gameweeks. Boards update
        automatically once each gameweek is played.
      </p>
    </section>
  );
}
