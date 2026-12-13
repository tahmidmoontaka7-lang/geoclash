import { getCountry } from "@/data/countries";
import type {
  Difficulty,
  GameConfig,
  GameMode,
  OwnerMap,
} from "@/types/game";

/* ------------------------------------------------------------------ rules */

export const MATCH_DURATION_MS = 90_000;
export const TARGET_TERRITORIES = 25;
/** An answer faster than this keeps/extends the streak. */
export const FAST_ANSWER_MS = 4_000;
/** Streak needed to raise the shield (and the 2x score multiplier). */
export const SHIELD_STREAK = 3;
export const WRONG_PENALTY = 20;
export const SKIP_PENALTY = 30;
export const BOT_CLAIM_POINTS = 100;
export const BOT_STEAL_POINTS = 150;
export const HINT_FIRST_MS = 4_000;
export const HINT_SECOND_MS = 8_000;

export interface DifficultySettings {
  label: string;
  description: string;
  /** Bot needs a random time between these bounds to finish a capture. */
  botMinMs: number;
  botMaxMs: number;
  /** Probability (0-1) that a finished capture actually succeeds. */
  botAccuracy: number;
  /** Probability (0-1) that the bot raids a player border country instead of expanding. */
  stealChance: number;
}

export const DIFFICULTY_SETTINGS: Record<Difficulty, DifficultySettings> = {
  easy: {
    label: "Easy",
    description: "Slow, sloppy bot. Rarely raids your borders.",
    botMinMs: 5_500,
    botMaxMs: 8_000,
    botAccuracy: 0.7,
    stealChance: 0.08,
  },
  medium: {
    label: "Medium",
    description: "Steady bot that expands along its borders.",
    botMinMs: 3_800,
    botMaxMs: 5_600,
    botAccuracy: 0.85,
    stealChance: 0.18,
  },
  hard: {
    label: "Hard",
    description: "Fast, precise bot that raids often.",
    botMinMs: 2_800,
    botMaxMs: 4_600,
    botAccuracy: 0.95,
    stealChance: 0.28,
  },
};

export const MODE_LABELS: Record<GameMode, string> = {
  flag: "Flag Blitz",
  capital: "Capital & Clue Conquest",
};

export const DEFAULT_CONFIG: GameConfig = {
  playerName: "Player",
  difficulty: "medium",
  mode: "flag",
  answerStyle: "choice",
};

/* ---------------------------------------------------------------- helpers */

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomItem<T>(items: readonly T[]): T | undefined {
  if (items.length === 0) return undefined;
  return items[Math.floor(Math.random() * items.length)];
}

export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Builds the 4 answer options for a question: the target, up to two
 * same-continent look-alikes and random fillers.
 */
export function buildOptions(
  targetId: number,
  allIds: readonly number[],
): number[] {
  const target = getCountry(targetId);
  const pool = allIds.filter((id) => id !== targetId);
  const sameContinent = shuffle(
    pool.filter((id) => getCountry(id)?.continent === target?.continent),
  ).slice(0, 2);
  const fillers = shuffle(pool.filter((id) => !sameContinent.includes(id)));
  const distractors = [...sameContinent, ...fillers].slice(0, 3);
  return shuffle([targetId, ...distractors]);
}

export interface PointsBreakdown {
  base: number;
  speedBonus: number;
  multiplier: number;
  total: number;
}

/** Score for a correct answer: 100 base + up to 60 speed bonus, doubled while the shield streak is active. */
export function calcPoints(elapsedMs: number, streak: number): PointsBreakdown {
  const base = 100;
  const speedBonus = Math.round(
    Math.min(60, Math.max(0, ((6_000 - elapsedMs) / 6_000) * 60)),
  );
  const multiplier = streak >= SHIELD_STREAK ? 2 : 1;
  return { base, speedBonus, multiplier, total: (base + speedBonus) * multiplier };
}

export function countTerritories(owners: OwnerMap): {
  player: number;
  bot: number;
} {
  let player = 0;
  let bot = 0;
  for (const owner of Object.values(owners)) {
    if (owner === "player") player += 1;
    else if (owner === "bot") bot += 1;
  }
  return { player, bot };
}

/** Player share (0-100) used by the tug-of-war bar. */
export function territoryShare(player: number, bot: number): number {
  const total = player + bot;
  return total === 0 ? 50 : (player / total) * 100;
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatSeconds(ms: number | null): string {
  return ms === null ? "—" : `${(ms / 1000).toFixed(2)}s`;
}

/** Progressive hint shown while a question is open (0 = none). */
export function hintFor(countryId: number, level: 0 | 1 | 2): string | null {
  const country = getCountry(countryId);
  if (!country || level === 0) return null;
  if (level === 1) return `Continent: ${country.continent}`;
  return `${country.continent} · starts with “${country.name.charAt(0)}” · ${country.name.length} letters`;
}

/* -------------------------------------------------------------------- bot */

export interface BotPlanInput {
  owners: OwnerMap;
  adjacency: ReadonlyMap<number, readonly number[]>;
  playableIds: readonly number[];
  /** The player's current question target, which the bot never claims. */
  avoidId: number | null;
  stealChance: number;
}

export interface BotPlan {
  targetId: number;
  kind: "claim" | "steal";
}

/**
 * Decides what the bot attacks next.
 * - Raids a player country that borders bot land (with `stealChance`).
 * - Otherwise expands to a neutral country, preferring its own frontier.
 */
export function chooseBotAction(input: BotPlanInput): BotPlan | null {
  const { owners, adjacency, playableIds, avoidId, stealChance } = input;

  const botOwned = new Set<number>();
  const playerOwned: number[] = [];
  const neutral: number[] = [];

  for (const id of playableIds) {
    const owner = owners[id];
    if (owner === "bot") botOwned.add(id);
    else if (owner === "player") playerOwned.push(id);
    else if (id !== avoidId) neutral.push(id);
  }

  const bordersBot = (id: number): boolean =>
    (adjacency.get(id) ?? []).some((neighbor) => botOwned.has(neighbor));

  const stealable = playerOwned.filter(bordersBot);

  if (stealable.length > 0 && Math.random() < stealChance) {
    const targetId = randomItem(stealable);
    if (targetId !== undefined) return { targetId, kind: "steal" };
  }

  if (neutral.length > 0) {
    const frontier = neutral.filter(bordersBot);
    const pool =
      frontier.length > 0 && Math.random() < 0.7 ? frontier : neutral;
    const targetId = randomItem(pool);
    if (targetId !== undefined) return { targetId, kind: "claim" };
  }

  // Nothing neutral left: raid whatever the player owns.
  const fallback = randomItem(stealable.length > 0 ? stealable : playerOwned);
  return fallback === undefined ? null : { targetId: fallback, kind: "steal" };
}
