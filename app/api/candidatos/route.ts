import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { candidatoPessoaSchema } from "@/lib/zod-schemas";
import { hashPassword } from "@/lib/auth";

export async function GET() {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const candidates = await prisma.user.findMany({
    where: { role: "CANDIDATE" },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      cpf: true,
      cep: true,
      uf: true,
      cidade: true,
      bairro: true,
      logradouro: true,
      photoUrl: true,
      bio: true,
      createdAt: true,
      _count: { select: { candidatures: true } },
    },
  });
  return NextResponse.json({ candidates });
}

export async function POST(req: Request) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = candidatoPessoaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const d = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: d.email }, { cpf: d.cpf }] },
  });
  if (existing) {
    return NextResponse.json(
      { error: "E-mail ou CPF já cadastrados" },
      { status: 409 },
    );
  }

  const tempPass = Math.random().toString(36).slice(-10);
  const passwordHash = await hashPassword(tempPass);

  const user = await prisma.user.create({
    data: {
      name: d.name,
      email: d.email,
      cpf: d.cpf,
      passwordHash,
      role: "CANDIDATE",
      cep: d.cep,
      uf: d.uf.toUpperCase(),
      cidade: d.cidade,
      bairro: d.bairro || null,
      logradouro: d.logradouro || null,
      photoUrl: d.photoUrl,
      bio: d.bio || null,
      emailVerified: new Date(),
    },
  });
  console.log(`[candidato] criado ${user.email} · senha temporária: ${tempPass}`);

  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: "CREATE_CANDIDATE",
      entity: "User",
      entityId: user.id,
    },
  });

  return NextResponse.json({ candidate: user, tempPassword: tempPass });
}
