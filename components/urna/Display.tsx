"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { Candidate } from "./types";

interface Props {
  cargo: string;
  numberLen: number;
  digits: string;
  candidate: Candidate | null;
  mode: "typing" | "confirmed" | "blank" | "null";
  allowBlank: boolean;
}

export function Display({ cargo, numberLen, digits, candidate, mode, allowBlank }: Props) {
  const shownDigits = digits.padEnd(numberLen, "_").split("");

  return (
    <div className="relative urna-screen rounded-2xl p-6 min-h-[420px] flex flex-col border border-white/5 overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-urna-accent/40 to-transparent" />

      <div className="flex items-center justify-between mb-4">
        <div className="text-[10px] uppercase tracking-[0.2em] text-urna-accent/70 font-mono">
          {cargo}
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-gray-600">
          <motion.span
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ repeat: Infinity, duration: 1.4 }}
            className="w-1.5 h-1.5 rounded-full bg-urna-green"
          />
          URNA · ONLINE
        </div>
      </div>

      <div className="flex items-start gap-6 flex-1">
        <div className="flex-1">
          <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-2">
            {mode === "blank" ? "Voto em branco" : "Seu voto para"}
          </div>

          <div aria-live="polite" className="flex gap-2 mb-4">
            {mode === "blank"
              ? Array.from({ length: numberLen }).map((_, i) => (
                  <div key={i} className="w-12 h-16 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center text-4xl font-mono text-gray-600">
                    —
                  </div>
                ))
              : shownDigits.map((d, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 1 }}
                    animate={d !== "_" ? { scale: [0.6, 1.08, 1] } : {}}
                    transition={{ duration: 0.28 }}
                    className={`w-12 h-16 rounded-xl flex items-center justify-center text-4xl font-mono font-bold border transition-colors ${
                      d !== "_"
                        ? "bg-urna-accent/10 border-urna-accent/40 text-white"
                        : "bg-white/[0.02] border-white/10 text-gray-700"
                    }`}
                  >
                    {d === "_" ? "—" : d}
                  </motion.div>
                ))}
          </div>

          <AnimatePresence mode="wait">
            {candidate && mode !== "blank" && (
              <motion.div
                key={`cand-${candidate.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-2"
              >
                <div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-widest">Nome</div>
                  <div className="text-xl md:text-2xl font-bold">{candidate.ballotName}</div>
                </div>
                {candidate.party && (
                  <div>
                    <div className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Partido</div>
                    <div className="text-base text-gray-300">{candidate.party}</div>
                  </div>
                )}
              </motion.div>
            )}

            {mode === "null" && (
              <motion.div
                key="null"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="mt-2"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-urna-red/20 border border-urna-red/30 text-red-200 rounded-lg text-sm uppercase tracking-wider font-bold">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M4.93 4.93 19.07 19.07"/></svg>
                  Voto nulo
                </div>
                <div className="text-xs text-gray-500 mt-2">Número inexistente. CORRIGE ou CONFIRMA.</div>
              </motion.div>
            )}

            {mode === "blank" && (
              <motion.div
                key="blank"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="mt-2"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-urna-yellow/15 border border-urna-yellow/30 text-urna-yellow rounded-lg text-sm uppercase tracking-wider font-bold">
                  Voto em branco
                </div>
                <div className="text-xs text-gray-500 mt-2">Pressione CONFIRMA para registrar.</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="w-36 h-44 rounded-xl overflow-hidden border border-white/10 flex-shrink-0 bg-white/5 shadow-lg">
          <AnimatePresence mode="wait">
            {candidate && mode !== "blank" ? (
              <motion.img
                key={candidate.id}
                src={candidate.photoUrl}
                alt={candidate.ballotName}
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="w-full h-full object-cover"
              />
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full h-full flex items-center justify-center text-gray-600"
              >
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-white/5 text-[11px] text-gray-500">
        <span className="text-gray-300 font-semibold">CORRIGE</span> limpa{" "}
        {allowBlank && <>· <span className="text-gray-300 font-semibold">BRANCO</span> envia em branco </>}
        · <span className="text-gray-300 font-semibold">CONFIRMA</span> finaliza
      </div>
    </div>
  );
}
