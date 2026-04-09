// ── Card ──────────────────────────────────────────────────────────────────────

export interface Card {
  number: number;
  bullHeads: number;
}

// ── Player ────────────────────────────────────────────────────────────────────

export interface Player {
  id: string;       // socket id
  name: string;
  hand: Card[];
  penalty: number;  // accumulated bull heads
  isHost: boolean;
}

// ── Game state ────────────────────────────────────────────────────────────────

export type GamePhase =
  | "lobby"          // waiting for players
  | "playing"        // players choosing cards
  | "resolving"      // server resolving round, waiting for row choice if needed
  | "waiting_choice" // a player must pick a row (card too low)
  | "round_end"      // brief pause showing round result
  | "game_over";

export interface Row {
  cards: Card[];
}

export interface GameState {
  roomId: string;
  phase: GamePhase;
  players: Player[];
  rows: Row[];          // always 4 rows
  round: number;        // 1–10
  // Cards played this round (revealed after all submit)
  playedThisRound: Record<string, Card>;  // playerId → card
  // Who needs to pick a row (card was too low for all rows)
  waitingChoiceFrom: string | null;
}

// ── Room ──────────────────────────────────────────────────────────────────────

export interface Room {
  code: string;
  state: GameState;
}

// ── Socket events (client → server) ──────────────────────────────────────────

export interface ClientEvents {
  create_room: (playerName: string, cb: (code: string) => void) => void;
  join_room: (
    payload: { code: string; playerName: string },
    cb: (result: { ok: boolean; error?: string }) => void
  ) => void;
  rejoin_room: (
    payload: { code: string; playerId: string },
    cb: (result: { ok: boolean; state?: GameState; error?: string }) => void
  ) => void;
  start_game: () => void;
  play_card: (cardNumber: number) => void;
  choose_row: (rowIndex: number) => void;
}

// ── Socket events (server → client) ──────────────────────────────────────────

export interface ServerEvents {
  room_updated: (state: GameState) => void;
  game_started: (state: GameState) => void;
  round_resolved: (state: GameState, playedCards: Record<string, Card>) => void;
  game_over: (state: GameState) => void;
  error: (message: string) => void;
}
