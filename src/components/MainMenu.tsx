"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Crosshair,
  Flag,
  Globe,
  Landmark,
  ListChecks,
  Loader2,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import Leaderboard from "@/components/Leaderboard";
import SegmentedControl from "@/components/SegmentedControl";
import type { WorldStatus } from "@/hooks/useWorldData";
import type { AnswerStyle, Difficulty, GameConfig, GameMode } from "@/types/game";
import {
  DIFFICULTY_SETTINGS,
  MATCH_DURATION_MS,
  SHIELD_STREAK,
  TARGET_TERRITORIES,
} from "@/utils/game";

const CONFIG_STORAGE_KEY = "geoclash:config:v1";

interface MainMenuProps {
  initialConfig: GameConfig;
  worldStatus: WorldStatus;
  worldError: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onRetryWorld: () => void;
  onStart: (config: GameConfig) => void;
}

const MODES: Array<{
  value: GameMode;
  title: string;
  description: string;
  icon: typeof Flag;
}> = [
  {
    value: "flag",
    title: "Flag Blitz",
    description: "A flag appears. Name the country and claim it.",
    icon: Flag,
  },
  {
    value: "capital",
    title: "Capital & Clue Conquest",
    description: "A capital city and growing clues. Find the country.",
    icon: Landmark,
  },
];

function isConfig(value: unknown): value is Partial<GameConfig> {
  return typeof value === "object" && value !== null;
}

export default function MainMenu({
  initialConfig,
  worldStatus,
  worldError,
  muted,
  onToggleMute,
  onRetryWorld,
  onStart,
}: MainMenuProps) {
  const [name, setName] = useState(initialConfig.playerName);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialConfig.difficulty);
  const [mode, setMode] = useState<GameMode>(initialConfig.mode);
  const [answerStyle, setAnswerStyle] = useState<AnswerStyle>(initialConfig.answerStyle);
  const [hydrated, setHydrated] = useState(false);

  // Restore the last used settings (client only, so SSR markup stays stable).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (isConfig(saved)) {
          if (typeof saved.playerName === "string") setName(saved.playerName.slice(0, 16));
          if (saved.difficulty && saved.difficulty in DIFFICULTY_SETTINGS) {
            setDifficulty(saved.difficulty);
          }
          if (saved.mode === "flag" || saved.mode === "capital") setMode(saved.mode);
          if (saved.answerStyle === "choice" || saved.answerStyle === "map") {
            setAnswerStyle(saved.answerStyle);
          }
        }
      }
    } catch {
      /* ignore corrupted settings */
    }
    setHydrated(true);
  }, []);

  const buildConfig = (): GameConfig => ({
    playerName: name.trim() || "Player",
    difficulty,
    mode,
    answerStyle,
  });

  useEffect(() => {
    if (!hydrated) return;
    const saved: GameConfig = {
      playerName: name.trim() || "Player",
      difficulty,
      mode,
      answerStyle,
    };
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      /* storage unavailable */
    }
  }, [hydrated, name, difficulty, mode, answerStyle]);

  const ready = worldStatus === "ready";

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-4 py-8 sm:px-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_10%,rgba(6,182,212,0.18),transparent_55%),radial-gradient(ellipse_at_90%_85%,rgba(244,63,94,0.16),transparent_55%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.05)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />

      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? "Unmute sound" : "Mute sound"}
        className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-slate-900/70 text-slate-300 backdrop-blur-md transition hover:text-cyan-300 sm:right-8 sm:top-6"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      <div className="relative mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-7">
          <header>
            <div className="mb-3 flex items-center gap-2 text-cyan-300">
              <Globe className="h-5 w-5" />
              <span className="text-sm font-medium">World Territory Conquest</span>
            </div>
            <h1 className="text-5xl font-black tracking-tight text-white sm:text-7xl">
              Geo
              <span className="bg-gradient-to-r from-cyan-300 via-cyan-400 to-rose-400 bg-clip-text text-transparent">
                Clash
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-400">
              Out-know a bot across the world map. Every right answer claims a country.
              First to {TARGET_TERRITORIES} territories wins, or whoever holds more when{" "}
              {MATCH_DURATION_MS / 1000} seconds run out.
            </p>
          </header>

          <section className="space-y-5 rounded-2xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-md sm:p-6">
            <div className="space-y-2">
              <label htmlFor="player-name" className="text-sm font-medium text-slate-300">
                Commander name
              </label>
              <input
                id="player-name"
                value={name}
                onChange={(event) => setName(event.target.value.slice(0, 16))}
                maxLength={16}
                placeholder="Player"
                autoComplete="off"
                className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-white placeholder:text-slate-600 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-300">Difficulty</p>
              <SegmentedControl<Difficulty>
                ariaLabel="Difficulty"
                value={difficulty}
                onChange={setDifficulty}
                options={(Object.keys(DIFFICULTY_SETTINGS) as Difficulty[]).map((value) => ({
                  value,
                  label: DIFFICULTY_SETTINGS[value].label,
                }))}
              />
              <p className="text-xs text-slate-500">{DIFFICULTY_SETTINGS[difficulty].description}</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-300">Game mode</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {MODES.map(({ value, title, description, icon: Icon }) => {
                  const active = mode === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setMode(value)}
                      aria-pressed={active}
                      className={`rounded-xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                        active
                          ? "border-cyan-400/60 bg-cyan-500/10 shadow-[0_0_30px_-10px_rgba(6,182,212,0.6)]"
                          : "border-white/10 bg-slate-950/40 hover:border-white/25"
                      }`}
                    >
                      <Icon className={`mb-2 h-6 w-6 ${active ? "text-cyan-300" : "text-slate-400"}`} />
                      <p className="font-semibold text-white">{title}</p>
                      <p className="mt-1 text-xs text-slate-400">{description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-300">How you answer</p>
              <SegmentedControl<AnswerStyle>
                ariaLabel="Answer style"
                value={answerStyle}
                onChange={setAnswerStyle}
                options={[
                  { value: "choice", label: "Pick from 4", icon: <ListChecks className="h-4 w-4" /> },
                  { value: "map", label: "Click the map", icon: <Crosshair className="h-4 w-4" /> },
                ]}
              />
              <p className="text-xs text-slate-500">
                {answerStyle === "choice"
                  ? "Your target glows amber on the map. Keys 1–4 select an answer."
                  : "Hardcore: no highlight and no names. Find the country yourself and click it."}
              </p>
            </div>

            <button
              type="button"
              disabled={!ready}
              onClick={() => onStart(buildConfig())}
              className="group flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-400 px-6 py-3.5 text-base font-bold text-slate-950 shadow-[0_0_40px_-8px_rgba(6,182,212,0.8)] transition enabled:hover:from-cyan-400 enabled:hover:to-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              {worldStatus === "loading" ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading world map…
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 fill-current" />
                  Start match
                </>
              )}
            </button>

            {worldStatus === "error" && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-2">
                  <p>
                    Could not load the world map{worldError ? `: ${worldError}` : "."} Check your
                    connection and try again.
                  </p>
                  <button
                    type="button"
                    onClick={onRetryWorld}
                    className="rounded-md border border-rose-400/40 px-3 py-1 text-xs font-semibold hover:bg-rose-400/10"
                  >
                    Retry download
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <Leaderboard />
          <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-sm text-slate-400 backdrop-blur-md">
            <h2 className="mb-3 text-lg font-semibold text-white">How to win</h2>
            <ul className="space-y-2.5">
              <li>
                Answer within 4 seconds to build a streak. At {SHIELD_STREAK} in a row you earn
                double points and a shield.
              </li>
              <li>
                The bot expands from its borders and raids yours. A shield absorbs one raid, then
                breaks.
              </li>
              <li>A wrong answer or a skip costs points and resets your streak.</li>
              <li>Scroll to zoom the map and drag to pan.</li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
