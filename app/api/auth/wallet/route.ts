import { NextResponse } from "next/server";
import { ethers } from "ethers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { consumeNonce, generateNonce } from "@/lib/nonce-store";
import { buildSignMessage } from "@/app/api/auth/nonce/route";
import { rateLimit, clientIp } from "@/lib/rate-limit";

// ─── Schemas ───────────────────────────────────────────────────────────────────

const connectSchema = z.object({
  address: z.string().regex(/^0x[0-9a-f]{40}$/i),
  signature: z.string().min(10),
});

const profileSchema = z.object({
  address: z.string().regex(/^0x[0-9a-f]{40}$/i),
  signature: z.string().min(10),
  profile: z.object({
    name: z.string().min(2).max(100),
    cpf: z.string().regex(/^\d{11}$/),
    uf: z.string().length(2),
    cidade: z.string().min(2),
    cep: z.string().optional(),
    bairro: z.string().optional(),
    logradouro: z.string().optional(),
  }),
});

// ─── Helpers ───────────────────────────────────────────────────────────────────

function normalizeAddress(addr: string) {
  return addr.toLowerCase();
}

// Verifica a assinatura MetaMask e retorna o endereço recuperado
function recoverAddress(message: string, signature: string): string | null {
  try {
    return ethers.verifyMessage(message, signature).toLowerCase();
  } catch {
    return null;
  }
}

// ─── POST /api/auth/wallet ─────────────────────────────────────────────────────
// Fluxo:
//   1. Valida assinatura (prova de posse da carteira)
//   2. Usuário existe?  → cria sessão
//   3. Usuário novo sem profile? → { needsProfile: true }
//   4. Usuário novo com profile? → cria conta + cria sessão

export async function POST(req: Request) {
  const rl = rateLimit(`wallet:${clientIp(req)}`, 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Muitas tentativas" }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Payload inválido" }, { status: 400 });

  // Valida campos mínimos
  const base = connectSchema.safeParse(body);
  if (!base.success) {
    return NextResponse.json({ error: "Endereço ou assinatura inválidos" }, { status: 400 });
  }

  const address = normalizeAddress(base.data.address);

  // Recupera o nonce e reconstrói a mensagem para verificação
  const nonce = consumeNonce(address);
  if (!nonce) {
    return NextResponse.json(
      { error: "Nonce expirado ou inválido. Tente conectar novamente." },
      { status: 401 }
    );
  }

  // Verifica a assinatura criptograficamente
  const message = buildSignMessage(address, nonce);
  const recovered = recoverAddress(message, base.data.signature);
  if (recovered !== address) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  // Busca usuário pela carteira
  const existing = await prisma.user.findUnique({
    where: { walletAddress: address },
  });

  // ── Usuário já registrado → login ──────────────────────────────────────────
  if (existing) {
    await setSessionCookie({
      userId: existing.id,
      role: existing.role as "ADMIN" | "VOTER" | "CANDIDATE",
      email: existing.email ?? address,
    });
    const redirect =
      existing.role === "ADMIN" ? "/admin" :
      existing.role === "CANDIDATE" ? "/candidato" : "/eleicoes";
    return NextResponse.json({ ok: true, redirect, isNew: false });
  }

  // ── Usuário novo sem perfil → pede para preencher ──────────────────────────
  if (!body.profile) {
    // Gera novo nonce para a próxima requisição (com perfil)
    const newNonce = generateNonce(address);
    const newMessage = buildSignMessage(address, newNonce);
    return NextResponse.json({
      needsProfile: true,
      address,
      nonce: newNonce,
      message: newMessage,
    });
  }

  // ── Usuário novo com perfil → registra + login ─────────────────────────────
  const withProfile = profileSchema.safeParse(body);
  if (!withProfile.success) {
    return NextResponse.json(
      { error: "Dados do perfil inválidos", details: withProfile.error.flatten() },
      { status: 400 }
    );
  }

  const { profile } = withProfile.data;

  // Verifica CPF duplicado
  const cpfExists = await prisma.user.findUnique({ where: { cpf: profile.cpf } });
  if (cpfExists) {
    return NextResponse.json({ error: "CPF já cadastrado" }, { status: 409 });
  }

  // Cria o usuário — sem senha, sem e-mail, identidade é a carteira
  const user = await prisma.user.create({
    data: {
      name: profile.name,
      cpf: profile.cpf,
      email: `${address}@wallet.local`,  // placeholder para o campo único
      walletAddress: address,
      role: "VOTER",
      uf: profile.uf,
      cidade: profile.cidade,
      cep: profile.cep,
      bairro: profile.bairro,
      logradouro: profile.logradouro,
      emailVerified: new Date(), // carteira já é a prova de identidade
    },
  });

  await setSessionCookie({
    userId: user.id,
    role: "VOTER",
    email: user.email,
  });

  return NextResponse.json({ ok: true, redirect: "/eleicoes", isNew: true });
}
