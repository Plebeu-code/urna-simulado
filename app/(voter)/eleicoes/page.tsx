import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listEligibleElections } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { FadeIn } from "@/components/ui/Motion";
import type { Election } from "@prisma/client";

type ElectionWithVoted = Election & { hasVoted: boolean };

export default async function EleicoesListPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  if (session.role === "ADMIN") {
    const recent = await prisma.election.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    return (
      <div className="space-y-6">
        <FadeIn>
          <h1 className="text-3xl font-bold tracking-tight">Eleições (visão admin)</h1>
          <p className="text-gray-400 text-sm mt-1">
            Admin não vota. Use o{" "}
            <Link href="/admin" className="text-urna-accent hover:underline">painel</Link>{" "}
            para gerenciar.
          </p>
        </FadeIn>
        <div className="glass rounded-2xl divide-y divide-white/5">
          {recent.map((e) => (
            <Link key={e.id} href={`/admin/eleicoes/${e.id}`} className="flex items-center justify-between p-4 hover:bg-white/[0.03] transition">
              <span>{e.title}</span>
              <span className="text-xs text-gray-500">{e.status}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (session.role === "CANDIDATE") redirect("/candidato");

  const { open, closed } = await listEligibleElections(session.userId);

  return (
    <div className="space-y-10">

      {/* ── Abertas ── */}
      <section>
        <FadeIn>
          <h1 className="text-3xl font-bold tracking-tight">Eleições disponíveis</h1>
          <p className="text-gray-400 text-sm mt-1">
            {open.length === 0
              ? "Nenhuma eleição aberta no momento."
              : `${open.length} eleição${open.length === 1 ? "" : "ões"} aberta${open.length === 1 ? "" : "s"} para sua localidade`}
          </p>
        </FadeIn>

        {open.length === 0 ? (
          <FadeIn delay={0.1}>
            <div className="glass rounded-3xl p-12 text-center mt-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-urna-accent/20 to-urna-accent-2/20 mx-auto mb-4 flex items-center justify-center">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-urna-accent"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
              </div>
              <h3 className="text-lg font-semibold mb-1">Nenhuma eleição aberta agora</h3>
              <p className="text-sm text-gray-500">Volte mais tarde — eleições aparecem aqui quando a administração abrir votação na sua localidade.</p>
            </div>
          </FadeIn>
        ) : (
          <div className="grid md:grid-cols-2 gap-5 mt-6">
            {open.map((e: ElectionWithVoted, i: number) => (
              <FadeIn key={e.id} delay={i * 0.08}>
                <div className="group relative glass rounded-2xl p-6 flex flex-col overflow-hidden h-full">
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none"
                    style={{ background: "radial-gradient(500px circle at 50% 0%, rgba(59,130,246,0.15), transparent 40%)" }} />
                  <div className="flex-1 relative">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider bg-urna-green/15 text-urna-green border border-urna-green/25 mb-4">
                      <span className="w-1.5 h-1.5 rounded-full bg-urna-green animate-pulse" />
                      Aberta
                    </span>
                    <div className="text-xs uppercase tracking-widest text-gray-500 mb-1">{e.cargo}</div>
                    <h3 className="text-xl font-bold leading-tight">{e.title}</h3>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-400 mt-3">
                      <span className="flex items-center gap-1.5">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                        até {new Date(e.endsAt).toLocaleString("pt-BR")}
                      </span>
                      {(e.uf || e.cidade) && (
                        <span className="flex items-center gap-1.5">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                          {e.cidade ? `${e.cidade}/${e.uf}` : e.uf}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-5 relative">
                    {e.hasVoted ? (
                      <div className="space-y-2">
                        <div className="w-full inline-flex items-center justify-center gap-2 bg-urna-green/10 border border-urna-green/25 text-urna-green rounded-xl py-2 text-sm font-medium">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                          Você já votou
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Link href={`/eleicoes/${e.id}/comprovante`} className="btn-ghost py-2 text-xs flex items-center justify-center gap-1.5">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>
                            Comprovante
                          </Link>
                          <Link href={`/verificar/${e.id}`} className="btn-ghost py-2 text-xs flex items-center justify-center gap-1.5">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                            On-chain
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <Link href={`/eleicoes/${e.id}/votar`} className="btn-primary w-full py-2.5 text-sm">
                        Votar agora
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
                      </Link>
                    )}
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        )}
      </section>

      {/* ── Encerradas ── */}
      {closed.length > 0 && (
        <section>
          <FadeIn>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-xl font-bold tracking-tight text-gray-300">Eleições encerradas</h2>
              <span className="text-xs text-gray-600 font-mono">{closed.length}</span>
            </div>
          </FadeIn>

          <div className="grid md:grid-cols-2 gap-4">
            {closed.map((e: ElectionWithVoted, i: number) => (
              <FadeIn key={e.id} delay={i * 0.06}>
                <div className="relative glass rounded-2xl p-5 flex flex-col gap-4 border border-white/5 opacity-90 hover:opacity-100 transition">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-white/5 text-gray-500 border border-white/10 mb-2">
                        Encerrada
                      </span>
                      <div className="text-[11px] uppercase tracking-widest text-gray-600 mb-0.5">{e.cargo}</div>
                      <h3 className="text-base font-semibold leading-tight text-gray-200">{e.title}</h3>
                      {(e.uf || e.cidade) && (
                        <p className="text-xs text-gray-600 mt-1">
                          {e.cidade ? `${e.cidade} · ${e.uf}` : e.uf}
                        </p>
                      )}
                    </div>
                    {e.hasVoted && (
                      <span className="shrink-0 flex items-center gap-1 text-[10px] text-urna-green font-medium mt-1">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                        Votou
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {e.hasVoted && (
                      <Link href={`/eleicoes/${e.id}/comprovante`} className="btn-ghost py-2 text-xs flex items-center justify-center gap-1.5">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>
                        Comprovante
                      </Link>
                    )}
                    <Link
                      href={`/verificar/${e.id}`}
                      className={`btn-ghost py-2 text-xs flex items-center justify-center gap-1.5 ${!e.hasVoted ? "col-span-2" : ""}`}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                      Resultado & auditoria on-chain
                    </Link>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
