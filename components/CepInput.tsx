"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchViaCep, formatCep, isValidCepFormat, sanitizeCep, type ViaCepAddress } from "@/lib/cep";

type Props = {
  value: string;
  onChange: (cep: string) => void;
  onResolve: (addr: ViaCepAddress) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
};

export function CepInput({ value, onChange, onResolve, label = "CEP", required, disabled }: Props) {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const clean = sanitizeCep(value);
    if (clean.length !== 8) {
      setStatus("idle");
      return;
    }
    const ctrl = new AbortController();
    abortRef.current?.abort();
    abortRef.current = ctrl;
    setStatus("loading");
    fetchViaCep(clean, ctrl.signal)
      .then((addr) => {
        if (ctrl.signal.aborted) return;
        if (!addr) {
          setStatus("error");
          return;
        }
        setStatus("ok");
        onResolve(addr);
      })
      .catch((e) => {
        if (e?.name === "AbortError") return;
        setStatus("error");
      });
    return () => ctrl.abort();
  }, [value, onResolve]);

  return (
    <div>
      <label className="block text-sm text-gray-300 mb-1.5 font-medium">
        {label} {required && <span className="text-urna-red">*</span>}
      </label>
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          value={formatCep(value)}
          onChange={(e) => onChange(sanitizeCep(e.target.value))}
          disabled={disabled}
          placeholder="00000-000"
          required={required}
          maxLength={9}
          aria-invalid={status === "error"}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 pr-11 outline-none focus:border-urna-accent focus:ring-2 focus:ring-urna-accent/30 transition-all disabled:opacity-60"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {status === "loading" && (
              <motion.span
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="block w-4 h-4 rounded-full border-2 border-urna-accent border-t-transparent animate-spin"
              />
            )}
            {status === "ok" && (
              <motion.span
                key="ok"
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
                className="text-urna-green text-lg"
                aria-label="CEP encontrado"
              >
                ✓
              </motion.span>
            )}
            {status === "error" && (
              <motion.span
                key="error"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="text-urna-red text-lg"
                aria-label="CEP inválido"
              >
                ✕
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
      {status === "error" && isValidCepFormat(value) && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-urna-red mt-1.5"
        >
          CEP não encontrado — verifique e tente novamente.
        </motion.p>
      )}
    </div>
  );
}
