import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { criarEleicaoSchema } from "@/lib/zod-schemas";
import { createElectionOnChain } from "@/lib/blockchain/service";

export async function GET() {
  const auth = await requireRole("ADMIN", "CANDIDATE", "VOTER");
  if (!auth.ok) return auth.response;
  const list = await prisma.election.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { candidates: true, votes: true } } },
  });
  return NextResponse.json({ elections: list });
}

export async function POST(req: Request) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = criarEleicaoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos", issues: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;
  if (d.endsAt <= d.startsAt) {
    return NextResponse.json({ error: "Data final deve ser após a inicial" }, { status: 400 });
  }
  if (d.cidade && !d.uf) {
    return NextResponse.json({ error: "Informe a UF ao restringir por cidade" }, { status: 400 });
  }

  const election = await prisma.election.create({
    data: {
      title: d.title,
      description: d.description ?? null,
      cargo: d.cargo,
      uf: d.uf ? d.uf.toUpperCase() : null,
      cidade: d.cidade ?? null,
      startsAt: d.startsAt,
      endsAt: d.endsAt,
      allowBlank: d.allowBlank,
      numberLen: d.numberLen,
      status: "DRAFT",
      createdById: auth.session.userId,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: "CREATE_ELECTION",
      entity: "Election",
      entityId: election.id,
    },
  });

  // Registra a eleição no smart contract (fire-and-forget — DB é fonte primária)
  createElectionOnChain(election.id, election.title, election.cargo).catch((err) =>
    console.error("[blockchain] Falha ao criar eleição on-chain:", err?.message)
  );

  return NextResponse.json({ election });
}
