"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PitchView from "@/components/PitchView";
import PlayerTable from "@/components/PlayerTable";
import ImproveSquad from "@/components/ImproveSquad";
import { linkFplId } from "@/app/auth/actions";
import { suggestTransfers } from "@/lib/optimize/transfers";
import {
  BootstrapResponse,
  EntryResponse,
  fetchBootstrap,
  fetchEntry,
  parseManagerId,
} from "@/lib/fpl/api";

type Tab = "squad" | "improve" | "players";

interface Props {
  isSignedIn: boolean;
  savedFplId: number | null;
}

export default function HomeClient({ isSignedIn, savedFplId }: Props) {
  const [boot, setBoot] = useState<BootstrapResponse | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [entry, setEntry] = useState<EntryResponse | null>(null);
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("squad");
  const [changing, setChanging] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchBootstrap().then(setBoot).catch((e) => setBootError(String(e.message)));
  }, []);

  const gwName =
    boot?.events.find((e) => e.id === boot.gameweek)?.name ?? "Gameweek";

  const loadEntry = useCallback(async (id: number) => {
    setLoadingEntry(true);
    setEntryError(null);
    setEntry(null);
    try {
      const data = await fetchEntry(id);
      setEntry(data);
      setTab("squad");
    } catch (err) {
      setEntryError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingEntry(false);
    }
  }, []);

  // Auto-load the linked team on first render.
  useEffect(() => {
    if (savedFplId) loadEntry(savedFplId);
  }, [savedFplId, loadEntry]);

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    const id = parseManagerId(input);
    if (!id) {
      setEntryError("Enter a numeric Manager ID or paste your team URL.");
      return;
    }
    await loadEntry(id);
    setChanging(false);
  }

  async function saveToAccount() {
    if (!entry) return;
    const fd = new FormData();
    fd.set("fplId", String(entry.manager.id));
    const res = await linkFplId(null, fd);
    if (res && "ok" in res) setSaved(true);
  }

  const linkedMatches = savedFplId && entry?.manager.id === savedFplId;

  const transferSuggestions = useMemo(() => {
    if (!entry?.squad || !boot) return [];
    return suggestTransfers(entry.squad, boot.players, {
      bank: entry.history?.bank ?? 0,
    });
  }, [entry, boot]);

  return (
    <>
      <header className="mb-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-pl-cyan">
          <span className="inline-block h-2 w-2 rounded-full bg-pl-green" />
          {boot ? gwName : "Loading…"}
        </div>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
          FPL <span className="text-pl-magenta">Companion</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Connect your official Fantasy Premier League team to get AI-assisted
          squad building, gameweek picks, and a prediction game. We read your
          real team — you commit changes in the official app.
        </p>
      </header>

      {/* Linked-team banner, or connect form */}
      {savedFplId && !changing ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
          <div>
            <p className="text-sm font-semibold">
              {entry?.manager.teamName ?? "Your team"}{" "}
              <span className="text-muted">· linked (ID {savedFplId})</span>
            </p>
            <p className="text-xs text-muted">
              Loaded automatically because you&apos;re signed in.
            </p>
          </div>
          <button
            onClick={() => {
              setChanging(true);
              setInput("");
            }}
            className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-sm font-semibold hover:bg-surface"
          >
            Change team
          </button>
        </div>
      ) : (
        <form
          onSubmit={connect}
          className="mb-6 rounded-2xl border border-border bg-surface p-4"
        >
          <label className="mb-2 block text-sm font-semibold">
            {savedFplId ? "Change your team" : "Connect your team"}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Manager ID (e.g. 1) or paste your FPL team URL"
              className="flex-1 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-pl-cyan"
            />
            <button
              type="submit"
              disabled={loadingEntry}
              className="rounded-lg bg-pl-magenta px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {loadingEntry ? "Loading…" : "Connect"}
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">
            Find your ID: on fantasy.premierleague.com open the Points tab — the
            number in the URL{" "}
            <code className="text-foreground">/entry/&lt;ID&gt;/</code> is it.
          </p>
          {!isSignedIn && (
            <p className="mt-2 text-xs text-muted">
              <Link href="/login" className="text-pl-cyan hover:underline">
                Sign in
              </Link>{" "}
              to save your team so you never have to enter this again.
            </p>
          )}
          {entryError && (
            <p className="mt-2 text-sm text-pl-magenta">{entryError}</p>
          )}
        </form>
      )}

      {/* Manager summary */}
      {entry && (
        <section className="mb-6">
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Team" value={entry.manager.teamName} />
            <Stat
              label="Overall pts"
              value={entry.manager.overallPoints?.toLocaleString() ?? "—"}
            />
            <Stat
              label="Overall rank"
              value={entry.manager.overallRank?.toLocaleString() ?? "—"}
            />
            <Stat
              label="Squad value"
              value={
                entry.history ? `£${entry.history.squadValue.toFixed(1)}m` : "—"
              }
            />
          </div>

          {/* Save-to-account prompt */}
          {isSignedIn && !linkedMatches && !saved && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pl-cyan/30 bg-surface p-3">
              <p className="text-sm">
                Save <strong>{entry.manager.teamName}</strong> to your account
                for one-click loading?
              </p>
              <button
                onClick={saveToAccount}
                className="rounded-lg bg-pl-cyan px-3 py-1.5 text-sm font-semibold text-black hover:opacity-90"
              >
                Save my team
              </button>
            </div>
          )}
          {saved && (
            <p className="mb-4 text-sm text-pl-green">
              Saved — this team will load automatically next time.
            </p>
          )}

          <div className="mb-4 flex gap-1">
            {(["squad", "improve", "players"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  tab === t
                    ? "bg-surface-2 text-foreground"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {t === "squad"
                  ? "My Squad"
                  : t === "improve"
                    ? "Improve"
                    : "Player Database"}
              </button>
            ))}
          </div>

          {tab === "squad" &&
            (entry.squad ? (
              <PitchView squad={entry.squad} />
            ) : (
              <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
                This manager exists but hasn&apos;t set a team for {gwName} yet.
              </p>
            ))}

          {tab === "improve" &&
            (entry.squad ? (
              <ImproveSquad
                suggestions={transferSuggestions}
                bank={entry.history?.bank ?? 0}
              />
            ) : (
              <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
                We need your set team to suggest transfers — available once
                you&apos;ve picked a team for {gwName}.
              </p>
            ))}
        </section>
      )}

      {/* Player database */}
      {boot && (!entry || tab === "players") && (
        <section>
          {!entry && (
            <h2 className="mb-3 text-lg font-semibold">Player Database</h2>
          )}
          <PlayerTable players={boot.players} />
        </section>
      )}

      {bootError && (
        <p className="rounded-xl border border-pl-magenta/40 bg-surface p-4 text-sm text-pl-magenta">
          Couldn&apos;t load FPL data: {bootError}
        </p>
      )}

      <footer className="mt-12 border-t border-border pt-4 text-xs text-muted">
        Unofficial. Data from the public Fantasy Premier League API. Not
        affiliated with the Premier League.
      </footer>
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
