import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { atualizarStatusEleicaoSchema } from "@/lib/zod-schemas";
import { emitElection } from "@/lib/events";
import { createElectionOnChain, openElectionOnChain, closeElectionOnChain } from "@/lib/blockchain/service";

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN", "CANDIDATE", "VOTER");
  if (!auth.ok) return auth.response;

  const e = await prisma.election.findUnique({
    where: { id: ctx.params.id },
    include: { candidates: { orderBy: { number: "asc" } } },
  });
  if (!e) return NextResponse.json({ error: "Eleição não encontrada" }, { status: 404 });
  return NextResponse.json({ election: e });
}

export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = atualizarStatusEleicaoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const existing = await prisma.election.findUnique({ where: { id: ctx.params.id } });
  if (!existing) return NextResponse.json({ error: "Eleição não encontrada" }, { status: 404 });

  if (parsed.data.status === "OPEN") {
    const count = await prisma.candidate.count({ where: { electionId: existing.id } });
    if (count < 1) {
      return NextResponse.json({ error: "Adicione ao menos 1 candidato antes de abrir" }, { status: 400 });
    }
  }

  const updated = await prisma.election.update({
    where: { id: existing.id },
    data: { status: parsed.data.status },
  });

  emitElection(existing.id, { type: "status", status: parsed.data.status, at: Date.now() });

  // Sincroniza status com o smart contract
  const syncChain = async () => {
    if (parsed.data.status === "OPEN") {
      // Garante que a eleição existe on-chain antes de abrir
      await createElectionOnChain(existing.id, existing.title, existing.cargo).catch(() => null);
      await openElectionOnChain(existing.id);
    } else if (parsed.data.status === "CLOSED") {
      await closeElectionOnChain(existing.id);
    }
  };
  syncChain().catch((err) =>
    console.error("[blockchain] Falha ao sincronizar status on-chain:", err?.message)
  );

  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: `ELECTION_${parsed.data.status}`,
      entity: "Election",
      entityId: existing.id,
    },
  });

  return NextResponse.json({ election: updated });
}

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const existing = await prisma.election.findUnique({
    where: { id: ctx.params.id },
    include: { _count: { select: { votes: true } } },
  });
  if (!existing) return NextResponse.json({ error: "Eleição não encontrada" }, { status: 404 });
  if (existing._count.votes > 0) {
    return NextResponse.json({ error: "Não é possível excluir eleição com votos" }, { status: 400 });
  }

  await prisma.election.delete({ where: { id: existing.id } });
  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: "DELETE_ELECTION",
      entity: "Election",
      entityId: existing.id,
    },
  });
  return NextResponse.json({ ok: true });
}
