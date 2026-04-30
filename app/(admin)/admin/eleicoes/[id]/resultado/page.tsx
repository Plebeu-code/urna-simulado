import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FadeIn, StatCard } from "@/components/ui/Motion";
import { ResultBar } from "./ResultBar";

export default async function ResultadoPage({ params }: { params: { id: string } }) {
  const election = await prisma.election.findUnique({
    where: { id: params.id },
    include: {
      candidates: {
        orderBy: { number: "asc" },
        include: { user: { select: { photoUrl: true } } },
      },
    },
  });
  if (!election) notFound();

  const votes = await prisma.vote.findMany({
    where: { electionId: election.id },
    select: { candidateId: true, isBlank: true, isNull: true },
  });

  const counts = new Map<string, number>();
  let blank = 0;
  let nullCount = 0;
  for (const v of votes) {
    if (v.isBlank) blank++;
    else if (v.isNull) nullCount++;
    else if (v.candidateId) counts.set(v.candidateId, (counts.get(v.candidateId) ?? 0) + 1);
  }

  const rows = election.candidates
    .map((c) => ({ ...c, count: counts.get(c.id) ?? 0 }))
    .sort((a, b) => b.count - a.count);

  const total = votes.length;
  const maxCount = Math.max(1, ...rows.map((r) => r.count), blank, nullCount);

  const eligible = await prisma.user.count({
    where: {
      role: "VOTER",
      emailVerified: { not: null },
      ...(election.uf ? { uf: election.uf } : {}),
      ...(election.cidade ? { cidade: election.cidade } : {}),
    },
  });
  const abstention = Math.max(0, eligible - total);
  const winner = rows[0];

  return (
    <div className="space-y-8">
      <FadeIn>
        <Link href={`/admin/eleicoes/${election.id}`} className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          {election.title}
        </Link>
        <h1 className="text-3xl font-bold tracking-tight mt-2">Resultado</h1>
        <p className="text-gray-400 text-sm mt-1">
          {election.cargo} · {election.status === "CLOSED" ? "Eleição encerrada" : "Parcial ao vivo"}
        </p>
      </FadeIn>

      {winner && winner.count > 0 && election.status === "CLOSED" && (
        <FadeIn delay={0.08}>
          <div className="relative glass rounded-3xl p-6 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-urna-yellow/15 via-transparent to-urna-accent/15 pointer-events-none" />
            <div className="flex items-center gap-5 relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={winner.user.photoUrl ?? ""} alt={winner.ballotName} className="w-20 h-20 rounded-2xl object-cover border border-white/10 shadow-lg flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-urna-yellow uppercase tracking-widest font-semibold mb-1">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 7h7l-5.5 4.5L18 22l-6-4-6 4 1.5-8.5L2 9h7z"/></svg>
                  Eleito
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-mono font-bold gradient-text">{String(winner.number).padStart(election.numberLen, "0")}</span>
                  <h2 className="text-2xl font-bold truncate">{winner.ballotName}</h2>
                </div>
                {winner.party && <p className="text-sm text-gray-400 mt-0.5">{winner.party}</p>}
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-4xl font-bold gradient-text tabular-nums">{winner.count}</div>
                <div className="text-xs text-gray-400 uppercase tracking-widest">votos</div>
              </div>
            </div>
          </div>
        </FadeIn>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total votos" value={total} delay={0} gradient="from-urna-accent to-urna-accent-2" />
        <StatCard label="Brancos" value={blank} delay={0.06} gradient="from-urna-yellow to-amber-500" />
        <StatCard label="Nulos" value={nullCount} delay={0.12} gradient="from-urna-red to-rose-500" />
        <StatCard label="Abstenção" value={abstention} delay={0.18} gradient="from-gray-500 to-gray-700" />
      </div>

      <div className="glass rounded-2xl overflow-hidden divide-y divide-white/5">
        {rows.map((r, i) => (
          <ResultBar
            key={r.id}
            rank={i + 1}
            photoUrl={r.user.photoUrl ?? ""}
            number={String(r.number).padStart(election.numberLen, "0")}
            name={r.ballotName}
            party={r.party}
            count={r.count}
            max={maxCount}
            total={total}
            accent="primary"
            delay={i * 0.08}
          />
        ))}
        {election.allowBlank && (
          <ResultBar label="Voto em branco" count={blank} max={maxCount} total={total} accent="yellow" delay={rows.length * 0.08} />
        )}
        <ResultBar label="Voto nulo" count={nullCount} max={maxCount} total={total} accent="red" delay={(rows.length + 1) * 0.08} />
      </div>

      <p className="text-xs text-gray-500">
        Eleitores elegíveis: <span className="text-gray-300 font-semibold">{eligible}</span>. Os votos são armazenados sem vínculo com o eleitor
        (apenas um hash unidirecional previne duplicatas).
      </p>
    </div>
  );
}
