import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/zod-schemas";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { isRole } from "@/lib/roles";

export async function POST(req: Request) {
  const rl = rateLimit(`login:${clientIp(req)}`, 5, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Muitas tentativas, aguarde" }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 });
  }

  if (!user.passwordHash) {
    return NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 });
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 });
  }

  if (user.role === "VOTER" && !user.emailVerified) {
    return NextResponse.json(
      { error: "Verifique seu e-mail antes de entrar", needsVerification: true, email: user.email },
      { status: 403 },
    );
  }

  if (!isRole(user.role)) {
    return NextResponse.json({ error: "Perfil de usuário inválido" }, { status: 500 });
  }
  await setSessionCookie({ userId: user.id, role: user.role, email: user.email });

  if (user.role === "ADMIN") {
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "LOGIN_ADMIN",
        entity: "User",
        entityId: user.id,
      },
    });
  }

  const redirect =
    user.role === "ADMIN" ? "/admin" : user.role === "CANDIDATE" ? "/candidato" : "/eleicoes";
  return NextResponse.json({ ok: true, role: user.role, redirect });
}
