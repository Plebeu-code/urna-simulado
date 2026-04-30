import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { FadeIn } from "@/components/ui/Motion";

const statusCfg: Record<string, { label: string; cls: string; dot: string }> = {
  DRAFT: { label: "Rascunho", cls: "bg-gray-500/15 text-gray-300 border-gray-500/20", dot: "bg-gray-400" },
  OPEN: { label: "Aberta", cls: "bg-urna-green/15 text-urna-green border-urna-green/30", dot: "bg-urna-green" },
  CLOSED: { label: "Encerrada", cls: "bg-urna-red/10 text-red-300 border-urna-red/25", dot: "bg-urna-red" },
};

export default async function EleicoesAdminPage() {
  const elections = await prisma.election.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { candidates: true, votes: true } } },
  });

  return (
    <div className="space-y-8">
      <FadeIn>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Eleições</h1>
            <p className="text-sm text-gray-400 mt-1">{elections.length} {elections.length === 1 ? "eleição" : "eleições"} criadas</p>
          </div>
          <Link href="/admin/eleicoes/novo" className="btn-primary text-sm">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
            Nova eleição
          </Link>
        </div>
      </FadeIn>

      {elections.length === 0 ? (
        <FadeIn delay={0.1}>
          <div className="glass rounded-3xl p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-urna-accent/20 to-urna-accent-2/20 mx-auto mb-4 flex items-center justify-center">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-urna-accent"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            </div>
            <h3 className="text-lg font-semibold mb-1">Nenhuma eleição criada</h3>
            <p className="text-sm text-gray-500 mb-5">Comece criando sua primeira eleição.</p>
            <Link href="/admin/eleicoes/novo" className="btn-primary text-sm inline-flex">
              Criar eleição
            </Link>
          </div>
        </FadeIn>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {elections.map((e, i) => {
            const st = statusCfg[e.status] ?? statusCfg.DRAFT;
            return (
              <FadeIn key={e.id} delay={i * 0.04}>
                <Link
                  href={`/admin/eleicoes/${e.id}`}
                  className="group relative block glass rounded-2xl p-5 hover:border-urna-accent/40 transition overflow-hidden"
                >
                  <div
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none"
                    style={{
                      background:
                        "radial-gradient(400px circle at 50% 0%, rgba(59,130,246,0.18), transparent 40%)",
                    }}
                  />
                  <div className="flex items-start justify-between mb-3 relative">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider border ${st.cls}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot} ${e.status === "OPEN" ? "animate-pulse" : ""}`} />
                      {st.label}
                    </span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-600 group-hover:text-urna-accent group-hover:translate-x-1 transition"><path d="M7 7h10v10M7 17 17 7"/></svg>
                  </div>
                  <h3 className="font-semibold text-lg leading-snug mb-1 group-hover:gradient-text transition relative">{e.title}</h3>
                  <p className="text-sm text-gray-400 mb-4 relative">{e.cargo}</p>
                  <div className="flex items-center justify-between text-xs text-gray-500 relative">
                    <span className="flex items-center gap-1.5">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                      {e.cidade ? `${e.cidade}/${e.uf}` : e.uf || "Nacional"}
                    </span>
                    <div className="flex items-center gap-3">
                      <span>{e._count.candidates} cand.</span>
                      <span className="text-urna-accent font-semibold tabular-nums">{e._count.votes} voto{e._count.votes !== 1 && "s"}</span>
                    </div>
                  </div>
                </Link>
              </FadeIn>
            );
          })}
        </div>
      )}
    </div>
  );
}
