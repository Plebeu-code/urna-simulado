import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { FadeIn } from "@/components/ui/Motion";

export default async function CandidatosIndexPage() {
  const candidates = await prisma.user.findMany({
    where: { role: "CANDIDATE" },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      photoUrl: true,
      cidade: true,
      uf: true,
      bio: true,
      createdAt: true,
      _count: { select: { candidatures: true } },
    },
  });

  return (
    <div className="space-y-8">
      <FadeIn>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Candidatos</h1>
            <p className="text-sm text-gray-400 mt-1">
              {candidates.length} {candidates.length === 1 ? "pessoa cadastrada" : "pessoas cadastradas"} — disponíveis para vincular a eleições
            </p>
          </div>
          <Link href="/admin/candidatos/novo" className="btn-primary text-sm">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
            Novo candidato
          </Link>
        </div>
      </FadeIn>

      {candidates.length === 0 ? (
        <FadeIn delay={0.1}>
          <div className="glass rounded-3xl p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-urna-accent/20 to-urna-accent-2/20 mx-auto mb-4 flex items-center justify-center">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-urna-accent"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
            </div>
            <h3 className="text-lg font-semibold mb-1">Nenhum candidato cadastrado</h3>
            <p className="text-sm text-gray-500 mb-5">Comece cadastrando a primeira pessoa candidata.</p>
            <Link href="/admin/candidatos/novo" className="btn-primary text-sm inline-flex">
              Cadastrar candidato
            </Link>
          </div>
        </FadeIn>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {candidates.map((c, i) => (
            <FadeIn key={c.id} delay={i * 0.04}>
              <Link href={`/admin/candidatos/${c.id}`} className="group block glass rounded-2xl p-5 hover:border-urna-accent/40 transition">
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.photoUrl ?? ""} alt={c.name} className="w-16 h-16 rounded-xl object-cover border border-white/10 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate group-hover:gradient-text transition">{c.name}</div>
                    <div className="text-xs text-gray-500 truncate">{c.email}</div>
                    <div className="text-[11px] text-gray-500 mt-1">{c.cidade}/{c.uf}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5 text-xs">
                  <span className="text-gray-500">
                    <strong className="text-urna-accent">{c._count.candidatures}</strong> candidatura{c._count.candidatures !== 1 && "s"}
                  </span>
                  <span className="text-gray-600 group-hover:text-urna-accent group-hover:translate-x-0.5 transition inline-flex items-center gap-1">
                    detalhes
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                  </span>
                </div>
              </Link>
            </FadeIn>
          ))}
        </div>
      )}
    </div>
  );
}
