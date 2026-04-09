import { create } from "zustand";
import type { Card, GameState } from "@take6/shared";
import { socket } from "./socket.js";

export type AppPhase = "home" | "lobby" | "game" | "game_over";

// ── Session persistence ───────────────────────────────────────────────────────

const SESSION_KEY = "take6_session";

interface SavedSession {
  roomCode: string;
  playerName: string;
  myId: string; // socket ID at the time of last save = player ID on server
}

function saveSession(s: SavedSession) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch {}
}

function loadSession(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SavedSession) : null;
  } catch { return null; }
}

function clearSession() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
}

function phaseToAppPhase(phase: GameState["phase"]): AppPhase {
  if (phase === "lobby") return "lobby";
  if (phase === "game_over") return "game_over";
  return "game";
}

export interface RevealCard {
  playerId: string;
  playerName: string;
  card: Card;
}

interface AppStore {
  appPhase: AppPhase;
  roomCode: string;
  myId: string;
  myName: string;
  gameState: GameState | null;
  errorMsg: string | null;
  selectedCard: number | null;
  playedCardNumber: number | null;
  hasPlayedThisRound: boolean;
  revealingCards: RevealCard[];

  // Actions
  setMyName: (name: string) => void;
  setSelectedCard: (n: number | null) => void;
  tryReconnect: () => void;
  createRoom: () => void;
  joinRoom: (code: string) => void;
  startGame: () => void;
  playCard: () => void;
  chooseRow: (rowIndex: number) => void;
  resetError: () => void;
  clearRevealingCards: () => void;
}

export const useStore = create<AppStore>((set, get) => {
  socket.on("connect", () => {
    set({ myId: socket.id ?? "" });
  });

  socket.on("room_updated", (state) => {
    set({ gameState: state });
  });

  socket.on("game_started", (state) => {
    set({ gameState: state, appPhase: "game", hasPlayedThisRound: false, revealingCards: [] });
  });

  socket.on("round_resolved", (state, playedCards) => {
    const prev = get();
    const players = prev.gameState?.players ?? [];

    // Build snapshot from the authoritative playedCards sent by the server
    const revealingCards: RevealCard[] = Object.entries(playedCards)
      .map(([pid, card]) => ({
        playerId: pid,
        playerName: players.find((p) => p.id === pid)?.name ?? "?",
        card,
      }))
      .sort((a, b) => a.card.number - b.card.number);

    // Only reset hasPlayedThisRound when the round fully advances (round number
    // increases). Mid-resolution events (waitingChoiceFrom) keep it true so the
    // hand stays locked while another player picks a row.
    const prevRound = prev.gameState?.round ?? 0;
    const hasPlayedThisRound = state.round > prevRound ? false : prev.hasPlayedThisRound;

    set({ gameState: state, hasPlayedThisRound, selectedCard: null, playedCardNumber: null, revealingCards });
  });

  socket.on("game_over", (state) => {
    clearSession();
    set({ gameState: state, appPhase: "game_over" });
  });

  socket.on("error", (msg) => {
    set({ errorMsg: msg });
  });

  return {
    appPhase: "home",
    roomCode: "",
    myId: "",
    myName: "",
    gameState: null,
    errorMsg: null,
    selectedCard: null,
    playedCardNumber: null,
    hasPlayedThisRound: false,
    revealingCards: [],

    setMyName: (name) => set({ myName: name }),
    setSelectedCard: (n) => set({ selectedCard: n }),
    clearRevealingCards: () => set({ revealingCards: [] }),

    tryReconnect: () => {
      const session = loadSession();
      if (!session?.roomCode || !session?.myId) return;

      socket.connect();
      socket.once("connect", () => {
        socket.emit("rejoin_room", { code: session.roomCode, playerId: session.myId }, (result) => {
          if (!result.ok || !result.state) {
            clearSession();
            return;
          }
          const state = result.state;
          const newId = socket.id ?? "";
          const hasPlayedThisRound = !!state.playedThisRound[newId];
          const appPhase = phaseToAppPhase(state.phase);

          saveSession({ roomCode: session.roomCode, playerName: session.playerName, myId: newId });
          set({
            gameState: state,
            roomCode: session.roomCode,
            myName: session.playerName,
            appPhase,
            hasPlayedThisRound,
            revealingCards: [],
            selectedCard: null,
            playedCardNumber: null,
          });
        });
      });
    },

    createRoom: () => {
      const { myName } = get();
      if (!socket.connected) socket.connect();
      socket.emit("create_room", myName || "Host", (code: string) => {
        saveSession({ roomCode: code, playerName: myName || "Host", myId: socket.id ?? "" });
        set({ roomCode: code, appPhase: "lobby" });
      });
    },

    joinRoom: (code) => {
      const { myName } = get();
      if (!socket.connected) socket.connect();
      socket.emit("join_room", { code, playerName: myName || "Player" }, (res: { ok: boolean; error?: string }) => {
        if (res.ok) {
          saveSession({ roomCode: code.toUpperCase(), playerName: myName || "Player", myId: socket.id ?? "" });
          set({ roomCode: code.toUpperCase(), appPhase: "lobby" });
        } else {
          set({ errorMsg: res.error ?? "Failed to join room" });
        }
      });
    },

    startGame: () => {
      socket.emit("start_game");
    },

    playCard: () => {
      const { selectedCard } = get();
      if (selectedCard === null) return;
      socket.emit("play_card", selectedCard);
      set({ hasPlayedThisRound: true, playedCardNumber: selectedCard });
    },

    chooseRow: (rowIndex) => {
      socket.emit("choose_row", rowIndex);
    },

    resetError: () => set({ errorMsg: null }),
  };
});
