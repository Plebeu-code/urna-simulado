"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import { CepInput } from "@/components/CepInput";
import type { ViaCepAddress } from "@/lib/cep";

const UFS = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];

function toLocalInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function NovaEleicaoPage() {
  const router = useRouter();
  const now = new Date();
  const endDefault = new Date(now.getTime() + 60 * 60 * 1000);

  const [form, setForm] = useState({
    title: "",
    description: "",
    cargo: "",
    escopo: "nacional" as "nacional" | "uf" | "cidade",
    cep: "",
    uf: "SP",
    cidade: "",
    startsAt: toLocalInputValue(now),
    endsAt: toLocalInputValue(endDefault),
    allowBlank: true,
    numberLen: 2,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const onCepResolve = useCallback((addr: ViaCepAddress) => {
    setForm((f) => ({ ...f, uf: addr.uf, cidade: addr.cidade }));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || undefined,
        cargo: form.cargo,
        uf: form.escopo === "nacional" ? null : form.uf,
        cidade: form.escopo === "cidade" ? form.cidade : null,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        allowBlank: form.allowBlank,
        numberLen: form.numberLen,
      };
      const res = await fetch("/api/eleicoes", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha ao criar");
        return;
      }
      router.push(`/admin/eleicoes/${data.election.id}/candidatos`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <Link href="/admin/eleicoes" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-4 transition">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          voltar para eleições
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Nova eleição</h1>
        <p className="text-sm text-gray-400 mt-1">Configure os parâmetros — você adicionará candidatos no próximo passo.</p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        onSubmit={handleSubmit}
        className="glass rounded-3xl p-7 space-y-5"
      >
        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5">{error}</motion.div>
        )}

        <div>
          <label className="block text-sm text-gray-300 mb-1.5 font-medium">Título <span className="text-urna-red">*</span></label>
          <input required value={form.title} onChange={(e) => update("title", e.target.value)} className="input-base" placeholder="Ex: Presidente da Turma 2026" />
        </div>

        <div>
          <label className="block text-sm text-gray-300 mb-1.5 font-medium">Cargo <span className="text-urna-red">*</span></label>
          <input required value={form.cargo} onChange={(e) => update("cargo", e.target.value)} className="input-base" placeholder="Ex: Presidente" />
        </div>

        <div>
          <label className="block text-sm text-gray-300 mb-1.5 font-medium">Descrição (opcional)</label>
          <textarea rows={2} value={form.description} onChange={(e) => update("description", e.target.value)} className="input-base resize-y" />
        </div>

        <div className="pt-4 border-t border-white/5">
          <p className="text-xs uppercase tracking-widest text-urna-accent/70 mb-3 font-semibold">Escopo geográfico</p>
          <div className="grid grid-cols-3 gap-2">
            {([
              { k: "nacional", label: "Nacional" },
              { k: "uf", label: "Por UF" },
              { k: "cidade", label: "Por cidade" },
            ] as const).map(({ k, label }) => (
              <button
                type="button"
                key={k}
                onClick={() => update("escopo", k)}
                className={`px-3 py-2.5 rounded-xl text-sm font-medium transition border ${
                  form.escopo === k
                    ? "bg-urna-accent/20 border-urna-accent/50 text-white"
                    : "bg-white/[0.03] border-white/10 text-gray-400 hover:text-white hover:border-white/20"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {form.escopo === "cidade" && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 overflow-hidden">
              <CepInput
                value={form.cep}
                onChange={(v) => update("cep", v)}
                onResolve={onCepResolve}
                label="CEP da cidade alvo"
                required
              />
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">UF</label>
                  <input readOnly value={form.uf} className="input-base opacity-80" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs text-gray-400 mb-1">Cidade</label>
                  <input required value={form.cidade} onChange={(e) => update("cidade", e.target.value)} className="input-base" />
                </div>
              </div>
            </motion.div>
          )}

          {form.escopo === "uf" && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 overflow-hidden">
              <label className="block text-xs text-gray-400 mb-1">UF alvo</label>
              <select value={form.uf} onChange={(e) => update("uf", e.target.value)} className="input-base">
                {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </motion.div>
          )}
        </div>

        <div className="pt-4 border-t border-white/5">
          <p className="text-xs uppercase tracking-widest text-urna-accent/70 mb-3 font-semibold">Período</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-300 mb-1.5 font-medium">Início</label>
              <input type="datetime-local" required value={form.startsAt} onChange={(e) => update("startsAt", e.target.value)} className="input-base" />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1.5 font-medium">Término</label>
              <input type="datetime-local" required value={form.endsAt} onChange={(e) => update("endsAt", e.target.value)} className="input-base" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/5">
          <div>
            <label className="block text-sm text-gray-300 mb-1.5 font-medium">Dígitos do número</label>
            <input type="number" min={1} max={6} value={form.numberLen} onChange={(e) => update("numberLen", Number(e.target.value))} className="input-base" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-3 text-sm cursor-pointer select-none">
              <span className={`relative inline-flex items-center w-10 h-6 rounded-full transition ${form.allowBlank ? "bg-urna-accent" : "bg-white/10"}`}>
                <input type="checkbox" checked={form.allowBlank} onChange={(e) => update("allowBlank", e.target.checked)} className="sr-only" />
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${form.allowBlank ? "translate-x-4" : ""}`} />
              </span>
              Permitir voto em branco
            </label>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
          {loading ? (
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> Criando...</span>
          ) : (
            <>Criar e adicionar candidatos
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
            </>
          )}
        </button>
      </motion.form>
    </div>
  );
}
