"use client";

import { motion } from "framer-motion";

const ACCENT = {
  primary: { bar: "from-urna-accent to-urna-accent-2", text: "text-urna-accent" },
  yellow: { bar: "from-urna-yellow to-amber-500", text: "text-urna-yellow" },
  red: { bar: "from-urna-red to-rose-500", text: "text-urna-red" },
};

export function ResultBar({
  rank,
  photoUrl,
  number,
  name,
  party,
  label,
  count,
  max,
  total,
  accent = "primary",
  delay = 0,
}: {
  rank?: number;
  photoUrl?: string;
  number?: string;
  name?: string;
  party?: string | null;
  label?: string;
  count: number;
  max: number;
  total: number;
  accent?: keyof typeof ACCENT;
  delay?: number;
}) {
  const width = max === 0 ? 0 : (count / max) * 100;
  const pct = total === 0 ? 0 : (count / total) * 100;
  const a = ACCENT[accent];
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay }}
      className="p-4"
    >
      <div className="flex items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={name ?? ""} className="w-11 h-11 rounded-xl object-cover border border-white/10 flex-shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              {rank !== undefined && <span className="text-gray-500 text-xs tabular-nums">#{rank}</span>}
              {number && <span className={`font-mono font-bold ${a.text}`}>{number}</span>}
              <span className="font-medium truncate">{name ?? label}</span>
            </div>
            {party && <div className="text-xs text-gray-500 truncate">{party}</div>}
          </div>
        </div>
        <div className="text-right flex-shrink-0 flex items-baseline gap-2">
          <span className="font-mono font-bold text-lg tabular-nums">{count}</span>
          <span className="text-xs text-gray-500 tabular-nums w-11 text-right">{pct.toFixed(1)}%</span>
        </div>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden relative">
        <motion.div
          initial={{ width: "0%" }}
          animate={{ width: `${width}%` }}
          transition={{ duration: 1, delay: delay + 0.1, ease: "easeOut" }}
          className={`h-full bg-gradient-to-r ${a.bar} relative`}
        >
          <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.25),transparent)] bg-[length:200%_100%] animate-shimmer" />
        </motion.div>
      </div>
    </motion.div>
  );
}
