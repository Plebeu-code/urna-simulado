"use client";

import { motion } from "framer-motion";

export type UrnaKey = "CORRIGE" | "BRANCO" | "CONFIRMA" | string;

interface Props {
  onKey: (k: UrnaKey) => void;
  disabled?: boolean;
  allowBlank: boolean;
}

export function Teclado({ onKey, disabled, allowBlank }: Props) {
  const digits = ["1","2","3","4","5","6","7","8","9"];
  return (
    <div className="glass rounded-2xl p-5 select-none">
      <div className="grid grid-cols-3 gap-2.5">
        {digits.map((d, i) => (
          <Key key={d} onClick={() => onKey(d)} disabled={disabled} delay={i * 0.02}>
            {d}
          </Key>
        ))}
        <div />
        <Key onClick={() => onKey("0")} disabled={disabled} delay={0.18}>0</Key>
        <div />
      </div>
      <div className="grid grid-cols-3 gap-2.5 mt-3">
        <ActionKey
          onClick={() => onKey("BRANCO")}
          disabled={disabled || !allowBlank}
          aria-label="Voto em branco"
          className="bg-gradient-to-br from-urna-yellow to-amber-500 text-black shadow-[0_8px_24px_-6px_rgba(245,158,11,0.45)]"
        >
          BRANCO
        </ActionKey>
        <ActionKey
          onClick={() => onKey("CORRIGE")}
          disabled={disabled}
          aria-label="Corrigir"
          className="bg-gradient-to-br from-urna-red to-rose-600 text-white shadow-[0_8px_24px_-6px_rgba(239,68,68,0.45)]"
        >
          CORRIGE
        </ActionKey>
        <ActionKey
          onClick={() => onKey("CONFIRMA")}
          disabled={disabled}
          aria-label="Confirmar voto"
          className="bg-gradient-to-br from-urna-green to-emerald-500 text-white shadow-[0_8px_24px_-6px_rgba(16,185,129,0.5)]"
        >
          CONFIRMA
        </ActionKey>
      </div>
    </div>
  );
}

function Key({
  onClick,
  disabled,
  children,
  delay = 0,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.25 }}
      whileHover={{ y: -1.5 }}
      whileTap={{ scale: 0.93 }}
      onClick={onClick}
      disabled={disabled}
      className="group relative bg-white/[0.04] hover:bg-white/[0.08] active:bg-urna-accent/40 disabled:opacity-40 border border-white/10 hover:border-urna-accent/40 rounded-xl py-5 text-2xl font-mono font-bold transition-colors"
    >
      {children}
      <span className="absolute inset-0 rounded-xl opacity-0 group-active:opacity-100 urna-bip pointer-events-none" />
    </motion.button>
  );
}

function ActionKey({
  onClick,
  disabled,
  children,
  className,
  ...rest
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      disabled={disabled}
      className={`font-bold py-4 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
