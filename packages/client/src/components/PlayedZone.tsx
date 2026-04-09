import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Card, Player } from "@take6/shared";
import type { RevealCard } from "../store.js";
import CardComponent from "./CardComponent.js";

interface Props {
  players: Player[];
  myId: string;
  playedThisRound: Record<string, unknown>;
  hasPlayedThisRound: boolean;
  myPlayedCard: Card | null;
  revealingCards: RevealCard[];
  isPlacing: boolean;
  placedCount: number;
  onRevealComplete: () => void;
}

export default function PlayedZone({
  players,
  myId,
  playedThisRound,
  hasPlayedThisRound,
  myPlayedCard,
  revealingCards,
  isPlacing,
  placedCount,
  onRevealComplete,
}: Props) {
  const isRevealing = revealingCards.length > 0;
  const playedCount = Object.keys(playedThisRound).length;
  const total = players.length;

  const [revealedSet, setRevealedSet] = useState<Set<number>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isRevealing) {
      setRevealedSet(new Set());
      return;
    }

    const handles: ReturnType<typeof setTimeout>[] = [];

    revealingCards.forEach((_, i) => {
      handles.push(
        setTimeout(() => {
          setRevealedSet((prev) => new Set([...prev, i]));
        }, i * 350 + 100)
      );
    });

    timerRef.current = setTimeout(
      onRevealComplete,
      revealingCards.length * 350 + 900  // extra pause so player sees all cards in order
    );

    return () => {
      handles.forEach(clearTimeout);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [revealingCards, isRevealing]); // eslint-disable-line react-hooks/exhaustive-deps

  const isActive = isRevealing || isPlacing;

  const statusLabel = () => {
    if (isPlacing) return { key: "placing", text: "Colocando…", cls: "text-green-400" };
    if (isRevealing) return { key: "revealing", text: "Revelando…", cls: "text-yellow-400" };
    if (playedCount === total && total > 0) return { key: "all", text: "Todos jogaram!", cls: "text-green-400" };
    return { key: "waiting", text: `${playedCount}/${total} jogaram`, cls: "text-white/30" };
  };

  const label = statusLabel();

  return (
    <motion.div
      className="w-full rounded-xl border px-4 py-3"
      animate={{
        borderColor: isActive ? "rgba(250,204,21,0.35)" : "rgba(255,255,255,0.08)",
        backgroundColor: isActive ? "rgba(250,204,21,0.04)" : "rgba(255,255,255,0.03)",
      }}
      transition={{ duration: 0.3 }}
    >
      {/* Label row */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-white/40 uppercase tracking-wider">Mesa</span>
        <AnimatePresence mode="wait">
          <motion.span
            key={label.key}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className={`text-xs font-medium ${label.cls}`}
          >
            {label.text}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Card slots */}
      <div className="flex gap-4 flex-wrap">
        {isRevealing || isPlacing
          ? revealingCards.map((rc, i) => {
              const isFaceUp = revealedSet.has(i);
              const hasBeenPlaced = isPlacing && placedCount > i;

              return (
                <AnimatePresence key={rc.card.number}>
                  {!hasBeenPlaced && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      transition={{ delay: i * 0.06 }}
                      className="flex flex-col items-center gap-1"
                    >
                      <PlayerAvatar name={rc.playerName} isMe={rc.playerId === myId} />
                      {/* layoutId here makes the card physically fly to the board row */}
                      <motion.div
                        layoutId={`rc-${rc.card.number}`}
                        transition={{ type: "spring", stiffness: 220, damping: 26 }}
                      >
                        <CardComponent
                          card={rc.card}
                          faceDown={!isFaceUp}
                          revealDelay={0}
                          disabled
                        />
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              );
            })
          : players.map((p) => {
              const hasPlayed = !!playedThisRound[p.id];
              const isMe = p.id === myId;
              return (
                <div key={p.id} className="flex flex-col items-center gap-1">
                  <PlayerAvatar name={p.name} isMe={isMe} />
                  <AnimatePresence>
                    {hasPlayed ? (
                      isMe && myPlayedCard ? (
                        // Local player's card: shared-layout animation flying from hand
                        <motion.div
                          key="played-mine"
                          layoutId={`hand-card-${myPlayedCard.number}`}
                          transition={{ type: "spring", stiffness: 280, damping: 26 }}
                        >
                          <CardComponent
                            card={myPlayedCard}
                            faceDown={true}
                            revealDelay={0.35}
                            disabled
                            small
                          />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="played"
                          initial={{ scale: 0.8, opacity: 0, y: -10 }}
                          animate={{ scale: 1, opacity: 1, y: 0 }}
                          transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        >
                          <FaceDownCard />
                        </motion.div>
                      )
                    ) : (
                      <motion.div
                        key="empty"
                        className="w-10 h-14 rounded-lg border border-dashed border-white/10 flex items-center justify-center"
                      >
                        {isMe && !hasPlayedThisRound && (
                          <span className="text-white/20 text-xs">?</span>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
      </div>
    </motion.div>
  );
}

function PlayerAvatar({ name, isMe }: { name: string; isMe: boolean }) {
  return (
    <span className={`text-xs font-medium truncate max-w-[40px] ${isMe ? "text-yellow-400" : "text-white/50"}`}>
      {isMe ? "você" : name.split(" ")[0]}
    </span>
  );
}

function FaceDownCard() {
  return (
    <div className="w-10 h-14 rounded-lg border border-white/10 bg-felt-800 overflow-hidden relative">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 0, transparent 50%)",
          backgroundSize: "8px 8px",
        }}
      />
      <div className="absolute inset-1 rounded border border-white/20" />
    </div>
  );
}
