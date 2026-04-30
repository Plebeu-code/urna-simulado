import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CandidatoEditor } from "./CandidatoEditor";
import { FadeIn } from "@/components/ui/Motion";

const statusCfg: Record<string, { label: string; cls: string; dot: string }> = {
  DRAFT: { label: "Rascunho", cls: "bg-gray-500/15 text-gray-300 border-gray-500/20", dot: "bg-gray-400" },
  OPEN: { label: "Aberta", cls: "bg-urna-green/15 text-urna-green border-urna-green/30", dot: "bg-urna-green" },
  CLOSED: { label: "Encerrada", cls: "bg-urna-red/10 text-red-300 border-urna-red/25", dot: "bg-urna-red" },
};

export default async function CandidatoDetalhePage({ params }: { params: { id: string } }) {
  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      candidatures: {
        include: {
          election: {
            select: { id: true, title: true, cargo: true, status: true, numberLen: true },
          },
          _count: { select: { votes: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!user || user.role !== "CANDIDATE") notFound();

  return (
    <div className="space-y-8">
      <FadeIn>
        <Link href="/admin/candidatos" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition mb-3">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          todos os candidatos
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">{user.name}</h1>
        <p className="text-gray-400 text-sm mt-1">{user.email} · {user.cpf}</p>
      </FadeIn>

      <FadeIn delay={0.08}>
        <CandidatoEditor
          id={user.id}
          initial={{
            name: user.name,
            email: user.email,
            cpf: user.cpf,
            cep: user.cep ?? "",
            uf: user.uf,
            cidade: user.cidade,
            bairro: user.bairro ?? "",
            logradouro: user.logradouro ?? "",
            photoUrl: user.photoUrl,
            bio: user.bio ?? "",
          }}
          hasActiveCandidacies={user.candidatures.some((c) => c.election.status !== "DRAFT")}
          hasVotes={user.candidatures.some((c) => c._count.votes > 0)}
        />
      </FadeIn>

      <section>
        <h2 className="text-xs uppercase tracking-widest text-urna-accent/70 mb-3 font-semibold">
          Histórico de candidaturas ({user.candidatures.length})
        </h2>
        {user.candidatures.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center text-sm text-gray-500">
            Ainda sem candidaturas. Vincule este candidato a uma eleição em rascunho.
          </div>
        ) : (
          <div className="glass rounded-2xl divide-y divide-white/5">
            {user.candidatures.map((c) => {
              const st = statusCfg[c.election.status] ?? statusCfg.DRAFT;
              return (
                <Link
                  key={c.id}
                  href={`/admin/eleicoes/${c.election.id}`}
                  className="flex items-center justify-between p-4 hover:bg-white/[0.03] transition gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono font-bold gradient-text text-lg">
                      {String(c.number).padStart(c.election.numberLen, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{c.ballotName}</div>
                      <div className="text-xs text-gray-500 truncate">
                        {c.election.title} · {c.election.cargo}
                        {c.party ? ` · ${c.party}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider border ${st.cls}`}>
                      <span className={`w-1 h-1 rounded-full ${st.dot}`} />
                      {st.label}
                    </span>
                    {c.election.status === "CLOSED" && (
                      <span className="text-xs text-gray-300 tabular-nums">
                        <strong className="gradient-text">{c._count.votes}</strong> voto{c._count.votes !== 1 && "s"}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
