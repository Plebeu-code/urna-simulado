import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { checkEligibility } from "@/lib/rbac";
import { voterHashFor } from "@/lib/vote-hash";
import { votarSchema } from "@/lib/zod-schemas";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { emitElection } from "@/lib/events";
import { castVoteOnChain } from "@/lib/blockchain/service";

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const rl = rateLimit(`votar:${clientIp(req)}`, 5, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Muitas tentativas, aguarde" }, { status: 429 });
  }

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = votarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }

  const eligibility = await checkEligibility(session.userId, ctx.params.id);
  if (!eligibility.canVote) {
    return NextResponse.json({ error: eligibility.reason ?? "Inelegível" }, { status: 403 });
  }

  const election = await prisma.election.findUnique({ where: { id: ctx.params.id } });
  if (!election) return NextResponse.json({ error: "Eleição não encontrada" }, { status: 404 });

  const branco = parsed.data.branco === true;
  if (branco && !election.allowBlank) {
    return NextResponse.json({ error: "Voto em branco não permitido" }, { status: 400 });
  }

  let candidateId: string | null = null;
  let isNull = false;
  let isBlank = false;

  if (branco) {
    isBlank = true;
  } else {
    const digitos = parsed.data.digitos!;
    if (digitos.length > election.numberLen) {
      return NextResponse.json({ error: "Número com dígitos demais" }, { status: 400 });
    }
    const number = parseInt(digitos, 10);
    const candidate = await prisma.candidate.findUnique({
      where: { electionId_number: { electionId: election.id, number } },
    });
    if (!candidate) {
      isNull = true;
    } else {
      candidateId = candidate.id;
    }
  }

  const hash = voterHashFor(session.userId, election.id);

  try {
    const vote = await prisma.vote.create({
      data: {
        electionId: election.id,
        voterHash: hash,
        candidateId,
        isBlank,
        isNull,
      },
    });
    emitElection(election.id, { type: "vote", at: Date.now() });

    // Registra na blockchain e salva txHash no voto
    const chainCandidateId = isBlank ? "BLANK" : isNull ? "NULL" : candidateId!;
    castVoteOnChain(election.id, hash, chainCandidateId)
      .then(({ txHash, blockNumber }) =>
        prisma.vote.update({
          where: { id: vote.id },
          data: { txHash, blockNumber },
        })
      )
      .catch((err) =>
        console.error("[blockchain] Falha ao registrar voto on-chain:", err?.message)
      );

    return NextResponse.json({ ok: true, voteId: vote.id });
  } catch (err: unknown) {
    if (err instanceof Error && "code" in err && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "Você já votou nesta eleição" }, { status: 409 });
    }
    throw err;
  }
}
