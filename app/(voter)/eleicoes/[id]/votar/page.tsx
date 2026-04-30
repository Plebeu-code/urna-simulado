import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { checkEligibility } from "@/lib/rbac";
import { UrnaClient } from "./UrnaClient";

export default async function VotarPage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const eligibility = await checkEligibility(session.userId, params.id);
  if (!eligibility.canVote) {
    return (
      <div className="max-w-xl mx-auto bg-urna-panel border border-gray-800 rounded-2xl p-8 text-center">
        <h1 className="text-xl font-bold mb-2">Não é possível votar</h1>
        <p className="text-gray-400">{eligibility.reason}</p>
      </div>
    );
  }

  const election = await prisma.election.findUnique({
    where: { id: params.id },
    include: {
      candidates: {
        orderBy: { number: "asc" },
        select: {
          id: true,
          number: true,
          ballotName: true,
          party: true,
          user: { select: { photoUrl: true } },
        },
      },
    },
  });
  if (!election) notFound();

  return (
    <UrnaClient
      electionId={election.id}
      cargo={election.cargo}
      title={election.title}
      numberLen={election.numberLen}
      allowBlank={election.allowBlank}
      candidates={election.candidates.map((c) => ({
        id: c.id,
        number: c.number,
        ballotName: c.ballotName,
        party: c.party,
        photoUrl: c.user.photoUrl ?? "",
      }))}
    />
  );
}
