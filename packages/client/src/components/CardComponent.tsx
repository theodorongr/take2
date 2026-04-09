import { AnimatePresence, motion } from "framer-motion";
import type { Card } from "@take6/shared";

interface Props {
  card: Card;
  selected?: boolean;
  disabled?: boolean;
  small?: boolean;
  faceDown?: boolean;
  revealDelay?: number; // seconds
  onClick?: () => void;
}

export default function CardComponent({
  card,
  selected,
  disabled,
  small,
  faceDown = false,
  revealDelay = 0,
  onClick,
}: Props) {
  const w = small ? "w-10" : "w-14";
  const h = small ? "h-14" : "h-20";

  const wrapperCls = [w, h, "relative cursor-pointer select-none", disabled ? "opacity-50 cursor-default" : ""].join(" ");

  return (
    <div
      className={wrapperCls}
      style={{ perspective: "600px" }}
      onClick={!disabled ? onClick : undefined}
    >
      <motion.div
        className="w-full h-full relative"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: faceDown ? 180 : 0 }}
        transition={{ duration: 0.5, delay: revealDelay, ease: "easeInOut" }}
        whileHover={!disabled && !faceDown ? { rotateX: 8, rotateY: -5, y: small ? -4 : -8 } : {}}
      >
        {/* Front */}
        <div
          className={[
            "absolute inset-0 rounded-lg border-2 bg-white flex flex-col items-center justify-between p-1",
            selected
              ? "border-yellow-400 shadow-[0_0_16px_rgba(250,204,21,0.6)] ring-2 ring-yellow-400"
              : "border-white/20 shadow-md",
          ].join(" ")}
          style={{ backfaceVisibility: "hidden" }}
        >
          <span className={`font-bebas ${small ? "text-base" : "text-xl"} leading-none text-gray-800 self-start`}>
            {card.number}
          </span>
          <span className={`leading-none ${bullColor(card.bullHeads)} ${small ? "text-sm" : "text-base"}`}>
            {"🐂".repeat(card.bullHeads)}
          </span>
          <span className={`font-bebas ${small ? "text-base" : "text-xl"} leading-none text-gray-800 self-end rotate-180`}>
            {card.number}
          </span>
        </div>

        {/* Back */}
        <div
          className="absolute inset-0 rounded-lg border-2 border-white/10 bg-felt-800 overflow-hidden"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <div className="w-full h-full opacity-20" style={{ backgroundImage: "repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 0, transparent 50%)", backgroundSize: "8px 8px" }} />
          <div className="absolute inset-1 rounded border border-white/20" />
        </div>
      </motion.div>

      {/* Selected lift effect (outside 3d context) */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, scaleX: 0.5 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={{ opacity: 0, scaleX: 0.5 }}
            transition={{ duration: 0.15 }}
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-yellow-400/40 blur-sm"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function bullColor(n: number): string {
  if (n >= 7) return "text-red-600";
  if (n >= 5) return "text-orange-500";
  if (n >= 3) return "text-yellow-600";
  if (n >= 2) return "text-yellow-500";
  return "text-gray-500";
}
