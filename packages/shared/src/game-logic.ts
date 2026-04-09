import type { Card, GameState, Player, Row } from "./types.js";

// ── Bull heads per card ───────────────────────────────────────────────────────

export function bullHeadsFor(n: number): number {
  if (n === 55) return 7;
  if (n % 11 === 0) return 5;       // doublets: 11, 22, 33, 44, 66, 77, 88, 99
  if (n % 10 === 0) return 3;       // multiples of 10
  if (n % 5 === 0) return 2;        // multiples of 5 (but not 10)
  return 1;
}

// ── Deck ─────────────────────────────────────────────────────────────────────

export function buildDeck(): Card[] {
  const deck: Card[] = [];
  for (let i = 1; i <= 104; i++) {
    deck.push({ number: i, bullHeads: bullHeadsFor(i) });
  }
  return deck;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Row placement logic ───────────────────────────────────────────────────────

/**
 * Returns the index of the row a card should be placed in,
 * or null if the card is lower than all row tops (player must choose).
 */
export function findTargetRow(rows: Row[], card: Card): number | null {
  let bestRow = -1;
  let bestDiff = Infinity;

  for (let i = 0; i < rows.length; i++) {
    const top = rows[i].cards.at(-1)!;
    if (card.number > top.number) {
      const diff = card.number - top.number;
      if (diff < bestDiff) {
        bestDiff = diff;
        bestRow = i;
      }
    }
  }

  return bestRow === -1 ? null : bestRow;
}

/**
 * Place a card into a row. Returns the bull heads collected (0 unless row was full).
 * Mutates the rows array.
 */
export function placeCard(
  rows: Row[],
  rowIndex: number,
  card: Card
): { penaltyCards: Card[] } {
  const row = rows[rowIndex];

  if (row.cards.length === 5) {
    // Player takes all 5 cards, their card starts the new row
    const penaltyCards = row.cards.splice(0, 5);
    row.cards.push(card);
    return { penaltyCards };
  }

  row.cards.push(card);
  return { penaltyCards: [] };
}

export function sumBullHeads(cards: Card[]): number {
  return cards.reduce((acc, c) => acc + c.bullHeads, 0);
}

// ── Initial game state ────────────────────────────────────────────────────────

export function createInitialState(
  roomId: string,
  players: Player[]
): GameState {
  const deck = shuffle(buildDeck());
  const perPlayer = 10;

  // Deal 10 cards to each player
  const updatedPlayers: Player[] = players.map((p, i) => ({
    ...p,
    hand: deck
      .slice(i * perPlayer, (i + 1) * perPlayer)
      .sort((a, b) => a.number - b.number),
    penalty: 0,
  }));

  // Take next 4 cards as row starters
  const offset = players.length * perPlayer;
  const rows: Row[] = [0, 1, 2, 3].map((i) => ({
    cards: [deck[offset + i]],
  }));

  return {
    roomId,
    phase: "playing",
    players: updatedPlayers,
    rows,
    round: 1,
    playedThisRound: {},
    waitingChoiceFrom: null,
  };
}

// ── Round resolution ──────────────────────────────────────────────────────────

export interface RoundResolutionStep {
  playerId: string;
  card: Card;
  rowIndex: number | null;  // null = player must choose
  penaltyCards: Card[];
}

/**
 * Resolves all played cards in ascending order.
 * Returns a list of steps. If any step has rowIndex === null,
 * resolution is paused and that player must choose a row.
 */
export function resolveRound(
  state: GameState
): { steps: RoundResolutionStep[]; updatedState: GameState } {
  // Sort played cards ascending
  const plays = Object.entries(state.playedThisRound)
    .map(([playerId, card]) => ({ playerId, card }))
    .sort((a, b) => a.card.number - b.card.number);

  const rows: Row[] = state.rows.map((r) => ({ cards: [...r.cards] }));
  const penalties: Record<string, number> = {};
  const steps: RoundResolutionStep[] = [];

  for (const { playerId, card } of plays) {
    const rowIndex = findTargetRow(rows, card);

    if (rowIndex === null) {
      // Card is lower than all row tops — player must choose
      steps.push({ playerId, card, rowIndex: null, penaltyCards: [] });
      // Return early; resolution will resume after player chooses
      const updatedState: GameState = {
        ...state,
        rows,
        players: applyPenalties(state.players, penalties),
        waitingChoiceFrom: playerId,
        // Keep the remaining plays in playedThisRound minus the ones already processed
        playedThisRound: Object.fromEntries(
          plays
            .slice(plays.findIndex((p) => p.playerId === playerId))
            .map(({ playerId: pid, card: c }) => [pid, c])
        ),
      };
      return { steps, updatedState };
    }

    const { penaltyCards } = placeCard(rows, rowIndex, card);
    penalties[playerId] = (penalties[playerId] ?? 0) + sumBullHeads(penaltyCards);
    steps.push({ playerId, card, rowIndex, penaltyCards });
  }

  // All plays resolved
  const updatedPlayers = applyPenalties(state.players, penalties);
  const nextRound = state.round + 1;
  const isGameOver = updatedPlayers.some((p) => p.penalty >= 66) || nextRound > 10;

  const updatedState: GameState = {
    ...state,
    rows,
    players: updatedPlayers,
    phase: isGameOver ? "game_over" : "playing",
    round: nextRound,
    playedThisRound: {},
    waitingChoiceFrom: null,
  };

  // Deal new hands if needed (already done at start — hands shrink each round)
  return { steps, updatedState };
}

/**
 * Applies a forced row choice when a card was too low.
 * Returns updated state and continues resolution of remaining plays.
 */
export function applyRowChoice(
  state: GameState,
  playerId: string,
  rowIndex: number
): { steps: RoundResolutionStep[]; updatedState: GameState } {
  const card = state.playedThisRound[playerId];
  const rows: Row[] = state.rows.map((r) => ({ cards: [...r.cards] }));

  // Take all cards from chosen row
  const penaltyCards = rows[rowIndex].cards.splice(0);
  rows[rowIndex].cards.push(card);

  const penalty = sumBullHeads(penaltyCards);
  const updatedPlayers = state.players.map((p) =>
    p.id === playerId ? { ...p, penalty: p.penalty + penalty } : p
  );

  // Remove this play and continue resolving the rest
  const remainingPlays = { ...state.playedThisRound };
  delete remainingPlays[playerId];

  const resumedState: GameState = {
    ...state,
    rows,
    players: updatedPlayers,
    waitingChoiceFrom: null,
    playedThisRound: remainingPlays,
  };

  const step: RoundResolutionStep = { playerId, card, rowIndex, penaltyCards };

  if (Object.keys(remainingPlays).length === 0) {
    // No more plays to resolve
    const nextRound = state.round + 1;
    const isGameOver =
      updatedPlayers.some((p) => p.penalty >= 66) || nextRound > 10;
    return {
      steps: [step],
      updatedState: {
        ...resumedState,
        phase: isGameOver ? "game_over" : "playing",
        round: nextRound,
        playedThisRound: {},
      },
    };
  }

  const { steps, updatedState } = resolveRound(resumedState);
  return { steps: [step, ...steps], updatedState };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function applyPenalties(
  players: Player[],
  penalties: Record<string, number>
): Player[] {
  return players.map((p) => ({
    ...p,
    penalty: p.penalty + (penalties[p.id] ?? 0),
  }));
}
