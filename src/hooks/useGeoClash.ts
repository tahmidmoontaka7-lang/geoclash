"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { getCountry } from "@/data/countries";
import type {
  EndReason,
  EventTone,
  GameConfig,
  GameState,
  MatchResult,
  Question,
  WorldData,
} from "@/types/game";
import {
  BOT_CLAIM_POINTS,
  BOT_STEAL_POINTS,
  DEFAULT_CONFIG,
  DIFFICULTY_SETTINGS,
  FAST_ANSWER_MS,
  MATCH_DURATION_MS,
  SHIELD_STREAK,
  SKIP_PENALTY,
  TARGET_TERRITORIES,
  WRONG_PENALTY,
  buildOptions,
  calcPoints,
  chooseBotAction,
  countTerritories,
  randomBetween,
  randomItem,
} from "@/utils/game";
import { leaderboard } from "@/utils/leaderboard";
import {
  playBotClaim,
  playCombo,
  playConquer,
  playCountdownBeep,
  playDefeat,
  playShield,
  playSteal,
  playTick,
  playVictory,
  playWrong,
  unlockAudio,
} from "@/utils/sound";

const COUNTDOWN_SECONDS = 3;
const EVENT_TTL_MS = 4_500;
const FLASH_TTL_MS = 1_100;
const MAX_EVENTS = 4;

export function createInitialState(config: GameConfig = DEFAULT_CONFIG): GameState {
  return {
    phase: "menu",
    config,
    countdown: 0,
    nowMs: 0,
    timeLeftMs: MATCH_DURATION_MS,
    owners: {},
    question: null,
    wrongOptionIds: [],
    playerScore: 0,
    botScore: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    wrong: 0,
    fastestMs: null,
    botAction: null,
    events: [],
    lastCapture: null,
    wrongFlash: null,
    result: null,
  };
}

/* ------------------------------------------------------------------------ *
 * The engine is a plain closure (no React inside) so all timers and state   *
 * transitions live in one place. State is mirrored in a ref and committed   *
 * synchronously, which avoids stale closures in timers and event handlers.  *
 * ------------------------------------------------------------------------ */

export function createEngine(
  world: WorldData,
  stateRef: MutableRefObject<GameState>,
  publish: (state: GameState) => void,
) {
  const { playableIds } = world;
  const playableSet = new Set(playableIds);

  let clockTimer: ReturnType<typeof setInterval> | null = null;
  let countdownTimer: ReturnType<typeof setInterval> | null = null;
  let botTimer: ReturnType<typeof setTimeout> | null = null;
  let endAt = 0;
  let lastTickSecond = -1;
  let questionSeq = 0;
  let eventSeq = 0;

  const commit = (updater: (state: GameState) => GameState): GameState => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    publish(next);
    return next;
  };

  const clearTimers = (): void => {
    if (clockTimer !== null) clearInterval(clockTimer);
    if (countdownTimer !== null) clearInterval(countdownTimer);
    if (botTimer !== null) clearTimeout(botTimer);
    clockTimer = null;
    countdownTimer = null;
    botTimer = null;
  };

  const withEvent = (state: GameState, text: string, tone: EventTone): GameState => ({
    ...state,
    events: [
      ...state.events,
      { id: (eventSeq += 1), text, tone, at: performance.now() },
    ].slice(-MAX_EVENTS),
  });

  /** Picks the next neutral country for the player, never one the bot is attacking. */
  const makeQuestion = (state: GameState): Question | null => {
    const botTarget =
      state.botAction?.kind === "claim" ? state.botAction.targetId : null;
    const previous = state.question?.targetId ?? null;
    const neutral = playableIds.filter((id) => !state.owners[id]);

    let candidates = neutral.filter((id) => id !== botTarget && id !== previous);
    if (candidates.length === 0) candidates = neutral.filter((id) => id !== botTarget);
    if (candidates.length === 0) candidates = neutral;

    const targetId = randomItem(candidates);
    if (targetId === undefined) return null;

    return {
      id: (questionSeq += 1),
      targetId,
      options: buildOptions(targetId, playableIds),
      askedAt: performance.now(),
    };
  };

  /* ------------------------------------------------------------- finish */

  const finish = (reason: EndReason): void => {
    const current = stateRef.current;
    if (current.phase !== "playing") return;
    clearTimers();

    const { player, bot } = countTerritories(current.owners);
    let outcome: MatchResult["outcome"];
    if (player > bot) outcome = "win";
    else if (player < bot) outcome = "loss";
    else if (current.playerScore > current.botScore) outcome = "win";
    else if (current.playerScore < current.botScore) outcome = "loss";
    else outcome = "draw";

    const attempts = current.correct + current.wrong;
    const accuracy = attempts === 0 ? 0 : Math.round((current.correct / attempts) * 100);
    const leftoverMs = reason === "timer" ? 0 : current.timeLeftMs;
    const winBonus = outcome === "win" ? 500 : outcome === "draw" ? 150 : 0;
    const timeBonus = outcome === "win" ? Math.round(leftoverMs / 1000) * 3 : 0;

    const result: MatchResult = {
      outcome,
      reason,
      playerTerritories: player,
      botTerritories: bot,
      captures: current.correct,
      playerScore: current.playerScore,
      botScore: current.botScore,
      finalScore: current.playerScore + winBonus + timeBonus,
      accuracy,
      fastestMs: current.fastestMs,
      bestStreak: current.bestStreak,
      rank: null,
    };

    commit((state) => ({
      ...state,
      phase: "finished",
      timeLeftMs: reason === "timer" ? 0 : state.timeLeftMs,
      question: null,
      botAction: null,
      result,
    }));

    if (outcome === "win") playVictory();
    else if (outcome === "loss") playDefeat();

    leaderboard
      .submit({
        name: current.config.playerName.trim() || "Player",
        score: result.finalScore,
        territories: result.playerTerritories,
        accuracy: result.accuracy,
        difficulty: current.config.difficulty,
        mode: current.config.mode,
        outcome,
        fastestMs: result.fastestMs,
      })
      .then((rank) => {
        commit((state) =>
          state.result === result ? { ...state, result: { ...result, rank } } : state,
        );
      })
      .catch(() => undefined);
  };

  const evaluateEnd = (): void => {
    const state = stateRef.current;
    if (state.phase !== "playing") return;
    const { player, bot } = countTerritories(state.owners);
    if (player >= TARGET_TERRITORIES || bot >= TARGET_TERRITORIES) {
      finish("target");
    } else if (player + bot >= playableIds.length) {
      finish("complete");
    }
  };

  /* ---------------------------------------------------------------- bot */

  const planBot = (): void => {
    botTimer = null;
    const state = stateRef.current;
    if (state.phase !== "playing") return;

    const settings = DIFFICULTY_SETTINGS[state.config.difficulty];
    const plan = chooseBotAction({
      owners: state.owners,
      adjacency: world.adjacency,
      playableIds,
      avoidId: state.question?.targetId ?? null,
      stealChance: settings.stealChance,
    });

    if (!plan) {
      botTimer = setTimeout(planBot, 1_000);
      return;
    }

    const durationMs = randomBetween(settings.botMinMs, settings.botMaxMs);
    commit((prev) => ({
      ...prev,
      botAction: { ...plan, startedAt: performance.now(), durationMs },
    }));
    botTimer = setTimeout(resolveBot, durationMs);
  };

  const scheduleNextBotPlan = (delayMs: number): void => {
    if (stateRef.current.phase !== "playing") return;
    botTimer = setTimeout(planBot, delayMs);
  };

  const resolveBot = (): void => {
    botTimer = null;
    const state = stateRef.current;
    if (state.phase !== "playing" || !state.botAction) return;

    const action = state.botAction;
    const settings = DIFFICULTY_SETTINGS[state.config.difficulty];
    const name = getCountry(action.targetId)?.name ?? "a territory";
    const currentOwner = state.owners[action.targetId];

    // The target changed hands while the bot was working: abandon the attempt.
    const targetStillValid =
      action.kind === "claim" ? currentOwner === undefined : currentOwner === "player";
    if (!targetStillValid) {
      commit((prev) => ({ ...prev, botAction: null }));
      scheduleNextBotPlan(300);
      return;
    }

    // Accuracy roll: lower difficulties fail more often.
    if (Math.random() > settings.botAccuracy) {
      commit((prev) =>
        withEvent({ ...prev, botAction: null }, `Bot missed its shot at ${name}.`, "info"),
      );
      scheduleNextBotPlan(randomBetween(400, 900));
      return;
    }

    if (action.kind === "steal" && state.streak >= SHIELD_STREAK) {
      // The streak shield absorbs the raid and breaks.
      commit((prev) =>
        withEvent(
          { ...prev, botAction: null, streak: 0 },
          `Shield blocked the Bot's raid on ${name}!`,
          "player",
        ),
      );
      playShield();
      scheduleNextBotPlan(randomBetween(600, 1_200));
      return;
    }

    const stealing = action.kind === "steal";
    commit((prev) => {
      let next: GameState = {
        ...prev,
        botAction: null,
        owners: { ...prev.owners, [action.targetId]: "bot" },
        botScore: prev.botScore + (stealing ? BOT_STEAL_POINTS : BOT_CLAIM_POINTS),
        lastCapture: { id: action.targetId, by: "bot", at: performance.now() },
      };
      next = withEvent(
        next,
        stealing ? `Bot stole ${name}!` : `Bot conquered ${name}.`,
        "bot",
      );
      // Safety net: never leave the player on a question that was just taken.
      if (next.question?.targetId === action.targetId) {
        next = { ...next, question: makeQuestion(next), wrongOptionIds: [] };
      }
      return next;
    });

    if (stealing) playSteal();
    else playBotClaim();

    evaluateEnd();
    scheduleNextBotPlan(randomBetween(350, 900));
  };

  /* -------------------------------------------------------------- clock */

  const tick = (): void => {
    const now = performance.now();
    const remaining = Math.max(0, endAt - now);
    if (remaining <= 0) {
      finish("timer");
      return;
    }

    const second = Math.ceil(remaining / 1000);
    if (second <= 5 && second !== lastTickSecond) {
      lastTickSecond = second;
      playTick();
    }

    commit((state) => ({
      ...state,
      nowMs: now,
      timeLeftMs: remaining,
      events: state.events.filter((event) => now - event.at < EVENT_TTL_MS),
      lastCapture:
        state.lastCapture && now - state.lastCapture.at < FLASH_TTL_MS
          ? state.lastCapture
          : null,
      wrongFlash:
        state.wrongFlash && now - state.wrongFlash.at < FLASH_TTL_MS
          ? state.wrongFlash
          : null,
    }));
  };

  const beginPlaying = (): void => {
    const now = performance.now();
    endAt = now + MATCH_DURATION_MS;
    lastTickSecond = -1;
    commit((state) => ({
      ...state,
      phase: "playing",
      countdown: 0,
      nowMs: now,
      timeLeftMs: MATCH_DURATION_MS,
      question: makeQuestion(state),
    }));
    playCountdownBeep(true);
    clockTimer = setInterval(tick, 100);
    botTimer = setTimeout(planBot, 1_200);
  };

  /* ------------------------------------------------------------ actions */

  const startMatch = (config: GameConfig): void => {
    clearTimers();
    unlockAudio();
    commit(() => ({
      ...createInitialState(config),
      phase: "countdown",
      countdown: COUNTDOWN_SECONDS,
    }));
    playCountdownBeep(false);

    countdownTimer = setInterval(() => {
      const left = stateRef.current.countdown - 1;
      if (left > 0) {
        commit((state) => ({ ...state, countdown: left }));
        playCountdownBeep(false);
        return;
      }
      if (countdownTimer !== null) clearInterval(countdownTimer);
      countdownTimer = null;
      beginPlaying();
    }, 1_000);
  };

  const submitGuess = (guessId: number): void => {
    const state = stateRef.current;
    const question = state.question;
    if (state.phase !== "playing" || !question) return;

    const style = state.config.answerStyle;
    if (style === "choice" && state.wrongOptionIds.includes(guessId)) return;

    const now = performance.now();

    if (guessId === question.targetId) {
      const elapsed = Math.max(0, now - question.askedAt);
      const fast = elapsed <= FAST_ANSWER_MS;
      const streak = fast ? state.streak + 1 : state.streak;
      const points = calcPoints(elapsed, streak);
      const name = getCountry(guessId)?.name ?? "territory";

      commit((prev) => {
        let next: GameState = {
          ...prev,
          owners: { ...prev.owners, [guessId]: "player" },
          playerScore: prev.playerScore + points.total,
          streak,
          bestStreak: Math.max(prev.bestStreak, streak),
          correct: prev.correct + 1,
          fastestMs:
            prev.fastestMs === null ? elapsed : Math.min(prev.fastestMs, elapsed),
          lastCapture: { id: guessId, by: "player", at: now },
          wrongOptionIds: [],
        };
        const multiplierText = points.multiplier > 1 ? ` (x${points.multiplier})` : "";
        next = withEvent(next, `You conquered ${name} +${points.total}${multiplierText}`, "player");
        if (fast && streak === SHIELD_STREAK) {
          next = withEvent(next, "Streak shield online: Bot raids will be blocked.", "player");
        }
        return { ...next, question: makeQuestion(next) };
      });

      playConquer();
      if (fast && streak >= 2) playCombo(streak);
      evaluateEnd();
      return;
    }

    commit((prev) => {
      const next: GameState = {
        ...prev,
        wrong: prev.wrong + 1,
        streak: 0,
        playerScore: Math.max(0, prev.playerScore - WRONG_PENALTY),
        wrongOptionIds:
          style === "choice" ? [...prev.wrongOptionIds, guessId] : prev.wrongOptionIds,
        wrongFlash: style === "map" ? { id: guessId, at: now } : prev.wrongFlash,
      };
      return withEvent(next, `Wrong answer −${WRONG_PENALTY}`, "warn");
    });
    playWrong();
  };

  const answerChoice = (id: number): void => submitGuess(id);

  const answerMap = (id: number): void => {
    const state = stateRef.current;
    if (state.phase !== "playing" || state.config.answerStyle !== "map") return;
    if (!playableSet.has(id)) {
      commit((prev) => withEvent(prev, "That territory is not part of this match.", "info"));
      return;
    }
    if (state.owners[id]) {
      commit((prev) => withEvent(prev, "That territory is already conquered.", "info"));
      return;
    }
    submitGuess(id);
  };

  const skipQuestion = (): void => {
    const state = stateRef.current;
    if (state.phase !== "playing" || !state.question) return;
    commit((prev) => {
      const next = withEvent(
        {
          ...prev,
          wrong: prev.wrong + 1,
          streak: 0,
          playerScore: Math.max(0, prev.playerScore - SKIP_PENALTY),
          wrongOptionIds: [],
        },
        `Skipped −${SKIP_PENALTY}`,
        "info",
      );
      return { ...next, question: makeQuestion(next) };
    });
    playWrong();
  };

  /** Leaves any phase and returns to the menu (keeps the last used config). */
  const backToMenu = (): void => {
    clearTimers();
    commit((state) => createInitialState(state.config));
  };

  return {
    startMatch,
    answerChoice,
    answerMap,
    skipQuestion,
    backToMenu,
    dispose: clearTimers,
  };
}

/* ------------------------------------------------------------------------ */

export interface GeoClashApi {
  state: GameState;
  ready: boolean;
  startMatch: (config: GameConfig) => void;
  answerChoice: (countryId: number) => void;
  answerMap: (countryId: number) => void;
  skipQuestion: () => void;
  backToMenu: () => void;
}

const noop = (): void => undefined;

export function useGeoClash(world: WorldData | null): GeoClashApi {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const stateRef = useRef<GameState>(state);

  const engine = useMemo(
    () => (world ? createEngine(world, stateRef, setState) : null),
    [world],
  );

  // Stop every timer when the engine is replaced or the component unmounts.
  useEffect(() => {
    return () => engine?.dispose();
  }, [engine]);

  return {
    state,
    ready: engine !== null,
    startMatch: engine?.startMatch ?? noop,
    answerChoice: engine?.answerChoice ?? noop,
    answerMap: engine?.answerMap ?? noop,
    skipQuestion: engine?.skipQuestion ?? noop,
    backToMenu: engine?.backToMenu ?? noop,
  };
}
