"use client";

import { motion } from "framer-motion";

export function TelaFim() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 bg-black flex items-center justify-center z-[60]"
    >
      <motion.div
        initial={{ scale: 0.6, rotate: -2 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.1 }}
        className="text-center"
      >
        <div className="relative">
          <motion.div
            animate={{ opacity: [0.3, 0.9, 0.3] }}
            transition={{ repeat: Infinity, duration: 1.6 }}
            className="absolute inset-0 blur-2xl bg-urna-accent/30"
          />
          <div className="relative text-[180px] md:text-[220px] font-black tracking-widest text-white leading-none font-mono">
            FIM
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-2 text-urna-green text-xs uppercase tracking-[0.4em] font-semibold"
        >
          ✓ Voto registrado
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
