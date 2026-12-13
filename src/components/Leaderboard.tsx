"use client";

import { useCallback, useEffect, useState } from "react";
import { Medal, Trash2, Trophy } from "lucide-react";
import { leaderboard, type LeaderboardEntry } from "@/utils/leaderboard";
import { DIFFICULTY_SETTINGS, MODE_LABELS } from "@/utils/game";

interface LeaderboardProps {
  limit?: number;
}

export default function Leaderboard({ limit = 8 }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);

  const refresh = useCallback(() => {
    leaderboard
      .getTop(limit)
      .then(setEntries)
      .catch(() => setEntries([]));
  }, [limit]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleClear = () => {
    if (!window.confirm("Delete all saved scores from this browser?")) return;
    leaderboard.clear().then(refresh).catch(() => undefined);
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-md">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <Trophy className="h-5 w-5 text-amber-400" />
          Top commanders
        </h2>
        {entries && entries.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-500 transition hover:bg-white/5 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {entries === null ? (
        <p className="py-6 text-center text-sm text-slate-500">Loading scores…</p>
      ) : entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">
          No matches played yet. Finish a match to put your name on the board.
        </p>
      ) : (
        <ol className="space-y-1.5">
          {entries.map((entry, index) => (
            <li
              key={entry.id}
              className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-lg bg-white/[0.03] px-3 py-2"
            >
              <span className="flex justify-center">
                {index < 3 ? (
                  <Medal
                    className={`h-5 w-5 ${
                      index === 0
                        ? "text-amber-400"
                        : index === 1
                          ? "text-slate-300"
                          : "text-orange-400"
                    }`}
                  />
                ) : (
                  <span className="text-sm text-slate-500">{index + 1}</span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-100">
                  {entry.name}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {DIFFICULTY_SETTINGS[entry.difficulty].label} · {MODE_LABELS[entry.mode]} ·{" "}
                  {entry.territories} territories · {entry.accuracy}%
                </span>
              </span>
              <span
                className={`font-mono text-sm font-semibold ${
                  entry.outcome === "win"
                    ? "text-cyan-300"
                    : entry.outcome === "loss"
                      ? "text-rose-300"
                      : "text-amber-300"
                }`}
              >
                {entry.score.toLocaleString("en-US")}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
