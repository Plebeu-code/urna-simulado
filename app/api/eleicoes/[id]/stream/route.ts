import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { subscribeElection, type ElectionEvent } from "@/lib/events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Snapshot = {
  type: "snapshot";
  at: number;
  status: string;
  totalVotes: number;
  counts: Record<string, number>;
  blank: number;
  null: number;
  eligibleCount: number;
};

async function buildSnapshot(electionId: string): Promise<Snapshot | null> {
  const election = await prisma.election.findUnique({
    where: { id: electionId },
    select: { id: true, status: true, uf: true, cidade: true },
  });
  if (!election) return null;

  const votes = await prisma.vote.findMany({
    where: { electionId },
    select: { candidateId: true, isBlank: true, isNull: true },
  });

  const counts: Record<string, number> = {};
  let blank = 0;
  let nullVotes = 0;
  for (const v of votes) {
    if (v.isBlank) blank++;
    else if (v.isNull) nullVotes++;
    else if (v.candidateId) counts[v.candidateId] = (counts[v.candidateId] ?? 0) + 1;
  }

  const eligibleCount = await prisma.user.count({
    where: {
      role: "VOTER",
      emailVerified: { not: null },
      ...(election.uf ? { uf: election.uf } : {}),
      ...(election.cidade ? { cidade: election.cidade } : {}),
    },
  });

  return {
    type: "snapshot",
    at: Date.now(),
    status: election.status,
    totalVotes: votes.length,
    counts,
    blank,
    null: nullVotes,
    eligibleCount,
  };
}

export async function GET(req: Request, ctx: { params: { id: string } }) {
  const auth = await requireRole("ADMIN", "CANDIDATE");
  if (!auth.ok) return auth.response;

  const electionId = ctx.params.id;
  const exists = await prisma.election.findUnique({ where: { id: electionId }, select: { id: true } });
  if (!exists) return new Response("Not found", { status: 404 });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      function send(obj: unknown) {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        } catch {
          // stream already closed
        }
      }

      async function pushSnapshot() {
        const snap = await buildSnapshot(electionId);
        if (snap) send(snap);
      }

      await pushSnapshot();

      const onEvent = (_event: ElectionEvent) => {
        void pushSnapshot();
      };
      const unsubscribe = subscribeElection(electionId, onEvent);

      const heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: keepalive ${Date.now()}\n\n`));
        } catch {
          cleanup();
        }
      }, 25_000);

      function cleanup() {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // noop
        }
      }

      req.signal.addEventListener("abort", cleanup);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
