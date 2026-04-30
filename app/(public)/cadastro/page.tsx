"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CepInput } from "@/components/CepInput";
import type { ViaCepAddress } from "@/lib/cep";
import { useMetaMask } from "@/lib/use-metamask";

// ─── MetaMask fox icon ────────────────────────────────────────────────────────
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

function formatCpf(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

const connectingLabels: Record<string, string> = {
  connecting: "Abrindo MetaMask...",
  signing: "Aguardando assinatura...",
  verifying: "Verificando na blockchain...",
  registering: "Criando seu perfil...",
};

export default function CadastroPage() {
  const router = useRouter();
  const { status, address, error, isInstalled, connect, register, reset } = useMetaMask();

  // step 1 = conectar carteira, step 2 = preencher perfil
  const [step, setStep] = useState<1 | 2>(1);

  const [form, setForm] = useState({
    name: "",
    cpf: "",
    cep: "",
    uf: "",
    cidade: "",
    bairro: "",
    logradouro: "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  function update<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const onCepResolve = useCallback((addr: ViaCepAddress) => {
    setForm((f) => ({
      ...f,
      uf: addr.uf,
      cidade: addr.cidade,
      bairro: addr.bairro || f.bairro,
      logradouro: addr.logradouro || f.logradouro,
    }));
  }, []);

  const isConnecting = ["connecting", "signing", "verifying"].includes(status);
  const isRegistering = status === "registering";

  async function handleConnect() {
    const result = await connect();
    if (result.ok && result.redirect) {
      // Wallet already has an account — go to dashboard
      router.push(result.redirect);
      router.refresh();
      return;
    }
    if (result.ok && result.needsProfile) {
      setStep(2);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const rawCpf = form.cpf.replace(/\D/g, "");
    if (rawCpf.length !== 11) {
      setFormError("CPF deve ter 11 dígitos");
      return;
    }
    if (!form.uf || !form.cidade) {
      setFormError("Preencha o CEP para obter UF e cidade");
      return;
    }

    const result = await register({
      name: form.name,
      cpf: rawCpf,
      uf: form.uf,
      cidade: form.cidade,
      cep: form.cep || undefined,
      bairro: form.bairro || undefined,
      logradouro: form.logradouro || undefined,
    });

    if (result.ok && result.redirect) {
      router.push(result.redirect);
      router.refresh();
    } else if (!result.ok) {
      setFormError(result.error || "Falha no cadastro");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 py-12">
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
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-urna-accent-2/20 rounded-full blur-3xl pointer-events-none" />

          {/* Steps indicator */}
          <div className="relative flex items-center justify-center gap-2 mb-7">
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  step === n
                    ? "bg-urna-accent text-black"
                    : step > n
                    ? "bg-urna-green/80 text-white"
                    : "bg-white/5 border border-white/10 text-gray-500"
                }`}>
                  {step > n ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  ) : n}
                </div>
                {n < 2 && <div className={`w-8 h-px ${step > n ? "bg-urna-green/60" : "bg-white/10"}`} />}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* ── Step 1: Connect wallet ── */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
              >
                <div className="text-center mb-7">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 shadow-lg mb-4">
                    <MetaMaskIcon className="w-8 h-8" />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight">Criar perfil de eleitor</h1>
                  <p className="text-sm text-gray-400 mt-1">
                    Conecte sua carteira MetaMask para começar
                  </p>
                </div>

                {/* Error */}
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

                {/* Progress */}
                <AnimatePresence>
                  {isConnecting && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="mb-5 flex items-center gap-3 glass rounded-xl px-4 py-3 border border-urna-accent/20"
                    >
                      <span className="w-4 h-4 rounded-full border-2 border-urna-accent border-t-transparent animate-spin shrink-0" />
                      <span className="text-sm text-gray-300">{connectingLabels[status]}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Connected address */}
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
                    disabled={isConnecting}
                    className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-3 disabled:opacity-60"
                  >
                    {isConnecting ? (
                      <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    ) : (
                      <MetaMaskIcon className="w-5 h-5" />
                    )}
                    {isConnecting ? connectingLabels[status] : "Conectar MetaMask"}
                  </button>
                )}

                <div className="mt-6 pt-5 border-t border-white/5 text-center text-sm text-gray-500">
                  Já tem perfil?{" "}
                  <Link href="/login" className="text-urna-accent font-medium hover:underline">
                    Entrar
                  </Link>
                </div>
              </motion.div>
            )}

            {/* ── Step 2: Fill profile ── */}
            {step === 2 && (
              <motion.form
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleRegister}
                className="space-y-4"
              >
                <div className="text-center mb-6">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-urna-green to-urna-accent shadow-glow mb-4">
                    <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight">Completar perfil</h2>
                  <p className="text-sm text-gray-400 mt-1">
                    Carteira conectada. Preencha seus dados.
                  </p>
                  {address && (
                    <p className="text-xs font-mono text-gray-500 mt-2 truncate">{address}</p>
                  )}
                </div>

                {/* Errors */}
                <AnimatePresence>
                  {(formError || error) && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5"
                    >
                      {formError || error}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Progress */}
                <AnimatePresence>
                  {(isConnecting || isRegistering) && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-3 glass rounded-xl px-4 py-3 border border-urna-accent/20"
                    >
                      <span className="w-4 h-4 rounded-full border-2 border-urna-accent border-t-transparent animate-spin shrink-0" />
                      <span className="text-sm text-gray-300">{connectingLabels[status] || "Processando..."}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <label className="block text-sm text-gray-300 mb-1.5 font-medium">
                    Nome completo <span className="text-urna-red">*</span>
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    className="input-base"
                    placeholder="Seu nome completo"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-300 mb-1.5 font-medium">
                    CPF <span className="text-urna-red">*</span>
                  </label>
                  <input
                    required
                    value={formatCpf(form.cpf)}
                    onChange={(e) => update("cpf", e.target.value.replace(/\D/g, ""))}
                    placeholder="000.000.000-00"
                    maxLength={14}
                    className="input-base"
                  />
                </div>

                <div className="pt-3 border-t border-white/5">
                  <p className="text-xs uppercase tracking-widest text-urna-accent/70 mb-3 font-semibold">Endereço</p>
                  <CepInput
                    value={form.cep}
                    onChange={(v) => update("cep", v)}
                    onResolve={onCepResolve}
                    required
                  />

                  <div className="grid grid-cols-3 gap-3 mt-3">
                    <div>
                      <label className="block text-sm text-gray-300 mb-1.5 font-medium">UF</label>
                      <input readOnly value={form.uf} className="input-base opacity-80" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm text-gray-300 mb-1.5 font-medium">Cidade</label>
                      <input readOnly value={form.cidade} className="input-base opacity-80" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block text-sm text-gray-300 mb-1.5 font-medium">Bairro</label>
                      <input value={form.bairro} onChange={(e) => update("bairro", e.target.value)} className="input-base" />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-1.5 font-medium">Logradouro</label>
                      <input value={form.logradouro} onChange={(e) => update("logradouro", e.target.value)} className="input-base" />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isConnecting || isRegistering}
                  className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isRegistering ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      Criando perfil...
                    </>
                  ) : (
                    <>
                      Criar perfil e entrar
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-gray-500 pt-1">
                  Ao criar o perfil, você assina uma mensagem com sua carteira — sem custo de gas.
                </p>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </main>
  );
}
