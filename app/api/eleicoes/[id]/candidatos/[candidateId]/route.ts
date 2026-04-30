import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { emitElection } from "@/lib/events";

export async function DELETE(
  _req: Request,
  ctx: { params: { id: string; candidateId: string } },
) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const candidate = await prisma.candidate.findUnique({
    where: { id: ctx.params.candidateId },
    include: { election: true, _count: { select: { votes: true } } },
  });
  if (!candidate || candidate.electionId !== ctx.params.id) {
    return NextResponse.json({ error: "Candidato não encontrado" }, { status: 404 });
  }
  if (candidate.election.status !== "DRAFT") {
    return NextResponse.json({ error: "Eleição não está em rascunho" }, { status: 400 });
  }
  if (candidate._count.votes > 0) {
    return NextResponse.json({ error: "Candidato já recebeu votos" }, { status: 400 });
  }

  await prisma.candidate.delete({ where: { id: candidate.id } });
  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: "REMOVE_CANDIDATE",
      entity: "Candidate",
      entityId: candidate.id,
    },
  });
  emitElection(candidate.electionId, { type: "candidate", at: Date.now() });
  return NextResponse.json({ ok: true });
}
