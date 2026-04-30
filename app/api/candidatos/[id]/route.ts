import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { atualizarCandidatoPessoaSchema } from "@/lib/zod-schemas";

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const candidate = await prisma.user.findUnique({
    where: { id: ctx.params.id },
    include: {
      candidatures: {
        include: {
          election: { select: { id: true, title: true, cargo: true, status: true, numberLen: true } },
          _count: { select: { votes: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!candidate || candidate.role !== "CANDIDATE") {
    return NextResponse.json({ error: "Candidato não encontrado" }, { status: 404 });
  }
  return NextResponse.json({ candidate });
}

export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = atualizarCandidatoPessoaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const d = parsed.data;

  const existing = await prisma.user.findUnique({ where: { id: ctx.params.id } });
  if (!existing || existing.role !== "CANDIDATE") {
    return NextResponse.json({ error: "Candidato não encontrado" }, { status: 404 });
  }

  if (d.email && d.email !== existing.email) {
    const clash = await prisma.user.findUnique({ where: { email: d.email } });
    if (clash) return NextResponse.json({ error: "E-mail já em uso" }, { status: 409 });
  }
  if (d.cpf && d.cpf !== existing.cpf) {
    const clash = await prisma.user.findUnique({ where: { cpf: d.cpf } });
    if (clash) return NextResponse.json({ error: "CPF já em uso" }, { status: 409 });
  }

  const updated = await prisma.user.update({
    where: { id: existing.id },
    data: {
      name: d.name,
      email: d.email,
      cpf: d.cpf,
      cep: d.cep,
      uf: d.uf?.toUpperCase(),
      cidade: d.cidade,
      bairro: d.bairro === undefined ? undefined : d.bairro || null,
      logradouro: d.logradouro === undefined ? undefined : d.logradouro || null,
      photoUrl: d.photoUrl,
      bio: d.bio === undefined ? undefined : d.bio || null,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: "UPDATE_CANDIDATE",
      entity: "User",
      entityId: existing.id,
    },
  });

  return NextResponse.json({ candidate: updated });
}

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const existing = await prisma.user.findUnique({
    where: { id: ctx.params.id },
    include: {
      candidatures: {
        include: { _count: { select: { votes: true } } },
      },
    },
  });
  if (!existing || existing.role !== "CANDIDATE") {
    return NextResponse.json({ error: "Candidato não encontrado" }, { status: 404 });
  }

  const hasVotes = existing.candidatures.some((c) => c._count.votes > 0);
  if (hasVotes) {
    return NextResponse.json(
      { error: "Candidato tem votos registrados — não pode ser excluído" },
      { status: 400 },
    );
  }

  const inNonDraft = existing.candidatures.some(
    (c) => c.electionId && false, // placeholder — we'll check below
  );
  // Block deletion if any candidacy exists on an election outside DRAFT
  const activeCandidacies = await prisma.candidate.findMany({
    where: {
      userId: existing.id,
      election: { status: { not: "DRAFT" } },
    },
  });
  if (activeCandidacies.length > 0 || inNonDraft) {
    return NextResponse.json(
      { error: "Candidato tem candidaturas em eleições não rascunho" },
      { status: 400 },
    );
  }

  await prisma.candidate.deleteMany({ where: { userId: existing.id } });
  await prisma.user.delete({ where: { id: existing.id } });

  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: "DELETE_CANDIDATE",
      entity: "User",
      entityId: existing.id,
    },
  });

  return NextResponse.json({ ok: true });
}
