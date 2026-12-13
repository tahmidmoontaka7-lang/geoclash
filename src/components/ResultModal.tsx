"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Crosshair,
  Download,
  Flame,
  Home,
  RotateCcw,
  Share2,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import type { GameConfig, MatchResult } from "@/types/game";
import { DIFFICULTY_SETTINGS, MODE_LABELS, formatSeconds } from "@/utils/game";
import {
  buildShareText,
  downloadShareCard,
  type ShareCardData,
} from "@/utils/shareCard";

interface ResultModalProps {
  result: MatchResult;
  config: GameConfig;
  onPlayAgain: () => void;
  onMenu: () => void;
}

const HEADLINES = {
  win: { title: "Victory", tone: "text-cyan-300", glow: "shadow-[0_0_80px_-20px_rgba(6,182,212,0.9)]" },
  loss: { title: "Defeat", tone: "text-rose-300", glow: "shadow-[0_0_80px_-20px_rgba(244,63,94,0.9)]" },
  draw: { title: "Stalemate", tone: "text-amber-300", glow: "shadow-[0_0_80px_-20px_rgba(245,158,11,0.9)]" },
} as const;

const REASONS = {
  timer: "Time ran out",
  target: "A side reached the territory goal",
  complete: "Every territory was claimed",
} as const;

export default function ResultModal({ result, config, onPlayAgain, onMenu }: ResultModalProps) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const headline = HEADLINES[result.outcome];
  const cardData: ShareCardData = {
    playerName: config.playerName,
    outcome: result.outcome,
    finalScore: result.finalScore,
    playerTerritories: result.playerTerritories,
    botTerritories: result.botTerritories,
    accuracy: result.accuracy,
    fastestMs: result.fastestMs,
    bestStreak: result.bestStreak,
    difficulty: config.difficulty,
    mode: config.mode,
  };
  const shareText = buildShareText(cardData);
  const total = result.playerTerritories + result.botTerritories;
  const share = total === 0 ? 50 : (result.playerTerritories / total) * 100;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setFeedback(null);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      setFeedback("Clipboard access was blocked by the browser.");
    }
  };

  const handleDownload = async () => {
    const ok = await downloadShareCard(cardData);
    setFeedback(ok ? null : "Could not render the result image.");
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title: "GeoClash result", text: shareText });
    } catch {
      /* the user dismissed the share sheet */
    }
  };

  const stats = [
    { label: "Territories conquered", value: `${result.captures}`, icon: Trophy },
    { label: "Accuracy", value: `${result.accuracy}%`, icon: Target },
    { label: "Fastest capture", value: formatSeconds(result.fastestMs), icon: Zap },
    { label: "Best streak", value: `${result.bestStreak}`, icon: Flame },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/80 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Match summary"
    >
      <div
        className={`my-auto w-full max-w-2xl animate-modal-in rounded-3xl border border-white/10 bg-slate-900/95 p-5 sm:p-8 ${headline.glow}`}
      >
        <div className="text-center">
          <p className="text-sm text-slate-400">{REASONS[result.reason]}</p>
          <h2 className={`mt-1 text-5xl font-black tracking-tight sm:text-6xl ${headline.tone}`}>
            {headline.title}
          </h2>
          <p className="mt-3 font-mono text-4xl font-bold text-white">
            {result.finalScore.toLocaleString("en-US")}
            <span className="ml-2 text-base font-medium text-slate-500">points</span>
          </p>
          {result.rank !== null && (
            <p className="mt-1 text-sm text-amber-300">
              {result.rank === 1 ? "New high score!" : `Leaderboard rank #${result.rank}`}
            </p>
          )}
        </div>

        {/* Territory split */}
        <div className="mt-6">
          <div className="mb-1.5 flex justify-between text-sm font-semibold">
            <span className="text-cyan-300">You {result.playerTerritories}</span>
            <span className="text-rose-300">{result.botTerritories} Bot</span>
          </div>
          <div className="relative h-3 overflow-hidden rounded-full bg-rose-500/80">
            <div className="absolute inset-y-0 left-0 bg-cyan-400" style={{ width: `${share}%` }} />
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <Icon className="mb-1.5 h-4 w-4 text-slate-500" />
              <dd className="font-mono text-xl font-bold text-white">{value}</dd>
              <dt className="text-xs text-slate-500">{label}</dt>
            </div>
          ))}
        </dl>

        {/* Share card */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
          <p className="flex items-center gap-2 text-xs text-slate-400">
            <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
            GeoClash · {DIFFICULTY_SETTINGS[config.difficulty].label} · {MODE_LABELS[config.mode]}
          </p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-200">{shareText}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy text"}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
            >
              <Download className="h-3.5 w-3.5" />
              Download image
            </button>
            {canShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share result
              </button>
            )}
          </div>
          {feedback && <p className="mt-2 text-xs text-rose-300">{feedback}</p>}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-400 px-5 py-3 font-bold text-slate-950 shadow-[0_0_30px_-8px_rgba(6,182,212,0.8)] transition hover:from-cyan-400 hover:to-cyan-300"
          >
            <RotateCcw className="h-4 w-4" />
            Play again
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3 font-semibold text-slate-200 transition hover:bg-white/5"
          >
            <Home className="h-4 w-4" />
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}
