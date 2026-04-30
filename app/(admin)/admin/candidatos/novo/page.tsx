"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import { CepInput } from "@/components/CepInput";
import { FotoUploader } from "@/components/FotoUploader";
import type { ViaCepAddress } from "@/lib/cep";

function formatCpf(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export default function NovoCandidatoPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    cpf: "",
    cep: "",
    uf: "",
    cidade: "",
    bairro: "",
    logradouro: "",
    photoUrl: null as string | null,
    bio: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const onCepResolve = useCallback((addr: ViaCepAddress) => {
    setForm((f) => ({ ...f, uf: addr.uf, cidade: addr.cidade, bairro: addr.bairro, logradouro: addr.logradouro }));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.photoUrl) {
      setError("Foto é obrigatória");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/candidatos", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha ao cadastrar");
        return;
      }
      router.push("/admin/candidatos");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <Link href="/admin/candidatos" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-4 transition">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          voltar
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Novo candidato</h1>
        <p className="text-sm text-gray-400 mt-1">Pessoa candidata que poderá ser vinculada a eleições.</p>
      </motion.div>

      <motion.form initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} onSubmit={submit} className="glass rounded-3xl p-7 space-y-5">
        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5">{error}</motion.div>
        )}

        <FotoUploader value={form.photoUrl} onChange={(url) => update("photoUrl", url)} required />

        <div>
          <label className="block text-sm text-gray-300 mb-1.5 font-medium">Nome completo <span className="text-urna-red">*</span></label>
          <input required value={form.name} onChange={(e) => update("name", e.target.value)} className="input-base" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm text-gray-300 mb-1.5 font-medium">CPF <span className="text-urna-red">*</span></label>
            <input
              required
              value={formatCpf(form.cpf)}
              onChange={(e) => update("cpf", e.target.value.replace(/\D/g, ""))}
              placeholder="000.000.000-00"
              maxLength={14}
              className="input-base"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5 font-medium">E-mail <span className="text-urna-red">*</span></label>
            <input type="email" required value={form.email} onChange={(e) => update("email", e.target.value)} className="input-base" />
          </div>
        </div>

        <div className="pt-4 border-t border-white/5">
          <p className="text-xs uppercase tracking-widest text-urna-accent/70 mb-3 font-semibold">Endereço</p>
          <CepInput value={form.cep} onChange={(v) => update("cep", v)} onResolve={onCepResolve} required />

          <div className="grid grid-cols-3 gap-3 mt-4">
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

        <div>
          <label className="block text-sm text-gray-300 mb-1.5 font-medium">Bio (opcional)</label>
          <textarea rows={3} maxLength={500} value={form.bio} onChange={(e) => update("bio", e.target.value)} className="input-base resize-y" />
          <p className="text-xs text-gray-500 mt-1">Breve descrição — até 500 caracteres.</p>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? (
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> Cadastrando...</span>
          ) : (
            <>Cadastrar candidato
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
            </>
          )}
        </button>
      </motion.form>
    </div>
  );
}
