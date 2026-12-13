"use client";

import { useEffect, useState } from "react";
import { Crosshair, Landmark, Lightbulb, SkipForward, Zap } from "lucide-react";
import { flagEmoji, getCountry, getFlagUrl } from "@/data/countries";
import type { GameState } from "@/types/game";
import {
  FAST_ANSWER_MS,
  HINT_FIRST_MS,
  HINT_SECOND_MS,
  SKIP_PENALTY,
  hintFor,
} from "@/utils/game";

interface QuestionPanelProps {
  state: GameState;
  onChoice: (countryId: number) => void;
  onSkip: () => void;
}

function FlagImage({ iso2 }: { iso2: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="grid h-full w-full place-items-center bg-slate-800 text-7xl" aria-hidden>
        {flagEmoji(iso2)}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={getFlagUrl(iso2, 320)}
      srcSet={`${getFlagUrl(iso2, 640)} 2x`}
      alt="Flag of the mystery country"
      onError={() => setFailed(true)}
      className="h-full w-full object-contain"
      draggable={false}
    />
  );
}

export default function QuestionPanel({ state, onChoice, onSkip }: QuestionPanelProps) {
  const { question, config, wrongOptionIds } = state;
  const target = question ? getCountry(question.targetId) : undefined;
  const choiceStyle = config.answerStyle === "choice";

  // Keyboard shortcuts 1-4 select the matching answer button.
  useEffect(() => {
    if (!question || !choiceStyle) return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const index = Number(event.key) - 1;
      if (!Number.isInteger(index) || index < 0 || index >= question.options.length) return;
      const id = question.options[index];
      if (!wrongOptionIds.includes(id)) onChoice(id);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [question, choiceStyle, wrongOptionIds, onChoice]);

  if (!question || !target) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
        Preparing the next objective…
      </div>
    );
  }

  const elapsed = Math.max(0, state.nowMs - question.askedAt);
  const fastWindow = Math.max(0, 1 - elapsed / FAST_ANSWER_MS);
  const hintLevel: 0 | 1 | 2 =
    elapsed >= HINT_SECOND_MS ? 2 : elapsed >= HINT_FIRST_MS ? 1 : 0;
  const hint = hintFor(target.id, hintLevel);

  return (
    <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-md sm:p-5">
      {/* Speed window */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className={`flex items-center gap-1.5 font-medium ${fastWindow > 0 ? "text-amber-300" : "text-slate-500"}`}>
            <Zap className="h-3.5 w-3.5" />
            {fastWindow > 0 ? "Fast answer keeps your streak" : "Streak window closed"}
          </span>
          <span className="text-slate-500">{(elapsed / 1000).toFixed(1)}s</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-200"
            style={{ width: `${fastWindow * 100}%` }}
          />
        </div>
      </div>

      {/* Clue */}
      {config.mode === "flag" ? (
        <div className="space-y-2">
          <div className="aspect-[3/2] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 shadow-inner">
            <FlagImage key={question.id} iso2={target.iso2} />
          </div>
          <p className="text-center text-sm font-medium text-slate-200">
            {choiceStyle
              ? "Which country does this flag belong to?"
              : "Find this flag's country on the map and click it."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-slate-950/60 px-4 py-6 text-center">
          <Landmark className="mx-auto mb-2 h-6 w-6 text-cyan-300" />
          <p className="text-3xl font-black tracking-tight text-white">{target.capital}</p>
          <p className="mt-2 text-sm text-slate-400">
            {choiceStyle
              ? "is the capital of which country?"
              : "is the capital. Click its country on the map."}
          </p>
        </div>
      )}

      {/* Hint */}
      <div className="flex min-h-[1.75rem] items-center justify-center">
        {hint ? (
          <p className="flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1 text-xs text-amber-200">
            <Lightbulb className="h-3.5 w-3.5" />
            {hint}
          </p>
        ) : (
          <p className="text-xs text-slate-600">A hint unlocks after {HINT_FIRST_MS / 1000} seconds.</p>
        )}
      </div>

      {/* Answers */}
      {choiceStyle ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {question.options.map((id, index) => {
            const option = getCountry(id);
            const wasWrong = wrongOptionIds.includes(id);
            return (
              <button
                key={id}
                type="button"
                disabled={wasWrong}
                onClick={() => onChoice(id)}
                className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                  wasWrong
                    ? "cursor-not-allowed border-rose-500/30 bg-rose-500/10 text-rose-300/60 line-through"
                    : "border-white/10 bg-slate-950/50 text-slate-100 hover:border-cyan-400/60 hover:bg-cyan-500/10 active:scale-[0.98]"
                }`}
              >
                <kbd className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-white/15 bg-white/5 font-mono text-xs text-slate-400">
                  {index + 1}
                </kbd>
                <span className="truncate">{option?.name ?? "Unknown"}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-cyan-400/30 bg-cyan-500/5 px-4 py-3 text-sm text-cyan-100">
          <Crosshair className="h-5 w-5 shrink-0 text-cyan-300" />
          <p>
            Click a neutral country on the map. Scroll to zoom, drag to pan. A wrong click costs
            points.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={onSkip}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-white/25 hover:text-slate-200"
      >
        <SkipForward className="h-3.5 w-3.5" />
        Skip this one (−{SKIP_PENALTY} points)
      </button>
    </div>
  );
}
