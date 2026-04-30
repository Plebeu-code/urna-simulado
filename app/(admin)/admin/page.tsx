import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { StatCard, FadeIn } from "@/components/ui/Motion";

export default async function AdminDashboardPage() {
  const [totalVoters, totalCandidates, totalElections, openElections, totalVotes] = await Promise.all([
    prisma.user.count({ where: { role: "VOTER" } }),
    prisma.user.count({ where: { role: "CANDIDATE" } }),
    prisma.election.count(),
    prisma.election.count({ where: { status: "OPEN" } }),
    prisma.vote.count(),
  ]);

  const ultimas = await prisma.election.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { _count: { select: { candidates: true, votes: true } } },
  });

  return (
    <div className="space-y-10">
      <FadeIn>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-sm text-gray-400 mt-1">Visão geral do sistema em tempo real</p>
          </div>
          <Link href="/admin/eleicoes/novo" className="btn-primary text-sm">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
            Nova eleição
          </Link>
        </div>
      </FadeIn>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Eleitores"
          value={totalVoters}
          delay={0}
          gradient="from-urna-accent to-urna-accent-2"
          icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>}
        />
        <StatCard
          label="Candidatos"
          value={totalCandidates}
          delay={0.04}
          gradient="from-urna-accent-2 to-urna-accent"
          icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>}
        />
        <StatCard
          label="Eleições totais"
          value={totalElections}
          delay={0.08}
          gradient="from-urna-green to-urna-accent"
          icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>}
        />
        <StatCard
          label="Em andamento"
          value={openElections}
          delay={0.16}
          gradient="from-urna-yellow to-urna-red"
          pulse={openElections > 0}
          icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>}
        />
        <StatCard
          label="Votos registrados"
          value={totalVotes}
          delay={0.24}
          gradient="from-urna-accent-2 to-urna-accent"
          icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>}
        />
      </div>

      <FadeIn delay={0.3}>
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold tracking-tight">Últimas eleições</h2>
            <Link href="/admin/eleicoes" className="text-xs text-urna-accent hover:underline">
              Ver todas →
            </Link>
          </div>
          <div className="glass rounded-2xl overflow-hidden divide-y divide-white/5">
            {ultimas.length === 0 && (
              <div className="p-10 text-center">
                <div className="w-12 h-12 rounded-2xl bg-white/5 mx-auto mb-3 flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                </div>
                <p className="text-gray-500 text-sm">Nenhuma eleição criada ainda.</p>
                <Link href="/admin/eleicoes/novo" className="inline-block mt-3 text-urna-accent text-sm hover:underline">
                  Criar a primeira →
                </Link>
              </div>
            )}
            {ultimas.map((e, i) => (
              <Link
                key={e.id}
                href={`/admin/eleicoes/${e.id}`}
                className="group flex items-center justify-between p-5 hover:bg-white/[0.03] transition"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-urna-accent/30 to-urna-accent-2/20 flex items-center justify-center text-sm flex-shrink-0">
                    <span className="font-bold text-urna-accent">{e.title.charAt(0).toUpperCase()}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium truncate group-hover:text-white transition">{e.title}</div>
                    <div className="text-xs text-gray-500 truncate flex items-center gap-1.5 mt-0.5">
                      <StatusPill status={e.status} />
                      <span>· {e.cargo}</span>
                      {e.cidade && <span>· {e.cidade}/{e.uf}</span>}
                      {!e.cidade && e.uf && <span>· {e.uf}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-400 flex-shrink-0">
                  <div className="text-right hidden sm:block">
                    <div className="font-semibold text-gray-200">{e._count.candidates}</div>
                    <div className="text-[10px] uppercase tracking-wider">candidato{e._count.candidates !== 1 && "s"}</div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <div className="font-semibold text-gray-200">{e._count.votes}</div>
                    <div className="text-[10px] uppercase tracking-wider">voto{e._count.votes !== 1 && "s"}</div>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-600 group-hover:text-urna-accent group-hover:translate-x-1 transition"><path d="M9 18l6-6-6-6"/></svg>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </FadeIn>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const cfg = {
    DRAFT: { label: "Rascunho", cls: "bg-gray-500/20 text-gray-300" },
    OPEN: { label: "Aberta", cls: "bg-urna-green/20 text-urna-green" },
    CLOSED: { label: "Encerrada", cls: "bg-urna-red/15 text-red-300" },
  }[status] ?? { label: status, cls: "bg-gray-500/20 text-gray-300" };
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
