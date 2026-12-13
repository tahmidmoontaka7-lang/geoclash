# GeoClash: World Territory Conquest

1v1 geography game: answer flag / capital questions faster than an AI bot and conquer the world map.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
```

Production check: `npm run build && npm start`.

## Structure

```
src/
  app/            layout.tsx, page.tsx, globals.css
  components/     WorldMap, Hud, QuestionPanel, MainMenu, ResultModal, GameScreen, Leaderboard, SegmentedControl
  data/           countries.ts        164 countries, ISO numeric ids verified against world-atlas@2 (110m)
  hooks/          useWorldData.ts     downloads + parses TopoJSON, builds the border graph
                  useGeoClash.ts      game engine (timers, bot AI, scoring, win conditions)
  types/          game.ts
  utils/          game.ts             rules, difficulty tuning, bot planner
                  sound.ts            Web Audio synth effects (no audio files)
                  leaderboard.ts      LeaderboardProvider interface + localStorage implementation
                  shareCard.ts        1200x630 PNG result card + share text
```

## Tuning

All balance numbers live in `src/utils/game.ts` (`MATCH_DURATION_MS`, `TARGET_TERRITORIES`,
`DIFFICULTY_SETTINGS`, `SHIELD_STREAK`, penalties).

## Plugging in Firebase / Supabase

Implement `LeaderboardProvider` (`getTop`, `submit`, `clear`) in `src/utils/leaderboard.ts` and change the
final `export const leaderboard` line. No other file needs to change.
