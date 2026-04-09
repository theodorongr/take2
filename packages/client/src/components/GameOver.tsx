import { motion } from "framer-motion";
import { useStore } from "../store.js";

export default function GameOver() {
  const { gameState, myId } = useStore();

  if (!gameState) return null;

  const sorted = [...gameState.players].sort((a, b) => a.penalty - b.penalty);
  const winner = sorted[0];
  const iWon = winner.id === myId;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="flex flex-col items-center gap-6 w-full max-w-sm text-center"
    >
      <div>
        <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Fim de jogo</p>
        <h2 className="font-cinzel text-3xl text-yellow-400">
          {iWon ? "Você venceu!" : `${winner.name} venceu!`}
        </h2>
        {iWon && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-white/40 text-sm mt-1"
          >
            Parabéns, menos bois de todos 🎉
          </motion.p>
        )}
      </div>

      <div className="w-full bg-white/5 border border-white/10 rounded-2xl p-5">
        <p className="text-xs font-medium text-white/40 uppercase tracking-wider mb-3">Placar final</p>
        <ul className="flex flex-col gap-2">
          {sorted.map((p, i) => (
            <motion.li
              key={p.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.08 }}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg ${
                i === 0 ? "bg-yellow-400/10 border border-yellow-400/25" : "bg-white/[0.03]"
              }`}
            >
              <span className="text-white/30 font-mono text-sm w-5">{i + 1}.</span>
              <span className={`font-medium flex-1 text-left ${p.id === myId ? "text-yellow-300" : ""}`}>
                {p.name}{p.id === myId && " (você)"}
              </span>
              <span className="font-bebas text-lg leading-none tracking-wide text-white/70">
                {p.penalty} 🐂
              </span>
            </motion.li>
          ))}
        </ul>
      </div>

      <button
        className="btn-primary w-full"
        onClick={() => window.location.reload()}
      >
        Jogar novamente
      </button>
    </motion.div>
  );
}
