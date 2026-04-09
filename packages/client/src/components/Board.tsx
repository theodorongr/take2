import { motion } from "framer-motion";
import type { Row } from "@take6/shared";
import CardComponent from "./CardComponent.js";

// Slot 6 is always shown in red — it's the "danger" position that triggers a penalty
function DangerSlot({ imminent }: { imminent: boolean }) {
  return (
    <motion.div
      animate={imminent
        ? { borderColor: ["rgba(239,68,68,0.5)", "rgba(239,68,68,0.9)", "rgba(239,68,68,0.5)"] }
        : {}}
      transition={imminent ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" } : {}}
      className={[
        "w-10 h-14 rounded-lg border border-dashed flex items-center justify-center shrink-0",
        imminent
          ? "border-red-500/70 bg-red-500/10"
          : "border-red-500/20 bg-red-500/[0.03]",
      ].join(" ")}
    >
      {imminent && (
        <span className="text-red-400/80 text-sm font-bold leading-none">!</span>
      )}
    </motion.div>
  );
}

interface Props {
  rows: Row[];
  pickingRow?: boolean;
  onPickRow?: (i: number) => void;
  // Placement animation: ordered list of card numbers arriving this round
  placingCardNumbers?: number[];
  // How many have landed so far (0 = none yet)
  placedCount?: number;
}

export default function Board({
  rows,
  pickingRow,
  onPickRow,
  placingCardNumbers = [],
  placedCount = 0,
}: Props) {
  return (
    <div className="flex flex-col gap-2 w-full">
      {rows.map((row, i) => {
        const rowBulls = row.cards.reduce((acc, c) => acc + c.bullHeads, 0);

        const cardCount = row.cards.length;
        const imminent = cardCount === 5;

        return (
          <motion.div
            key={i}
            className={[
              "flex items-center gap-2 rounded-xl px-3 py-2 border transition-colors duration-200 relative overflow-hidden",
              pickingRow
                ? "border-yellow-400/50 cursor-pointer bg-yellow-400/5"
                : "border-white/8 bg-white/[0.03]",
            ].join(" ")}
            animate={
              pickingRow
                ? { borderColor: ["rgba(250,204,21,0.3)", "rgba(250,204,21,0.7)", "rgba(250,204,21,0.3)"] }
                : {}
            }
            transition={pickingRow ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : {}}
            whileHover={pickingRow ? { scale: 1.01, backgroundColor: "rgba(250,204,21,0.08)" } : {}}
            onClick={pickingRow ? () => onPickRow?.(i) : undefined}
          >
            <span className="text-white/25 text-xs w-4 font-mono shrink-0">{i + 1}</span>

            <div className="flex gap-1 flex-wrap flex-1">
              {row.cards.map((card) => {
                const placingIndex = placingCardNumbers.indexOf(card.number);
                const isNewArrival = placingIndex !== -1;
                const hasLanded = placedCount > placingIndex;

                if (isNewArrival && !hasLanded) {
                  return (
                    <div
                      key={card.number}
                      className="w-10 h-14 rounded-lg border border-dashed border-yellow-400/20"
                    />
                  );
                }

                return (
                  <motion.div
                    key={card.number}
                    layoutId={isNewArrival ? `rc-${card.number}` : undefined}
                    transition={
                      isNewArrival
                        ? { type: "spring", stiffness: 220, damping: 26 }
                        : undefined
                    }
                  >
                    <CardComponent card={card} small disabled />
                  </motion.div>
                );
              })}

              {/* Empty slots 1–5 */}
              {Array.from({ length: Math.max(0, 5 - cardCount) }).map((_, j) => (
                <div
                  key={`e-${j}`}
                  className="w-10 h-14 rounded-lg border border-dashed border-white/8"
                />
              ))}

              {/* Slot 6 — always red, pulses when the row is full (imminent penalty) */}
              <DangerSlot imminent={imminent} />
            </div>

            <div className="flex flex-col items-end gap-0.5 shrink-0 ml-2">
              <span className="text-xs text-white/30 font-mono whitespace-nowrap">
                {rowBulls} 🐂
              </span>
              {pickingRow && (
                <motion.span
                  initial={{ opacity: 0, x: 4 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-xs text-yellow-400 font-medium whitespace-nowrap"
                >
                  Tomar
                </motion.span>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
