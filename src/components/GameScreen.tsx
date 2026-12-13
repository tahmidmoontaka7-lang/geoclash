"use client";

import { useMemo } from "react";
import { Bot, ShieldCheck, Swords, TriangleAlert, User } from "lucide-react";
import Hud from "@/components/Hud";
import QuestionPanel from "@/components/QuestionPanel";
import ResultModal from "@/components/ResultModal";
import WorldMap from "@/components/WorldMap";
import type { EventTone, GameConfig, GameState, WorldData } from "@/types/game";

interface GameScreenProps {
  state: GameState;
  world: WorldData;
  muted: boolean;
  onToggleMute: () => void;
  onChoice: (countryId: number) => void;
  onMapClick: (countryId: number) => void;
  onSkip: () => void;
  onPlayAgain: (config: GameConfig) => void;
  onMenu: () => void;
}

const TOAST_STYLES: Record<EventTone, string> = {
  player: "border-cyan-400/40 bg-cyan-950/80 text-cyan-100",
  bot: "border-rose-400/40 bg-rose-950/80 text-rose-100",
  info: "border-white/15 bg-slate-900/85 text-slate-200",
  warn: "border-amber-400/40 bg-amber-950/80 text-amber-100",
};

function ToastIcon({ tone, text }: { tone: EventTone; text: string }) {
  if (tone === "player") {
    return text.toLowerCase().includes("shield") ? (
      <ShieldCheck className="h-4 w-4 shrink-0" />
    ) : (
      <User className="h-4 w-4 shrink-0" />
    );
  }
  if (tone === "bot") return <Bot className="h-4 w-4 shrink-0" />;
  if (tone === "warn") return <TriangleAlert className="h-4 w-4 shrink-0" />;
  return <Swords className="h-4 w-4 shrink-0" />;
}

export default function GameScreen({
  state,
  world,
  muted,
  onToggleMute,
  onChoice,
  onMapClick,
  onSkip,
  onPlayAgain,
  onMenu,
}: GameScreenProps) {
  const playableSet = useMemo(() => new Set(world.playableIds), [world.playableIds]);

  const playing = state.phase === "playing";
  const choiceStyle = state.config.answerStyle === "choice";
  // Covers both expansions (neutral land) and raids (one of the player's countries).
  const botTargetId = state.botAction?.targetId ?? null;

  return (
    <main className="relative flex min-h-screen flex-col gap-3 bg-slate-950 p-3 sm:p-4 lg:h-screen lg:overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_10%_0%,rgba(6,182,212,0.12),transparent_50%),radial-gradient(ellipse_at_90%_100%,rgba(244,63,94,0.12),transparent_50%)]"
      />

      <div className="relative">
        <Hud
          state={state}
          totalPlayable={world.playableIds.length}
          muted={muted}
          onToggleMute={onToggleMute}
          onQuit={onMenu}
        />
      </div>

      <div className="relative grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-1">
        <section className="relative order-2 h-[52vh] min-h-[300px] lg:order-1 lg:h-full">
          <WorldMap
            features={world.features}
            owners={state.owners}
            playableIds={playableSet}
            targetId={playing && choiceStyle ? (state.question?.targetId ?? null) : null}
            botTargetId={playing ? botTargetId : null}
            hideNames={state.config.answerStyle === "map"}
            interactive={playing && state.config.answerStyle === "map"}
            lastCapture={state.lastCapture}
            wrongFlash={state.wrongFlash}
            onCountryClick={onMapClick}
          />

          {/* Event feed */}
          <ul
            className="pointer-events-none absolute left-1/2 top-3 z-20 flex w-[min(90%,420px)] -translate-x-1/2 flex-col gap-1.5"
            aria-live="polite"
          >
            {state.events.map((event) => (
              <li
                key={event.id}
                className={`flex animate-toast-in items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium backdrop-blur-md ${TOAST_STYLES[event.tone]}`}
              >
                <ToastIcon tone={event.tone} text={event.text} />
                <span className="truncate">{event.text}</span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="order-1 min-h-0 lg:order-2 lg:overflow-y-auto">
          {playing || state.phase === "countdown" ? (
            <QuestionPanel state={state} onChoice={onChoice} onSkip={onSkip} />
          ) : null}
        </aside>
      </div>

      {state.phase === "countdown" && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/70 backdrop-blur-sm">
          <div className="text-center">
            <p className="text-sm font-medium text-slate-400">Match starts in</p>
            <p
              key={state.countdown}
              className="animate-count-pop font-mono text-[9rem] font-black leading-none text-cyan-300 drop-shadow-[0_0_40px_rgba(6,182,212,0.8)]"
            >
              {state.countdown}
            </p>
          </div>
        </div>
      )}

      {state.phase === "finished" && state.result && (
        <ResultModal
          result={state.result}
          config={state.config}
          onPlayAgain={() => onPlayAgain(state.config)}
          onMenu={onMenu}
        />
      )}
    </main>
  );
}
