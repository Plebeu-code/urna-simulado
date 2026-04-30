import { NextResponse } from "next/server";
import type { Role } from "./roles";
import { getSession, getSessionUser } from "./auth";
import { prisma } from "./prisma";
import { voterHashFor } from "./vote-hash";

export async function requireRole(...roles: Role[]) {
  const s = await getSession();
  if (!s) {
    return { ok: false as const, response: NextResponse.json({ error: "Não autenticado" }, { status: 401 }) };
  }
  if (!roles.includes(s.role)) {
    return { ok: false as const, response: NextResponse.json({ error: "Sem permissão" }, { status: 403 }) };
  }
  return { ok: true as const, session: s };
}

export interface EligibilityResult {
  canVote: boolean;
  reason?: string;
}

export async function checkEligibility(userId: string, electionId: string): Promise<EligibilityResult> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { canVote: false, reason: "Usuário inexistente" };
  if (user.role !== "VOTER") return { canVote: false, reason: "Apenas eleitores podem votar" };
  if (!user.emailVerified) return { canVote: false, reason: "E-mail não verificado" };

  const election = await prisma.election.findUnique({ where: { id: electionId } });
  if (!election) return { canVote: false, reason: "Eleição não encontrada" };
  if (election.status !== "OPEN") return { canVote: false, reason: "Eleição não está aberta" };

  const now = new Date();
  if (now < election.startsAt) return { canVote: false, reason: "Eleição ainda não começou" };
  if (now > election.endsAt) return { canVote: false, reason: "Eleição encerrada" };

  if (election.uf && user.uf !== election.uf) {
    return { canVote: false, reason: "Fora da UF desta eleição" };
  }
  if (election.cidade && user.cidade !== election.cidade) {
    return { canVote: false, reason: "Fora da cidade desta eleição" };
  }

  const hash = voterHashFor(userId, electionId);
  const already = await prisma.vote.findUnique({
    where: { electionId_voterHash: { electionId, voterHash: hash } },
  });
  if (already) return { canVote: false, reason: "Você já votou nesta eleição" };

  return { canVote: true };
}

export async function listEligibleElections(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "VOTER" || !user.emailVerified) return { open: [], closed: [] };

  const locationFilter = [
    { OR: [{ uf: null }, { uf: user.uf }] },
    { OR: [{ cidade: null }, { cidade: user.cidade }] },
  ];

  const now = new Date();
  const open = await prisma.election.findMany({
    where: {
      status: "OPEN",
      startsAt: { lte: now },
      endsAt: { gte: now },
      AND: locationFilter,
    },
    orderBy: { endsAt: "asc" },
  });

  const closed = await prisma.election.findMany({
    where: { status: "CLOSED", AND: locationFilter },
    orderBy: { endsAt: "desc" },
  });

  const all = [...open, ...closed];
  if (all.length === 0) return { open: [], closed: [] };

  const allIds = all.map((e) => e.id);
  const voted = await prisma.vote.findMany({
    where: {
      electionId: { in: allIds },
      voterHash: { in: allIds.map((id) => voterHashFor(userId, id)) },
    },
    select: { electionId: true },
  });
  const votedSet = new Set(voted.map((v) => v.electionId));

  return {
    open:   open.map((e)   => ({ ...e, hasVoted: votedSet.has(e.id) })),
    closed: closed.map((e) => ({ ...e, hasVoted: votedSet.has(e.id) })),
  };
}

export { getSession, getSessionUser };
