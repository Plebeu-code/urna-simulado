"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { motion } from "framer-motion";

function VerificarEmailInner() {
  const params = useSearchParams();
  const router = useRouter();
  const emailParam = params.get("email") ?? "";
  const [email, setEmail] = useState(emailParam);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function setDigit(i: number, v: string) {
    const only = v.replace(/\D/g, "").slice(0, 1);
    setDigits((prev) => {
      const next = [...prev];
      next[i] = only;
      return next;
    });
    if (only && i < 5) inputs.current[i + 1]?.focus();
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    e.preventDefault();
    const arr = ["", "", "", "", "", ""];
    for (let i = 0; i < text.length; i++) arr[i] = text[i];
    setDigits(arr);
    const focus = Math.min(text.length, 5);
    inputs.current[focus]?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Digite os 6 dígitos");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verificar", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Código inválido");
        return;
      }
      router.push(data.redirect || "/eleicoes");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function reenviar() {
    setError(null);
    setInfo(null);
    const res = await fetch("/api/auth/reenviar-codigo", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
      body: JSON.stringify({ email }),
    });
    if (res.ok) setInfo("Se a conta existir, um novo código foi enviado.");
    else {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Falha ao reenviar");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <form onSubmit={handleSubmit} className="glass rounded-3xl p-8 space-y-6 relative overflow-hidden">
          <div className="absolute -top-24 right-0 w-64 h-64 bg-urna-yellow/20 rounded-full blur-3xl" />

          <div className="relative text-center">
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 220, delay: 0.1 }}
              className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-urna-yellow to-urna-red shadow-[0_0_40px_-10px_rgba(245,158,11,0.6)] mb-4"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7 10-7"/></svg>
            </motion.div>
            <h1 className="text-2xl font-bold tracking-tight">Verificar e-mail</h1>
            <p className="text-sm text-gray-400 mt-1.5">
              Enviamos um código de 6 dígitos para{" "}
              <span className="text-gray-200 font-medium">{email || "seu e-mail"}</span>.
            </p>
          </div>

          {!emailParam && (
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Seu e-mail"
              className="input-base"
            />
          )}

          {error && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5">{error}</motion.div>
          )}
          {info && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="bg-urna-accent/10 border border-urna-accent/30 text-blue-200 text-sm rounded-xl px-3.5 py-2.5">{info}</motion.div>
          )}

          <div className="flex justify-between gap-2" onPaste={handlePaste}>
            {digits.map((d, i) => (
              <motion.input
                key={i}
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => setDigit(i, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" && !digits[i] && i > 0) {
                    inputs.current[i - 1]?.focus();
                  }
                }}
                whileFocus={{ scale: 1.04 }}
                className="w-12 h-14 md:w-14 md:h-16 text-center text-2xl md:text-3xl font-mono font-bold bg-white/5 border border-white/10 rounded-xl outline-none focus:border-urna-accent focus:ring-2 focus:ring-urna-accent/30 transition-all"
              />
            ))}
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Verificando...
              </span>
            ) : (
              "Verificar"
            )}
          </button>

          <div className="text-center text-sm">
            <button type="button" onClick={reenviar} className="text-urna-accent hover:underline font-medium">
              Reenviar código
            </button>
          </div>
        </form>
      </motion.div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Carregando...</div>}>
      <VerificarEmailInner />
    </Suspense>
  );
}
