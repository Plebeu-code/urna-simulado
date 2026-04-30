"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useMetaMask } from "@/lib/use-metamask";

// ─── Ícone MetaMask (fox SVG simplificado) ────────────────────────────────────
function MetaMaskIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <path d="M35 5L22.5 14.2l2.3-5.4L35 5z" fill="#E2761B" stroke="#E2761B" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5 5l12.4 9.3-2.2-5.5L5 5z" fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M30.2 27.2l-3.3 5.1 7.1 2 2-7-5.8-.1z" fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M3.9 27.3l2 7 7.1-2-3.3-5.1-5.8.1z" fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M12.6 19.2l-1.9 2.9 6.8.3-.2-7.3-4.7 4.1z" fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M27.4 19.2l-4.8-4.2-.2 7.4 6.8-.3-1.8-2.9z" fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M13 32.3l4.1-2-3.5-2.8-.6 4.8z" fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M22.9 30.3l4.1 2-.6-4.8-3.5 2.8z" fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// ─── Status labels ─────────────────────────────────────────────────────────────
const statusLabel: Record<string, string> = {
  connecting: "Abrindo MetaMask...",
  signing: "Aguardando assinatura...",
  verifying: "Verificando na blockchain...",
  done: "Autenticado!",
};

export default function LoginPage() {
  const router = useRouter();
  const { status, address, error, isInstalled, connect, reset } = useMetaMask();
  const [showAdminForm, setShowAdminForm] = useState(false);

  // ── Fluxo MetaMask ────────────────────────────────────────────────────────
  async function handleConnect() {
    const result = await connect();
    if (result.ok && result.redirect) {
      router.push(result.redirect);
      router.refresh();
    }
    if (result.ok && result.needsProfile) {
      router.push("/cadastro?wallet=1");
    }
  }

  const isLoading = ["connecting", "signing", "verifying"].includes(status);

  // ── Formulário admin (email + senha) ──────────────────────────────────────
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setAdminError(null);
    setAdminLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminError(data.error || "Credenciais inválidas");
        return;
      }
      router.push(data.redirect);
      router.refresh();
    } finally {
      setAdminLoading(false);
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
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-5 transition">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          voltar
        </Link>

        <div className="glass rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-urna-accent/20 rounded-full blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="relative text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 shadow-lg mb-4">
              <MetaMaskIcon className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Entrar com MetaMask</h1>
            <p className="text-sm text-gray-400 mt-1">
              Conecte sua carteira Ethereum para votar
            </p>
          </div>

          {/* Erro */}
          <AnimatePresence>
            {(error || status === "error") && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-5 bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <span>{error}</span>
                <button onClick={reset} className="text-red-300 hover:text-white shrink-0 text-xs underline">
                  tentar novamente
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Status de progresso */}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mb-5 flex items-center gap-3 glass rounded-xl px-4 py-3 border border-urna-accent/20"
              >
                <span className="w-4 h-4 rounded-full border-2 border-urna-accent border-t-transparent animate-spin shrink-0" />
                <span className="text-sm text-gray-300">{statusLabel[status]}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Endereço conectado */}
          <AnimatePresence>
            {address && status !== "error" && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 flex items-center gap-2.5 glass rounded-xl px-4 py-3 border border-urna-green/20"
              >
                <span className="w-2 h-2 rounded-full bg-urna-green shrink-0" />
                <span className="text-xs font-mono text-gray-300 truncate">{address}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Botão principal */}
          {!isInstalled ? (
            <a
              href="https://metamask.io/download/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-3"
            >
              <MetaMaskIcon className="w-5 h-5" />
              Instalar MetaMask
            </a>
          ) : (
            <button
              onClick={handleConnect}
              disabled={isLoading || status === "done"}
              className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-3 disabled:opacity-60"
            >
              {isLoading ? (
                <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : (
                <MetaMaskIcon className="w-5 h-5" />
              )}
              {isLoading ? statusLabel[status] : "Conectar MetaMask"}
            </button>
          )}

          {/* Como funciona */}
          <div className="mt-6 space-y-2.5">
            {[
              { n: "1", t: "Conecte sua carteira", d: "Selecione a conta MetaMask" },
              { n: "2", t: "Assine a mensagem", d: "Sem custo — nenhuma transação" },
              { n: "3", t: "Acesse a urna", d: "Identidade verificada on-chain" },
            ].map((s) => (
              <div key={s.n} className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-bold text-gray-400 shrink-0">
                  {s.n}
                </span>
                <div>
                  <span className="text-xs font-medium text-gray-300">{s.t}</span>
                  <span className="text-xs text-gray-500"> — {s.d}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-white/5 text-center text-sm text-gray-500">
            Primeira vez?{" "}
            <Link href="/cadastro" className="text-urna-accent font-medium hover:underline">
              Criar perfil de eleitor
            </Link>
          </div>

          {/* Acesso admin (discreto) */}
          <div className="mt-4 text-center">
            <button
              onClick={() => setShowAdminForm((v) => !v)}
              className="text-xs text-gray-600 hover:text-gray-400 transition"
            >
              Área administrativa
            </button>
          </div>

          <AnimatePresence>
            {showAdminForm && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAdminLogin}
                className="mt-4 space-y-3 overflow-hidden"
              >
                {adminError && (
                  <p className="text-xs text-red-400 text-center">{adminError}</p>
                )}
                <input
                  type="email"
                  required
                  placeholder="e-mail admin"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-base text-sm"
                />
                <input
                  type="password"
                  required
                  placeholder="senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-base text-sm"
                />
                <button
                  type="submit"
                  disabled={adminLoading}
                  className="btn-ghost w-full py-2 text-sm"
                >
                  {adminLoading ? "Entrando..." : "Entrar como admin"}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </main>
  );
}
