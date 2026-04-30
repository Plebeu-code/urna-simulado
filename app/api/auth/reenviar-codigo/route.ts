import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { reenviarCodigoSchema } from "@/lib/zod-schemas";
import { randomSixDigitCode, sendVerificationEmail } from "@/lib/email";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const rl = rateLimit(`reenviar:${clientIp(req)}`, 3, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Aguarde antes de reenviar" }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = reenviarCodigoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  // Resposta igual para não vazar se conta existe ou não
  if (!user || user.emailVerified) {
    return NextResponse.json({ ok: true });
  }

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
  return NextResponse.json({ ok: true });
}
