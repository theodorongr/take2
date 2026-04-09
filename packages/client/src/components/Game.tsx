import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useStore } from "../store.js";
import CardComponent from "./CardComponent.js";
import Board from "./Board.js";
import PlayedZone from "./PlayedZone.js";

export default function Game() {
  const {
    gameState,
    myId,
    selectedCard,
    playedCardNumber,
    setSelectedCard,
    playCard,
    chooseRow,
    hasPlayedThisRound,
    revealingCards,
    clearRevealingCards,
  } = useStore();

  // ── Placement animation state ─────────────────────────────────
  const [placedCount, setPlacedCount] = useState(0);
  const [isPlacing, setIsPlacing] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Called by PlayedZone when all card flips are done
  const handleRevealComplete = useCallback(() => {
    if (revealingCards.length === 0 || gameState?.waitingChoiceFrom) {
      clearRevealingCards();
      return;
    }

    setIsPlacing(true);
    setPlacedCount(0);

    const STEP = 560;   // ms between each card flying to the board
    const DELAY = 300;  // initial pause after reveal so player can read the order

    revealingCards.forEach((_, i) => {
      const t = setTimeout(() => setPlacedCount(i + 1), DELAY + i * STEP);
      timers.current.push(t);
    });

    // After last card lands, clean up
    const cleanup = setTimeout(() => {
      setIsPlacing(false);
      setPlacedCount(0);
      clearRevealingCards();
    }, DELAY + revealingCards.length * STEP + 600);
    timers.current.push(cleanup);
  }, [revealingCards, clearRevealingCards, gameState?.waitingChoiceFrom]);

  // Clear timers if component unmounts mid-animation
  useEffect(() => {
    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
  }, []);

  // Reset placement state when a new round's revealing starts
  useEffect(() => {
    if (revealingCards.length > 0) {
      setIsPlacing(false);
      setPlacedCount(0);
      timers.current.forEach(clearTimeout);
      timers.current = [];
    }
  }, [revealingCards]);

  if (!gameState) return null;

  const me = gameState.players.find((p) => p.id === myId);
  const myPlayedCard = me?.hand.find((c) => c.number === playedCardNumber) ?? null;
  const mustChooseRow = gameState.waitingChoiceFrom === myId;
  const isAnimating = revealingCards.length > 0 || isPlacing;
  const canPlay = !hasPlayedThisRound && !mustChooseRow && !isAnimating && selectedCard !== null;

  // Ordered card numbers being placed this round (ascending = board order)
  const placingCardNumbers = revealingCards.map((rc) => rc.card.number);

  return (
    <LayoutGroup>
    <div className="w-full max-w-2xl flex flex-col gap-3 relative">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <h1 className="font-cinzel text-yellow-400 text-lg tracking-wide">Take 6!</h1>
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {gameState.players.map((p) => (
            <span
              key={p.id}
              className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                p.id === myId
                  ? "bg-yellow-400/15 border-yellow-400/30 text-yellow-300"
                  : "bg-white/5 border-white/10 text-white/50"
              }`}
            >
              {p.name} · {p.penalty}🐂
            </span>
          ))}
        </div>
        <span className="text-white/30 text-xs font-mono shrink-0 ml-3">
          {gameState.round}/10
        </span>
      </div>

      {/* ── Board ──────────────────────────────────────────────── */}
      <div className="relative">
        <p className="text-xs text-white/30 uppercase tracking-wider mb-1.5">Tabuleiro</p>
        <Board
          rows={gameState.rows}
          pickingRow={mustChooseRow}
          onPickRow={chooseRow}
          placingCardNumbers={placingCardNumbers}
          placedCount={placedCount}
        />
        <AnimatePresence>
          {mustChooseRow && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute -inset-2 -z-10 rounded-2xl ring-2 ring-yellow-400/40"
            />
          )}
        </AnimatePresence>
      </div>

      {/* ── Played Zone ────────────────────────────────────────── */}
      <PlayedZone
        players={gameState.players}
        myId={myId}
        playedThisRound={gameState.playedThisRound}
        hasPlayedThisRound={hasPlayedThisRound}
        myPlayedCard={myPlayedCard}
        revealingCards={revealingCards}
        isPlacing={isPlacing}
        placedCount={placedCount}
        onRevealComplete={handleRevealComplete}
      />

      {/* ── Choose-row banner ──────────────────────────────────── */}
      <AnimatePresence>
        {mustChooseRow && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="bg-yellow-400/10 border border-yellow-400/40 rounded-xl px-4 py-2.5 text-sm text-yellow-300 text-center font-medium"
          >
            Sua carta é muito baixa — escolha uma fileira para tomar
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Hand ───────────────────────────────────────────────── */}
      {me && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-white/30 uppercase tracking-wider">
              Sua mão — {me.hand.length} cartas
            </p>
            <motion.button
              key={canPlay ? "active" : "idle"}
              className={`font-bebas text-base tracking-wider px-6 py-1.5 rounded-lg transition-colors duration-150 ${
                canPlay
                  ? "bg-yellow-500 hover:bg-yellow-400 text-gray-900 cursor-pointer"
                  : "bg-white/5 text-white/20 cursor-not-allowed"
              }`}
              onClick={canPlay ? playCard : undefined}
              whileTap={canPlay ? { scale: 0.95 } : {}}
              animate={canPlay ? { scale: [1, 1.03, 1] } : { scale: 1 }}
              transition={canPlay ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" } : { duration: 0.15 }}
            >
              {hasPlayedThisRound
                ? "Aguardando…"
                : selectedCard !== null
                ? `Jogar ${selectedCard} ▶`
                : "Selecione uma carta"}
            </motion.button>
          </div>

          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {me.hand
                .filter((card) => !(hasPlayedThisRound && card.number === playedCardNumber))
                .map((card) => (
                  <motion.div
                    key={card.number}
                    layoutId={`hand-card-${card.number}`}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -20, scale: 0.8 }}
                    transition={{ type: "spring", stiffness: 260, damping: 22 }}
                  >
                    <CardComponent
                      card={card}
                      selected={selectedCard === card.number}
                      disabled={hasPlayedThisRound || isAnimating}
                      onClick={() =>
                        setSelectedCard(selectedCard === card.number ? null : card.number)
                      }
                    />
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
    </LayoutGroup>
  );
}
