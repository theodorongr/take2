# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Take 6!** (6 nimmt!) — an online real-time multiplayer implementation of the classic Wolfgang Kramer card game. pnpm monorepo with three packages: `shared` (game logic), `server` (Fastify + Socket.io), and `client` (React + Vite).

## Commands

```bash
# Development (runs server on :3001 and client on :5173 concurrently)
pnpm dev

# Build all packages in dependency order (shared → server → client)
pnpm build

# Type-check all packages
pnpm typecheck

# Per-package commands
pnpm --filter server dev       # server only, watch mode
pnpm --filter client dev       # client only
pnpm --filter server build
pnpm --filter client build
pnpm --filter server start     # run compiled server

# After changing packages/shared/src/types.ts, rebuild shared before typechecking server/client:
pnpm --filter @take6/shared build

# There are no test scripts — no test framework is set up
```

## Architecture

### Package Dependency Graph
```
@take6/shared  ←  @take6/server
@take6/shared  ←  @take6/client
```

`shared` is the source of truth for all game types and rules. Both server and client import from it. The client never runs game logic itself — it only sends actions and renders server-provided state.

### Communication Layer
The server exposes a Fastify HTTP server (health check only) plus a Socket.io server. All game interaction is via Socket.io events. Client events and server events are typed in `packages/shared/src/types.ts` (`ClientEvents`, `ServerEvents`).

`round_resolved` carries a second argument `playedCards: Record<string, Card>` — a snapshot of all played cards taken by the server **before** `resolveRound()` clears `playedThisRound`. The client uses this snapshot to drive the reveal animation; it must not rely on `prev.playedThisRound`.

### Server State
The server holds all game state in-memory (no database). `room-manager.ts` owns rooms and player tracking. `socket-handlers.ts` wires Socket.io events to room-manager actions. State is broadcast to all room members after each action.

Player IDs are their socket IDs. The `sockets` map in `Room` is `Map<socketId, socketId>` (effectively a set). When a player reconnects (`rejoin_room`), all references to the old socket ID in `players`, `sockets`, `playedThisRound`, and `waitingChoiceFrom` are updated to the new socket ID in one pass.

### Client State
Zustand store (`packages/client/src/store.ts`) is the single source of truth on the client. The store holds both UI state (`appPhase`, `roomCode`, `myName`) and mirrored game state (`gameState`). Socket.io listeners in the store update `gameState` directly from server broadcasts. Components read from the store and dispatch actions via store methods, which emit Socket.io events.

Key derived state fields:
- `hasPlayedThisRound` — only resets to `false` when `state.round` advances; stays `true` during intermediate `waitingChoiceFrom` events so the hand stays locked
- `playedCardNumber` — tracks which card the local player just played (cleared on `round_resolved`) to drive the card-flight animation
- `revealingCards` — snapshot of played cards in ascending order, built from the `playedCards` argument of `round_resolved`; drives the reveal/place animation sequence

### Session Persistence
On room create/join, `sessionStorage` saves `{ roomCode, playerName, myId }`. On page load, `App.tsx` calls `tryReconnect()` which connects the socket and emits `rejoin_room` with the old socket ID. On success the server re-maps the player to the new socket ID and returns the current `GameState`. Session is cleared on `game_over` or failed rejoin.

### Animation Pipeline (`Game.tsx` + `PlayedZone.tsx` + `Board.tsx`)
The entire game UI is wrapped in a Framer Motion `LayoutGroup`. Shared `layoutId` values coordinate cross-component animations:

1. **Card flight (hand → PlayedZone)**: when a player plays a card, it is filtered out of the hand and a matching `layoutId={`hand-card-${n}`}` mounts in PlayedZone, making Framer Motion fly it across.
2. **Card flight (PlayedZone → Board)**: after all cards flip face-up in PlayedZone, `placedCount` increments every 560 ms. Each card's `layoutId={`rc-${n}`}` is shared between PlayedZone (exits) and Board (mounts), creating the physical placement animation. Board shows a yellow dashed placeholder slot while the card is in flight.
3. **Timing**: PlayedZone flips cards at 350 ms intervals, waits 900 ms after the last flip, then `handleRevealComplete` fires the placing phase with a 300 ms initial pause.

Do not use `layoutId="card-glow"` or any single shared layoutId across multiple card instances — it causes cross-card interference inside the LayoutGroup. Use `AnimatePresence` with per-element enter/exit instead.

### Game Logic (`packages/shared/src/game-logic.ts`)
Key functions used by the server to advance game state:
- `buildDeck()` — creates the 104-card deck with bull-head penalties
- `findTargetRow()` — determines which row a played card belongs to (ascending, smallest difference)
- `resolveRound()` — processes all played cards in ascending order; pauses and sets `waitingChoiceFrom` if a card is lower than all row heads
- `applyRowChoice()` — resolves a forced row-pick, then calls `resolveRound` on remaining plays
- `bullHeadsFor(n)` — penalty points for a given card number

### Game Flow State Machine
Server tracks `GamePhase` in `GameState.phase`: `lobby` → `playing` ↔ `playing` (with `waitingChoiceFrom`) → `game_over`.

The `waitingChoiceFrom` field (not a separate phase) is the blocking state: one player's card was too low for all rows; that player must emit `choose_row` before resolution continues. Multiple players can need to choose in sequence across multiple `round_resolved` events.

Board always shows 6 slots per row: slots 1–5 are normal, slot 6 is always red (pulses when the row has 5 cards to signal imminent penalty).

## Environment Variables

**Server:**
- `PORT` — HTTP/WebSocket port (default: `3001`)
- `CLIENT_ORIGIN` — CORS origin for Socket.io (default: `http://localhost:5173`)

**Client (Vite):**
- `VITE_SERVER_URL` — WebSocket server URL (defaults to same-origin proxy in dev)
