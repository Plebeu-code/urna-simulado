import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { vincularCandidatoSchema } from "@/lib/zod-schemas";
import { emitElection } from "@/lib/events";

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN", "CANDIDATE", "VOTER");
  if (!auth.ok) return auth.response;
  const candidates = await prisma.candidate.findMany({
    where: { electionId: ctx.params.id },
    orderBy: { number: "asc" },
    include: {
      user: {
        select: { id: true, name: true, email: true, photoUrl: true, bio: true },
      },
    },
  });
  return NextResponse.json({ candidates });
}

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = vincularCandidatoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const d = parsed.data;

  const election = await prisma.election.findUnique({ where: { id: ctx.params.id } });
  if (!election) return NextResponse.json({ error: "Eleição não encontrada" }, { status: 404 });
  if (election.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Só é possível adicionar candidatos em rascunho" },
      { status: 400 },
    );
  }

  const numStr = String(d.number);
  if (numStr.length > election.numberLen) {
    return NextResponse.json(
      { error: `Número deve ter no máximo ${election.numberLen} dígito(s)` },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({ where: { id: d.userId } });
  if (!user) {
    return NextResponse.json({ error: "Pessoa candidata não encontrada" }, { status: 404 });
  }
  if (user.role !== "CANDIDATE") {
    return NextResponse.json(
      { error: "Usuário não está cadastrado como candidato" },
      { status: 400 },
    );
  }
  if (!user.photoUrl) {
    return NextResponse.json(
      { error: "Pessoa candidata sem foto — edite no cadastro antes" },
      { status: 400 },
    );
  }

  try {
    const candidate = await prisma.candidate.create({
      data: {
        electionId: election.id,
        userId: user.id,
        number: d.number,
        ballotName: d.ballotName.toUpperCase(),
        party: d.party ?? null,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: auth.session.userId,
        action: "LINK_CANDIDATE",
        entity: "Candidate",
        entityId: candidate.id,
      },
    });

    emitElection(election.id, { type: "candidate", at: Date.now() });
    return NextResponse.json({ candidate });
  } catch (err: unknown) {
    const msg =
      err instanceof Error && "code" in err && (err as { code?: string }).code === "P2002"
        ? "Número ou candidato já existente nesta eleição"
        : "Falha ao vincular candidato";
    return NextResponse.json({ error: msg }, { status: 409 });
  }
}
