"use client";

import { useCallback, useEffect, useState } from "react";
import GameScreen from "@/components/GameScreen";
import MainMenu from "@/components/MainMenu";
import { useGeoClash } from "@/hooks/useGeoClash";
import { useWorldData } from "@/hooks/useWorldData";
import { isMuted, setMuted, unlockAudio } from "@/utils/sound";

export default function HomePage() {
  const world = useWorldData();
  const game = useGeoClash(world.data);
  const [muted, setMutedState] = useState(false);

  // Read the persisted mute flag after hydration (localStorage is client-only).
  useEffect(() => {
    setMutedState(isMuted());
  }, []);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) unlockAudio();
  }, [muted]);

  const { state } = game;

  if (state.phase === "menu" || !world.data) {
    return (
      <MainMenu
        initialConfig={state.config}
        worldStatus={world.status}
        worldError={world.error}
        muted={muted}
        onToggleMute={toggleMute}
        onRetryWorld={world.retry}
        onStart={game.startMatch}
      />
    );
  }

  return (
    <GameScreen
      state={state}
      world={world.data}
      muted={muted}
      onToggleMute={toggleMute}
      onChoice={game.answerChoice}
      onMapClick={game.answerMap}
      onSkip={game.skipQuestion}
      onPlayAgain={game.startMatch}
      onMenu={game.backToMenu}
    />
  );
}
