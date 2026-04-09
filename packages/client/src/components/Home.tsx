import { useState } from "react";
import { motion } from "framer-motion";
import { useStore } from "../store.js";

export default function Home() {
  const { myName, setMyName, createRoom, joinRoom } = useStore();
  const [joinCode, setJoinCode] = useState("");
  const [mode, setMode] = useState<"idle" | "join">("idle");

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center gap-8 w-full max-w-sm"
    >
      <div className="text-center">
        <h1 className="font-cinzel text-5xl text-yellow-400 leading-tight">Take 6!</h1>
        <p className="mt-2 text-white/40 text-sm tracking-wide">6-nimmt online</p>
      </div>

      <div className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
        <div>
          <label className="block text-xs font-medium text-white/50 mb-1 tracking-wide">Seu nome</label>
          <input
            className="w-full bg-gray-900 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 focus:outline-none focus:border-yellow-400/60 transition-colors"
            placeholder="Como quer ser chamado?"
            value={myName}
            maxLength={20}
            onChange={(e) => setMyName(e.target.value)}
          />
        </div>

        {mode === "idle" && (
          <div className="flex flex-col gap-2 pt-1">
            <button
              className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={createRoom}
              disabled={!myName.trim()}
            >
              Criar sala
            </button>
            <button
              className="btn-secondary w-full disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => setMode("join")}
              disabled={!myName.trim()}
            >
              Entrar em sala
            </button>
          </div>
        )}

        {mode === "join" && (
          <div className="flex flex-col gap-2 pt-1">
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1 tracking-wide">Código da sala</label>
              <input
                className="w-full bg-gray-900 border border-white/15 rounded-lg px-3 py-2.5 text-white placeholder-white/25 focus:outline-none focus:border-yellow-400/60 transition-colors font-bebas text-2xl tracking-[0.25em] text-center"
                placeholder="XXXXX"
                value={joinCode}
                maxLength={5}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={(e) =>
                  e.key === "Enter" && joinCode.length === 5 && joinRoom(joinCode)
                }
              />
            </div>
            <button
              className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => joinRoom(joinCode)}
              disabled={joinCode.length !== 5}
            >
              Entrar
            </button>
            <button className="btn-secondary w-full" onClick={() => setMode("idle")}>
              Voltar
            </button>
          </div>
        )}
      </div>

      <p className="text-white/20 text-xs text-center leading-relaxed">
        2–10 jogadores · 10 rodadas · menos bois vence
      </p>
    </motion.div>
  );
}
