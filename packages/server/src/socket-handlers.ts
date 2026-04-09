import type { Server, Socket } from "socket.io";
import type { ClientEvents, ServerEvents } from "@take6/shared";
import { resolveRound, applyRowChoice } from "@take6/shared";
import {
  createRoom,
  getRoom,
  getRoomBySocketId,
  joinRoom,
  removeSocket,
  startGame,
} from "./room-manager.js";

type TypedSocket = Socket<ClientEvents, ServerEvents>;
type TypedServer = Server<ClientEvents, ServerEvents>;

export function registerHandlers(io: TypedServer, socket: TypedSocket): void {
  // ── create_room ────────────────────────────────────────────────────────────
  socket.on("create_room", (playerName, cb) => {
    const room = createRoom(socket.id, playerName.trim() || "Host");
    socket.join(room.code);
    cb(room.code);
    io.to(room.code).emit("room_updated", room.state);
  });

  // ── join_room ──────────────────────────────────────────────────────────────
  socket.on("join_room", ({ code, playerName }, cb) => {
    const room = getRoom(code.toUpperCase());
    if (!room) {
      cb({ ok: false, error: "Room not found" });
      return;
    }

    const result = joinRoom(room, socket.id, playerName.trim() || "Player");
    if (!result.ok) {
      cb(result);
      return;
    }

    socket.join(room.code);
    cb({ ok: true });
    io.to(room.code).emit("room_updated", room.state);
  });

  // ── rejoin_room ────────────────────────────────────────────────────────────
  socket.on("rejoin_room", ({ code, playerId }, cb) => {
    const room = getRoom(code.toUpperCase());
    if (!room) {
      cb({ ok: false, error: "Room not found" });
      return;
    }

    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) {
      cb({ ok: false, error: "Player not found in room" });
      return;
    }

    const newId = socket.id;

    // Update player ID
    player.id = newId;

    // Update socket registry
    room.sockets.delete(playerId);
    room.sockets.set(newId, newId);

    // Update playedThisRound key if this player had already played
    if (room.state.playedThisRound[playerId]) {
      room.state.playedThisRound[newId] = room.state.playedThisRound[playerId];
      delete room.state.playedThisRound[playerId];
    }

    // Update waitingChoiceFrom if this player was the one who needed to pick
    if (room.state.waitingChoiceFrom === playerId) {
      room.state.waitingChoiceFrom = newId;
    }

    socket.join(room.code);
    cb({ ok: true, state: room.state });

    // Notify others that player reconnected
    socket.to(room.code).emit("room_updated", room.state);
  });

  // ── start_game ─────────────────────────────────────────────────────────────
  socket.on("start_game", () => {
    const room = getRoomBySocketId(socket.id);
    if (!room) return;

    const player = room.state.players.find((p) => p.id === socket.id);
    if (!player?.isHost) return;
    if (room.state.players.length < 2) {
      socket.emit("error", "Need at least 2 players to start");
      return;
    }

    startGame(room);
    io.to(room.code).emit("game_started", room.state);
  });

  // ── play_card ──────────────────────────────────────────────────────────────
  socket.on("play_card", (cardNumber) => {
    const room = getRoomBySocketId(socket.id);
    if (!room) return;

    const { state } = room;
    if (state.phase !== "playing") return;

    const player = state.players.find((p) => p.id === socket.id);
    if (!player) return;

    // Prevent double play
    if (state.playedThisRound[socket.id]) return;

    const card = player.hand.find((c) => c.number === cardNumber);
    if (!card) return;

    // Remove card from hand
    player.hand = player.hand.filter((c) => c.number !== cardNumber);

    // Record play (hidden until all have played)
    state.playedThisRound[socket.id] = card;

    // Check if all players have played
    const allPlayed = state.players.every((p) => state.playedThisRound[p.id]);
    if (!allPlayed) {
      // Notify everyone about the play count without revealing cards
      io.to(room.code).emit("room_updated", state);
      return;
    }

    // Snapshot all played cards before resolveRound clears playedThisRound
    const playedSnapshot = { ...state.playedThisRound };

    const { updatedState } = resolveRound(state);
    room.state = updatedState;

    if (updatedState.waitingChoiceFrom) {
      io.to(room.code).emit("round_resolved", updatedState, playedSnapshot);
    } else if (updatedState.phase === "game_over") {
      io.to(room.code).emit("round_resolved", updatedState, playedSnapshot);
      io.to(room.code).emit("game_over", updatedState);
    } else {
      io.to(room.code).emit("round_resolved", updatedState, playedSnapshot);
    }
  });

  // ── choose_row ─────────────────────────────────────────────────────────────
  socket.on("choose_row", (rowIndex) => {
    const room = getRoomBySocketId(socket.id);
    if (!room) return;

    const { state } = room;
    if (state.phase !== "playing") return;
    if (state.waitingChoiceFrom !== socket.id) return;
    if (rowIndex < 0 || rowIndex > 3) return;

    // Snapshot remaining plays before applyRowChoice clears them
    const playedSnapshot = { ...state.playedThisRound };

    const { updatedState } = applyRowChoice(state, socket.id, rowIndex);
    room.state = updatedState;

    if (updatedState.waitingChoiceFrom) {
      io.to(room.code).emit("round_resolved", updatedState, playedSnapshot);
    } else if (updatedState.phase === "game_over") {
      io.to(room.code).emit("round_resolved", updatedState, playedSnapshot);
      io.to(room.code).emit("game_over", updatedState);
    } else {
      io.to(room.code).emit("round_resolved", updatedState, playedSnapshot);
    }
  });

  // ── disconnect ─────────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    const room = getRoomBySocketId(socket.id);
    if (!room) return;

    removeSocket(room, socket.id);

    if (room.sockets.size > 0) {
      io.to(room.code).emit("room_updated", room.state);
    }
  });
}

