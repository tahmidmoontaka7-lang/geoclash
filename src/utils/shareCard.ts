import { MODE_LABELS, DIFFICULTY_SETTINGS, formatSeconds } from "@/utils/game";
import type { Difficulty, GameMode, MatchOutcome } from "@/types/game";

export interface ShareCardData {
  playerName: string;
  outcome: MatchOutcome;
  finalScore: number;
  playerTerritories: number;
  botTerritories: number;
  accuracy: number;
  fastestMs: number | null;
  bestStreak: number;
  difficulty: Difficulty;
  mode: GameMode;
}

const OUTCOME_TITLE: Record<MatchOutcome, string> = {
  win: "VICTORY",
  loss: "DEFEAT",
  draw: "STALEMATE",
};

export function buildShareText(data: ShareCardData): string {
  const outcome =
    data.outcome === "win"
      ? "Won"
      : data.outcome === "loss"
        ? "Lost"
        : "Drew";
  return [
    "🌍 GeoClash: World Territory Conquest",
    `${outcome} on ${DIFFICULTY_SETTINGS[data.difficulty].label} (${MODE_LABELS[data.mode]}): ${data.playerTerritories} vs ${data.botTerritories} territories`,
    `⭐ ${data.finalScore.toLocaleString("en-US")} pts · 🎯 ${data.accuracy}% accuracy · ⚡ ${formatSeconds(data.fastestMs)} fastest capture`,
    "Think you can out-map me?",
  ].join("\n");
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draws a 1200x630 social card (LinkedIn / X friendly) and resolves with a PNG blob. */
export function renderShareCard(data: ShareCardData): Promise<Blob | null> {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);

  const accent =
    data.outcome === "win" ? "#06b6d4" : data.outcome === "loss" ? "#f43f5e" : "#f59e0b";

  // Background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#020617");
  bg.addColorStop(1, "#0f172a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Glows
  const glowA = ctx.createRadialGradient(180, 120, 0, 180, 120, 420);
  glowA.addColorStop(0, "rgba(6, 182, 212, 0.35)");
  glowA.addColorStop(1, "rgba(6, 182, 212, 0)");
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);
  const glowB = ctx.createRadialGradient(1040, 520, 0, 1040, 520, 420);
  glowB.addColorStop(0, "rgba(244, 63, 94, 0.32)");
  glowB.addColorStop(1, "rgba(244, 63, 94, 0)");
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  // Frame
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  roundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.stroke();

  const sans = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 26px ${sans}`;
  ctx.fillText("GeoClash · World Territory Conquest", 80, 98);

  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 28;
  ctx.font = `800 108px ${sans}`;
  ctx.fillText(OUTCOME_TITLE[data.outcome], 80, 220);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#e2e8f0";
  ctx.font = `600 34px ${sans}`;
  ctx.fillText(
    `${data.playerName} · ${DIFFICULTY_SETTINGS[data.difficulty].label} · ${MODE_LABELS[data.mode]}`,
    80,
    280,
  );

  // Territory split
  const barX = 80;
  const barY = 330;
  const barW = width - 160;
  const total = data.playerTerritories + data.botTerritories;
  const share = total === 0 ? 0.5 : data.playerTerritories / total;
  ctx.fillStyle = "rgba(244, 63, 94, 0.9)";
  roundedRect(ctx, barX, barY, barW, 26, 13);
  ctx.fill();
  ctx.fillStyle = "#06b6d4";
  roundedRect(ctx, barX, barY, Math.max(26, barW * share), 26, 13);
  ctx.fill();

  ctx.font = `700 30px ${sans}`;
  ctx.fillStyle = "#67e8f9";
  ctx.textAlign = "left";
  ctx.fillText(`You ${data.playerTerritories}`, barX, barY + 70);
  ctx.fillStyle = "#fda4af";
  ctx.textAlign = "right";
  ctx.fillText(`${data.botTerritories} Bot`, barX + barW, barY + 70);
  ctx.textAlign = "left";

  // Stats
  const stats: Array<[string, string]> = [
    ["Score", data.finalScore.toLocaleString("en-US")],
    ["Accuracy", `${data.accuracy}%`],
    ["Fastest capture", formatSeconds(data.fastestMs)],
    ["Best streak", `${data.bestStreak}`],
  ];
  const colW = (width - 160) / stats.length;
  stats.forEach(([label, value], index) => {
    const x = 80 + index * colW;
    ctx.fillStyle = "#e2e8f0";
    ctx.font = `800 54px ${sans}`;
    ctx.fillText(value, x, 500);
    ctx.fillStyle = "#64748b";
    ctx.font = `500 24px ${sans}`;
    ctx.fillText(label, x, 538);
  });

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export async function downloadShareCard(data: ShareCardData): Promise<boolean> {
  const blob = await renderShareCard(data);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "geoclash-result.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  return true;
}
