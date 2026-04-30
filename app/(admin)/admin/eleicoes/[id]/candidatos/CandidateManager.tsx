"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface CandidateRow {
  id: string;
  number: number;
  ballotName: string;
  party: string | null;
  photoUrl: string;
  userName: string;
  userEmail: string;
}

interface PoolPerson {
  id: string;
  name: string;
  email: string;
  photoUrl: string | null;
  cidade: string;
  uf: string;
  alreadyLinked: boolean;
}

interface Props {
  electionId: string;
  numberLen: number;
  isDraft: boolean;
  initialCandidates: CandidateRow[];
  pool: PoolPerson[];
}

export function CandidateManager({ electionId, numberLen, isDraft, initialCandidates, pool }: Props) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ number: "", ballotName: "", party: "" });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selected = pool.find((p) => p.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pool
      .filter((p) => !p.alreadyLinked)
      .filter((p) =>
        q.length === 0 ||
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q),
      );
  }, [pool, search]);

  function pick(id: string) {
    const person = pool.find((p) => p.id === id);
    if (!person || person.alreadyLinked) return;
    setSelectedId(id);
    setForm((f) => ({
      number: f.number,
      ballotName: person.name.toUpperCase(),
      party: f.party,
    }));
  }

  function reset() {
    setSelectedId(null);
    setForm({ number: "", ballotName: "", party: "" });
    setSearch("");
  }

  async function link(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!selectedId) {
      setError("Selecione uma pessoa candidata");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/eleicoes/${electionId}/candidatos`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify({
          userId: selectedId,
          number: Number(form.number),
          ballotName: form.ballotName,
          party: form.party || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha ao vincular");
        return;
      }
      setInfo("Candidatura vinculada.");
      reset();
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Remover esta candidatura?")) return;
    const res = await fetch(`/api/eleicoes/${electionId}/candidatos/${id}`, {
      method: "DELETE",
      headers: { "x-requested-with": "fetch" },
    });
    if (res.ok) router.refresh();
    else {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Falha ao remover");
    }
  }

  const availableCount = pool.filter((p) => !p.alreadyLinked).length;

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div>
        <h2 className="text-xs uppercase tracking-widest text-urna-accent/70 mb-3 font-semibold">
          Vinculados ({initialCandidates.length})
        </h2>
        {initialCandidates.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white/5 mx-auto mb-3 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
            </div>
            <p className="text-gray-500 text-sm">Nenhuma candidatura nesta eleição ainda.</p>
          </div>
        ) : (
          <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }} className="space-y-3">
            <AnimatePresence>
              {initialCandidates.map((c) => (
                <motion.div
                  key={c.id}
                  layout
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                  exit={{ opacity: 0, x: -40 }}
                  className="glass rounded-2xl p-4 flex items-center gap-4"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.photoUrl} alt={c.ballotName} className="w-14 h-14 rounded-xl object-cover border border-white/10 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-3">
                      <span className="text-xl font-mono font-bold gradient-text">
                        {String(c.number).padStart(numberLen, "0")}
                      </span>
                      <span className="font-semibold truncate">{c.ballotName}</span>
                    </div>
                    <div className="text-xs text-gray-500 truncate mt-0.5">
                      {c.userName} · {c.userEmail}
                      {c.party ? ` · ${c.party}` : ""}
                    </div>
                  </div>
                  {isDraft && (
                    <button
                      onClick={() => remove(c.id)}
                      className="text-urna-red hover:bg-urna-red/10 rounded-lg p-2 transition flex-shrink-0"
                      aria-label="Remover"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {isDraft ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 space-y-4 h-fit sticky top-20">
          <div className="flex items-center justify-between">
            <h2 className="text-xs uppercase tracking-widest text-urna-accent/70 font-semibold">
              Vincular candidato
            </h2>
            <Link href="/admin/candidatos/novo" className="text-[11px] text-urna-accent hover:underline">
              + novo candidato
            </Link>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5">{error}</motion.div>
            )}
            {info && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-urna-accent/10 border border-urna-accent/30 text-blue-200 text-sm rounded-xl px-3.5 py-2.5">{info}</motion.div>
            )}
          </AnimatePresence>

          {pool.length === 0 ? (
            <div className="bg-white/[0.03] border border-white/5 rounded-xl p-6 text-center">
              <p className="text-sm text-gray-400 mb-3">Nenhuma pessoa candidata cadastrada.</p>
              <Link href="/admin/candidatos/novo" className="btn-primary text-sm inline-flex">
                Cadastrar candidato
              </Link>
            </div>
          ) : availableCount === 0 ? (
            <div className="bg-white/[0.03] border border-white/5 rounded-xl p-5 text-center text-sm text-gray-400">
              Todos os candidatos já estão vinculados. <Link href="/admin/candidatos/novo" className="text-urna-accent hover:underline">Cadastre mais</Link>.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Pessoa candidata <span className="text-urna-red">*</span></label>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nome ou e-mail..."
                  className="input-base mb-2"
                />
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {filtered.length === 0 && (
                    <div className="text-xs text-gray-500 text-center py-4">Nenhum resultado.</div>
                  )}
                  {filtered.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => pick(p.id)}
                      className={`w-full text-left flex items-center gap-3 p-2 rounded-xl border transition ${
                        selectedId === p.id
                          ? "bg-urna-accent/15 border-urna-accent/50"
                          : "bg-white/[0.03] border-white/5 hover:bg-white/[0.06]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.photoUrl ?? ""} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-white/10 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{p.name}</div>
                        <div className="text-[11px] text-gray-500 truncate">{p.email} · {p.cidade}/{p.uf}</div>
                      </div>
                      {selectedId === p.id && (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="text-urna-accent flex-shrink-0"><path d="M20 6L9 17l-5-5"/></svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={link} className="pt-4 border-t border-white/5 space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Nº ({numberLen}d) <span className="text-urna-red">*</span></label>
                    <input
                      required
                      type="number"
                      min={0}
                      value={form.number}
                      onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))}
                      className="input-base font-mono"
                      disabled={!selected}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-gray-400 mb-1">Nome na cédula <span className="text-urna-red">*</span></label>
                    <input
                      required
                      value={form.ballotName}
                      onChange={(e) => setForm((f) => ({ ...f, ballotName: e.target.value }))}
                      className="input-base"
                      disabled={!selected}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Partido/Chapa (opcional)</label>
                  <input
                    value={form.party}
                    onChange={(e) => setForm((f) => ({ ...f, party: e.target.value }))}
                    className="input-base"
                    disabled={!selected}
                  />
                </div>

                <button type="submit" disabled={loading || !selected} className="btn-primary w-full py-2.5">
                  {loading ? (
                    <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> Vinculando...</span>
                  ) : (
                    "Vincular candidatura"
                  )}
                </button>
              </form>
            </>
          )}
        </motion.div>
      ) : (
        <div className="glass rounded-2xl p-6 text-sm text-gray-400">
          A eleição não está mais em rascunho — candidatos só podem ser alterados enquanto status é{" "}
          <strong className="text-white">Rascunho</strong>.
        </div>
      )}
    </div>
  );
}
