import { customAlphabet } from "nanoid";
import type { GameState, Player } from "@take6/shared";
import { createInitialState } from "@take6/shared";

const nanoid = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 5);

export interface Room {
  code: string;
  state: GameState;
  // Socket IDs of players in this room
  sockets: Map<string, string>; // socketId → playerId (same thing here)
}

const rooms = new Map<string, Room>();

// ── Room CRUD ─────────────────────────────────────────────────────────────────

export function createRoom(hostSocketId: string, hostName: string): Room {
  const code = nanoid();
  const host: Player = {
    id: hostSocketId,
    name: hostName,
    hand: [],
    penalty: 0,
    isHost: true,
  };

  const state: GameState = {
    roomId: code,
    phase: "lobby",
    players: [host],
    rows: [],
    round: 0,
    playedThisRound: {},
    waitingChoiceFrom: null,
  };

  const room: Room = { code, state, sockets: new Map([[hostSocketId, hostSocketId]]) };
  rooms.set(code, room);
  return room;
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(code);
}

export function getRoomBySocketId(socketId: string): Room | undefined {
  for (const room of rooms.values()) {
    if (room.sockets.has(socketId)) return room;
  }
  return undefined;
}

export function joinRoom(
  room: Room,
  socketId: string,
  playerName: string
): { ok: boolean; error?: string } {
  if (room.state.phase !== "lobby") {
    return { ok: false, error: "Game already started" };
  }
  if (room.state.players.length >= 10) {
    return { ok: false, error: "Room is full" };
  }
  if (room.sockets.has(socketId)) {
    return { ok: false, error: "Already in room" };
  }

  const player: Player = {
    id: socketId,
    name: playerName,
    hand: [],
    penalty: 0,
    isHost: false,
  };

  room.state.players.push(player);
  room.sockets.set(socketId, socketId);
  return { ok: true };
}

export function removeSocket(room: Room, socketId: string): void {
  room.sockets.delete(socketId);
  room.state.players = room.state.players.filter((p) => p.id !== socketId);

  // If no players left, delete the room
  if (room.sockets.size === 0) {
    rooms.delete(room.code);
    return;
  }

  // If host left, assign a new host
  if (!room.state.players.some((p) => p.isHost) && room.state.players.length > 0) {
    room.state.players[0].isHost = true;
  }
}

export function startGame(room: Room): void {
  room.state = createInitialState(room.code, room.state.players);
}

export function deleteRoom(code: string): void {
  rooms.delete(code);
}
