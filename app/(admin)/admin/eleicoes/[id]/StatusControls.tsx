"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

interface Props {
  id: string;
  status: string;
  canOpen: boolean;
}

export function StatusControls({ id, status, canOpen }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(newStatus: "DRAFT" | "OPEN" | "CLOSED") {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/eleicoes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha ao alterar status");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-5 flex items-center gap-3 flex-wrap">
      <span className="text-xs uppercase tracking-widest text-urna-accent/70 font-semibold">Controles</span>
      <div className="flex gap-2 items-center flex-wrap">
        {status === "DRAFT" && (
          <button
            onClick={() => change("OPEN")}
            disabled={loading || !canOpen}
            title={!canOpen ? "Adicione ao menos 1 candidato" : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-urna-green to-emerald-500 text-white shadow-[0_8px_24px_-8px_rgba(16,185,129,0.5)] disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_12px_30px_-8px_rgba(16,185,129,0.7)] transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l12 8-12 8V4z"/></svg>
            Abrir votação
          </button>
        )}
        {status === "OPEN" && (
          <button
            onClick={() => change("CLOSED")}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-urna-red to-rose-600 text-white shadow-[0_8px_24px_-8px_rgba(239,68,68,0.5)] disabled:opacity-50 hover:shadow-[0_12px_30px_-8px_rgba(239,68,68,0.7)] transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>
            Encerrar
          </button>
        )}
        {status === "CLOSED" && <span className="text-sm text-gray-400">Eleição encerrada — resultado disponível.</span>}
        {error && <span className="text-urna-red text-sm">{error}</span>}
      </div>
    </motion.div>
  );
}
