import { motion } from "framer-motion";
import { useStore } from "../store.js";

export default function Lobby() {
  const { gameState, roomCode, myId, startGame } = useStore();
  const players = gameState?.players ?? [];
  const me = players.find((p) => p.id === myId);
  const isHost = me?.isHost ?? false;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center gap-6 w-full max-w-sm"
    >
      <div className="text-center">
        <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Código da sala</p>
        <h2 className="font-bebas text-5xl tracking-[0.3em] text-yellow-400">
          {roomCode}
        </h2>
        <p className="text-white/30 text-xs mt-1">Compartilhe com seus amigos</p>
      </div>

      <div className="w-full bg-white/5 border border-white/10 rounded-2xl p-5">
        <p className="text-xs font-medium text-white/40 uppercase tracking-wider mb-3">
          Jogadores ({players.length}/10)
        </p>
        <ul className="flex flex-col gap-2">
          {players.map((p, i) => (
            <motion.li
              key={p.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-2.5 text-sm"
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${p.isHost ? "bg-yellow-400" : "bg-green-400"}`} />
              <span className="font-medium flex-1">{p.name}</span>
              {p.isHost && <span className="text-yellow-400/70 text-xs">host</span>}
              {p.id === myId && <span className="text-white/30 text-xs">você</span>}
            </motion.li>
          ))}
        </ul>
      </div>

      {isHost ? (
        <div className="w-full flex flex-col gap-2">
          <button
            className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
            onClick={startGame}
            disabled={players.length < 2}
          >
            Iniciar jogo
          </button>
          {players.length < 2 && (
            <p className="text-white/30 text-xs text-center">Precisa de pelo menos 2 jogadores</p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-white/40 text-sm">
          <motion.span
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            ●
          </motion.span>
          Aguardando o host iniciar…
        </div>
      )}
    </motion.div>
  );
}
