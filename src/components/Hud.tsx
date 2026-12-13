"use client";

import { Bot, Flame, LogOut, Shield, Timer, User, Volume2, VolumeX } from "lucide-react";
import { getCountry } from "@/data/countries";
import type { GameState } from "@/types/game";
import {
  DIFFICULTY_SETTINGS,
  MODE_LABELS,
  SHIELD_STREAK,
  TARGET_TERRITORIES,
  countTerritories,
  formatClock,
  territoryShare,
} from "@/utils/game";

interface HudProps {
  state: GameState;
  totalPlayable: number;
  muted: boolean;
  onToggleMute: () => void;
  onQuit: () => void;
}

interface ScoreCardProps {
  side: "player" | "bot";
  label: string;
  score: number;
  territories: number;
  totalPlayable: number;
}

function ScoreCard({ side, label, score, territories, totalPlayable }: ScoreCardProps) {
  const isPlayer = side === "player";
  const percent = totalPlayable === 0 ? 0 : (territories / totalPlayable) * 100;
  const progress = Math.min(100, (territories / TARGET_TERRITORIES) * 100);

  return (
    <div
      className={`rounded-2xl border bg-slate-900/60 p-3 backdrop-blur-md sm:p-4 ${
        isPlayer
          ? "border-cyan-400/30 shadow-[0_0_30px_-14px_rgba(6,182,212,0.9)]"
          : "border-rose-400/30 text-right shadow-[0_0_30px_-14px_rgba(244,63,94,0.9)]"
      }`}
    >
      <div
        className={`flex items-center gap-2 text-xs font-medium sm:text-sm ${
          isPlayer ? "text-cyan-300" : "flex-row-reverse text-rose-300"
        }`}
      >
        {isPlayer ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1 font-mono text-2xl font-bold leading-none text-white sm:text-3xl">
        {score.toLocaleString("en-US")}
      </p>
      <p className="mt-1.5 text-xs text-slate-400">
        <span className="font-semibold text-slate-200">
          {territories}/{TARGET_TERRITORIES}
        </span>{" "}
        territories · {percent.toFixed(1)}% of map
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${
            isPlayer ? "bg-cyan-400" : "ml-auto bg-rose-400"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export default function Hud({ state, totalPlayable, muted, onToggleMute, onQuit }: HudProps) {
  const { player, bot } = countTerritories(state.owners);
  const share = territoryShare(player, bot);
  const seconds = state.timeLeftMs / 1000;
  const urgent = seconds <= 10;
  const warning = seconds <= 30;
  const shieldActive = state.streak >= SHIELD_STREAK;

  const botAction = state.botAction;
  const botTargetName = botAction ? (getCountry(botAction.targetId)?.name ?? "a territory") : null;
  const botProgress = botAction
    ? Math.min(100, Math.max(0, ((state.nowMs - botAction.startedAt) / botAction.durationMs) * 100))
    : 0;

  const handleQuit = () => {
    if (window.confirm("Leave this match and return to the menu?")) onQuit();
  };

  return (
    <header className="space-y-2.5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2 sm:gap-3">
        <ScoreCard
          side="player"
          label={state.config.playerName}
          score={state.playerScore}
          territories={player}
          totalPlayable={totalPlayable}
        />

        <div
          className={`flex min-w-[96px] flex-col items-center justify-center rounded-2xl border bg-slate-900/70 px-3 backdrop-blur-md sm:min-w-[140px] ${
            urgent
              ? "border-rose-500/60 shadow-[0_0_30px_-8px_rgba(244,63,94,0.9)]"
              : warning
                ? "border-amber-400/50"
                : "border-white/10"
          }`}
        >
          <Timer
            className={`mb-0.5 h-4 w-4 ${
              urgent ? "text-rose-400" : warning ? "text-amber-300" : "text-slate-400"
            }`}
          />
          <span
            className={`font-mono text-3xl font-black leading-none sm:text-5xl ${
              urgent
                ? "animate-pulse text-rose-300"
                : warning
                  ? "text-amber-200"
                  : "text-white"
            }`}
          >
            {formatClock(state.timeLeftMs)}
          </span>
          <span className="mt-1 hidden text-[11px] text-slate-500 sm:block">
            {DIFFICULTY_SETTINGS[state.config.difficulty].label} · {MODE_LABELS[state.config.mode]}
          </span>
        </div>

        <ScoreCard
          side="bot"
          label="Bot"
          score={state.botScore}
          territories={bot}
          totalPlayable={totalPlayable}
        />
      </div>

      {/* Tug-of-war */}
      <div
        className="relative h-3 overflow-hidden rounded-full bg-slate-800 ring-1 ring-white/10"
        role="img"
        aria-label={`Territory split: you ${player}, bot ${bot}`}
      >
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-600 to-cyan-300 transition-[width] duration-500 ease-out"
          style={{ width: `${share}%` }}
        />
        <div
          className="absolute inset-y-0 right-0 bg-gradient-to-l from-rose-600 to-rose-300 transition-[width] duration-500 ease-out"
          style={{ width: `${100 - share}%` }}
        />
        <div
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_8px_white] transition-[left] duration-500 ease-out"
          style={{ left: `${share}%` }}
        />
      </div>

      {/* Status row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
              state.streak > 0
                ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                : "border-white/10 text-slate-500"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Streak {state.streak}
          </span>
          <span
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
              shieldActive
                ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-100 shadow-[0_0_18px_-4px_#22d3ee]"
                : "border-white/10 text-slate-500"
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            {shieldActive ? "Shield on · x2 points" : `Shield at ${SHIELD_STREAK} streak`}
          </span>
        </div>

        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-3 sm:flex-none">
          <div className="min-w-0 sm:w-72">
            {botAction && botTargetName ? (
              <>
                <p
                  className={`truncate text-right text-xs font-medium ${
                    botAction.kind === "steal" ? "text-rose-300" : "text-slate-300"
                  }`}
                >
                  {botAction.kind === "steal"
                    ? `Bot is raiding ${botTargetName}…`
                    : `Bot is targeting ${botTargetName}…`}
                </p>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-rose-400 transition-[width] duration-150 ease-linear"
                    style={{ width: `${botProgress}%` }}
                  />
                </div>
              </>
            ) : (
              <p className="text-right text-xs text-slate-500">Bot is scanning the map…</p>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-slate-400 transition hover:text-cyan-300"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleQuit}
            aria-label="Quit match"
            title="Quit match"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
