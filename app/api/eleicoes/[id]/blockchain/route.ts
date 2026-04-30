import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getElectionOnChain,
  getVoteCountOnChain,
  getTotalVotesOnChain,
} from "@/lib/blockchain/service";
import { toBytes32 } from "@/lib/blockchain/service";

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const election = await prisma.election.findUnique({
    where: { id: ctx.params.id },
    include: { candidates: { include: { user: { select: { name: true } } } } },
  });

  if (!election) {
    return NextResponse.json({ error: "Eleição não encontrada" }, { status: 404 });
  }

  const onChain = await getElectionOnChain(election.id);

  if (!onChain) {
    return NextResponse.json({
      registered: false,
      message: "Esta eleição ainda não foi registrada na blockchain.",
    });
  }

  const totalOnChain = await getTotalVotesOnChain(election.id);
  const totalOffChain = await prisma.vote.count({ where: { electionId: election.id } });

  const candidates = await Promise.all(
    election.candidates.map(async (c) => {
      const votes = await getVoteCountOnChain(election.id, c.id);
      return {
        id: c.id,
        number: c.number,
        name: c.ballotName,
        party: c.party,
        votes,
        percentage: totalOnChain > 0 ? Math.round((votes / totalOnChain) * 1000) / 10 : 0,
      };
    })
  );

  const blankVotes = await getVoteCountOnChain(election.id, "BLANK");
  const nullVotes = await getVoteCountOnChain(election.id, "NULL");

  candidates.sort((a, b) => b.votes - a.votes);

  return NextResponse.json({
    registered: true,
    election: {
      id: election.id,
      title: onChain.title,
      cargo: onChain.cargo,
      isOpen: onChain.isOpen,
      createdAt: onChain.createdAt,
    },
    results: {
      candidates,
      blank: blankVotes,
      null: nullVotes,
      total: totalOnChain,
    },
    integrity: {
      onChain: totalOnChain,
      offChain: totalOffChain,
      match: totalOnChain === totalOffChain,
    },
    contractAddress: process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ?? null,
    electionIdBytes32: toBytes32(election.id),
  });
}
