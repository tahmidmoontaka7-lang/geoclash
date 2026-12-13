import type { Feature, Geometry } from "geojson";

export type Difficulty = "easy" | "medium" | "hard";
export type GameMode = "flag" | "capital";
/** `choice`: pick one of 4 options. `map`: click the country on the map. */
export type AnswerStyle = "choice" | "map";
export type Owner = "player" | "bot";
export type OwnerMap = Record<number, Owner | undefined>;
export type Phase = "menu" | "countdown" | "playing" | "finished";

export interface GameConfig {
  playerName: string;
  difficulty: Difficulty;
  mode: GameMode;
  answerStyle: AnswerStyle;
}

export interface Question {
  id: number;
  targetId: number;
  /** Country ids shown as answer buttons (always contains `targetId`). */
  options: number[];
  /** `performance.now()` timestamp of when the question appeared. */
  askedAt: number;
}

export interface BotAction {
  targetId: number;
  kind: "claim" | "steal";
  startedAt: number;
  durationMs: number;
}

export type EventTone = "player" | "bot" | "info" | "warn";

export interface GameEvent {
  id: number;
  text: string;
  tone: EventTone;
  at: number;
}

export interface CaptureFlash {
  id: number;
  by: Owner;
  at: number;
}

export interface WrongFlash {
  id: number;
  at: number;
}

export type MatchOutcome = "win" | "loss" | "draw";
export type EndReason = "timer" | "target" | "complete";

export interface MatchResult {
  outcome: MatchOutcome;
  reason: EndReason;
  playerTerritories: number;
  botTerritories: number;
  /** Countries the player captured by answering (steals by the bot not subtracted). */
  captures: number;
  playerScore: number;
  botScore: number;
  finalScore: number;
  /** 0-100 */
  accuracy: number;
  fastestMs: number | null;
  bestStreak: number;
  /** 1-based leaderboard rank, filled in once the leaderboard confirms the entry. */
  rank: number | null;
}

export interface GameState {
  phase: Phase;
  config: GameConfig;
  countdown: number;
  /** Last `performance.now()` seen by the game clock (drives progress bars). */
  nowMs: number;
  timeLeftMs: number;
  owners: OwnerMap;
  question: Question | null;
  wrongOptionIds: number[];
  playerScore: number;
  botScore: number;
  streak: number;
  bestStreak: number;
  correct: number;
  wrong: number;
  fastestMs: number | null;
  botAction: BotAction | null;
  events: GameEvent[];
  lastCapture: CaptureFlash | null;
  wrongFlash: WrongFlash | null;
  result: MatchResult | null;
}

export type CountryFeature = Feature<Geometry, { name?: string }>;

export interface WorldData {
  /** Features to draw (Antarctica removed). */
  features: CountryFeature[];
  /** ISO numeric id -> ids of bordering countries. */
  adjacency: Map<number, number[]>;
  /** Catalogue countries that exist in the loaded map. */
  playableIds: number[];
}
