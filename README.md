---
id: "wato-what-are-the-odds"
title: "WATO — What Are The Odds"
tagline: "Sudden-death probability game with real-time odds, unlockable tiers, and live Twitch/OBS stream integration."
category: "webapp"
status: "production"
featured: false
badge: "Live Web App"
problemStatement: "Casual probability games rarely surface exact compound odds or enforce true sudden-death stakes across heterogeneous random mechanics. Players and livestreamers also lack an integrated platform that combines cryptographically unbiased draws, persistent skill-unlocked bet tiers, and native Twitch chat voting."
technicalSolution: "WATO pairs a React 19 and TypeScript frontend with a rejection-sampled Web Crypto RNG engine (crypto.getRandomValues) across coin sequences, multi-sided dice, and a 52-card deck. Account authentication, player profiles, and a capped 5,000-entry global leaderboard persist via Vercel Serverless Functions backed by PostgreSQL, complemented by a local Vite middleware fallback and a Twitch IRC WebSocket overlay."
techStack:
  - "React 19"
  - "TypeScript"
  - "Vite"
  - "PostgreSQL"
  - "Vercel Functions"
  - "Web Crypto API"
  - "Twitch IRC WebSocket"
architectureHighlights:
  - "Rejection-sampled Web Crypto RNG engine (crypto.getRandomValues) computing exact compound probabilities and odds across Coin Flip, Dice Roll (d4/d6/d20), and 52-card Deck modes"
  - "34 progression achievements unlocking deeper bet tiers, visual skins, reactive cursor charms, and a custom Glass UI Studio with live CSS custom property overrides"
  - "Dual-mode REST API layer supporting Vercel Serverless Functions with PostgreSQL (pg) in production and zero-config Vite middleware JSON persistence in local development"
  - "Dedicated Twitch Chat and OBS Browser Source overlay (?mode=twitch) connecting over wss://irc-ws.chat.twitch.tv with IRCv3 tags and automatic round resolution"
screenshots:
  - "/screenshots/wato-what-are-the-odds/01-overview.png"
  - "/screenshots/wato-what-are-the-odds/02-feature.png"
  - "/screenshots/wato-what-are-the-odds/03-detail.png"
links:
  chromeWebStore: ""
  demoUrl: "https://wato-what-are-the-odds.vercel.app"
  githubUrl: "https://github.com/Mello2110/wato-what-are-the-odds"
sandbox:
  enabled: true
  type: "remote"
  embedUrl: "https://wato-what-are-the-odds.vercel.app"
  notes: "Live React 19 + Vercel Serverless web application with PostgreSQL persistence."
stats:
  version: "v1.0.0"
---

# WATO — What Are The Odds

[![Status](https://img.shields.io/badge/Status-Active-emerald?style=flat-square)](#)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](#)

> Sudden-death probability game with real-time odds, unlockable tiers, and live Twitch/OBS stream integration.

<p align="left">
  <a href="https://wato-what-are-the-odds.vercel.app"><b>Live Demo / Web App</b></a> &nbsp;|&nbsp;
  <a href="https://github.com/Mello2110/wato-what-are-the-odds"><b>GitHub Repository</b></a> &nbsp;|&nbsp;
  <a href="https://github.com/Mello2110"><b>Mellow Solutions on GitHub</b></a> &nbsp;|&nbsp;
  <a href="https://buymeacoffee.com/mellowsolutions"><b>Buy Me a Coffee</b></a>
</p>

---

## Problem & Motivation
Most browser-based luck or guessing games rely on opaque `Math.random()` calls, hide the underlying combinatorics, and lack meaningful risk escalation. At the same time, streamers who want to run probability challenges with their audience have to juggle separate bots or screen-capture cluttered web pages. **WATO (What Are The Odds)** turns pure probability into a focused sudden-death game: every consecutive hit multiplies your cumulative probability (`P = ∏ p_i`), a single miss ends the run immediately, and any finished run below `50%` qualifies for the global leaderboard with full step-by-step sequence replay.

## Technical Solution
- **Three Combinatorial Minigames (`src/game/engine.ts`):**
  - **Coin Flip:** Single flips (`1 : 2`) or unlockable multi-flip chains up to 25 flips (`1 : 33M`), with per-step multi-select.
  - **Dice Roll:** Classic `d6`, plus unlockable `d4` and `d20` dice with arbitrary multi-value predictions (`1 : 4` to `1 : 20`).
  - **Card Draw:** Full 52-card deck supporting Red/Black, Category (Number / Face / Ace), Suit, and Exact Card (`1 : 52`) predictions.
- **Unbiased Web Crypto RNG:** Uses `crypto.getRandomValues` with rejection sampling (`randomInt`) to prevent modulo bias across all dice, coin, and deck draws.
- **Progression & UI Studio (`src/game/progression.ts`, `src/components/ProgressionModal.tsx`):** 34 achievements unlock deeper betting modes, themes (`Vintage Rosé`, `Obsidian & Ice Blue`, `Midnight & Champagne`), coin/dice/card skins, reactive cursor charms, leaderboard badges, and a live Glass UI Studio (`accentHex`, `glassOpacity`, `glassBlur`).
- **Twitch Chat & OBS Overlay (`src/components/TwitchOverlay.tsx`, `src/game/twitchChat.ts`):** Connects anonymously via `wss://irc-ws.chat.twitch.tv:443` with IRCv3 tags, supports transparent OBS Browser Source URLs (`?mode=twitch&channel=...&transparent=1`), and resolves live chat votes (`!kopf`, `!zahl`, `!1`–`!6`, `!rot`, `!schwarz`, `!bild`, `!ass`).
- **Bilingual & Accessible UI (`src/game/i18n.ts`):** Full `EN | DE` switching, skip links, `aria-live` status updates, and a `Reduced Motion` toggle.

## Architecture & Tech Stack
- **Languages & Frameworks:** React 19, TypeScript, Vite 8, CSS custom properties (Glassmorphism & theme tokens), Node.js Vercel Serverless Functions, and PostgreSQL (`pg`).
- **Core Architecture:**
  - **State & Persistence (`src/game/leaderboard.ts`):** Client session (`wato_session_v1`) and profile state sync with `/api/auth/*`, `/api/profile`, `/api/players`, and `/api/leaderboard` (capped at `5,000` ranked entries, sorted by lowest probability, highest step count, and timestamp), with automatic `localStorage` fallback when offline.
  - **Serverless & Dev Parity (`api/` & `vite.config.ts`):** Production endpoints use `pg` connection pooling and HMAC-SHA256 signed bearer tokens (`scrypt` password hashing); local `vite` / `vite preview` runs an identical middleware API plugin backed by JSON files in `data/`.

## Installation & Usage
1. **Play Online:** Open [wato-what-are-the-odds.vercel.app](https://wato-what-are-the-odds.vercel.app), register a player name and password (no email required), and start a run.
2. **Run Locally:**
   ```bash
   git clone https://github.com/Mello2110/wato-what-are-the-odds.git
   cd wato-what-are-the-odds
   npm install
   npm run dev
   ```
   - `npm run dev` starts Vite on `http://localhost:5173` with the built-in local JSON API middleware (`data/`).
   - For production deployments on Vercel, configure `POSTGRES_URL` (or `DATABASE_URL`) and optionally `WATO_AUTH_SECRET`.
3. **OBS Stream Overlay:** Click **Stream / OBS** in the top navigation bar, enter your Twitch channel name, and copy the generated transparent Browser Source URL.

## License & Disclaimer
Part of the **Mellow Solutions** portfolio. Provided under the MIT License as-is for non-commercial and personal utility.
