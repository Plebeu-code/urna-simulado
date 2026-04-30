import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verificarSchema } from "@/lib/zod-schemas";
import { setSessionCookie } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { isRole } from "@/lib/roles";

export async function POST(req: Request) {
  const rl = rateLimit(`verificar:${clientIp(req)}`, 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Muitas tentativas, aguarde" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = verificarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }
  const { email, code } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 });
  }
  if (user.emailVerified) {
    return NextResponse.json({ error: "E-mail já verificado" }, { status: 400 });
  }

  const record = await prisma.verificationCode.findFirst({
    where: { userId: user.id, type: "EMAIL_VERIFY" },
    orderBy: { createdAt: "desc" },
  });
  if (!record) {
    return NextResponse.json({ error: "Código inexistente — solicite um novo" }, { status: 400 });
  }
  if (record.expiresAt < new Date()) {
    await prisma.verificationCode.delete({ where: { id: record.id } });
    return NextResponse.json({ error: "Código expirado — solicite um novo" }, { status: 400 });
  }
  if (record.attempts >= 5) {
    await prisma.verificationCode.delete({ where: { id: record.id } });
    return NextResponse.json({ error: "Muitas tentativas — solicite um novo código" }, { status: 400 });
  }

  const ok = await bcrypt.compare(code, record.codeHash);
  if (!ok) {
    await prisma.verificationCode.update({
      where: { id: record.id },
      data: { attempts: record.attempts + 1 },
    });
    return NextResponse.json({ error: "Código inválido" }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: new Date() },
    }),
    prisma.verificationCode.deleteMany({
      where: { userId: user.id, type: "EMAIL_VERIFY" },
    }),
    prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "EMAIL_VERIFIED",
        entity: "User",
        entityId: user.id,
      },
    }),
  ]);

  if (!isRole(user.role)) {
    return NextResponse.json({ error: "Perfil de usuário inválido" }, { status: 500 });
  }
  await setSessionCookie({ userId: user.id, role: user.role, email: user.email });
  return NextResponse.json({ ok: true, redirect: "/eleicoes" });
}
