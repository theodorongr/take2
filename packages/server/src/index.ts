import Fastify from "fastify";
import { Server } from "socket.io";
import type { ClientEvents, ServerEvents } from "@take6/shared";
import { registerHandlers } from "./socket-handlers.js";

const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

const fastify = Fastify({ logger: true });

// ── Health check ──────────────────────────────────────────────────────────────

fastify.get("/health", async () => ({ ok: true }));

// ── Socket.io ─────────────────────────────────────────────────────────────────

const io = new Server<ClientEvents, ServerEvents>(fastify.server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  fastify.log.info(`Socket connected: ${socket.id}`);
  registerHandlers(io, socket);
});

// ── Start ─────────────────────────────────────────────────────────────────────

try {
  await fastify.listen({ port: PORT, host: "0.0.0.0" });
  console.log(`Server running on http://0.0.0.0:${PORT}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
