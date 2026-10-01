"use client";

import { useEffect, useMemo, useState } from "react";
import { savePicks } from "@/app/predict/actions";
import {
  PredictOption,
  PredictQuestion,
  resolveWinner,
} from "@/lib/predict/questions";

interface PredictResponse {
  gameweek: number;
  gameweekName: string;
  deadline: string | null;
  finished: boolean;
  questions: PredictQuestion[];
}

type Picks = Record<string, number>;

const storageKey = (gw: number) => `fplpred:gw${gw}`;

function useCountdown(deadline: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!deadline) return { text: "—", locked: false };
  const diff = new Date(deadline).getTime() - now;
  if (diff <= 0) return { text: "Deadline passed", locked: true };
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return { text: `${d}d ${h}h ${m}m ${s}s`, locked: false };
}

export default function PredictGame({ isSignedIn }: { isSignedIn: boolean }) {
  const [data, setData] = useState<PredictResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Picks>({});

  useEffect(() => {
    fetch("/api/predictions")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
        const saved = localStorage.getItem(storageKey(d.gameweek));
        if (saved) setPicks(JSON.parse(saved));
      })
      .catch((e) => setError(String(e.message)));
  }, []);

  const { text: countdown, locked } = useCountdown(data?.deadline ?? null);

  function choose(qId: string, playerId: number) {
    if (locked || !data) return;
    const next = { ...picks, [qId]: playerId };
    setPicks(next);
    localStorage.setItem(storageKey(data.gameweek), JSON.stringify(next));
    if (isSignedIn) savePicks(data.gameweek, next).catch(() => {});
  }

  const resolved = data?.finished ?? false;

  const score = useMemo(() => {
    if (!data || !resolved) return null;
    let correct = 0;
    let answered = 0;
    for (const q of data.questions) {
      const pick = picks[q.id];
      if (pick == null) continue;
      answered++;
      if (resolveWinner(q) === pick) correct++;
    }
    return { correct, answered };
  }, [data, picks, resolved]);

  const answeredCount = data
    ? data.questions.filter((q) => picks[q.id] != null).length
    : 0;

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-pl-cyan">
            Prediction Game
          </div>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">
            Beat the <span className="text-pl-magenta">Gameweek</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Call who scores the most points in each matchup. Picks lock at the
            deadline and score automatically once the gameweek is played.
            {!isSignedIn && " Sign in to save picks and join leagues."}
          </p>
        </div>
        {data && (
          <div className="rounded-xl border border-border bg-surface px-4 py-2 text-right">
            <p className="text-[11px] uppercase tracking-wide text-muted">
              {data.gameweekName} deadline
            </p>
            <p className="font-mono text-sm font-semibold text-pl-green">
              {countdown}
            </p>
          </div>
        )}
      </header>

      {error && (
        <p className="rounded-xl border border-pl-magenta/40 bg-surface p-4 text-sm text-pl-magenta">
          {error}
        </p>
      )}
      {!data && !error && <p className="text-sm text-muted">Loading…</p>}

      {data && (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 text-sm">
            {resolved && score ? (
              <p className="font-semibold">
                You scored{" "}
                <span className="text-pl-green">
                  {score.correct}/{score.answered}
                </span>{" "}
                this gameweek 🎯
              </p>
            ) : (
              <p className="text-muted">
                <span className="font-semibold text-foreground">
                  {answeredCount}/{data.questions.length}
                </span>{" "}
                predictions locked in{locked ? " · deadline passed" : ""}
              </p>
            )}
          </div>

          <div className="space-y-5">
            {data.questions.map((q) => (
              <QuestionCard
                key={q.id}
                q={q}
                pick={picks[q.id]}
                resolved={resolved}
                locked={locked}
                onPick={(pid) => choose(q.id, pid)}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function QuestionCard({
  q,
  pick,
  resolved,
  locked,
  onPick,
}: {
  q: PredictQuestion;
  pick: number | undefined;
  resolved: boolean;
  locked: boolean;
  onPick: (playerId: number) => void;
}) {
  const winner = resolved ? resolveWinner(q) : null;
  return (
    <section className="rounded-2xl border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">{q.title}</h2>
      <p className="mb-3 text-xs text-muted">{q.subtitle}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {q.options.map((o) => (
          <OptionButton
            key={o.id}
            o={o}
            selected={pick === o.id}
            isWinner={winner === o.id}
            resolved={resolved}
            disabled={locked}
            onClick={() => onPick(o.id)}
          />
        ))}
      </div>
    </section>
  );
}

function OptionButton({
  o,
  selected,
  isWinner,
  resolved,
  disabled,
  onClick,
}: {
  o: PredictOption;
  selected: boolean;
  isWinner: boolean;
  resolved: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  let ring = "border-border";
  if (resolved && isWinner) ring = "border-pl-green";
  else if (resolved && selected && !isWinner) ring = "border-pl-magenta";
  else if (selected) ring = "border-pl-cyan";

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border-2 bg-surface-2 p-3 text-center transition disabled:cursor-not-allowed ${ring} ${
        !disabled ? "hover:border-pl-cyan" : ""
      }`}
    >
      <p className="truncate text-sm font-semibold">{o.name}</p>
      <p className="text-[11px] text-muted">
        {o.teamShort} · {o.position} · £{o.price.toFixed(1)}m
      </p>
      {resolved ? (
        <p
          className={`mt-1 text-sm font-bold ${
            isWinner ? "text-pl-green" : "text-muted"
          }`}
        >
          {o.eventPoints} pts
        </p>
      ) : (
        <p className="mt-1 text-[11px] text-pl-cyan">{o.epNext.toFixed(1)} xP</p>
      )}
      {selected && (
        <p className="mt-1 text-[10px] font-semibold uppercase text-foreground">
          Your pick
        </p>
      )}
    </button>
  );
}
