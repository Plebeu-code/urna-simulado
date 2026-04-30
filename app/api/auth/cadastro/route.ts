import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { cadastroSchema } from "@/lib/zod-schemas";
import { hashPassword } from "@/lib/auth";
import { randomSixDigitCode, sendVerificationEmail } from "@/lib/email";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const rl = rateLimit(`cadastro:${clientIp(req)}`, 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Muitas tentativas, aguarde" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = cadastroSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { name, email, cpf, password, cep, uf, cidade, bairro, logradouro } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { cpf }] },
  });
  if (existing) {
    return NextResponse.json(
      { error: "E-mail ou CPF já cadastrados" },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      cpf,
      passwordHash,
      role: "VOTER",
      uf: uf.toUpperCase(),
      cidade,
      cep,
      bairro: bairro || null,
      logradouro: logradouro || null,
    },
  });

  const code = randomSixDigitCode();
  const codeHash = await bcrypt.hash(code, 10);
  await prisma.verificationCode.deleteMany({
    where: { userId: user.id, type: "EMAIL_VERIFY" },
  });
  await prisma.verificationCode.create({
    data: {
      userId: user.id,
      codeHash,
      type: "EMAIL_VERIFY",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  await sendVerificationEmail(user.email, user.name, code);

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "REGISTER",
      entity: "User",
      entityId: user.id,
    },
  });

  return NextResponse.json({ ok: true, email: user.email });
}
