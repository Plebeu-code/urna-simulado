"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CepInput } from "@/components/CepInput";
import { FotoUploader } from "@/components/FotoUploader";
import type { ViaCepAddress } from "@/lib/cep";

interface Initial {
  name: string;
  email: string;
  cpf: string;
  cep: string;
  uf: string;
  cidade: string;
  bairro: string;
  logradouro: string;
  photoUrl: string | null;
  bio: string;
}

interface Props {
  id: string;
  initial: Initial;
  hasActiveCandidacies: boolean;
  hasVotes: boolean;
}

function formatCpf(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function CandidatoEditor({ id, initial, hasActiveCandidacies, hasVotes }: Props) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function update<K extends keyof Initial>(k: K, v: Initial[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const onCepResolve = useCallback((addr: ViaCepAddress) => {
    setForm((f) => ({ ...f, uf: addr.uf, cidade: addr.cidade, bairro: addr.bairro, logradouro: addr.logradouro }));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/candidatos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha ao salvar");
        return;
      }
      setInfo("Candidato atualizado.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!confirm("Excluir este candidato? A ação é irreversível.")) return;
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/candidatos/${id}`, {
        method: "DELETE",
        headers: { "x-requested-with": "fetch" },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Falha ao excluir");
        return;
      }
      router.push("/admin/candidatos");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const canDelete = !hasActiveCandidacies && !hasVotes;

  return (
    <form onSubmit={save} className="glass rounded-3xl p-7 space-y-5">
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5">{error}</motion.div>
        )}
        {info && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-urna-green/10 border border-urna-green/30 text-green-200 text-sm rounded-xl px-3.5 py-2.5">{info}</motion.div>
        )}
      </AnimatePresence>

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
      </div>

      <div className="flex gap-3 pt-4 border-t border-white/5">
        <button type="submit" disabled={saving} className="btn-primary flex-1 py-2.5">
          {saving ? (
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> Salvando...</span>
          ) : (
            "Salvar alterações"
          )}
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={!canDelete || deleting}
          title={
            hasVotes
              ? "Candidato tem votos registrados"
              : hasActiveCandidacies
              ? "Candidato tem candidaturas em eleições abertas/encerradas"
              : undefined
          }
          className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-urna-red/15 text-urna-red border border-urna-red/25 hover:bg-urna-red/25 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          {deleting ? "Excluindo..." : "Excluir"}
        </button>
      </div>
      {!canDelete && (
        <p className="text-xs text-gray-500">
          Exclusão bloqueada: {hasVotes ? "tem votos registrados" : "tem candidaturas em eleições abertas ou encerradas"}.
        </p>
      )}
    </form>
  );
}
