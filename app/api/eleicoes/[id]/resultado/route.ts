import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const election = await prisma.election.findUnique({
    where: { id: ctx.params.id },
    include: { candidates: { orderBy: { number: "asc" } } },
  });
  if (!election) return NextResponse.json({ error: "Eleição não encontrada" }, { status: 404 });

  if (election.status !== "CLOSED" && session.role !== "ADMIN") {
    return NextResponse.json({ error: "Resultado disponível após encerramento" }, { status: 403 });
  }

  const votes = await prisma.vote.groupBy({
    by: ["candidateId", "isBlank", "isNull"],
    where: { electionId: election.id },
    _count: true,
  });

  const perCandidate = new Map<string, number>();
  let blank = 0;
  let nullVotes = 0;
  for (const v of votes) {
    if (v.isBlank) blank += v._count;
    else if (v.isNull) nullVotes += v._count;
    else if (v.candidateId) perCandidate.set(v.candidateId, v._count);
  }

  const eligibleCount = await prisma.user.count({
    where: {
      role: "VOTER",
      emailVerified: { not: null },
      ...(election.uf ? { uf: election.uf } : {}),
      ...(election.cidade ? { cidade: election.cidade } : {}),
    },
  });

  const totalVotes = await prisma.vote.count({ where: { electionId: election.id } });
  const abstention = Math.max(0, eligibleCount - totalVotes);

  const candidates = election.candidates.map((c) => ({
    id: c.id,
    number: c.number,
    ballotName: c.ballotName,
    party: c.party,
    votes: perCandidate.get(c.id) ?? 0,
  }));
  candidates.sort((a, b) => b.votes - a.votes);

  return NextResponse.json({
    election: {
      id: election.id,
      title: election.title,
      cargo: election.cargo,
      status: election.status,
    },
    candidates,
    blank,
    null: nullVotes,
    totalVotes,
    eligibleCount,
    abstention,
  });
}
