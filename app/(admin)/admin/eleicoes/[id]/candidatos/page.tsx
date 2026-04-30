import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CandidateManager } from "./CandidateManager";

export default async function CandidatosPage({ params }: { params: { id: string } }) {
  const election = await prisma.election.findUnique({
    where: { id: params.id },
    include: {
      candidates: {
        orderBy: { number: "asc" },
        include: { user: { select: { name: true, email: true, photoUrl: true } } },
      },
    },
  });
  if (!election) notFound();

  const allCandidates = await prisma.user.findMany({
    where: { role: "CANDIDATE" },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      photoUrl: true,
      cidade: true,
      uf: true,
    },
  });

  const linkedIds = new Set(election.candidates.map((c) => c.userId));
  const pool = allCandidates
    .filter((u) => !!u.photoUrl)
    .map((u) => ({ ...u, alreadyLinked: linkedIds.has(u.id) }));

  return (
    <div className="space-y-8">
      <div>
        <Link href={`/admin/eleicoes/${election.id}`} className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          {election.title}
        </Link>
        <h1 className="text-3xl font-bold tracking-tight mt-2">Candidatos desta eleição</h1>
        <p className="text-gray-400 text-sm mt-1">
          Número deve ter até {election.numberLen} dígito{election.numberLen !== 1 && "s"}. Cadastre pessoas em{" "}
          <Link href="/admin/candidatos" className="text-urna-accent hover:underline">/admin/candidatos</Link>.
        </p>
      </div>

      <CandidateManager
        electionId={election.id}
        numberLen={election.numberLen}
        isDraft={election.status === "DRAFT"}
        initialCandidates={election.candidates.map((c) => ({
          id: c.id,
          number: c.number,
          ballotName: c.ballotName,
          party: c.party,
          photoUrl: c.user.photoUrl ?? "",
          userName: c.user.name,
          userEmail: c.user.email,
        }))}
        pool={pool}
      />
    </div>
  );
}
