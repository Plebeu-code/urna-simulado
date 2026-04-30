import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { voterHashFor } from "@/lib/vote-hash";
import { FadeIn } from "@/components/ui/Motion";

export default async function ComprovantePage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const election = await prisma.election.findUnique({ where: { id: params.id } });
  if (!election) notFound();

  const hash = voterHashFor(session.userId, election.id);
  const vote = await prisma.vote.findUnique({
    where: { electionId_voterHash: { electionId: election.id, voterHash: hash } },
  });

  if (!vote) {
    return (
      <div className="max-w-xl mx-auto glass rounded-3xl p-10 text-center">
        <h1 className="text-xl font-bold mb-2">Nenhum voto registrado</h1>
        <p className="text-gray-400 mb-4">Você ainda não votou nesta eleição.</p>
        <Link href={`/eleicoes/${election.id}/votar`} className="btn-primary inline-flex">
          Votar agora
        </Link>
      </div>
    );
  }

  const codigo = vote.id.slice(-10).toUpperCase();
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
  const shortTx = vote.txHash
    ? `${vote.txHash.slice(0, 10)}...${vote.txHash.slice(-8)}`
    : null;

  return (
    <div className="max-w-xl mx-auto">
      <FadeIn>
        <div className="relative glass rounded-3xl p-8 space-y-6 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-56 h-56 bg-urna-green/25 rounded-full blur-3xl" />

          {/* Header */}
          <div className="relative text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-urna-green to-emerald-500 shadow-[0_0_40px_-8px_rgba(16,185,129,0.7)] mb-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7"><path d="M20 6L9 17l-5-5"/></svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Voto registrado</h1>
            <p className="text-gray-400 text-sm mt-1.5 leading-relaxed">
              Registrado na blockchain. Seu voto é protegido por hash criptográfico — nem o sistema consegue associá-lo à sua identidade.
            </p>
          </div>

          {/* Código do comprovante */}
          <div className="relative urna-screen rounded-2xl p-6 text-center">
            <div className="text-[10px] uppercase tracking-[0.3em] text-urna-accent/70 mb-1 font-mono">Código do comprovante</div>
            <div className="font-mono text-2xl md:text-3xl tracking-[0.35em] gradient-text font-bold">{codigo}</div>
            <div className="mt-3 flex justify-center">
              <svg width="160" height="32" viewBox="0 0 160 32" className="opacity-60">
                {Array.from({ length: 48 }).map((_, i) => (
                  <rect key={i} x={i * 3.3} y={2} width={1 + ((i * 7) % 3)} height={28} fill="#e2e8f0" />
                ))}
              </svg>
            </div>
          </div>

          {/* Dados da eleição */}
          <dl className="text-sm space-y-3 divide-y divide-white/5">
            <div className="flex justify-between pt-1">
              <dt className="text-gray-500">Eleição</dt>
              <dd className="text-right text-gray-200 font-medium">{election.title}</dd>
            </div>
            <div className="flex justify-between pt-3">
              <dt className="text-gray-500">Cargo</dt>
              <dd className="text-right text-gray-200">{election.cargo}</dd>
            </div>
            <div className="flex justify-between pt-3">
              <dt className="text-gray-500">Data / hora</dt>
              <dd className="text-right text-gray-200 tabular-nums">
                {new Date(vote.votedAt).toLocaleString("pt-BR")}
              </dd>
            </div>
          </dl>

          {/* Bloco blockchain */}
          <div className="rounded-2xl border border-urna-accent/20 bg-urna-accent/5 p-5 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              {/* Ethereum diamond icon */}
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-urna-accent" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L4 12l8 10 8-10L12 2z"/>
                <path d="M4 12l8 4 8-4"/>
              </svg>
              <span className="text-xs font-semibold uppercase tracking-widest text-urna-accent/80">
                Registro on-chain
              </span>
              {vote.txHash ? (
                <span className="ml-auto flex items-center gap-1 text-[10px] text-urna-green font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-urna-green" />
                  Confirmado
                </span>
              ) : (
                <span className="ml-auto flex items-center gap-1 text-[10px] text-amber-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Pendente
                </span>
              )}
            </div>

            <dl className="text-xs space-y-2.5 divide-y divide-white/5">
              {vote.txHash && (
                <div className="flex justify-between items-center pt-1">
                  <dt className="text-gray-500">Tx Hash</dt>
                  <dd className="font-mono text-gray-300 text-right">{shortTx}</dd>
                </div>
              )}
              {vote.blockNumber && (
                <div className="flex justify-between items-center pt-2">
                  <dt className="text-gray-500">Bloco</dt>
                  <dd className="font-mono text-gray-300">#{vote.blockNumber}</dd>
                </div>
              )}
              {contractAddress && (
                <div className="flex justify-between items-center pt-2">
                  <dt className="text-gray-500">Contrato</dt>
                  <dd className="font-mono text-gray-400">
                    {contractAddress.slice(0, 8)}...{contractAddress.slice(-6)}
                  </dd>
                </div>
              )}
              {!vote.txHash && (
                <p className="pt-2 text-amber-400/80 text-[11px] leading-relaxed">
                  A transação está sendo minerada. Recarregue em alguns segundos para ver o hash.
                </p>
              )}
            </dl>
          </div>

          {/* Ações */}
          <div className="flex flex-col gap-2">
            <Link
              href={`/verificar/${election.id}`}
              className="btn-ghost w-full py-2.5 text-sm flex items-center justify-center gap-2"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              Verificar resultado on-chain
            </Link>
            <Link href="/eleicoes" className="btn-primary w-full py-2.5 text-sm">
              Voltar para eleições
            </Link>
          </div>
        </div>
      </FadeIn>
    </div>
  );
}
