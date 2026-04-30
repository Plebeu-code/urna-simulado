import { NextResponse } from "next/server";
import { generateNonce } from "@/lib/nonce-store";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const rl = rateLimit(`nonce:${clientIp(req)}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Muitas tentativas" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address")?.toLowerCase();

  if (!address || !/^0x[0-9a-f]{40}$/i.test(address)) {
    return NextResponse.json({ error: "Endereço inválido" }, { status: 400 });
  }

  const nonce = generateNonce(address);
  const message = buildSignMessage(address, nonce);

  return NextResponse.json({ nonce, message });
}

export function buildSignMessage(address: string, nonce: string): string {
  return (
    `Bem-vindo à Urna Simulado!\n\n` +
    `Assine esta mensagem para autenticar sua carteira.\n` +
    `Nenhuma transação será feita.\n\n` +
    `Endereço: ${address}\n` +
    `Nonce: ${nonce}`
  );
}
