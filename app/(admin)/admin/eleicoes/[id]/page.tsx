import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StatusControls } from "./StatusControls";
import { LiveResults } from "./LiveResults";
import { FadeIn } from "@/components/ui/Motion";

const statusCfg: Record<string, { label: string; cls: string; dot: string }> = {
  DRAFT: { label: "Rascunho", cls: "bg-gray-500/15 text-gray-300 border-gray-500/20", dot: "bg-gray-400" },
  OPEN: { label: "Aberta", cls: "bg-urna-green/15 text-urna-green border-urna-green/30", dot: "bg-urna-green" },
  CLOSED: { label: "Encerrada", cls: "bg-urna-red/10 text-red-300 border-urna-red/25", dot: "bg-urna-red" },
};

export default async function ElectionDetailPage({ params }: { params: { id: string } }) {
  const election = await prisma.election.findUnique({
    where: { id: params.id },
    include: {
      candidates: {
        orderBy: { number: "asc" },
        include: { user: { select: { photoUrl: true } } },
      },
      _count: { select: { votes: true } },
    },
  });
  if (!election) notFound();

  const st = statusCfg[election.status] ?? statusCfg.DRAFT;

  return (
    <div className="space-y-8">
      <FadeIn>
        <Link href="/admin/eleicoes" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition mb-3">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          todas as eleições
        </Link>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider border ${st.cls} mb-3`}>
              <span className={`w-1.5 h-1.5 rounded-full ${st.dot} ${election.status === "OPEN" ? "animate-pulse" : ""}`} />
              {st.label}
            </span>
            <h1 className="text-3xl font-bold tracking-tight">{election.title}</h1>
            <p className="text-gray-400 mt-1">{election.cargo}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link href={`/admin/eleicoes/${election.id}/candidatos`} className="btn-ghost text-sm">
              Candidatos ({election.candidates.length})
            </Link>
            {(election.status === "CLOSED" || election.status === "OPEN") && (
              <Link href={`/admin/eleicoes/${election.id}/resultado`} className="btn-primary text-sm">
                {election.status === "CLOSED" ? "Ver resultado" : "Parcial ao vivo"}
              </Link>
            )}
          </div>
        </div>
      </FadeIn>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Info label="Localidade" value={election.cidade ? `${election.cidade}/${election.uf}` : election.uf || "Nacional"} />
        <Info label="Votos" value={String(election._count.votes)} highlight />
        <Info label="Dígitos" value={`${election.numberLen} · ${election.allowBlank ? "com branco" : "sem branco"}`} />
        <Info label="Início" value={new Date(election.startsAt).toLocaleString("pt-BR")} />
        <Info label="Término" value={new Date(election.endsAt).toLocaleString("pt-BR")} />
        <Info label="Candidatos" value={String(election.candidates.length)} />
      </div>

      {election.description && (
        <FadeIn delay={0.1}>
          <div className="glass rounded-2xl p-5 text-sm text-gray-300 leading-relaxed">
            {election.description}
          </div>
        </FadeIn>
      )}

      <StatusControls
        id={election.id}
        status={election.status}
        canOpen={election.candidates.length >= 1}
      />

      {(election.status === "OPEN" || election.status === "CLOSED") && (
        <LiveResults
          electionId={election.id}
          numberLen={election.numberLen}
          allowBlank={election.allowBlank}
          initialStatus={election.status}
          candidates={election.candidates.map((c) => ({
            id: c.id,
            number: c.number,
            ballotName: c.ballotName,
            party: c.party,
            photoUrl: c.user.photoUrl ?? "",
          }))}
        />
      )}

      <section>
        <h2 className="text-xs uppercase tracking-widest text-urna-accent/70 mb-3 font-semibold">Candidatos</h2>
        {election.candidates.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center">
            <p className="text-sm text-gray-500 mb-3">Nenhum candidato adicionado.</p>
            <Link href={`/admin/eleicoes/${election.id}/candidatos`} className="btn-primary text-sm inline-flex">
              Adicionar primeiro candidato
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {election.candidates.map((c) => (
              <div key={c.id} className="glass rounded-2xl p-4 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.user.photoUrl ?? ""} alt={c.ballotName} className="w-16 h-16 rounded-xl object-cover border border-white/10 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-mono font-bold gradient-text">
                      {String(c.number).padStart(election.numberLen, "0")}
                    </span>
                  </div>
                  <div className="font-semibold truncate">{c.ballotName}</div>
                  {c.party && <div className="text-xs text-gray-500 truncate">{c.party}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Info({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="text-[10px] uppercase tracking-widest text-gray-500">{label}</div>
      <div className={`mt-1 font-semibold ${highlight ? "text-2xl gradient-text tabular-nums" : ""}`}>{value}</div>
    </div>
  );
}
