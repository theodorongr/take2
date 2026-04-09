import { io, Socket } from "socket.io-client";
import type { ClientEvents, ServerEvents } from "@take6/shared";

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ?? "http://localhost:3001";

export const socket: Socket<ServerEvents, ClientEvents> = io(SERVER_URL, {
  autoConnect: false,
});
