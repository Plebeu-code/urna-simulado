"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";

// ─── Componente de auditoria ──────────────────────────────────────────────────
function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="flex flex-col gap-1">
      <span className="text-gray-500 text-[11px] uppercase tracking-wider">{label}</span>
      <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2.5">
        <span className="text-urna-accent font-mono text-xs break-all flex-1">{value}</span>
        <button
          onClick={copy}
          className="shrink-0 text-gray-400 hover:text-white transition ml-1"
          title="Copiar"
        >
          {copied ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 text-urna-green">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
              <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

function AuditBlock({ contractAddress, electionIdBytes32 }: { contractAddress?: string; electionIdBytes32?: string }) {
  const explorerUrl = process.env.NEXT_PUBLIC_EXPLORER_URL;
  const isLocal = !explorerUrl;

  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <h3 className="font-semibold flex items-center gap-2 text-sm">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-urna-accent">
          <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
        Dados para Auditoria Independente
      </h3>

      {contractAddress && <CopyField label="Endereço do contrato" value={contractAddress} />}
      {electionIdBytes32 && <CopyField label="ID da eleição (bytes32)" value={electionIdBytes32} />}

      {/* Link direto para o explorador */}
      {contractAddress && !isLocal && (
        <a
          href={`${explorerUrl}/address/${contractAddress}#readContract`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-urna-accent/30 text-urna-accent text-sm font-medium hover:bg-urna-accent/10 transition"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
          </svg>
          Abrir contrato no Etherscan
        </a>
      )}

      {/* Instruções para rede local */}
      {isLocal && (
        <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-4 space-y-2">
          <p className="text-xs text-amber-400 font-medium">Rede local (Hardhat)</p>
          <p className="text-xs text-gray-400 leading-relaxed">
            Para auditar diretamente via terminal, rode:
          </p>
          <div className="bg-black/30 rounded-lg p-3 font-mono text-[11px] text-gray-300 space-y-1">
            <p className="text-gray-500"># No diretório do projeto:</p>
            <p>cd blockchain</p>
            <p>npx hardhat console --network localhost</p>
            <p className="text-gray-500 mt-2"># No console Hardhat:</p>
            <p>{`const c = await ethers.getContractAt("VotingSystem", "${contractAddress ?? "<endereço>"}")`}</p>
            <p>{`await c.getTotalVotes("${electionIdBytes32 ?? "<bytes32>"}")`}</p>
          </div>
        </div>
      )}

      <p className="text-[11px] text-gray-600 leading-relaxed">
        Os dados acima permitem que qualquer pessoa verifique os votos diretamente no smart contract, sem depender deste servidor.
      </p>
    </div>
  );
}

interface CandidateResult {
  id: string;
  number: number;
  name: string;
  party: string | null;
  votes: number;
  percentage: number;
}

interface BlockchainData {
  registered: boolean;
  message?: string;
  election?: {
    id: string;
    title: string;
    cargo: string;
    isOpen: boolean;
    createdAt: string;
  };
  results?: {
    candidates: CandidateResult[];
    blank: number;
    null: number;
    total: number;
  };
  integrity?: {
    onChain: number;
    offChain: number;
    match: boolean;
  };
  contractAddress?: string;
  electionIdBytes32?: string;
}

export default function VerificarPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<BlockchainData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/eleicoes/${id}/blockchain`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError("Não foi possível conectar à blockchain."))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <main className="min-h-screen">
      {/* Header */}
      <div className="max-w-4xl mx-auto px-6 py-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-urna-accent to-urna-accent-2 shadow-glow">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <rect x="4" y="7" width="16" height="13" rx="2" />
              <path d="M8 7V5a4 4 0 0 1 8 0v2" />
              <path d="M10 14l2 2 4-4" />
            </svg>
          </span>
          <span className="font-semibold text-sm tracking-tight text-white">Urna Simulado</span>
        </Link>

        <span className="flex items-center gap-2 px-3 py-1.5 glass rounded-full text-xs font-medium text-urna-accent">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          Verificação On-Chain
        </span>
      </div>

      <div className="max-w-4xl mx-auto px-6 pb-16">
        {/* Título */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-3">
            Resultado <span className="gradient-text">Verificável</span>
          </h1>
          <p className="text-gray-400 text-sm max-w-xl mx-auto">
            Estes resultados estão registrados na blockchain Ethereum e não podem ser alterados.
            Qualquer pessoa pode auditá-los independentemente.
          </p>
        </motion.div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center gap-4 py-20 text-gray-400">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="w-8 h-8 border-2 border-urna-accent border-t-transparent rounded-full"
            />
            <span className="text-sm">Consultando a blockchain...</span>
          </div>
        )}

        {/* Erro */}
        {error && (
          <div className="glass rounded-2xl p-6 border border-red-500/20 text-center text-red-400">
            {error}
          </div>
        )}

        {/* Não registrado */}
        {!loading && data && !data.registered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass rounded-2xl p-8 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center mx-auto mb-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-yellow-400">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            </div>
            <p className="text-gray-300">{data.message}</p>
          </motion.div>
        )}

        {/* Dados on-chain */}
        {!loading && data?.registered && data.election && data.results && data.integrity && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-5"
          >
            {/* Info da eleição */}
            <div className="glass rounded-2xl p-6">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">{data.election.cargo}</p>
                  <h2 className="text-xl font-bold">{data.election.title}</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Registrado em: {new Date(data.election.createdAt).toLocaleString("pt-BR")}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${data.election.isOpen ? "bg-urna-green/10 text-urna-green" : "bg-gray-500/10 text-gray-400"}`}>
                  {data.election.isOpen ? "Aberta" : "Encerrada"}
                </span>
              </div>
            </div>

            {/* Integridade */}
            <div className={`glass rounded-2xl p-5 border ${data.integrity.match ? "border-urna-green/20" : "border-red-500/30"}`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${data.integrity.match ? "bg-urna-green/10" : "bg-red-500/10"}`}>
                  {data.integrity.match ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-urna-green">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-red-400">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  )}
                </div>
                <div>
                  <p className={`text-sm font-medium ${data.integrity.match ? "text-urna-green" : "text-red-400"}`}>
                    {data.integrity.match ? "Integridade confirmada" : "Inconsistência detectada"}
                  </p>
                  <p className="text-xs text-gray-500">
                    Blockchain: {data.integrity.onChain} voto(s) · Banco de dados: {data.integrity.offChain} voto(s)
                  </p>
                </div>
              </div>
            </div>

            {/* Resultados */}
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold">Resultado dos votos</h3>
                <span className="text-xs text-gray-400">{data.results.total} votos totais</span>
              </div>

              <div className="space-y-4">
                {data.results.candidates.map((c, i) => (
                  <div key={c.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold font-mono">
                          {c.number.toString().padStart(2, "0")}
                        </span>
                        <div>
                          <p className="text-sm font-medium">{c.name}</p>
                          {c.party && <p className="text-xs text-gray-500">{c.party}</p>}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold">{c.votes}</span>
                        <span className="text-xs text-gray-400 ml-1.5">{c.percentage}%</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${c.percentage}%` }}
                        transition={{ duration: 0.8, delay: i * 0.1, ease: "easeOut" }}
                        className={`h-full rounded-full ${i === 0 ? "bg-gradient-to-r from-urna-accent to-urna-accent-2" : "bg-white/20"}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Brancos e Nulos */}
              <div className="mt-5 pt-5 border-t border-white/5 grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-xs text-gray-400 mb-1">Votos em Branco</p>
                  <p className="text-xl font-bold">{data.results.blank}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-400 mb-1">Votos Nulos</p>
                  <p className="text-xl font-bold">{data.results.null}</p>
                </div>
              </div>
            </div>

            {/* Dados técnicos para auditoria */}
            <AuditBlock
              contractAddress={data.contractAddress}
              electionIdBytes32={data.electionIdBytes32}
            />
          </motion.div>
        )}
      </div>
    </main>
  );
}
