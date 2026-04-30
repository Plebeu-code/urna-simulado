import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { FadeIn } from "@/components/ui/Motion";

const statusCfg: Record<string, { label: string; cls: string; dot: string }> = {
  DRAFT: { label: "Rascunho", cls: "bg-gray-500/15 text-gray-300 border-gray-500/20", dot: "bg-gray-400" },
  OPEN: { label: "Aberta", cls: "bg-urna-green/15 text-urna-green border-urna-green/30", dot: "bg-urna-green" },
  CLOSED: { label: "Encerrada", cls: "bg-urna-red/10 text-red-300 border-urna-red/25", dot: "bg-urna-red" },
};

export default async function CandidatoDashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const candidatures = await prisma.candidate.findMany({
    where: { userId: session.userId },
    include: {
      election: true,
      user: { select: { photoUrl: true } },
      _count: { select: { votes: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8">
      <FadeIn>
        <h1 className="text-3xl font-bold tracking-tight">Minhas candidaturas</h1>
        <p className="text-sm text-gray-400 mt-1">
          Você vê a contagem de votos assim que a eleição correspondente for encerrada.
        </p>
      </FadeIn>

      {candidatures.length === 0 ? (
        <FadeIn delay={0.1}>
          <div className="glass rounded-3xl p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-urna-accent/20 to-urna-accent-2/20 mx-auto mb-4 flex items-center justify-center">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-urna-accent"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
            </div>
            <p className="text-gray-400 text-sm">Você ainda não é candidato em nenhuma eleição.</p>
          </div>
        </FadeIn>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {candidatures.map((c, i) => {
            const st = statusCfg[c.election.status] ?? statusCfg.DRAFT;
            return (
              <FadeIn key={c.id} delay={i * 0.08}>
                <div className="glass rounded-2xl p-5 flex gap-4 items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.user.photoUrl ?? ""} alt={c.ballotName} className="w-24 h-24 rounded-2xl object-cover border border-white/10 shadow-lg flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider border ${st.cls}`}>
                        <span className={`w-1 h-1 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </div>
                    <div className="text-[10px] uppercase tracking-widest text-gray-500">{c.election.cargo}</div>
                    <div className="font-bold truncate">{c.election.title}</div>
                    <div className="mt-2 flex items-baseline gap-3">
                      <div className="text-3xl font-mono font-bold gradient-text">
                        {String(c.number).padStart(c.election.numberLen, "0")}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{c.ballotName}</div>
                        {c.party && <div className="text-xs text-gray-500 truncate">{c.party}</div>}
                      </div>
                    </div>
                    <div className="mt-3 text-sm">
                      {c.election.status === "CLOSED" ? (
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-bold gradient-text tabular-nums">{c._count.votes}</span>
                          <span className="text-xs text-gray-400">voto{c._count.votes !== 1 && "s"} recebido{c._count.votes !== 1 && "s"}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-500">Votos visíveis após encerramento</span>
                      )}
                    </div>
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>
      )}
    </div>
  );
}
