import type {
  Difficulty,
  GameMode,
  MatchOutcome,
} from "@/types/game";

/**
 * Leaderboard storage.
 *
 * The game only talks to the `LeaderboardProvider` interface, so swapping
 * localStorage for Firebase / Supabase later means writing one new class and
 * changing the single `leaderboard` export at the bottom of this file.
 */

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  territories: number;
  /** 0-100 */
  accuracy: number;
  difficulty: Difficulty;
  mode: GameMode;
  outcome: MatchOutcome;
  fastestMs: number | null;
  /** ISO date string. */
  date: string;
}

export type NewLeaderboardEntry = Omit<LeaderboardEntry, "id" | "date">;

export interface LeaderboardProvider {
  getTop(limit?: number): Promise<LeaderboardEntry[]>;
  /** Stores the entry and resolves with its 1-based rank. */
  submit(entry: NewLeaderboardEntry): Promise<number>;
  clear(): Promise<void>;
}

const STORAGE_KEY = "geoclash:leaderboard:v1";
const MAX_STORED_ENTRIES = 50;

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isEntry(value: unknown): value is LeaderboardEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === "string" &&
    typeof entry.name === "string" &&
    typeof entry.score === "number" &&
    typeof entry.territories === "number" &&
    typeof entry.accuracy === "number" &&
    typeof entry.date === "string"
  );
}

class LocalStorageLeaderboard implements LeaderboardProvider {
  private read(): LeaderboardEntry[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
    } catch {
      return [];
    }
  }

  private write(entries: LeaderboardEntry[]): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      /* quota exceeded or storage disabled: the leaderboard just will not persist */
    }
  }

  private sorted(entries: LeaderboardEntry[]): LeaderboardEntry[] {
    return [...entries].sort(
      (a, b) => b.score - a.score || a.date.localeCompare(b.date),
    );
  }

  async getTop(limit = 10): Promise<LeaderboardEntry[]> {
    return this.sorted(this.read()).slice(0, limit);
  }

  async submit(entry: NewLeaderboardEntry): Promise<number> {
    const stored: LeaderboardEntry = {
      ...entry,
      id: createId(),
      date: new Date().toISOString(),
    };
    const all = this.sorted([...this.read(), stored]).slice(0, MAX_STORED_ENTRIES);
    this.write(all);
    const rank = all.findIndex((item) => item.id === stored.id);
    return rank === -1 ? all.length + 1 : rank + 1;
  }

  async clear(): Promise<void> {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing to clear */
    }
  }
}

export const leaderboard: LeaderboardProvider = new LocalStorageLeaderboard();
