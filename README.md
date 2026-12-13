# 🌍 GeoClash: World Territory Conquest

A fast-paced, real-time 1v1 strategy and geography web game where you race against a graph-based AI opponent to conquer the world map. Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **D3-Geo**.

🎮 **Play Live Instantly:** [https://geoclash-eight.vercel.app](https://geoclash-eight.vercel.app)  
💻 **GitHub Repository:** [https://github.com/tahmidmoontaka7-lang/geoclash](https://github.com/tahmidmoontaka7-lang/geoclash)

---

## ✨ Key Features

- **🗺️ Custom Interactive Vector World Map:** Renders 164+ playable countries from `world-atlas@2` TopoJSON using `d3-geo` (`geoNaturalEarth1` projection) with custom pan/zoom controls—zero heavy map SDK dependencies.
- **🤖 Graph-Based AI Opponent:** Uses `topojson.neighbors()` to build a border adjacency graph. The AI bot expands logically along its borders, launches raids on adjacent player territories, and scales its speed/accuracy across **Easy**, **Medium**, and **Hard** difficulties.
- **🎯 Multiple Game Modes & Input Styles:**
  - **Flag Blitz:** Identify countries from high-resolution flags.
  - **Capital & Clue Conquest:** Solve progressive clues (capital city, continent hint at 4s, first letter at 8s).
  - **Flexible Controls:** Play via **"Pick from 4"** (with keyboard shortcuts `1–4` and pulsing amber target highlights) or **"Click the map"** (no highlights or labels for hardcore geography fans).
- **⚡ Streak Multiplier & Tactical Shield:** Answer 3 questions consecutively within 4 seconds to unlock a **2x point multiplier** and a **Shield** that blocks an incoming AI border raid.
- **🔊 Procedural Web Audio Engine:** Generates real-time synthesized sound effects (territory capture, raid alerts, streak combos, victory/defeat) using the browser's **Web Audio API**—no external audio files required.
- **🏆 Shareable Post-Match Cards & Leaderboard:** Tracks accuracy, fastest capture time, and high scores via `localStorage` (with a modular `LeaderboardProvider` interface ready for Firebase/Supabase), plus a downloadable **1200×630 PNG** share card rendered via HTML5 Canvas.

---

## 🏗️ Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Geospatial & Rendering:** `d3-geo`, `topojson-client`, HTML5 Canvas
- **Icons & Audio:** `lucide-react`, Web Audio API
- **Deployment:** Vercel

---

## 📂 Project Structure

```text
src/
├── app/            # Next.js App Router layout, global styles, and entry page
├── components/     # Modular UI (WorldMap, GameScreen, Hud, QuestionPanel, ResultModal, Leaderboard)
├── data/           # Curated dataset of 164+ countries with verified ISO numeric codes
├── hooks/          # Custom hooks (useWorldData for TopoJSON/border graph, useGeoClash game engine)
├── types/          # TypeScript interfaces and game state definitions
└── utils/          # Game tuning/AI logic, Web Audio synth, leaderboard storage, and PNG share card generator
```

---

## 🧠 System Architecture & Edge Cases Handled

- **Concurrency & Collision Prevention:** State validation ensures the player and AI bot cannot claim the same country simultaneously, and the bot never targets the player's active prompt country.
- **Drag vs. Click Disambiguation:** Custom pointer movement thresholds prevent accidental territory clicks while panning across the map.
- **Resilient Asset Loading:** Includes automatic retry mechanisms if TopoJSON fails to fetch, and emoji flag fallbacks if external flag images are unreachable.

---

## 🛠️ Run Locally (For Developers)

Want to run or modify the source code on your local machine?

```bash
git clone https://github.com/tahmidmoontaka7-lang/geoclash.git
cd geoclash
npm install
npm run dev
```

Then open `http://localhost:3000` in your browser.

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).

